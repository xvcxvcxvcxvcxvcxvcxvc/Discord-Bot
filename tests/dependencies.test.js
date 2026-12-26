const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { builtinModules } = require("node:module");

const root = path.join(__dirname, "..");
const packageJson = require(path.join(root, "package.json"));
const declared = new Set([
  ...Object.keys(packageJson.dependencies || {}),
  ...Object.keys(packageJson.devDependencies || {}),
  ...Object.keys(packageJson.optionalDependencies || {}),
  ...Object.keys(packageJson.peerDependencies || {}),
]);
const builtins = new Set(
  builtinModules.flatMap((entry) => {
    const normalized = entry.replace(/^node:/, "");
    return [normalized, normalized.split("/")[0]];
  }),
);

function collectJavaScript(directory) {
  const results = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) results.push(...collectJavaScript(fullPath));
    else if (entry.isFile() && entry.name.endsWith(".js")) results.push(fullPath);
  }
  return results;
}

function packageName(specifier) {
  if (specifier.startsWith("@")) return specifier.split("/").slice(0, 2).join("/");
  return specifier.split("/")[0];
}

test("every static external require in src is a declared dependency or Node builtin", () => {
  const failures = [];
  const files = collectJavaScript(path.join(root, "src"));
  const requirePattern = /\brequire\s*\(\s*["']([^"']+)["']\s*\)/g;

  for (const file of files) {
    const source = fs.readFileSync(file, "utf8");
    for (const match of source.matchAll(requirePattern)) {
      const specifier = match[1];
      if (specifier.startsWith(".") || path.isAbsolute(specifier)) continue;

      const normalized = specifier.replace(/^node:/, "");
      const name = packageName(normalized);
      if (builtins.has(normalized) || builtins.has(name) || declared.has(name)) continue;

      failures.push(`${path.relative(root, file)} requires undeclared package "${specifier}"`);
    }
  }

  assert.deepEqual(failures, [], failures.join("\n"));
});
