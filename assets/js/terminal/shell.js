// The terminal session without the page: it reads a command line, finds the command, and runs it.
// It is the object Terminal (the page part) asks for everything that is about text, so all of it can be
// tested without a browser.
//
// Rules:
//   - every entered line is first echoed after the prompt, exactly as typed
//   - the first word is the command (case ignored), the rest are its arguments; runs of spaces separate words
//   - a blank line runs nothing; an unknown command prints "command not found" and runs nothing
//   - commands get a context to work with and print only through the given output
//   - a command that throws does not stop the terminal: Shell prints one line about it and reports the error
//   - the current folder is always a folder of the file tree. Only changeDirectory changes it, and only
//     after the whole path has been read: a refused change leaves it where it was

import { NOT_A_DIRECTORY } from "./file-system.js";
import { cmd, muted, strong } from "./output.js";

const USER_AT_HOST = "guest@munain0417";
export const HOME = "~";

/** The prompt and the window title for a location; also used by Terminal before any Shell exists. */
export const promptFor = (location) => `${USER_AT_HOST}:${location}$`;
export const titleFor = (location) => `${USER_AT_HOST}: ${location}`;

export class Shell {
    #registry;
    #completer;
    #services;
    #fs;
    #directory;
    #log;

    /**
     * data: terminal-data.json, text: TextCleaner, ui: { close(), vista }, fs: the FileSystem (built from data),
     * log: where errors in commands are reported ({ error() }, the browser console by default)
     */
    constructor({ registry, completer, data, text, ui, fs, log = console }) {
        this.#registry = registry;
        this.#completer = completer;
        this.#fs = fs;
        this.#directory = fs.root;
        this.#log = log;
        this.#services = { data, text, ui, registry, fs };
    }

    /** The current folder (a Directory of the file tree). */
    get directory() { return this.#directory; }

    /**
     * Makes the folder `path` names (read from the current folder) the current folder.
     * Returns { entry } on success, or { error } and stays where it was.
     */
    changeDirectory(path) {
        const result = this.#fs.resolve(path, this.#directory);
        if (result.error) return result;
        if (!result.entry.isDirectory()) return { error: NOT_A_DIRECTORY };
        this.#directory = result.entry;
        return result;
    }

    /** Where the user is, as shown in the prompt and by pwd: "~", "~/projects". */
    location() { return this.#directory.path(); }
    prompt() { return promptFor(this.location()); }
    title() { return titleFor(this.location()); }

    /** The first lines shown once the terminal is ready. */
    greet(output) {
        output.line(strong("Welcome, guest."), " You found the terminal.");
        output.line("Type ", cmd("help"), " to see what you can do here. ", muted("(Esc to close)"));
        output.line("");
    }

    /** Runs one line the user entered, printing into output. */
    execute(line, output) {
        output.command(this.prompt(), line);
        const words = line.trim().split(/\s+/).filter(Boolean);
        if (!words.length) return;
        const command = this.#registry.find(words[0]);
        if (!command) {
            output.line("command not found: " + words[0] + ". Type ", cmd("help"), ".");
            return;
        }
        try {
            command.execute(words.slice(1), { ...this.#services, output, shell: this });
        } catch (error) {
            output.line(command.name + ": something went wrong. ", muted("(details in the browser console)"));
            this.#log.error(error);
        }
    }

    /**
     * Tab on the typed value: returns the new input value. When there are several candidates,
     * prints the typed line and the candidates into output and returns the value unchanged.
     */
    complete(value, output) {
        const result = this.#completer.complete(value, this.#directory);
        if (result === null) return value;
        if (result.candidates) {
            output.line({ text: this.prompt(), style: "prompt" }, " " + value);
            output.line(muted(result.candidates.join("   ")));
            return value;
        }
        return result.value;
    }
}
