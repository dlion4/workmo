const fs = require("fs");
const path = require("path");
const root = "src/server/api";
const files = [];
(function walk(d) {
  for (const f of fs.readdirSync(d)) {
    const p = path.join(d, f);
    const s = fs.statSync(p);
    if (s.isDirectory()) walk(p);
    else if (f === "route.ts") files.push(p);
  }
})(root);
const entries = files.map((f) => {
  const rel = path.relative(root, path.dirname(f)).split(path.sep).join("/");
  const route = "/api" + (rel ? "/" + rel : "");
  return { route, imp: "@/server/api/" + rel + "/route" };
});
let out = "/* AUTO-GENERATED API registry — maps /api/* paths to route handler modules. */\n\n";
const names = entries.map((_, i) => "m" + i);
entries.forEach((e, i) => {
  out += `import * as ${names[i]} from "${e.imp}";\n`;
});
out += "\nexport const apiHandlers: Record<string, Record<string, unknown>> = {\n";
entries.forEach((e, i) => {
  out += `  "${e.route}": ${names[i]},\n`;
});
out += "};\n";
fs.writeFileSync("src/server/api-registry.ts", out);
console.log(entries.length, "routes registered");
