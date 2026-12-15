// An Output for tests: keeps the lines in memory instead of drawing them.
import { COMMAND_LINE_CLASS, LINE_CLASS, LINK_CLASS, STYLES, toPart } from "../../assets/js/terminal/output.js";

export class MemoryOutput {
    #lines = [];

    line(...parts) {
        this.#lines.push({ command: false, parts: parts.map(toPart) });
    }
    command(prompt, text) {
        this.#lines.push({ command: true, parts: [toPart({ text: prompt, style: "prompt" }), toPart(" " + text)] });
    }
    clear() {
        this.#lines = [];
    }

    /** Screen lines as text. */
    text() {
        return this.#lines.map((line) => line.parts.map((p) => p.text).join(""));
    }
    /** Screen lines in the same form as golden.json's "styled", so the two can be compared directly. */
    styled() {
        return this.#lines.map((line) => ({
            className: line.command ? `${LINE_CLASS} ${COMMAND_LINE_CLASS}` : LINE_CLASS,
            parts: line.parts.map((p) => p.href !== undefined ? [LINK_CLASS, p.text, p.href]
                : p.style !== undefined ? [STYLES[p.style], p.text]
                : ["", p.text]),
        }));
    }
}
