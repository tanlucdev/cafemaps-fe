import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { cp, mkdtemp, rm, symlink } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir, userInfo } from "node:os";
import { join, resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

const frontend = resolve(import.meta.dirname, "..");
const backend = resolve(
  process.env.CAFE_E2E_BACKEND_DIR ?? join(frontend, "../be-cafe-detail-access"),
);
const source = URL.parse(process.env.CAFE_E2E_SOURCE_DATABASE_URL ?? "");
if (
  !source ||
  !["postgres:", "postgresql:"].includes(source.protocol) ||
  !["localhost", "127.0.0.1", "[::1]"].includes(source.hostname) ||
  !/^\/[a-zA-Z0-9_-]+$/.test(source.pathname) ||
  source.search ||
  source.hash
) {
  throw new Error(
    "CAFE_E2E_SOURCE_DATABASE_URL must name a local PostgreSQL database and omit URL options.",
  );
}

const runPostgresTests = process.env.CAFE_E2E_RUN_POSTGRES === "1";
if (runPostgresTests && source.hostname !== "127.0.0.1") {
  throw new Error("The backend payment integration test requires 127.0.0.1.");
}
source.username ||= encodeURIComponent(userInfo().username);
const databaseName = `cafe_pass_e2e_${randomUUID().replaceAll("-", "")}`;
const admin = new URL("/postgres", source);
const database = new URL(`/${databaseName}`, source);
const env = Object.fromEntries(
  Object.entries(process.env).filter(([name]) =>
    ["PATH", "HOME", "TMPDIR", "LANG", "TERM", "CI", "PLAYWRIGHT_BROWSERS_PATH"].includes(name),
  ),
);
const children = new Set();
let interrupted = false;
let cleaning = false;

function kill(child, signal) {
  if (!child.pid || child.exitCode !== null || child.signalCode !== null) return;
  try {
    process.kill(-child.pid, signal);
  } catch (error) {
    if (error.code === "EPERM") child.kill(signal);
    else if (error.code !== "ESRCH") throw error;
  }
}

function interrupt(signal) {
  process.exitCode = signal === "SIGINT" ? 130 : 143;
  if (cleaning) return;
  interrupted = true;
  for (const child of children) kill(child, "SIGTERM");
  setTimeout(() => {
    if (!cleaning) {
      for (const child of children) kill(child, "SIGKILL");
    }
  }, 5000).unref();
}

const onInterrupt = () => interrupt("SIGINT");
const onTerminate = () => interrupt("SIGTERM");
process.on("SIGINT", onInterrupt);
process.on("SIGTERM", onTerminate);

function start(command, args, options = {}) {
  if (interrupted && !cleaning) throw new Error("Cafe Maps Plus E2E run interrupted.");
  const child = spawn(command, args, {
    cwd: frontend,
    env,
    stdio: "inherit",
    detached: true,
    ...options,
  });
  children.add(child);
  const done = new Promise((resolve, reject) => {
    child.once("error", reject);
    child.once("close", (code, signal) => {
      children.delete(child);
      if (code === 0) resolve();
      else reject(new Error(`${command} exited with ${signal ?? code}.`));
    });
  });
  void done.catch(() => {});
  return { child, done };
}

function pg(command, url, args) {
  const connection = new URL(url);
  const password = decodeURIComponent(connection.password);
  connection.password = "";
  return start(command, ["--no-password", "--dbname", connection.href, ...args], {
    env: { ...env, PGPASSWORD: password },
  });
}

function sql(url, statement) {
  return pg("psql", url, ["-X", "-v", "ON_ERROR_STOP=1", "-c", statement]).done;
}

async function availablePorts() {
  const servers = [createServer(), createServer(), createServer()];
  try {
    return await Promise.all(
      servers.map(async (server) => {
        server.listen(0, "127.0.0.1");
        await once(server, "listening");
        return server.address().port;
      }),
    );
  } finally {
    for (const server of servers) server.close();
  }
}

async function waitFor(url, server) {
  await Promise.race([
    server.done.then(() => {
      throw new Error(`Server stopped before ${url} responded.`);
    }),
    (async () => {
      for (
        let attempt = 0;
        attempt < 100 && server.child.exitCode === null && !interrupted;
        attempt++
      ) {
        const response = await fetch(url, {
          redirect: "error",
          signal: AbortSignal.timeout(1000),
        }).catch(() => null);
        if (response?.ok) return;
        await delay(200);
      }
      throw new Error(`Server did not become ready at ${url}.`);
    })(),
  ]);
}

const scratch = await mkdtemp(join(tmpdir(), "cafe-pass-e2e-"));
const dump = join(scratch, "source.dump");
const web = join(scratch, "web");
let created = false;
try {
  await pg("pg_dump", source, ["--format=custom", "--file", dump]).done;
  // Complete CREATE before reacting to a signal so cleanup knows whether this run owns the DB.
  if (interrupted) throw new Error("Cafe Maps Plus E2E run interrupted.");
  const create = pg("psql", admin, ["-X", "-v", "ON_ERROR_STOP=1", "-c", `CREATE DATABASE ${databaseName} TEMPLATE template0`]);
  children.delete(create.child);
  await create.done;
  created = true;
  await pg("pg_restore", database, ["--exit-on-error", "--no-owner", "--no-privileges", dump]).done;
  await sql(
    database,
    `
    DO $$ BEGIN
      IF (SELECT count(*) FROM cafes WHERE is_published AND NOT is_hidden) < 18 THEN
        RAISE EXCEPTION 'Cafe Maps Plus E2E requires at least 18 public cafés in the source database';
      END IF;
    END $$;
    SELECT next_reconcile_at FROM cafe_detail_payments LIMIT 0;
    DELETE FROM cafe_detail_payments WHERE payment_link_id LIKE 'mock:%';
    WITH test_chain AS (
      INSERT INTO chains (name, slug) VALUES ('Playwright Cafe Chain', 'playwright-cafe-chain')
      RETURNING id
    )
    UPDATE cafes SET chain_id = (SELECT id FROM test_chain)
    WHERE id IN (
      SELECT id FROM cafes WHERE is_published AND NOT is_hidden ORDER BY id LIMIT 18
    );
  `,
  );

  const [apiPort, webPort, payosPort] = await availablePorts();
  const apiURL = `http://localhost:${apiPort}/api`;
  const baseURL = `http://localhost:${webPort}`;
  const payosURL = process.env.CAFE_E2E_SIGNED_PAYOS === "1" ? `http://127.0.0.1:${payosPort}` : undefined;
  const checksum = randomUUID();
  const apiEnv = {
    ...env,
    DATABASE_URL: database.href,
    DIRECT_URL: database.href,
    HOST: "127.0.0.1",
    PORT: String(apiPort),
    FRONTEND_URL: baseURL,
    NODE_ENV: "development",
    CAFE_DETAIL_ACCESS_MODE: "enforce",
    PAYOS_MOCK_ENABLED: payosURL ? "false" : "true",
    ...(payosURL && { PAYOS_BASE_URL: payosURL, PAYOS_CLIENT_ID: "fixture", PAYOS_API_KEY: "fixture", PAYOS_CHECKSUM_KEY: checksum, PAYOS_RETURN_URL: baseURL }),
    JWT_SECRET: randomUUID(),
    RESEND_API_KEY: "re_local_only",
    GOOGLE_CLIENT_ID: "local-e2e",
    GOOGLE_CLIENT_SECRET: "local-e2e",
    GOOGLE_OAUTH_REDIRECT_URI: `${apiURL}/auth/oauth/google/callback`,
  };
  if (payosURL) {
    const vendor = start(process.execPath, [join(frontend, "scripts/cafe-e2e-payos.mjs")], {
      env: { ...env, CAFE_E2E_BACKEND_DIR: backend, CAFE_E2E_PAYOS_API: apiURL, CAFE_E2E_PAYOS_PORT: String(payosPort), PAYOS_CHECKSUM_KEY: checksum },
    });
    await waitFor(`${payosURL}/ready`, vendor);
  }
  const api = start(
    process.execPath,
    [
      join(backend, "node_modules/ts-node/dist/bin.js"),
      "--transpile-only", "--project", join(backend, "tsconfig.json"),
      join(backend, "src/main.ts"),
    ],
    { cwd: scratch, env: apiEnv },
  );
  await waitFor(`${apiURL}/payments/cafe-detail/pricing`, api);

  if (runPostgresTests) {
    await start(
      process.execPath,
      [
        "--test", "-r", join(backend, "node_modules/ts-node/register"),
        join(backend, "test/cafe-detail-access.postgres.test.ts"),
        join(backend, "test/cafe-payments.postgres.test.ts"),
      ],
      {
        cwd: scratch,
        env: {
          ...apiEnv,
          PAYOS_MOCK_ENABLED: "false",
          PAYOS_TEST_DATABASE_URL: database.href,
          CAFE_DETAIL_TEST_DATABASE_URL: database.href,
          CAFE_DETAIL_TEST_API_URL: apiURL,
          TS_NODE_PROJECT: join(backend, "tsconfig.json"),
          TS_NODE_PREFER_TS_EXTS: "true",
        },
      },
    ).done;
  }

  // Next writes build and generated TypeScript files into its project directory.
  await Promise.all(
    ["src", "public", "next.config.ts", "package.json", "yarn.lock", "tsconfig.json", "postcss.config.mjs"]
      .map((file) => cp(join(frontend, file), join(web, file), { recursive: true })),
  );
  await symlink(join(frontend, "node_modules"), join(web, "node_modules"));
  const webEnv = {
    ...env,
    NEXT_TELEMETRY_DISABLED: "1",
    API_URL: apiURL,
    NEXT_PUBLIC_API_URL: apiURL,
    NEXT_PUBLIC_SITE_URL: baseURL,
    NEXT_PUBLIC_APP_URL: baseURL,
  };
  const next = join(frontend, "node_modules/next/dist/bin/next");
  await start(process.execPath, [next, "build", "--webpack"], { cwd: web, env: webEnv }).done;
  const app = start(process.execPath, [next, "start", "-H", "127.0.0.1", "-p", String(webPort)], {
    cwd: web,
    env: webEnv,
  });
  await waitFor(`${baseURL}/api-proxy/cafes?limit=18`, app);
  await start(
    process.execPath,
    [join(frontend, "node_modules/@playwright/test/cli.js"), "test", ...process.argv.slice(2)],
    {
      env: {
        ...env,
        CAFE_E2E_BASE_URL: baseURL,
        CAFE_E2E_DATABASE_URL: database.href,
        CAFE_E2E_IPHONE: process.env.CAFE_E2E_IPHONE,
        ...(payosURL && { CAFE_E2E_PAYOS_FIXTURE: payosURL }),
      },
    },
  ).done;
} catch (error) {
  if (!interrupted) throw error;
} finally {
  cleaning = true;
  try {
    const closed = Promise.all([...children].map((child) => once(child, "close")));
    for (const child of children) kill(child, "SIGTERM");
    await Promise.race([closed, delay(5000, undefined, { ref: false })]);
    for (const child of children) kill(child, "SIGKILL");
    await closed;
  } finally {
    try {
      if (created) await sql(admin, `DROP DATABASE ${databaseName} WITH (FORCE)`);
    } finally {
      await rm(scratch, { recursive: true, force: true });
    }
    process.off("SIGINT", onInterrupt);
    process.off("SIGTERM", onTerminate);
  }
}
