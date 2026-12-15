// Every command the terminal knows, by name.
//
// A command is a plain object of this shape (there is no Command base class: commands share a shape,
// not code, so the shape is checked here when a command is registered):
//   name         lowercase word: letters, digits, "-" (e.g. "help", "whoami")
//   description  shown by help; required unless hidden
//   hidden       optional; hidden commands work but are not listed by help or completed by Tab
//   argument     optional; what Tab completes after the name: "path" (any file or folder) or "directory"
//   execute(args, context)
//
// Rules this object keeps:
//   - a command that breaks the shape, or whose name is already taken, is refused with an error,
//     and the registry stays exactly as it was
//   - lookup ignores case ("HELP" finds help), like the terminal always has
//   - only registered commands are found: "constructor" or "toString" are not commands
//   - commands keep the order they were registered in (help and Tab list them in that order)
//   - once lock() has run, nothing more can be registered: the set of commands is fixed when the terminal
//     is put together (createShell), and commands, which get the registry to list it, only read it

const NAME = /^[a-z][a-z0-9-]*$/;
export const ARGUMENT_KINDS = Object.freeze(["path", "directory"]);

export class CommandRegistry {
    #commands = new Map();
    #locked = false;

    /** Adds a command; throws (and changes nothing) if the registry is locked, the command is malformed or its name is taken. Returns this. */
    register(command) {
        if (this.#locked) throw new Error(`the command list is locked; cannot register ${command?.name}`);
        CommandRegistry.#check(command);
        if (this.#commands.has(command.name)) throw new Error(`command already registered: ${command.name}`);
        this.#commands.set(command.name, command);
        return this;
    }

    /** The command with this name, case ignored, or null. */
    find(name) {
        return this.#commands.get(String(name).toLowerCase()) ?? null;
    }

    /** Commands that are not hidden, in registration order. */
    visible() {
        return [...this.#commands.values()].filter((c) => !c.hidden);
    }

    /** Names of visible commands that start with prefix (case matters, as Tab always did), in order. */
    complete(prefix) {
        return this.visible().map((c) => c.name).filter((name) => name.startsWith(prefix));
    }

    get size() { return this.#commands.size; }

    /** Makes the registry refuse any further register, for good. Returns this. */
    lock() {
        this.#locked = true;
        return this;
    }

    get locked() { return this.#locked; }

    static #check(command) {
        if (command === null || typeof command !== "object") throw new TypeError("a command must be an object");
        const { name, description, hidden, argument, execute } = command;
        if (typeof name !== "string" || !NAME.test(name)) {
            throw new TypeError(`invalid command name: ${JSON.stringify(name)} (lowercase letters, digits and "-")`);
        }
        if (typeof execute !== "function") throw new TypeError(`command ${name} has no execute function`);
        if (hidden !== undefined && typeof hidden !== "boolean") throw new TypeError(`command ${name}: hidden must be true or false`);
        if (!hidden && (typeof description !== "string" || !description.trim())) {
            throw new TypeError(`command ${name} is listed by help, so it needs a description`);
        }
        if (argument !== undefined && !ARGUMENT_KINDS.includes(argument)) {
            throw new TypeError(`command ${name}: argument must be one of ${ARGUMENT_KINDS.join(", ")}`);
        }
    }
}
