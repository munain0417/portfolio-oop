// Turns the site's data strings into plain text for the terminal.
// The strings may contain HTML entities (Jekyll keeps "&amp;", "&#10;" ...). How entities are decoded
// is given from outside: the browser lets the DOM do it (every named entity works), and the tests,
// which have no DOM, pass a small decoder.

export class TextCleaner {
    #decode;

    /** decodeEntities: (string) => string */
    constructor(decodeEntities) {
        if (typeof decodeEntities !== "function") throw new TypeError("TextCleaner needs an entity decoder function");
        this.#decode = decodeEntities;
    }

    /** Entities decoded; null and undefined become "". */
    plain(value) {
        return value == null ? "" : this.#decode(String(value));
    }

    /** Like plain(), with every run of whitespace (newlines too) made one space and the ends trimmed. */
    oneLine(value) {
        return this.plain(value).replace(/\s+/g, " ").trim();
    }
}
