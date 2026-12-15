// The terminal's commands, in the order help lists them. Each is a plain object with the shape that
// CommandRegistry checks: { name, description, hidden, argument, execute(args, context) }.
// Adding a command means adding one object here; nothing else has to change.
//
// context (built by Shell for each command line):
//   output    where to print (see output.js)
//   data      terminal-data.json
//   text      TextCleaner for the data's strings
//   registry  the CommandRegistry (help lists it)
//   ui        what the page offers: close() and vista (window.siteVista or undefined)
//   shell     the Shell running the command (step B: the current folder)
import * as views from "./views.js";
import { cmd, dir, muted, ok, strong } from "./output.js";

// The files ls, cat and cd know about: name → what reading it shows. A name ending in "/" is a folder.
// (These are still the old fixed names; step B replaces them with a real file tree.)
export const FILES = new Map([
    ["about.txt", views.about],
    ["projects/", views.projects],
    ["skills.txt", views.skills],
    ["courses.txt", views.courses],
    ["contact.txt", views.contact],
]);
const isFolder = (name) => name.endsWith("/");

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
    { name: "clear", description: "clear the screen", execute: (args, { output }) => output.clear() },
    { name: "exit", description: "close the terminal", execute: (args, { ui }) => ui.close() },

    // ----- hidden -----
    {
        name: "ls",
        hidden: true,
        execute(args, { output }) {
            output.line(...[...FILES.keys()].map((name) => isFolder(name) ? dir(name + "   ") : name + "   "));
        },
    },
    {
        name: "cat",
        hidden: true,
        argument: "path",
        execute(args, context) {
            const { output } = context;
            if (!args.length) { output.line("cat: missing file operand"); return; }
            args.forEach((name) => {
                if (!FILES.has(name)) output.line("cat: " + name + ": No such file or directory");
                else if (isFolder(name)) output.line("cat: " + name + ": Is a directory");
                else FILES.get(name)(context);
            });
        },
    },
    {
        name: "cd",
        hidden: true,
        argument: "path",
        execute(args, context) {
            if (args[0] === "projects" || args[0] === "projects/") views.projects(context);
            else context.output.line(muted("There is only ~ here. It's a small house."));
        },
    },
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
