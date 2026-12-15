// The recorded behaviour of the terminal, as scenarios that can run against any implementation.
// An implementation is a start function: start({ window, document, fetch }) wires the terminal into the page.
// The same scenarios ran against the before-oop code to make test/fixtures/before-oop/golden.json.
import { createFakePage, FakeText } from "./fake-dom.js";

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

/** Drives one terminal on one fake page the way a user would, and reads what is on screen. */
export class Session {
    constructor(page) {
        this.page = page;
    }

    get root() { return this.page.document.querySelector(".term-root"); }
    get out() { return this.page.document.querySelector(".term-out"); }
    get input() { return this.page.document.querySelector(".term-input"); }
    get form() { return this.page.document.querySelector(".term-form"); }
    get closeButton() { return this.page.document.querySelector(".term-close"); }
    get title() { return this.page.document.querySelector(".term-title"); }
    get promptLabel() { return this.form.querySelector(".term-prompt").textContent; }
    get isOpen() { return Boolean(this.root) && !this.root.hidden; }
    get focused() { return this.page.document.activeElement; }

    async clickOpener() { this.page.opener.dispatch("click"); await tick(); await tick(); }
    async settle() { await tick(); await tick(); }

    /** Types a line and presses Enter. */
    submit(line) {
        this.input.value = line;
        this.form.dispatch("submit");
    }
    /** Presses a key; by default in the terminal's input. */
    key(key, modifiers = {}, target = this.input) {
        return target.dispatch("keydown", { key, ...modifiers });
    }

    /** Screen lines as text. */
    text() { return this.out.children.map((line) => line.textContent); }
    /** Screen lines with each piece's class and link: [className, text] or [className, text, href]. */
    styled() {
        return this.out.children.map((line) => ({
            className: line.className,
            parts: line.childNodes.map((node) => node instanceof FakeText
                ? ["", node.data]
                : node.href === undefined ? [node.className, node.textContent] : [node.className, node.textContent, node.href]),
        }));
    }
    clearScreen() { this.out.childNodes = []; }
}

/**
 * Each scenario starts on a fresh page with the terminal opened by its button.
 * Scenarios that only enter lines list them in `lines`, and Tab scenarios give the `typed` value, so the
 * same cases can also run against Shell alone, without a page (test/shell.test.js).
 * Unless keepWelcome is set, the welcome text is cleared first so only the scenario's own output is kept.
 * run(session) may return observations (input value, open state, ...) that are recorded with the output.
 */
const S = (id, group, description, run, options = {}) => ({ id, group, description, run, ...options });
const command = (id, line, group) => S(id, group, line, (s) => { s.submit(line); }, { lines: [line] });
const tab = (id, typed) => S(id, "Tab 자동완성", `"${typed}"에서 Tab`, (s) => {
    s.input.value = typed;
    const event = s.key("Tab");
    return { input: s.input.value, defaultPrevented: event.defaultPrevented };
}, { typed });
const pressUpRepeatedly = (s, times) => {
    const seen = [];
    for (let i = 0; i < times; i++) { s.key("ArrowUp"); seen.push(s.input.value); }
    return seen;
};

export const SCENARIOS = [
    // ----- opening and loading -----
    S("open-welcome", "열기", "처음 열기 → 데이터 로드 후 환영 문구", (s) => ({
        title: s.title.textContent,
        prompt: s.promptLabel,
        ariaExpanded: s.page.opener.getAttribute("aria-expanded"),
        inputFocused: s.focused === s.input,
    }), { keepWelcome: true }),
    S("open-loading", "열기", "데이터가 오기 전 화면, 그때 입력하면", async (s) => {
        const before = s.text();
        s.submit("help");
        const during = s.text();
        s.page.release();
        await s.settle();
        return { before, during };
    }, { keepWelcome: true, page: { fetchMode: "slow" } }),
    S("open-fail", "열기", "데이터 로드 실패", () => {}, { keepWelcome: true, page: { fetchMode: "fail" } }),

    // ----- commands listed in help -----
    ...["help", "whoami", "about", "projects", "skills", "courses", "contact"].map((c) => command(c, c, "보이는 명령")),
    S("clear", "보이는 명령", "help 후 clear", (s) => { s.submit("help"); s.submit("clear"); }, { lines: ["help", "clear"] }),
    S("exit", "보이는 명령", "exit", (s) => {
        s.submit("exit");
        return { isOpen: s.isOpen, ariaExpanded: s.page.opener.getAttribute("aria-expanded") };
    }, { lines: ["exit"] }),

    // ----- hidden commands -----
    ...[
        ["ls", "ls"], ["ls-arg", "ls projects"],
        ["cat-none", "cat"], ["cat-about", "cat about.txt"], ["cat-skills", "cat skills.txt"],
        ["cat-dir", "cat projects/"], ["cat-dir-noslash", "cat projects"], ["cat-missing", "cat nope.txt"],
        ["cat-multi", "cat skills.txt nope.txt courses.txt"], ["cat-case", "cat ABOUT.TXT"],
        ["cd-none", "cd"], ["cd-projects", "cd projects"], ["cd-projects-slash", "cd projects/"],
        ["cd-dotdot", "cd .."], ["cd-home", "cd ~"], ["cd-file", "cd about.txt"],
        ["tokens", "tokens"],
        ["echo", "echo hello   world"], ["echo-empty", "echo"],
        ["sudo-hire", "sudo hire-me"], ["sudo-hire-space", "sudo hire me"], ["sudo-other", "sudo rm -rf /"],
    ].map(([id, line]) => command(id, line, "숨은 명령")),
    S("vista", "숨은 명령", "vista(토글) → vista on → vista off → vista off", (s) => {
        ["vista", "vista on", "vista off", "vista off"].forEach((line) => s.submit(line));
        return { vistaOn: s.page.vistaState.on };
    }, { lines: ["vista", "vista on", "vista off", "vista off"] }),
    S("vista-missing", "숨은 명령", "window.siteVista가 없을 때 vista", (s) => { s.submit("vista"); },
        { page: { vista: false }, lines: ["vista"] }),

    // ----- how a line is read -----
    ...[
        ["case", "HELP"], ["spaces", "   whoami   "], ["unknown", "foo"], ["unknown-case", "Foo bar"],
        ["empty", ""], ["blank", "   "], ["proto", "constructor"], ["proto2", "toString"],
    ].map(([id, line]) => command(id, line, "입력 해석")),

    // ----- history -----
    S("hist-nav", "기록", "echo a, b, c 입력 후 ↑ ↑ ↓ ↓ ↓", (s) => {
        ["echo a", "echo b", "echo c"].forEach((line) => s.submit(line));
        const seen = [];
        for (const k of ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowDown"]) { s.key(k); seen.push(s.input.value); }
        return { inputAfterEachKey: seen };
    }),
    S("hist-top", "기록", "1개 기록 후 ↑ 세 번", (s) => {
        s.submit("echo a");
        return { inputAfterEachKey: pressUpRepeatedly(s, 3) };
    }),
    S("hist-blank-dup", "기록", "echo a, 빈 줄, 공백 줄, echo a 입력 후 ↑ 세 번", (s) => {
        ["echo a", "", "   ", "echo a"].forEach((line) => s.submit(line));
        return { inputAfterEachKey: pressUpRepeatedly(s, 3) };
    }),
    S("hist-max", "기록", "60개 입력 후 ↑를 끝까지", (s) => {
        for (let i = 1; i <= 60; i++) s.submit("echo " + i);
        const seen = pressUpRepeatedly(s, 70);
        s.clearScreen();
        return { distinctEntries: new Set(seen).size, oldest: seen.at(-1) };
    }),
    S("hist-typed-lost", "기록", "입력 중 draft → ↑ → ↓", (s) => {
        s.submit("echo a");
        s.input.value = "draft";
        s.key("ArrowUp");
        const afterUp = s.input.value;
        s.key("ArrowDown");
        return { afterUp, afterDown: s.input.value };
    }),
    S("hist-unknown", "기록", "없는 명령 입력 후 ↑", (s) => {
        s.submit("foo");
        s.key("ArrowUp");
        return { afterUp: s.input.value };
    }),

    // ----- Tab completion -----
    tab("tab-unique", "he"), tab("tab-multi", "c"), tab("tab-empty", ""), tab("tab-none", "x"), tab("tab-full", "help"),
    tab("tab-hidden", "l"), tab("tab-hidden2", "su"), tab("tab-case", "HE"),
    tab("tab-cat", "cat a"), tab("tab-cat-all", "cat "), tab("tab-cat-multi", "cat p"), tab("tab-cd", "cd p"),
    tab("tab-ls", "ls a"), tab("tab-third", "cat about.txt s"), tab("tab-cat-dir", "cat projects/"),
    S("tab-loading", "Tab 자동완성", "데이터 로드 전 \"he\"에서 Tab", (s) => {
        s.clearScreen();
        s.input.value = "he";
        s.key("Tab");
        return { input: s.input.value };
    }, { keepWelcome: true, page: { fetchMode: "slow" } }),

    // ----- keys and focus -----
    S("ctrl-l", "단축키", "help 후 입력창에 abc, Ctrl+L", (s) => {
        s.submit("help");
        s.input.value = "abc";
        s.key("l", { ctrlKey: true });
        return { input: s.input.value };
    }),
    S("esc", "단축키", "열린 상태에서 Esc", (s) => { s.key("Escape"); return { isOpen: s.isOpen }; }),
    S("backtick-input", "단축키", "터미널 입력창에서 `", (s) => {
        const event = s.key("`");
        return { isOpen: s.isOpen, defaultPrevented: event.defaultPrevented };
    }),
    S("backtick-page", "단축키", "닫힌 상태에서 페이지(입력란 아님)에 `", (s) => {
        s.key("Escape");
        s.key("`", {}, s.page.document.body);
        return { isOpen: s.isOpen };
    }),
    S("backtick-field", "단축키", "닫힌 상태에서 페이지의 다른 입력란에 `", (s) => {
        s.key("Escape");
        const event = s.key("`", {}, s.page.otherField);
        return { isOpen: s.isOpen, defaultPrevented: event.defaultPrevented };
    }),
    S("backtick-ctrl", "단축키", "닫힌 상태에서 Ctrl+`", (s) => {
        s.key("Escape");
        s.key("`", { ctrlKey: true }, s.page.document.body);
        return { isOpen: s.isOpen };
    }),
    S("shift-tab", "단축키", "입력창에서 Shift+Tab → 닫기 버튼에서 Tab", (s) => {
        s.key("Tab", { shiftKey: true });
        const closeFocused = s.focused === s.closeButton;
        s.key("Tab", {}, s.closeButton);
        return { closeFocusedAfterShiftTab: closeFocused, inputFocusedAfterTab: s.focused === s.input };
    }),
    S("close-focus", "단축키", "페이지 버튼에 포커스 → 버튼으로 열기 → Esc: 포커스가 버튼으로 돌아감", async (s) => {
        s.key("Escape");
        s.page.opener.focus();
        await s.clickOpener();
        const inputFocusedWhileOpen = s.focused === s.input;
        s.key("Escape");
        return { inputFocusedWhileOpen, focusBackOnOpener: s.focused === s.page.opener };
    }),
    S("reopen", "단축키", "help → Esc → 다시 열기: 출력·기록 유지, 데이터 재요청 없음", async (s) => {
        s.submit("help");
        const linesBefore = s.text().length;
        s.key("Escape");
        await s.clickOpener();
        s.key("ArrowUp");
        return { linesBefore, linesAfter: s.text().length, historyUp: s.input.value, isOpen: s.isOpen,
            fetchCount: s.page.fetchCalls.length };
    }),
    S("opener-toggle", "단축키", ">_ 버튼 두 번 클릭", async (s) => {
        await s.clickOpener();
        return { isOpen: s.isOpen };
    }),
];

/** Runs one scenario on a fresh page and returns what was on screen plus the scenario's observations. */
export async function runScenario(start, data, scenario) {
    const page = createFakePage({ data, ...scenario.page });
    start({ window: page.window, document: page.document, fetch: page.fetch });
    const session = new Session(page);
    await session.clickOpener();
    if (!scenario.keepWelcome) session.clearScreen();
    const observed = (await scenario.run(session)) ?? {};
    return { output: session.text(), styled: session.styled(), observed };
}
