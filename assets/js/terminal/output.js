// The format of what the terminal prints, shared by every Output.
//
// An Output is anything with these methods (no base class: the browser one and the test one share no code):
//   line(...parts)        print one screen line made of parts
//   command(prompt, text) print the line that echoes a command the user entered
//   clear()               empty the screen
//
// A part is one of
//   "text"                          plain text
//   { text, style }                 styled text; style is a key of STYLES
//   { text, href }                  a link
// Commands only build parts; they never touch the DOM. That is what lets the same command run in the
// browser (DomOutput) and in the tests (MemoryOutput).

/** style name → CSS class in assets/css/terminal.css */
export const STYLES = Object.freeze({
    strong: "term-strong",
    muted: "term-muted",
    cmd: "term-cmd",
    dir: "term-dir",
    ok: "term-ok",
    prompt: "term-prompt",
});
export const LINK_CLASS = "term-link";
export const LINE_CLASS = "term-line";
export const COMMAND_LINE_CLASS = "term-echo";

/**
 * Checks a part and returns it as a fresh object { text } / { text, style } / { text, href }.
 * Throws on anything else, so a typo such as { style: "bold" } fails in the tests instead of printing unstyled.
 */
export function toPart(part) {
    if (typeof part === "string") return { text: part };
    if (part === null || typeof part !== "object" || typeof part.text !== "string") {
        throw new TypeError("an output part must be a string or an object with a string text");
    }
    if ("href" in part) {
        if ("style" in part) throw new TypeError("a link part cannot also have a style");
        if (typeof part.href !== "string" || !part.href) throw new TypeError("a link part needs an href");
        return { text: part.text, href: part.href };
    }
    if ("style" in part) {
        if (!Object.hasOwn(STYLES, part.style)) throw new TypeError(`unknown output style: ${part.style}`);
        return { text: part.text, style: part.style };
    }
    return { text: part.text };
}

// Small constructors so commands read like what they print.
export const strong = (text) => ({ text, style: "strong" });
export const muted = (text) => ({ text, style: "muted" });
export const cmd = (text) => ({ text, style: "cmd" });
export const dir = (text) => ({ text, style: "dir" });
export const ok = (text) => ({ text, style: "ok" });
/** A link; the text defaults to the address itself. */
export const link = (href, text) => ({ text: text || href, href });
