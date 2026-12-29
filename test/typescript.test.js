import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const project = fileURLToPath(new URL("../", import.meta.url));
test("the application has a single source tree and checks every TypeScript module", () => {
  const files = readdirSync(join(project, "src"), { recursive: true });
  assert.ok(files.includes("app.ts"));
  assert.deepEqual(
    files.filter((file) => /\.[cm]?jsx?$/.test(file)),
    [],
  );
  const { include, compilerOptions } = JSON.parse(readFileSync(join(project, "tsconfig.json"), "utf8"));
  assert.deepEqual(include, ["src/**/*.ts", "src/**/*.tsx"]);
  assert.equal(compilerOptions.jsx, "react-jsx");
  for (const key of [
    "strict",
    "exactOptionalPropertyTypes",
    "noImplicitOverride",
    "erasableSyntaxOnly",
    "noImplicitReturns",
    "noUnusedLocals",
    "noUnusedParameters",
  ])
    assert.equal(compilerOptions[key], true, key);
  assert.ok(!compilerOptions.allowJs && !compilerOptions.skipLibCheck);
});

test("the type audit rejects explicit escapes, hidden array elements and generic collections", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "voxelbox-types-"));
  t.after(() => rmSync(dir, { force: true, recursive: true }));
  const src = join(dir, "src");
  mkdirSync(src);
  writeFileSync(
    join(dir, "tsconfig.json"),
    JSON.stringify({
      compilerOptions: { strict: true, target: "ES2022", noEmit: true },
      include: ["src/**/*.ts"],
    }),
  );
  const check = (source) => {
    writeFileSync(join(src, "case.ts"), source);
    return spawnSync(process.execPath, [join(project, "scripts/check-types.mjs")], {
      cwd: dir,
      encoding: "utf8",
      timeout: 20000,
    });
  };
  // A valid HTML step value is a string literal. Checking text with grep
  // would reject it and miss the untyped JSON and array expressions below.
  const allowed = check(
    'const step: number | "any" = "any"; const data:unknown = 1; const ids=new Map<number,string>();',
  );
  assert.equal(allowed.status, 0, allowed.stderr);
  const denied = check(
    [
      "const implicit = JSON.parse('[]');",
      "const unsafe: any = 1;",
      "const ids = new Map();",
      "const first = (value:unknown) => Array.isArray(value) ? value[0] : false;",
      "const unchecked = '1' as unknown as number;",
      "// @ts-ignore",
      "const n:boolean=2;",
    ].join("\n"),
  );
  assert.equal(denied.status, 1, denied.stderr);
  for (const reason of [
    "explicit any",
    "untyped expression",
    "Map<any, any>",
    "double assertion through unknown",
    "disabled compiler diagnostic",
  ])
    assert.ok(denied.stderr.includes(reason), denied.stderr);
});
