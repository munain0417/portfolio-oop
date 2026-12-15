// The terminal's file tree: folders (Directory) and files (File), and the rules for reading a path.
//
// Why Entry is a base class (and commands have none): a folder and a file really share an implementation
// here, not only a shape. Both have a name that follows the same rules, a parent that only a folder can
// give them, and a path() worked out from that parent. Entry holds that code once. What differs is what
// they hold: a Directory holds other entries, a File holds what reading it shows.
//
// Rules these objects keep:
//   - a name is a non-empty string without "/" or spaces, and is not "." or ".." (checked when the entry
//     is made, so an entry with a bad name cannot exist). Spaces are refused because the shell splits
//     command lines on them, so such a file could never be typed
//   - an entry gets its parent only through Directory.add, once; it cannot be moved or re-added
//   - Directory.add refuses a name already taken in that folder, an entry that already has a parent,
//     and the folder itself or one of its ancestors (the tree never loops). When it refuses, nothing changes
//   - names are case-sensitive; only added entries are found ("constructor" is not a file)
//   - list() returns a copy: changing it does not change the folder
//   - once FileSystem.lock() has run, no folder in the tree accepts anything new: the tree the terminal
//     shows is built once from the site data, and commands only read it
//   - FileSystem.resolve and FileSystem.complete never change the tree; see their comments for the path rules

export const HOME_NAME = "~";
export const NO_SUCH_FILE = "No such file or directory";
export const NOT_A_DIRECTORY = "Not a directory";

const SEPARATOR = "/";

function checkName(name) {
    if (typeof name !== "string" || name === "") throw new TypeError("a file or folder name must be a non-empty string");
    if (name.includes(SEPARATOR)) throw new TypeError(`a name cannot contain "/": ${JSON.stringify(name)}`);
    if (/\s/.test(name)) throw new TypeError(`a name cannot contain spaces: ${JSON.stringify(name)}`);
    if (name === "." || name === "..") throw new TypeError(`"${name}" is reserved for paths`);
}

// Set once by the static blocks below. It is the only way to give an entry its parent, and only code in
// this module can call it: so Directory.add is the one place that links an entry into the tree.
let setParent;
let lockFolder;

export class Entry {
    #name;
    #parent = null;

    static {
        setParent = (entry, parent) => { entry.#parent = parent; };
    }

    constructor(name) {
        if (new.target === Entry) throw new TypeError("Entry is only a base; make a Directory or a File");
        checkName(name);
        this.#name = name;
    }

    get name() { return this.#name; }
    /** The folder this entry is in, or null for the root (or an entry not added anywhere yet). */
    get parent() { return this.#parent; }

    /** Where this entry is, as the prompt shows it: "~", "~/projects", "~/projects/ml-lab.md". */
    path() {
        return this.#parent ? this.#parent.path() + SEPARATOR + this.#name : this.#name;
    }

    isDirectory() { throw new Error(`${this.constructor.name} must say whether it is a directory`); }
}

export class Directory extends Entry {
    #children = new Map();
    #locked = false;

    static {
        lockFolder = (folder) => { folder.#locked = true; };
    }

    isDirectory() { return true; }

    /** Whether this folder refuses new entries (see FileSystem.lock). */
    get locked() { return this.#locked; }

    /** The entry with exactly this name in this folder, or null. */
    get(name) {
        return this.#children.get(name) ?? null;
    }

    /** The entries in this folder, in the order they were added. A copy. */
    list() {
        return [...this.#children.values()];
    }

    /** Puts entry into this folder and returns it. Throws, changing nothing, if a rule above is broken. */
    add(entry) {
        if (this.#locked) throw new Error(`${this.path()} is read-only`);
        if (!(entry instanceof Entry)) throw new TypeError("only a Directory or a File can be added to a folder");
        if (entry.parent) throw new Error(`${entry.name} is already in ${entry.parent.path()}`);
        for (let folder = this; folder; folder = folder.parent) {
            if (folder === entry) throw new Error(`cannot put ${entry.name} inside itself`);
        }
        if (this.#children.has(entry.name)) throw new Error(`${this.path()} already has ${entry.name}`);
        this.#children.set(entry.name, entry);
        setParent(entry, this);
        return entry;
    }
}

export class File extends Entry {
    #content;

    /** content(context): prints what reading the file shows, through context.output (like the views in views.js). */
    constructor(name, content) {
        super(name);
        if (typeof content !== "function") throw new TypeError(`file ${name} needs a content function`);
        this.#content = content;
    }

    isDirectory() { return false; }

    /** Prints the file. context is what a command gets: { output, data, text, ... }. */
    write(context) {
        this.#content(context);
    }
}

export class FileSystem {
    #root = new Directory(HOME_NAME);

    /** The top folder, which is also home ("~"). */
    get root() { return this.#root; }

    /** Makes every folder in the tree refuse new entries, for good. Returns this. */
    lock() {
        const lockAll = (folder) => {
            lockFolder(folder);
            folder.list().filter((entry) => entry.isDirectory()).forEach(lockAll);
        };
        lockAll(this.#root);
        return this;
    }

    get locked() { return this.#root.locked; }

    /**
     * Finds the entry a path names, starting from the folder `from` (the root by default).
     * Returns { entry } or { error } where error is NO_SUCH_FILE or NOT_A_DIRECTORY. Never changes the tree.
     *
     *   "~", "/", "~/x", "/x"   start from the root; anything else starts from `from`
     *   "." and ".."             this folder and its parent; the parent of the root is the root
     *   empty pieces             ignored ("projects//", a trailing "/"; "" itself is `from`)
     *   a file in the middle     ("about.txt/x"), or a file followed by "/"  → NOT_A_DIRECTORY
     *   a name that is not there                                           → NO_SUCH_FILE
     *   names are case-sensitive; "~" only means home at the very start ("projects/~" is a name)
     */
    resolve(path, from = this.#root) {
        if (typeof path !== "string") throw new TypeError("a path must be a string");
        this.#checkInTree(from);

        let pieces = path.split(SEPARATOR);
        let current = from;
        if (pieces[0] === HOME_NAME || (pieces[0] === "" && pieces.length > 1)) {   // "~", "~/...", "/..."
            current = this.#root;
            pieces = pieces.slice(1);
        }
        for (const piece of pieces) {
            if (piece === "") continue;
            if (!current.isDirectory()) return { error: NOT_A_DIRECTORY };
            if (piece === ".") continue;
            if (piece === "..") { current = current.parent ?? current; continue; }
            current = current.get(piece);
            if (!current) return { error: NO_SUCH_FILE };
        }
        if (path.endsWith(SEPARATOR) && !current.isDirectory()) return { error: NOT_A_DIRECTORY };
        return { entry: current };
    }

    /**
     * The ways `partial` can be finished: the paths of the entries whose name starts with what follows the last
     * "/", in the folder that the part up to that "/" names (read like resolve; nothing if that is not a folder).
     * Folders end with "/". Only the last piece is completed; what was typed before it is kept as typed.
     *   complete("projects/m")  → ["projects/ml-lab.md"]      complete("~/pro") → ["~/projects/"]
     *   complete("", from)      → every entry of `from`, in order
     * directoriesOnly: offer folders only (for cd). Names are case-sensitive. Never changes the tree.
     */
    complete(partial, from = this.#root, { directoriesOnly = false } = {}) {
        if (typeof partial !== "string") throw new TypeError("a path must be a string");
        this.#checkInTree(from);
        const cut = partial.lastIndexOf(SEPARATOR) + 1;
        const typedFolder = partial.slice(0, cut);
        const start = partial.slice(cut);
        // typedFolder is "" (the folder `from`) or ends with "/", so resolve gives a folder or an error, never a file
        const { entry: folder, error } = this.resolve(typedFolder, from);
        if (error) return [];
        return folder.list()
            .filter((entry) => entry.name.startsWith(start) && (!directoriesOnly || entry.isDirectory()))
            .map((entry) => typedFolder + entry.name + (entry.isDirectory() ? SEPARATOR : ""));
    }

    /** A path is read from a folder of this tree; anything else is a mistake in the calling code. */
    #checkInTree(from) {
        if (!(from instanceof Directory)) throw new TypeError("a path is read from a folder");
        let top = from;
        while (top.parent) top = top.parent;
        if (top !== this.#root) throw new Error(`${from.path()} is not in this file system`);
    }
}
