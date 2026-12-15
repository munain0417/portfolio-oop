// The lines the user has entered, and where ↑/↓ browsing currently is.
//
// Rules this object keeps:
//   - a blank line (empty or spaces only) is not stored; the stored lines stay as they were
//   - at most `limit` lines (50 by default); when a new one would go over, the oldest is dropped
//   - lines are stored exactly as typed; the same line twice in a row is stored twice
//   - the cursor is always between 0 and the number of lines; "number of lines" means
//     "past the newest", where the input is empty or holds what the user is typing

export const DEFAULT_HISTORY_LIMIT = 50;

export class CommandHistory {
    #lines = [];
    #cursor = 0;
    #limit;

    constructor(limit = DEFAULT_HISTORY_LIMIT) {
        if (!Number.isInteger(limit) || limit < 1) throw new RangeError("history limit must be a positive integer");
        this.#limit = limit;
    }

    /**
     * Called for every line the user enters. Stores it unless it is blank, and moves the cursor past
     * the newest line either way (a new line ends any browsing). Returns whether the line was stored.
     */
    add(line) {
        const stored = typeof line === "string" && line.trim() !== "";
        if (stored) {
            this.#lines.push(line);
            if (this.#lines.length > this.#limit) this.#lines.shift();
        }
        this.#cursor = this.#lines.length;
        return stored;
    }

    /** ↑: the line before the cursor, or null at the oldest line (the input should stay as it is). */
    previous() {
        if (this.#cursor === 0) return null;
        this.#cursor--;
        return this.#lines[this.#cursor];
    }

    /** ↓: the line after the cursor, "" when moving past the newest, or null if already past it. */
    next() {
        if (this.#cursor === this.#lines.length) return null;
        this.#cursor++;
        return this.#cursor === this.#lines.length ? "" : this.#lines[this.#cursor];
    }

    get size() { return this.#lines.length; }
    get limit() { return this.#limit; }
    get cursor() { return this.#cursor; }
    /** A copy, oldest first; changing it does not change the history. */
    lines() { return [...this.#lines]; }
}
