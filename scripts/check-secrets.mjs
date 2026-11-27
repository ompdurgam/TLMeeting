// Fails if a file that git would commit holds a key or password, or is one that never may be committed.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, statSync } from "node:fs";

const files = execFileSync("git", ["ls-files", "-co", "--exclude-standard"], { encoding: "utf8" }).split("\n").filter((f) => f && existsSync(f));
const forbidden = /(^|\/)(\.env(?!\.example$)[^/]*|uat-accounts\.txt|id_rsa[^/]*|[^/]+\.(pem|key|pfx|p12))$/;
const secrets = [
  [/AIza[0-9A-Za-z_-]{30,}/, "Google API key"],
  [/\bsk-[A-Za-z0-9_-]{24,}/, "API key"],
  [/\bAKIA[0-9A-Z]{16}\b/, "AWS key"],
  [/\bgh[pousr]_[A-Za-z0-9]{30,}/, "GitHub token"],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, "private key"],
  [/^\s*[A-Z_]*(PASSWORD|API_KEY|SECRET)=[^\s#$<]{6,}/m, "password or key with a value"],
];
const found = [];
for (const f of files) {
  if (forbidden.test(f)) found.push(`${f}: must not be committed`);
  if (f === "package-lock.json" || statSync(f).size > 1_000_000) continue;
  const text = readFileSync(f, "utf8");
  for (const [re, what] of secrets) if (re.test(text)) found.push(`${f}: ${what}`);
}
if (found.length) {
  console.error(found.join("\n"));
  process.exit(1);
}
console.log(`No secrets in ${files.length} files`);
