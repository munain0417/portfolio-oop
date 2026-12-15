// Puts the page-independent objects together. Used by the page (main.js) and by the tests,
// so both run the same set of commands.
import { CommandRegistry } from "./command-registry.js";
import { COMMANDS, FILES } from "./commands.js";
import { Completer } from "./completer.js";
import { Shell } from "./shell.js";

/** data: terminal-data.json, text: TextCleaner, ui: { close(), vista }, commands: to run a different set */
export function createShell({ data, text, ui, commands = COMMANDS }) {
    const registry = new CommandRegistry();
    commands.forEach((command) => registry.register(command));
    const completer = new Completer(registry, FILES.keys());
    return new Shell({ registry, completer, data, text, ui });
}
