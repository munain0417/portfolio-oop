// What the site's data looks like on the terminal screen.
// Each view prints into context.output from context.data (terminal-data.json) and context.text (a TextCleaner).
// A command and a file that show the same thing call the same view (`about` and `cat about.txt`),
// so they cannot drift apart. The output matches the terminal before the refactoring line for line.
import { cmd, link, muted, strong } from "./output.js";

export function whoami({ output, data, text }) {
    output.line(strong(data.name ?? ""));
    (data.positions || []).forEach((position) => output.line(text.oneLine(position)));
}

export function about({ output, data, text }) {
    text.plain(data.about).split(/\n\s*\n/).forEach((paragraph, i) => {
        paragraph = paragraph.replace(/\s+/g, " ").trim();
        if (!paragraph) return;
        if (i > 0) output.line("");
        output.line(paragraph);
    });
    if (data.interests && data.interests.length) {
        output.line("");
        output.line(strong("Research interests"));
        data.interests.forEach((interest) => output.line("  - " + text.oneLine(interest)));
    }
}

/** One project: title line, then its details indented. */
export function project({ output, text }, p) {
    const title = [cmd(text.oneLine(p.title))];
    if (p.private) title.push(muted("  [private repo]"));
    if (p.status) title.push(muted("  (" + text.oneLine(p.status) + ")"));
    output.line(...title);
    if (p.role) output.line(muted("  " + text.oneLine(p.role)));
    if (p.question) output.line("  " + text.oneLine(p.question));
    output.line("  " + text.oneLine(p.summary));
    (p.highlights || []).forEach((highlight) => output.line("  - " + text.oneLine(highlight)));
    if (p.tags && p.tags.length) output.line(muted("  tags: " + p.tags.join(", ")));
    if (p.repo) output.line("  ", link(p.repo));
}

/** Every project, under a heading for each group (the data is already newest first). */
export function projects(context) {
    let group = null;
    (context.data.projects || []).forEach((p, i) => {
        if (p.group !== group) {
            if (i > 0) context.output.line("");
            group = p.group;
            context.output.line(strong("# " + (group || "Projects")));
        }
        project(context, p);
    });
}

export function skills({ output, data, text }) {
    output.line((data.skills || []).map((skill) => text.oneLine(skill)).join("  ·  "));
}

export function courses({ output, data, text }) {
    (data.courses || []).forEach((course) => {
        output.line("  - " + text.oneLine(course.name) + (course.note ? " (" + text.oneLine(course.note) + ")" : ""));
    });
}

export function contact({ output, data }) {
    const c = data.contact || {};
    if (c.email) {
        const email = decodeURIComponent(c.email);
        output.line("email      ", link("mailto:" + email, email), c.email_note ? muted("  (" + c.email_note + ")") : "");
    }
    if (c.github) output.line("github     ", link(c.github));
    if (c.instagram) output.line("instagram  ", link(c.instagram));
}

/** The token IDs of the sentence on the home page (the "About Me" hover effect). */
export function tokens({ output, data }) {
    const t = data.tokens;
    if (!t) return;
    output.line(muted("$ tokenize --model " + t.tokenizer + " \"" + t.sentence + "\""));
    t.items.forEach(([token, id]) => output.line(cmd(("     " + id).slice(-6)), "  " + JSON.stringify(token)));
    output.line(muted(t.items.length + " tokens. (Hover the first line of \"About Me\" to see the same IDs.)"));
}
