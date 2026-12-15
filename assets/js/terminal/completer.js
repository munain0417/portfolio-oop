// Works out what Tab should do with what is typed. It only decides; Shell prints and Terminal updates the input.
//
// Rules:
//   - the first word completes to a visible command name (case matters)
//   - after that, only the last word is completed, and only after a command, typed exactly, that says what
//     its argument is: a path (ls, cat: files and folders) or a directory (cd: folders only).
//     The path is read from the current folder and may go into folders: "projects/m" → "projects/ml-lab.md"
//   - one candidate: it replaces the word. A command name gets a trailing space, a folder ends with "/",
//     a file gets nothing after it (as Tab always did)
//   - several candidates: they are listed by name only (as ls shows them) and the input stays as it is;
//     none: nothing happens. Tab does not fill in a common start of several candidates (it never did)

export class Completer {
    #registry;
    #fs;

    /** fs: the FileSystem the paths are read in. */
    constructor(registry, fs) {
        this.#registry = registry;
        this.#fs = fs;
    }

    /**
     * value: the input; directory: the current folder.
     * Returns { value } when there is exactly one candidate, { candidates } (names to list) when there are
     * several, or null when Tab should do nothing.
     */
    complete(value, directory) {
        const words = value.split(" ");
        const last = words.length - 1;
        if (last === 0) return this.#finish(words, this.#registry.complete(words[0]), (name) => name, " ");

        const kind = this.#argumentOf(words[0]);
        if (!kind) return null;
        const paths = this.#fs.complete(words[last], directory, { directoriesOnly: kind === "directory" });
        const nameIn = (path) => path.slice(words[last].lastIndexOf("/") + 1);   // "projects/ml-lab.md" → "ml-lab.md"
        return this.#finish(words, paths, nameIn, "");
    }

    #finish(words, candidates, label, after) {
        if (candidates.length === 0) return null;
        if (candidates.length > 1) return { candidates: candidates.map(label) };
        const done = [...words];
        done[done.length - 1] = candidates[0];
        return { value: done.join(" ") + after };
    }

    /** The argument kind of the command named exactly `word`, or undefined. */
    #argumentOf(word) {
        const command = this.#registry.find(word);
        return command !== null && command.name === word ? command.argument : undefined;
    }
}
