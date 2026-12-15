// Records golden.json: what the terminal at the git tag before-oop does in every scenario.
//   node test/fixtures/before-oop/record.js           compare only; prints scenarios that differ
//   node test/fixtures/before-oop/record.js --write   rewrite golden.json
// The data is the deployed terminal-data.json as of 2026-12-15 (terminal-data.json next to this file).
import { readFileSync, writeFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import { BEFORE_OOP_REF, loadBeforeOop } from "../../helpers/before-oop.js";
import { SCENARIOS, runScenario } from "../../helpers/scenarios.js";

const dataFile = new URL("terminal-data.json", import.meta.url);
const goldenFile = new URL("golden.json", import.meta.url);
const data = JSON.parse(readFileSync(dataFile, "utf8"));
const start = loadBeforeOop();

const scenarios = [];
for (const scenario of SCENARIOS) {
    const { id, group, description } = scenario;
    scenarios.push({ id, group, description, ...(await runScenario(start, data, scenario)) });
}
const golden = {
    recordedFrom: BEFORE_OOP_REF,
    data: "test/fixtures/before-oop/terminal-data.json (deployed copy, 2026-12-15)",
    scenarios,
};

if (process.argv.includes("--write")) {
    writeFileSync(goldenFile, JSON.stringify(golden, null, 2) + "\n");
    console.log(`wrote ${scenarios.length} scenarios to golden.json`);
} else {
    let old = { scenarios: [] };
    try { old = JSON.parse(readFileSync(goldenFile, "utf8")); } catch { /* no golden yet */ }
    const before = new Map(old.scenarios.map((s) => [s.id, s]));
    const changed = scenarios.filter((s) => !isDeepStrictEqual(s, before.get(s.id))).map((s) => s.id);
    console.log(changed.length ? `differs from golden.json: ${changed.join(", ")}` : `golden.json is up to date (${scenarios.length} scenarios)`);
}
