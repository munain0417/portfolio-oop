// Puts the page-independent objects together. Used by the page (main.js) and by the tests,
// so both run the same set of commands on the same kind of file tree.
import { CommandRegistry } from "./command-registry.js";
import { COMMANDS } from "./commands.js";
import { Completer } from "./completer.js";
import { buildFileTree } from "./file-tree.js";
import { Shell } from "./shell.js";

/**
 * data: terminal-data.json, text: TextCleaner, ui: { close(), vista }, commands: to run a different set,
 * log: where problems go ({ warn(), error() }, the browser console by default).
 * The file tree is built here from the same data the commands get (see file-tree.js).
 * Both the command list and the file tree are locked once built: commands only read them.
 */
export function createShell({ data, text, ui, commands = COMMANDS, log = console }) {
    const registry = new CommandRegistry();
    commands.forEach((command) => registry.register(command));
    registry.lock();
    const fs = buildFileTree(data, { warn: (message) => log.warn(message) });
    const completer = new Completer(registry, fs);
    return new Shell({ registry, completer, data, text, ui, fs, log });
}
