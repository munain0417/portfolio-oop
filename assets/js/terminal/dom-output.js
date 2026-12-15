// The Output the page uses: draws each line as a <div class="term-line"> in the terminal's screen element.
// It turns output parts (see output.js) into the same elements and classes the terminal has always used,
// so assets/css/terminal.css applies unchanged.
import { COMMAND_LINE_CLASS, LINE_CLASS, LINK_CLASS, STYLES, toPart } from "./output.js";

export class DomOutput {
    #document;
    #screen;

    /** screen: the element that holds the lines (.term-out) */
    constructor(document, screen) {
        this.#document = document;
        this.#screen = screen;
    }

    line(...parts) {
        return this.#append(parts.map(toPart));
    }

    command(prompt, text) {
        const line = this.#append([toPart({ text: prompt, style: "prompt" }), toPart(" " + text)]);
        line.classList.add(COMMAND_LINE_CLASS);
        return line;
    }

    clear() {
        this.#screen.textContent = "";
    }

    /** Keeps the newest line in view. (Page only; the test output has nothing to scroll.) */
    scrollToEnd() {
        this.#screen.scrollTop = this.#screen.scrollHeight;
    }

    // Parts are checked before anything is added, so a bad part leaves the screen unchanged.
    #append(parts) {
        const line = this.#document.createElement("div");
        line.className = LINE_CLASS;
        parts.forEach((part) => line.appendChild(this.#node(part)));
        this.#screen.appendChild(line);
        return line;
    }

    #node(part) {
        if (part.href !== undefined) {
            const a = this.#document.createElement("a");
            a.className = LINK_CLASS;
            a.textContent = part.text;
            a.href = part.href;
            if (!/^mailto:/.test(part.href)) {
                a.target = "_blank";
                a.rel = "noopener";
            }
            return a;
        }
        if (part.style !== undefined) {
            const span = this.#document.createElement("span");
            span.className = STYLES[part.style];
            span.textContent = part.text;
            return span;
        }
        return this.#document.createTextNode(part.text);
    }
}
