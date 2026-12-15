// The terminal's commands, in the order help lists them. Each is a plain object with the shape that
// CommandRegistry checks: { name, description, hidden, argument, execute(args, context) }.
// Adding a command means adding one object here; nothing else has to change.
//
// context (built by Shell for each command line):
//   output    where to print (see output.js)
//   data      terminal-data.json
//   text      TextCleaner for the data's strings
//   registry  the CommandRegistry (help lists it); locked, so nothing can be registered from a command
//   ui        what the page offers: close() and vista (window.siteVista or undefined)
//   shell     the Shell running the command: its current folder (shell.directory), changeDirectory, location()
//   fs        the FileSystem (file-system.js), locked; paths are read from shell.directory
import * as views from "./views.js";
import { cmd, dir, muted, ok, strong } from "./output.js";

export const IS_A_DIRECTORY = "Is a directory";

/** One line listing a folder, as ls has always printed it: each name followed by three spaces, folders with "/". */
function listing(folder) {
    return folder.list().map((entry) => entry.isDirectory() ? dir(entry.name + "/   ") : entry.name + "   ");
}

export const COMMANDS = [
    {
        name: "help",
        description: "list available commands",
        execute(args, { output, registry }) {
            output.line(strong("Available commands"));
            registry.visible().forEach((c) => output.line(cmd((c.name + "          ").slice(0, 10)), muted(c.description)));
            output.line("");
            output.line(muted("Tip: Tab completes, ↑/↓ browse history. Some commands are not listed."));
        },
    },
    { name: "whoami", description: "who is this?", execute: (args, context) => views.whoami(context) },
    { name: "about", description: "a short bio", execute: (args, context) => views.about(context) },
    { name: "projects", description: "research and projects", execute: (args, context) => views.projects(context) },
    { name: "skills", description: "tools I use", execute: (args, context) => views.skills(context) },
    { name: "courses", description: "selected coursework", execute: (args, context) => views.courses(context) },
    { name: "contact", description: "how to reach me", execute: (args, context) => views.contact(context) },

    // ----- files (file-system.js) -----
    {
        name: "ls",
        description: "list a folder",
        argument: "path",
        execute(args, { output, fs, shell }) {
            if (!args.length) {
                if (shell.directory.list().length) output.line(...listing(shell.directory));
                return;
            }
            // As in a real shell: errors first, then the files named, then the folders' lists, so a file name
            // never sits under a folder's list as if it were in it. With several paths each folder's list gets
            // a heading, and a blank line separates it from what was listed before (error lines don't count).
            // Within each group the paths keep the order they were typed in (a real shell would sort them).
            const files = [];
            const folders = [];
            args.forEach((path) => {
                const { entry, error } = fs.resolve(path, shell.directory);
                if (error) output.line(`ls: cannot access '${path}': ${error}`);
                else if (entry.isDirectory()) folders.push({ path, folder: entry });
                else files.push(path);
            });
            files.forEach((path) => output.line(path));
            let listed = files.length > 0;
            folders.forEach(({ path, folder }) => {
                if (args.length > 1) {
                    if (listed) output.line("");
                    output.line(path + ":");
                }
                if (folder.list().length) output.line(...listing(folder));
                listed = true;
            });
        },
    },
    {
        name: "cd",
        description: "go to a folder (home if none)",
        argument: "directory",
        execute(args, { output, shell }) {
            if (args.length > 1) { output.line("cd: too many arguments"); return; }
            const path = args[0] ?? "~";
            const { error } = shell.changeDirectory(path);
            if (error) output.line(`cd: ${path}: ${error}`);
        },
    },
    { name: "pwd", description: "show the current folder", execute: (args, { output, shell }) => output.line(shell.location()) },
    {
        name: "cat",
        description: "show a file",
        argument: "path",
        execute(args, context) {
            const { output, fs, shell } = context;
            if (!args.length) { output.line("cat: missing file operand"); return; }
            args.forEach((path) => {
                const { entry, error } = fs.resolve(path, shell.directory);
                if (error) output.line(`cat: ${path}: ${error}`);
                else if (entry.isDirectory()) output.line(`cat: ${path}: ${IS_A_DIRECTORY}`);
                else entry.write(context);
            });
        },
    },

    { name: "clear", description: "clear the screen", execute: (args, { output }) => output.clear() },
    { name: "exit", description: "close the terminal", execute: (args, { ui }) => ui.close() },

    // ----- hidden -----
    { name: "tokens", hidden: true, execute: (args, context) => views.tokens(context) },
    {
        name: "vista",
        hidden: true,
        execute(args, { output, ui }) {
            const vista = ui.vista;
            if (!vista) { output.line("vista: not available"); return; }
            const arg = (args[0] || "").toLowerCase();
            const on = arg === "on" ? vista.set(true) : arg === "off" ? vista.set(false) : vista.toggle();
            output.line(on ? "Aero glass: enabled. Welcome back to 2007." : "Aero glass: disabled. Back to the present.");
        },
    },
    { name: "echo", hidden: true, execute: (args, { output }) => output.line(args.join(" ")) },
    {
        name: "sudo",
        hidden: true,
        execute(args, context) {
            const { output } = context;
            const request = args.join(" ");
            if (request === "hire-me" || request === "hire me") {
                output.line("[sudo] password for guest: ********");
                output.line(ok("Permission granted."));
                output.line("Candidate is curious, careful, and happy to read the source.");
                output.line("Opening a contact channel...");
                output.line("");
                views.contact(context);
            } else {
                output.line("guest is not in the sudoers file. This incident will be reported.");
                output.line(muted("(Maybe try `sudo hire-me`.)"));
            }
        },
    },
];
