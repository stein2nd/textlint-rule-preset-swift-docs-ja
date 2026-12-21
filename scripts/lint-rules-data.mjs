import { readFileSync } from "fs";
import { dirname, resolve } from "path";
import { fileURLToPath } from "url";
import { load as loadYaml } from "js-yaml";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function parseGlossaryDict(content) {
  const dict = {};
  for (const line of content.split(/\r?\n/)) {
    if (!/^\|[^|]+\|[^|]+\|/.test(line)) {
      continue;
    }
    const cells = line.split("|").map((c) => c.trim());
    const en = cells[1];
    const ja = cells[2];
    if (
      en &&
      ja &&
      en !== "英語" &&
      ja !== "日本語" &&
      !/^-+$/.test(en)
    ) {
      dict[en] = ja;
    }
  }
  return dict;
}

function lintPrhRules() {
  const path = resolve(root, "prh-rules/swift.yml");
  const doc = loadYaml(readFileSync(path, "utf8"));
  if (!doc || typeof doc !== "object") {
    throw new Error("prh-rules/swift.yml: root must be an object");
  }
  if (doc.version !== 1) {
    throw new Error(`prh-rules/swift.yml: expected version 1, got ${doc.version}`);
  }
  if (!Array.isArray(doc.rules)) {
    throw new Error("prh-rules/swift.yml: rules must be an array");
  }
  for (const [i, rule] of doc.rules.entries()) {
    if (!rule || typeof rule !== "object") {
      throw new Error(`prh-rules/swift.yml: rules[${i}] must be an object`);
    }
    if (rule.expected === undefined) {
      throw new Error(`prh-rules/swift.yml: rules[${i}] missing expected`);
    }
    if (rule.patterns === undefined && rule.pattern === undefined) {
      throw new Error(
        `prh-rules/swift.yml: rules[${i}] needs patterns or pattern`
      );
    }
  }
  console.log(`✅ prh-rules/swift.yml (${doc.rules.length} rules)`);
}

function lintTerminologyJson() {
  const path = resolve(root, "dict/terminology.json");
  const data = JSON.parse(readFileSync(path, "utf8"));
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error("dict/terminology.json: expected a JSON object");
  }
  for (const [en, ja] of Object.entries(data)) {
    if (typeof en !== "string" || typeof ja !== "string" || !ja) {
      throw new Error(`dict/terminology.json: invalid entry ${JSON.stringify(en)}`);
    }
  }
  console.log(`✅ dict/terminology.json (${Object.keys(data).length} terms)`);
}

function lintGlossarySync() {
  const glossaryPath = resolve(root, "glossary.md");
  const dictPath = resolve(root, "dict/terminology.json");
  const expected = parseGlossaryDict(readFileSync(glossaryPath, "utf8"));
  const actual = JSON.parse(readFileSync(dictPath, "utf8"));
  const expectedJson = JSON.stringify(expected, null, 2);
  const actualJson = JSON.stringify(actual, null, 2);
  if (expectedJson !== actualJson) {
    throw new Error(
      "dict/terminology.json is out of sync with glossary.md. Run `npm run extract`."
    );
  }
  console.log("✅ glossary.md ↔ dict/terminology.json");
}

try {
  lintPrhRules();
  lintTerminologyJson();
  lintGlossarySync();
} catch (err) {
  console.error(`❌ ${err.message}`);
  process.exit(1);
}