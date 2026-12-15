// Behaviour kept from before the refactoring: the new terminal must match what the old one did.
// golden.json holds what the terminal at the git tag before-oop did in each scenario
// (see test/fixtures/before-oop/record.js). Each implementation checked here must do exactly the same:
// the same screen lines, the same styles and links, and the same observations (input value, open state, focus...).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { startTerminal } from "../assets/js/terminal/terminal.js";
import { loadBeforeOop } from "./helpers/before-oop.js";
import { SCENARIOS, runScenario } from "./helpers/scenarios.js";

const fixture = (name) => JSON.parse(readFileSync(new URL(`fixtures/before-oop/${name}`, import.meta.url), "utf8"));
const data = fixture("terminal-data.json");
const golden = new Map(fixture("golden.json").scenarios.map((s) => [s.id, s]));

test("시나리오 목록과 golden.json의 시나리오가 같다", () => {
    assert.deepEqual(SCENARIOS.map((s) => s.id), [...golden.keys()]);
});

/** Runs every scenario against start and compares it with golden.json. */
function checkAgainstGolden(name, start, options = {}) {
    test(name, options, async (t) => {
        for (const scenario of SCENARIOS) {
            await t.test(`${scenario.id}: ${scenario.description}`, async () => {
                const { output, styled, observed } = golden.get(scenario.id);
                assert.deepEqual(await runScenario(start, data, scenario), { output, styled, observed });
            });
        }
    });
}

// The recording tool itself: the old code, run again, must reproduce golden.json.
let beforeOop = null;
let skip = false;
try { beforeOop = loadBeforeOop(); } catch (error) { skip = `git tag before-oop not available (${error.message.split("\n")[0]})`; }
checkAgainstGolden("before-oop 코드가 golden.json을 그대로 재현한다", beforeOop, { skip });

// The refactored terminal: the same scenarios (all of SCENARIOS), the same expected results.
checkAgainstGolden("리팩터링한 코드가 golden.json을 그대로 재현한다", startTerminal);
