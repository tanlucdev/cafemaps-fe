import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";
import ts from "typescript";

const source = readFileSync(new URL("../src/apis/chains/index.ts", import.meta.url), "utf8");
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
});

test("sorts all API pages by public branch count before paginating", async () => {
  const chains = Array.from({ length: 61 }, (_, index) => ({
    id: String(index).padStart(2, "0"),
    name: `Chain ${String(index).padStart(2, "0")}`,
    slug: `chain-${index}`,
    branch_count: index === 60 ? 99 : 2,
  }));
  const exports = {};
  runInNewContext(outputText, {
    exports,
    URLSearchParams,
    require: () => ({
      apiFetch: async (path) => {
        const params = new URLSearchParams(path.split("?")[1]);
        const page = Number(params.get("page"));
        const limit = Number(params.get("limit"));
        return { data: chains.slice((page - 1) * limit, page * limit), total: chains.length, page, limit };
      },
    }),
  });

  const first = await exports.getChains("en", 1, 12);
  const second = await exports.getChains("en", 2, 12);
  assert.equal(first.data[0].id, "60");
  assert.equal(first.data[0].branchCount, 99);
  assert.equal(first.data[1].id, "00");
  assert.equal(second.data[0].id, "11");
  assert.equal(first.total, 61);
  assert.equal(second.limit, 12);
});
