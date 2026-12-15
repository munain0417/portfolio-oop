// Works out what Tab should do with what is typed. It only decides; Shell prints and Terminal updates the input.
//
// Rules (unchanged from before the refactoring):
//   - the first word completes to a visible command name (case matters)
//   - the second word completes to a name in home, but only after a command, typed exactly, that declares
//     an argument (ls, cd, cat). Step B4 replaces this with completion of whole paths
//   - nothing else is completed
//   - one candidate: it replaces the word (a command name also gets a trailing space);
//     several: they are listed and the input stays as it is; none: nothing happens

export class Completer {
    #registry;
    #fileNames;

    /** fileNames: the names Tab offers after ls/cd/cat, in order. */
    constructor(registry, fileNames) {
        this.#registry = registry;
        this.#fileNames = [...fileNames];
    }

    /**
     * Returns { value } when there is exactly one candidate, { candidates } when there are several,
     * or null when Tab should do nothing.
     */
    complete(value) {
        const words = value.split(" ");
        let candidates;
        if (words.length === 1) {
            candidates = this.#registry.complete(words[0]);
        } else if (words.length === 2 && this.#takesFile(words[0])) {
            candidates = this.#fileNames.filter((name) => name.startsWith(words[1]));
        } else {
            return null;
        }
        if (candidates.length === 0) return null;
        if (candidates.length > 1) return { candidates };
        words[words.length - 1] = candidates[0];
        return { value: words.join(" ") + (words.length === 1 ? " " : "") };
    }

    #takesFile(word) {
        const command = this.#registry.find(word);
        return command !== null && command.name === word && command.argument !== undefined;
    }
}
