// The terminal on the page: the window, its keys and focus, and loading the data.
// Everything about text (running commands, Tab, what is printed) is asked of Shell, and ↑/↓ of
// CommandHistory; this object only connects them to the page.
//
// Open: the ">_" button in the navbar, or the ` (backtick) key. Close: Esc, `exit`, ` in the terminal,
// the close button, or a click on the backdrop.
// Content comes from terminal-data.json (path in the button's data-terminal-src), which Jekyll generates
// from the site's own data. It is fetched the first time the terminal opens.
//
// Rules:
//   - open() and close() do nothing if the terminal is already open / closed
//   - while open, Tab and Shift+Tab keep focus inside the terminal; on close, focus goes back where it was
//     and never stays on the hidden input
//   - lines entered before the data arrives are kept in the history but not run ("Loading...")
//   - the screen and the history stay when the terminal is closed and opened again; the data is fetched once
//     (again only if it never arrived), and once it has arrived, a later request, ok or failed, changes nothing
//   - the prompt beside the input and the window title always show where Shell is (guest@munain0417:~/projects$);
//     they are updated after every command. Closing and opening again keeps the folder, like the screen does
import { CommandHistory } from "./history.js";
import { createShell } from "./create-shell.js";
import { DomOutput } from "./dom-output.js";
import { muted } from "./output.js";
import { HOME, promptFor, titleFor } from "./shell.js";
import { TextCleaner } from "./text.js";

/** Decodes HTML entities the way the browser does: by letting a <textarea> parse them. */
function createEntityDecoder(document) {
    const textarea = document.createElement("textarea");
    return (s) => {
        textarea.innerHTML = s;
        return textarea.value;
    };
}

export class Terminal {
    #document;
    #window;
    #fetch;
    #opener;
    #dataUrl;
    #history = new CommandHistory();
    #shell = null;        // created when the data arrives
    #isOpen = false;
    #lastFocus = null;
    #view = null;         // the terminal's elements, built on first open
    #output = null;

    constructor({ document, window, fetch, opener }) {
        this.#document = document;
        this.#window = window;
        this.#fetch = fetch;
        this.#opener = opener;
        this.#dataUrl = opener.getAttribute("data-terminal-src");
    }

    get isOpen() { return this.#isOpen; }

    /** Connects the opener button and the page-wide keys (Esc, `). */
    listen() {
        this.#opener.addEventListener("click", (e) => {
            e.preventDefault();
            this.#isOpen ? this.close() : this.open();
        });
        this.#document.addEventListener("keydown", (e) => this.#onPageKey(e));
    }

    open() {
        if (this.#isOpen) return;
        if (!this.#view) this.#build();
        const { root, input } = this.#view;
        this.#lastFocus = this.#document.activeElement;
        root.hidden = false;
        this.#document.documentElement.classList.add("term-open");
        void root.offsetWidth;   // force a reflow so the slide-in transition runs
        root.classList.add("is-open");
        this.#isOpen = true;
        this.#opener.setAttribute("aria-expanded", "true");
        if (!this.#shell) {
            this.#output.line(muted("Loading..."));
            this.#load();
        }
        input.focus();
    }

    close() {
        if (!this.#isOpen) return;
        const { root, input } = this.#view;
        root.classList.remove("is-open");
        root.hidden = true;
        this.#document.documentElement.classList.remove("term-open");
        this.#isOpen = false;
        this.#opener.setAttribute("aria-expanded", "false");
        input.blur();   // never leave focus on the hidden input
        const last = this.#lastFocus;
        if (last && last !== this.#document.body && typeof last.focus === "function") last.focus();
    }

    // ---------- data ----------

    #load() {
        this.#fetch(this.#dataUrl, { cache: "no-cache" })
            .then((response) => {
                if (!response.ok) throw new Error(response.status);
                return response.json();
            })
            .then((data) => {
                if (this.#shell) return;   // an earlier request already finished
                this.#shell = createShell({
                    data,
                    text: new TextCleaner(createEntityDecoder(this.#document)),
                    ui: this.#pageServices(),
                });
                this.#output.clear();
                this.#shell.greet(this.#output);
                this.#showLocation();
            })
            .catch(() => {
                if (this.#shell) return;   // another request already brought the data; keep its screen
                this.#output.clear();
                this.#output.line("Could not load terminal data. Please refresh and try again.");
            });
    }

    /** What commands may ask of the page. vista is read when used, since vista.js may set it later. */
    #pageServices() {
        const window = this.#window;
        return {
            close: () => this.close(),
            get vista() { return window.siteVista; },
        };
    }

    // ---------- keys ----------

    #onSubmit(e) {
        e.preventDefault();
        const { input } = this.#view;
        const line = input.value;
        input.value = "";
        this.#history.add(line);
        if (!this.#shell) {
            this.#output.line(muted("Loading..."));
            return;
        }
        this.#shell.execute(line, this.#output);
        this.#showLocation();
        this.#output.scrollToEnd();
    }

    /** Puts Shell's current folder into the prompt beside the input and the window title. */
    #showLocation() {
        const { prompt, title } = this.#view;
        prompt.textContent = this.#shell.prompt();
        title.textContent = this.#shell.title();
    }

    #onInputKey(e) {
        const { input, closeButton } = this.#view;
        if (e.key === "ArrowUp" || e.key === "ArrowDown") {
            e.preventDefault();
            const line = e.key === "ArrowUp" ? this.#history.previous() : this.#history.next();
            if (line !== null) input.value = line;
        } else if (e.key === "Tab" && !e.shiftKey) {
            e.preventDefault();          // Tab completes; focus stays in the dialog
            if (!this.#shell) return;
            const value = this.#shell.complete(input.value, this.#output);
            if (value !== input.value) input.value = value;
            this.#output.scrollToEnd();
        } else if (e.key === "Tab" && e.shiftKey) {
            e.preventDefault();
            closeButton.focus();
        } else if (e.key === "l" && e.ctrlKey) {
            e.preventDefault();
            this.#output.clear();
        }
    }

    #onPageKey(e) {
        if (this.#isOpen && e.key === "Escape") {
            e.preventDefault();
            this.close();
            return;
        }
        if (e.key !== "`" || e.ctrlKey || e.metaKey || e.altKey) return;
        const target = e.target;
        const typing = target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
        if (this.#isOpen && this.#view && target === this.#view.input) {   // backtick toggles closed too
            e.preventDefault();
            this.close();
            return;
        }
        if (typing) return;
        e.preventDefault();
        this.open();
    }

    // ---------- elements ----------

    #element(tag, className, text) {
        const element = this.#document.createElement(tag);
        if (className) element.className = className;
        if (text != null) element.textContent = text;
        return element;
    }

    #build() {
        const root = this.#element("div", "term-root");
        root.hidden = true;

        const backdrop = this.#element("div", "term-backdrop");
        backdrop.addEventListener("click", () => this.close());

        const panel = this.#element("div", "term-panel");
        panel.setAttribute("role", "dialog");
        panel.setAttribute("aria-modal", "true");
        panel.setAttribute("aria-labelledby", "term-title");

        const bar = this.#element("div", "term-bar");
        const title = this.#element("span", "term-title", titleFor(HOME));
        title.id = "term-title";
        const closeButton = this.#element("button", "term-close", "×");
        closeButton.type = "button";
        closeButton.setAttribute("aria-label", "Close terminal");
        closeButton.addEventListener("click", () => this.close());
        closeButton.addEventListener("keydown", (e) => {
            if (e.key === "Tab") { e.preventDefault(); this.#view.input.focus(); }   // keep focus inside the dialog
        });
        bar.appendChild(title);
        bar.appendChild(closeButton);

        const screen = this.#element("div", "term-out");
        screen.setAttribute("role", "log");
        screen.setAttribute("aria-live", "polite");

        const form = this.#element("form", "term-form");
        const prompt = form.appendChild(this.#element("span", "term-prompt", promptFor(HOME)));
        const input = this.#element("input", "term-input");
        input.type = "text";
        input.setAttribute("name", "command");   // a form field needs an id or a name (browser devtools warn otherwise)
        input.setAttribute("aria-label", "Terminal command");
        input.setAttribute("autocomplete", "off");
        input.setAttribute("autocapitalize", "off");
        input.setAttribute("autocorrect", "off");
        input.setAttribute("spellcheck", "false");
        input.setAttribute("enterkeyhint", "send");
        form.appendChild(input);
        form.addEventListener("submit", (e) => this.#onSubmit(e));
        input.addEventListener("keydown", (e) => this.#onInputKey(e));

        panel.addEventListener("click", (e) => {
            // clicking empty space in the terminal focuses the prompt (but don't steal link clicks / selections)
            if (e.target.closest("a, button") || String(this.#window.getSelection())) return;
            input.focus();
        });

        panel.appendChild(bar);
        panel.appendChild(screen);
        panel.appendChild(form);
        root.appendChild(backdrop);
        root.appendChild(panel);
        this.#document.body.appendChild(root);

        this.#view = { root, title, prompt, input, closeButton, screen };
        this.#output = new DomOutput(this.#document, screen);
    }
}

/**
 * Starts the terminal on a page: { document, window, fetch } are the page's (or the tests' fake ones).
 * Returns the Terminal, or null if the page has no opener button.
 */
export function startTerminal({ document, window, fetch }) {
    const opener = document.querySelector("[data-terminal-open]");
    if (!opener) return null;
    const terminal = new Terminal({ document, window, fetch, opener });
    terminal.listen();
    return terminal;
}
