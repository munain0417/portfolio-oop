// Terminal easter egg.
// Open: the ">_" button in the navbar, or the ` (backtick) key. Close: Esc, `exit`, or the close button.
// Content comes from /assets/terminal-data.json, which Jekyll generates from the site's own data.
(function () {
    "use strict";

    var opener = document.querySelector("[data-terminal-open]");
    if (!opener) return;

    var DATA_URL = opener.getAttribute("data-terminal-src");
    var PROMPT = "guest@munain0417:~$";
    var data = null;
    var root, panel, out, input, closeBtn;
    var history = [];
    var histPos = 0;
    var lastFocus = null;
    var isOpen = false;

    // ---------- helpers ----------

    var decoder = document.createElement("textarea");
    function plain(s) {
        if (s == null) return "";
        decoder.innerHTML = String(s);
        return decoder.value;
    }
    function oneLine(s) {
        return plain(s).replace(/\s+/g, " ").trim();
    }

    function el(tag, cls, text) {
        var e = document.createElement(tag);
        if (cls) e.className = cls;
        if (text != null) e.textContent = text;
        return e;
    }

    function link(href, text) {
        var a = el("a", "term-link", text || href);
        a.href = href;
        if (!/^mailto:/.test(href)) {
            a.target = "_blank";
            a.rel = "noopener";
        }
        return a;
    }

    // print(...parts): each part is a string or a DOM node, joined on one line
    function print() {
        var line = el("div", "term-line");
        for (var i = 0; i < arguments.length; i++) {
            var p = arguments[i];
            line.appendChild(typeof p === "string" ? document.createTextNode(p) : p);
        }
        out.appendChild(line);
        return line;
    }
    function heading(text) { print(el("span", "term-strong", text)); }
    function muted(text) { return el("span", "term-muted", text); }
    function blank() { print(""); }

    function scrollToEnd() { out.scrollTop = out.scrollHeight; }

    // ---------- commands ----------

    var FILES = {
        "about.txt": "about",
        "projects/": "projects",
        "skills.txt": "skills",
        "courses.txt": "courses",
        "contact.txt": "contact"
    };

    var COMMANDS = {
        help: {
            desc: "list available commands",
            run: function () {
                heading("Available commands");
                Object.keys(COMMANDS).forEach(function (name) {
                    var c = COMMANDS[name];
                    if (c.hidden) return;
                    print(el("span", "term-cmd", (name + "          ").slice(0, 10)), muted(c.desc));
                });
                blank();
                print(muted("Tip: Tab completes, ↑/↓ browse history. Some commands are not listed."));
            }
        },
        whoami: {
            desc: "who is this?",
            run: function () {
                print(el("span", "term-strong", data.name));
                (data.positions || []).forEach(function (p) { print(oneLine(p)); });
            }
        },
        about: {
            desc: "a short bio",
            run: function () {
                plain(data.about).split(/\n\s*\n/).forEach(function (para, i) {
                    para = para.replace(/\s+/g, " ").trim();
                    if (!para) return;
                    if (i > 0) blank();
                    print(para);
                });
                if (data.interests && data.interests.length) {
                    blank();
                    heading("Research interests");
                    data.interests.forEach(function (s) { print("  - " + oneLine(s)); });
                }
            }
        },
        projects: {
            desc: "research and projects",
            run: function () {
                var group = null;
                (data.projects || []).forEach(function (p, i) {
                    if (p.group !== group) {
                        if (i > 0) blank();
                        group = p.group;
                        heading("# " + (group || "Projects"));
                    }
                    var title = [el("span", "term-cmd", oneLine(p.title))];
                    if (p.private) title.push(muted("  [private repo]"));
                    if (p.status) title.push(muted("  (" + oneLine(p.status) + ")"));
                    print.apply(null, title);
                    if (p.role) print(muted("  " + oneLine(p.role)));
                    if (p.question) print("  " + oneLine(p.question));
                    print("  " + oneLine(p.summary));
                    (p.highlights || []).forEach(function (h) { print("  - " + oneLine(h)); });
                    if (p.tags && p.tags.length) print(muted("  tags: " + p.tags.join(", ")));
                    if (p.repo) print("  ", link(p.repo));
                });
            }
        },
        skills: {
            desc: "tools I use",
            run: function () {
                print((data.skills || []).map(oneLine).join("  ·  "));
            }
        },
        courses: {
            desc: "selected coursework",
            run: function () {
                (data.courses || []).forEach(function (c) {
                    print("  - " + oneLine(c.name) + (c.note ? " (" + oneLine(c.note) + ")" : ""));
                });
            }
        },
        contact: {
            desc: "how to reach me",
            run: function () {
                var c = data.contact || {};
                if (c.email) {
                    var email = decodeURIComponent(c.email);
                    print("email      ", link("mailto:" + email, email), c.email_note ? muted("  (" + c.email_note + ")") : "");
                }
                if (c.github) print("github     ", link(c.github));
                if (c.instagram) print("instagram  ", link(c.instagram));
            }
        },
        clear: {
            desc: "clear the screen",
            run: function () { out.textContent = ""; }
        },
        exit: {
            desc: "close the terminal",
            run: function () { close(); }
        },

        // ----- hidden -----
        ls: {
            hidden: true,
            run: function () {
                print.apply(null, Object.keys(FILES).map(function (f) {
                    return el("span", /\/$/.test(f) ? "term-dir" : "", f + "   ");
                }));
            }
        },
        cat: {
            hidden: true,
            run: function (args) {
                if (!args.length) { print("cat: missing file operand"); return; }
                args.forEach(function (f) {
                    var cmd = FILES[f];
                    if (!cmd) print("cat: " + f + ": No such file or directory");
                    else if (/\/$/.test(f)) print("cat: " + f + ": Is a directory");
                    else COMMANDS[cmd].run([]);
                });
            }
        },
        cd: {
            hidden: true,
            run: function (args) {
                if (args[0] === "projects" || args[0] === "projects/") COMMANDS.projects.run([]);
                else print(muted("There is only ~ here. It's a small house."));
            }
        },
        tokens: {
            hidden: true,
            run: function () {
                var t = data.tokens;
                if (!t) return;
                print(muted("$ tokenize --model " + t.tokenizer + " \"" + t.sentence + "\""));
                t.items.forEach(function (pair) {
                    print(el("span", "term-cmd", ("     " + pair[1]).slice(-6)), "  " + JSON.stringify(pair[0]));
                });
                print(muted(t.items.length + " tokens. (Hover the first line of \"About Me\" to see the same IDs.)"));
            }
        },
        vista: {
            hidden: true,
            run: function (args) {
                if (!window.siteVista) { print("vista: not available"); return; }
                var arg = (args[0] || "").toLowerCase();
                var on = arg === "on" ? window.siteVista.set(true)
                       : arg === "off" ? window.siteVista.set(false)
                       : window.siteVista.toggle();
                print(on ? "Aero glass: enabled. Welcome back to 2007." : "Aero glass: disabled. Back to the present.");
            }
        },
        echo: {
            hidden: true,
            run: function (args) { print(args.join(" ")); }
        },
        sudo: {
            hidden: true,
            run: function (args) {
                if (args.join(" ") === "hire-me" || args.join(" ") === "hire me") {
                    print("[sudo] password for guest: ********");
                    print(el("span", "term-ok", "Permission granted."));
                    print("Candidate is curious, careful, and happy to read the source.");
                    print("Opening a contact channel...");
                    blank();
                    COMMANDS.contact.run([]);
                } else {
                    print("guest is not in the sudoers file. This incident will be reported.");
                    print(muted("(Maybe try `sudo hire-me`.)"));
                }
            }
        }
    };

    function run(line) {
        var echo = print(el("span", "term-prompt", PROMPT), " " + line);
        echo.classList.add("term-echo");
        var parts = line.trim().split(/\s+/).filter(Boolean);
        if (!parts.length) return;
        var name = parts[0].toLowerCase();
        var cmd = COMMANDS.hasOwnProperty(name) ? COMMANDS[name] : null;
        if (cmd) cmd.run(parts.slice(1));
        else print("command not found: " + parts[0] + ". Type ", el("span", "term-cmd", "help"), ".");
    }

    function complete() {
        var value = input.value;
        var parts = value.split(" ");
        var pool, prefix;
        if (parts.length === 1) {
            prefix = parts[0];
            pool = Object.keys(COMMANDS).filter(function (n) { return !COMMANDS[n].hidden; });
        } else if (parts.length === 2 && (parts[0] === "cat" || parts[0] === "cd")) {
            prefix = parts[1];
            pool = Object.keys(FILES);
        } else {
            return;
        }
        var hits = pool.filter(function (n) { return n.indexOf(prefix) === 0; });
        if (hits.length === 1) {
            parts[parts.length - 1] = hits[0];
            input.value = parts.join(" ") + (parts.length === 1 ? " " : "");
        } else if (hits.length > 1) {
            print(el("span", "term-prompt", PROMPT), " " + value);
            print(muted(hits.join("   ")));
            scrollToEnd();
        }
    }

    // ---------- UI ----------

    function build() {
        root = el("div", "term-root");
        root.hidden = true;

        var backdrop = el("div", "term-backdrop");
        backdrop.addEventListener("click", close);

        panel = el("div", "term-panel");
        panel.setAttribute("role", "dialog");
        panel.setAttribute("aria-modal", "true");
        panel.setAttribute("aria-labelledby", "term-title");

        var bar = el("div", "term-bar");
        var title = el("span", "term-title", "guest@munain0417: ~");
        title.id = "term-title";
        closeBtn = el("button", "term-close");
        closeBtn.type = "button";
        closeBtn.setAttribute("aria-label", "Close terminal");
        closeBtn.innerHTML = "&times;";
        closeBtn.addEventListener("click", close);
        bar.appendChild(title);
        bar.appendChild(closeBtn);

        out = el("div", "term-out");
        out.setAttribute("role", "log");
        out.setAttribute("aria-live", "polite");

        var form = el("form", "term-form");
        form.appendChild(el("span", "term-prompt", PROMPT));
        input = el("input", "term-input");
        input.type = "text";
        input.setAttribute("aria-label", "Terminal command");
        input.setAttribute("autocomplete", "off");
        input.setAttribute("autocapitalize", "off");
        input.setAttribute("autocorrect", "off");
        input.setAttribute("spellcheck", "false");
        input.setAttribute("enterkeyhint", "send");
        form.appendChild(input);

        form.addEventListener("submit", function (e) {
            e.preventDefault();
            var line = input.value;
            input.value = "";
            if (line.trim()) {
                history.push(line);
                if (history.length > 50) history.shift();
            }
            histPos = history.length;
            if (!data) { print(muted("Loading...")); return; }
            run(line);
            scrollToEnd();
        });

        input.addEventListener("keydown", function (e) {
            if (e.key === "ArrowUp") {
                if (histPos > 0) { histPos--; input.value = history[histPos]; }
                e.preventDefault();
            } else if (e.key === "ArrowDown") {
                if (histPos < history.length) { histPos++; input.value = history[histPos] || ""; }
                e.preventDefault();
            } else if (e.key === "Tab" && !e.shiftKey) {
                e.preventDefault();          // Tab completes; focus stays in the dialog
                if (data) complete();
            } else if (e.key === "Tab" && e.shiftKey) {
                e.preventDefault();
                closeBtn.focus();
            } else if (e.key === "l" && e.ctrlKey) {
                e.preventDefault();
                out.textContent = "";
            }
        });

        closeBtn.addEventListener("keydown", function (e) {
            if (e.key === "Tab") { e.preventDefault(); input.focus(); }   // keep focus inside the dialog
        });

        panel.addEventListener("click", function (e) {
            // clicking empty space in the terminal focuses the prompt (but don't steal link clicks / selections)
            if (e.target.closest("a, button") || String(window.getSelection())) return;
            input.focus();
        });

        panel.appendChild(bar);
        panel.appendChild(out);
        panel.appendChild(form);
        root.appendChild(backdrop);
        root.appendChild(panel);
        document.body.appendChild(root);
    }

    function load() {
        if (data) return;
        fetch(DATA_URL, { cache: "no-cache" })
            .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
            .then(function (d) {
                data = d;
                out.textContent = "";
                welcome();
            })
            .catch(function () {
                out.textContent = "";
                print("Could not load terminal data. Please refresh and try again.");
            });
    }

    function welcome() {
        print(el("span", "term-strong", "Welcome, guest."), " You found the terminal.");
        print("Type ", el("span", "term-cmd", "help"), " to see what you can do here. ", muted("(Esc to close)"));
        blank();
    }

    function open() {
        if (isOpen) return;
        if (!root) build();
        lastFocus = document.activeElement;
        root.hidden = false;
        document.documentElement.classList.add("term-open");
        void root.offsetWidth;   // force a reflow so the slide-in transition runs
        root.classList.add("is-open");
        isOpen = true;
        opener.setAttribute("aria-expanded", "true");
        if (!data) { print(muted("Loading...")); load(); }
        input.focus();
    }

    function close() {
        if (!isOpen) return;
        root.classList.remove("is-open");
        root.hidden = true;
        document.documentElement.classList.remove("term-open");
        isOpen = false;
        opener.setAttribute("aria-expanded", "false");
        input.blur();   // never leave focus on the hidden input
        if (lastFocus && lastFocus !== document.body && typeof lastFocus.focus === "function") lastFocus.focus();
    }

    opener.addEventListener("click", function (e) {
        e.preventDefault();
        isOpen ? close() : open();
    });

    document.addEventListener("keydown", function (e) {
        if (isOpen && e.key === "Escape") {
            e.preventDefault();
            close();
            return;
        }
        if (e.key !== "`" || e.ctrlKey || e.metaKey || e.altKey) return;
        var t = e.target;
        var typing = t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
        if (isOpen && t === input) { e.preventDefault(); close(); return; }   // backtick toggles closed too
        if (typing) return;
        e.preventDefault();
        open();
    });
})();
