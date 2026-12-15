// What a recorded scenario should give now: golden.json, unless the scenario is in the list of intended changes.
import { readFileSync } from "node:fs";
import { INTENDED_CHANGES } from "../fixtures/intended-changes.js";

const json = (path) => JSON.parse(readFileSync(new URL(`../fixtures/${path}`, import.meta.url), "utf8"));

/** The data the old terminal was recorded with (no slugs). */
export const RECORDED_DATA = json("before-oop/terminal-data.json");
/** The same data as the site serves it from step B2 on: each project also has its slug. */
export const SITE_DATA = json("site-data.json");
/** id → the recorded scenario: { id, group, description, output, styled, observed } */
export const GOLDEN = new Map(json("before-oop/golden.json").scenarios.map((s) => [s.id, s]));
/** id → { id, step, why, expected } */
export const INTENDED = new Map(INTENDED_CHANGES.map((change) => [change.id, change]));

/** { output, styled, observed } the refactored terminal should give for this scenario. */
export function expectedNow(id) {
    if (INTENDED.has(id)) return INTENDED.get(id).expected;
    const { output, styled, observed } = GOLDEN.get(id);
    return { output, styled, observed };
}
