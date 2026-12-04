import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { setTimeout as delay } from "node:timers/promises";

const host = "127.0.0.1";
const port = process.env.CAFE_SIGNUP_PREVIEW_PORT ?? "3472";
const slug = "hem-nang-demo";
const cafePath = `/api/cafes/${slug}`;
const cookie = "cafe-auth-token";
const sessions = new Map();
const resets = () => new Date(Date.now() + 86400_000).toISOString();
const cafe = {
  id: slug,
  slug,
  name: "Hẻm Nắng",
  address: "12 Hẻm Nắng, Quận 3, TP.HCM",
  addressEn: "12 Hem Nang Alley, District 3, Ho Chi Minh City",
  district: "Quận 3",
  districtEn: "District 3",
  oneLiner: "Một góc cà phê yên tĩnh, có nắng chiều và bàn nhỏ bên cửa sổ.",
  oneLinerEn: "A quiet coffee spot with afternoon sun and small window-side tables.",
  openingTime: "08:00",
  closingTime: "21:30",
  coverImage: "/image/home-polaroid-2.jpg",
};
const gallery = "/api-proxy/demo-media/window.jpg";
const menu = "/api-proxy/demo-media/menu.svg";
const galleryPhoto = await readFile(new URL("../public/image/home-polaroid-1.jpg", import.meta.url));
const menuImage = `<svg xmlns="http://www.w3.org/2000/svg" width="540" height="720" viewBox="0 0 540 720">
  <rect width="540" height="720" fill="#fff7e8"/>
  <rect x="28" y="28" width="484" height="664" rx="18" fill="none" stroke="#a86d1e"/>
  <g fill="#472d17" text-anchor="middle" font-family="Georgia, serif">
    <text x="270" y="174" font-size="52">Hẻm Nắng</text>
    <text x="270" y="226" font-size="20">MENU MẪU · SAMPLE MENU</text>
    <text x="270" y="340" font-size="28">Cà phê sữa · 45.000 ₫</text>
    <text x="270" y="410" font-size="28">Bạc xỉu · 49.000 ₫</text>
    <text x="270" y="480" font-size="28">Trà đào · 55.000 ₫</text>
  </g>
</svg>`;

const server = createServer(async (request, response) => {
  const { pathname } = new URL(request.url, `http://${host}`);
  const method = request.method;
  const token = request.headers.authorization?.replace(/^Bearer /, "") ??
    request.headers.cookie?.match(/(?:^|; )cafe-auth-token=([^;]+)/)?.[1];
  let session = sessions.get(token);
  if (!session && pathname !== "/api/auth/me") {
    const guestToken = randomUUID();
    session = { opened: false, saved: false };
    sessions.set(guestToken, session);
    response.setHeader("Set-Cookie", `${cookie}=${guestToken}; Path=/; HttpOnly; SameSite=Strict`);
  }

  response.setHeader("Cache-Control", "private, no-store");
  const json = (data, status = 200) => {
    response.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
    response.end(JSON.stringify(data));
  };
  const quota = () => ({
    status: session ? "limited" : "login-required",
    resetAt: resets(),
    openedCafeIds: session?.opened ? [cafe.id] : [],
    ...(session && { limit: 10, remaining: session.opened ? 9 : 10 }),
  });

  if (method === "POST" && ["/api/auth/register", "/api/auth/login"].includes(pathname)) {
    let input;
    try {
      let body = "";
      for await (const chunk of request) {
        body += chunk;
        if (body.length > 4096) return json({ message: "Request too large." }, 413);
      }
      input = JSON.parse(body);
    } catch {
      return json({ message: "Invalid demo credentials." }, 400);
    }
    if (!/^[^\s@]+@example\.test$/i.test(input?.email ?? "") ||
      typeof input?.password !== "string" || input.password.length < 8) {
      return json({ message: "Use an @example.test email and a sample password of 8 or more characters." }, 400);
    }
    await delay(650);
    const demoToken = randomUUID();
    const user = { id: randomUUID(), email: input.email, displayName: "Cafe Demo", role: "user" };
    sessions.set(demoToken, { user, opened: false, saved: false });
    response.setHeader("Set-Cookie", `${cookie}=${demoToken}; Path=/; HttpOnly; SameSite=Strict`);
    return json({ token: demoToken, user }, pathname.endsWith("/register") ? 201 : 200);
  }
  if (pathname === "/api/auth/me") return session?.user ? json(session.user) : json(null, 401);
  if (method === "POST" && pathname === "/api/auth/logout") {
    sessions.delete(token);
    response.setHeader("Set-Cookie", `${cookie}=; Max-Age=0; Path=/; HttpOnly; SameSite=Strict`);
    return json(null);
  }
  if (method === "GET" && pathname === cafePath) return json(cafe);
  if (method === "GET" && pathname === "/api/cafes") {
    return json({ data: [cafe], meta: { total: 1, page: 1, limit: 15, totalPages: 1 } });
  }
  if (pathname === "/api/cafes/detail-quota") return json(quota());
  if (method === "GET" && pathname === `${cafePath}/detail`) {
    return json({
      cafe: { ...cafe, images: [cafe.coverImage, gallery], menuImages: [menu], image_orientations: ["landscape", "landscape"] },
      recordOpen: !session.opened,
      expiresAt: resets(),
    });
  }
  if (method === "POST" && pathname === `${cafePath}/detail-open`) {
    session.opened = true;
    return json({ status: "granted", quota: quota() });
  }
  if (method === "GET" && (pathname === gallery.replace("/api-proxy", "/api") || pathname === menu.replace("/api-proxy", "/api"))) {
    if (!session?.opened) return json({ message: "DETAIL_LOGIN_REQUIRED" }, 401);
    const isMenu = pathname.endsWith(".svg");
    response.writeHead(200, { "Content-Type": isMenu ? "image/svg+xml" : "image/jpeg" });
    return response.end(isMenu ? menuImage : galleryPhoto);
  }
  if (session && pathname === "/api/saved" && method === "POST") {
    session.saved = true;
    return json({ saved: true });
  }
  if (session && pathname === `/api/saved/${cafe.id}` && method === "DELETE") {
    session.saved = false;
    return json(null);
  }
  if (session && pathname === "/api/saved") return json(session.saved ? [{ cafe }] : []);
  if (pathname === "/api/chains") return json({ data: [], total: 0 });
  if (pathname === "/api/cafes/districts") return json([cafe.district]);
  if (pathname === `${cafePath}/view`) return json({ viewCount: 1, counted: true });
  if (pathname === `${cafePath}/reviews`) return json({ data: [], meta: { page: 1, total: 0, totalPages: 0 } });
  if (pathname === `${cafePath}/reviews/me`) return json(null);
  if (["/api/saved/collections", "/api/visited", "/api/cafes/votes/me", `${cafePath}/similar`].includes(pathname)) {
    return json([]);
  }
  return json({ message: "No demo response for this route." }, 404);
});

server.listen(0, host);
await once(server, "listening");
const appUrl = `http://${host}:${port}`;
const next = spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev", "--hostname", host, "--port", port], {
  stdio: "inherit",
  env: {
    ...process.env,
    NODE_ENV: "development",
    API_URL: `http://${host}:${server.address().port}/api`,
    NEXT_PUBLIC_CAFE_SIGNUP_PREVIEW: "1",
    NEXT_PUBLIC_CAFE_SIGNUP_PREVIEW_HAS_MENU: "1",
    NEXT_PUBLIC_SITE_URL: appUrl,
    NEXT_TELEMETRY_DISABLED: "1",
  },
});
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => next.kill(signal));
console.log(`Cafe Maps signup preview: ${appUrl}/vi/cafe/${slug}`);
const [code] = await once(next, "exit");
server.close();
process.exitCode = code ?? 0;
