// The terminal session without the page: it reads a command line, finds the command, and runs it.
// It is the object Terminal (the page part) asks for everything that is about text, so all of it can be
// tested without a browser.
//
// Rules:
//   - every entered line is first echoed after the prompt, exactly as typed
//   - the first word is the command (case ignored), the rest are its arguments; runs of spaces separate words
//   - a blank line runs nothing; an unknown command prints "command not found" and runs nothing
//   - commands get a context to work with and print only through the given output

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

    /** data: terminal-data.json, text: TextCleaner, ui: { close(), vista } */
    constructor({ registry, completer, data, text, ui }) {
        this.#registry = registry;
        this.#completer = completer;
        this.#services = { data, text, ui, registry };
    }

    /** Where the user is, as shown in the prompt. (Always home until the file system arrives in step B.) */
    location() { return HOME; }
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
        command.execute(words.slice(1), { ...this.#services, output, shell: this });
    }

    /**
     * Tab on the typed value: returns the new input value. When there are several candidates,
     * prints the typed line and the candidates into output and returns the value unchanged.
     */
    complete(value, output) {
        const result = this.#completer.complete(value);
        if (result === null) return value;
        if (result.candidates) {
            output.line({ text: this.prompt(), style: "prompt" }, " " + value);
            output.line(muted(result.candidates.join("   ")));
            return value;
        }
        return result.value;
    }
}
