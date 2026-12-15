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
 */
export function createShell({ data, text, ui, commands = COMMANDS, log = console }) {
    const registry = new CommandRegistry();
    commands.forEach((command) => registry.register(command));
    const fs = buildFileTree(data, { warn: (message) => log.warn(message) });
    // Until path completion arrives (step B4), Tab offers the names in home, as it always did.
    const homeNames = fs.root.list().map((entry) => entry.name + (entry.isDirectory() ? "/" : ""));
    const completer = new Completer(registry, homeNames);
    return new Shell({ registry, completer, data, text, ui, fs, log });
}
