import { execSync } from "child_process";
import { readdirSync } from "fs";
import { dirname, resolve } from "path";
import { fileURLToPath } from "url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const ngDir = resolve(root, "docs/fixtures/ng");

const files = readdirSync(ngDir)
  .filter((name) => name.endsWith(".md"))
  .map((name) => resolve(ngDir, name));

if (files.length === 0) {
  console.error("❌ No ng fixtures in docs/fixtures/ng");
  process.exit(1);
}

for (const file of files) {
  try {
    execSync(`npx textlint ${JSON.stringify(file)}`, {
      cwd: root,
      stdio: "pipe",
      encoding: "utf8"
    });
    console.error(`❌ Expected textlint violations: ${file}`);
    process.exit(1);
  } catch (err) {
    const status = err.status ?? 1;
    if (status === 0) {
      console.error(`❌ Expected textlint violations: ${file}`);
      process.exit(1);
    }
    console.log(`✅ ng fixture reported issues: ${file}`);
  }
}