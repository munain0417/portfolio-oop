// Behaviour kept from before the refactoring: the new terminal must match what the old one did.
// golden.json holds what the terminal at the git tag before-oop did in each scenario
// (see test/fixtures/before-oop/record.js). Each implementation checked here must do exactly the same:
// the same screen lines, the same styles and links, and the same observations (input value, open state, focus...).
// The only exceptions are the scenarios the file system changes on purpose (test/fixtures/intended-changes.js).
import test from "node:test";
import assert from "node:assert/strict";
import { startTerminal } from "../assets/js/terminal/terminal.js";
import { loadBeforeOop } from "./helpers/before-oop.js";
import { expectedNow, GOLDEN, INTENDED, RECORDED_DATA, SITE_DATA } from "./helpers/expected.js";
import { SCENARIOS, runScenario } from "./helpers/scenarios.js";
import { INTENDED_CHANGES } from "./fixtures/intended-changes.js";

const recorded = (id) => { const { output, styled, observed } = GOLDEN.get(id); return { output, styled, observed }; };

test("시나리오 목록과 golden.json의 시나리오가 같다", () => {
    assert.deepEqual(SCENARIOS.map((s) => s.id), [...GOLDEN.keys()]);
});

test("의도적 변경 목록: 기록된 시나리오만, 한 번씩, 이유와 함께, golden과 실제로 다른 결과", () => {
    assert.equal(INTENDED.size, INTENDED_CHANGES.length, "an id is listed twice");
    for (const change of INTENDED_CHANGES) {
        assert.ok(GOLDEN.has(change.id), `${change.id} is not a recorded scenario`);
        assert.match(change.step, /^B\d$/, change.id);
        assert.ok(change.why.trim(), change.id);
        assert.deepEqual(Object.keys(change.expected).sort(), ["observed", "output", "styled"], change.id);
        assert.notDeepEqual(change.expected, recorded(change.id), `${change.id} expects what golden.json already has`);
    }
});

/** Runs every scenario against start with data and compares it with expected(id). */
function checkScenarios(name, start, data, expected, options = {}) {
    test(name, options, async (t) => {
        for (const scenario of SCENARIOS) {
            const label = INTENDED.has(scenario.id) && expected === expectedNow ? " [의도적 변경]" : "";
            await t.test(`${scenario.id}: ${scenario.description}${label}`, async () => {
                assert.deepEqual(await runScenario(start, data, scenario), expected(scenario.id));
            });
        }
    });
}

// The recording tool itself: the old code, run again, must reproduce golden.json.
let beforeOop = null;
let skip = false;
try { beforeOop = loadBeforeOop(); } catch (error) { skip = `git tag before-oop not available (${error.message.split("\n")[0]})`; }
checkScenarios("before-oop 코드가 golden.json을 그대로 재현한다", beforeOop, RECORDED_DATA, recorded, { skip });

// The refactored terminal: the same scenarios (all of SCENARIOS), on the data as the site now serves it
// (the recorded data plus slugs). Each must match golden.json, or the intended change listed for it.
checkScenarios("리팩터링한 코드: 의도적 변경을 뺀 모든 시나리오가 golden.json과 같다", startTerminal, SITE_DATA, expectedNow);
