// Fails if a colour value is written anywhere except src/theme/colors.ts.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, sep } from "node:path";

const roots = ["src"];
const allowed = join("src", "theme", "colors.ts");
const hex = /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b/g;
const fn = /\b(?:rgba?|hsla?)\(/g;
const found = [];

const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path);
    else if (/\.(css|tsx?)$/.test(name) && path !== allowed) {
      readFileSync(path, "utf8")
        .split("\n")
        .forEach((line, i) => {
          // "#42" style meeting numbers are text, not colours
          const hits = [...(line.match(hex) ?? []).filter((h) => !/^#\d{3,4}$/.test(h) || path.endsWith(".css")), ...(line.match(fn) ?? [])];
          if (hits.length) found.push(`${path.split(sep).join("/")}:${i + 1}  ${hits.join(" ")}`);
        });
    }
  }
};
roots.forEach(walk);

if (found.length) {
  console.error(`Colours must be defined in src/theme/colors.ts only:\n${found.join("\n")}`);
  process.exit(1);
}
console.log("All colours come from src/theme/colors.ts");
