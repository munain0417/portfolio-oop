// Recorded scenarios whose result changes on purpose with the file system (step B).
// For these ids the refactored terminal is compared with the result written here instead of golden.json;
// every other scenario must still match golden.json exactly. golden.json itself is never edited: it stays
// the record of what the terminal did before.
//
// Each entry: id (a scenario in golden.json), step (where the change was made), why, and the new result
// in golden.json's form: { output: screen text, styled: classes and links, observed }.
// The results are written out by hand from the rules in notes/05-design.md, not copied from a run.

const promptFor = (location) => `guest@munain0417:${location}$`;

// ----- screen lines, in golden.json's styled form -----
const strong = (text) => ["term-strong", text];
const muted = (text) => ["term-muted", text];
const cmd = (text) => ["term-cmd", text];
const dir = (text) => ["term-dir", text];
const part = (p) => (typeof p === "string" ? ["", p] : p);
/** An ordinary screen line. */
const line = (...parts) => ({ className: "term-line", parts: parts.map(part) });
/** The line that echoes an entered command. */
const echo = (typed, location = "~") => ({ className: "term-line term-echo", parts: [["term-prompt", promptFor(location)], ["", " " + typed]] });
/** The prompt line Tab prints above its candidates (not a command, so no term-echo). */
const tabLine = (typed, location = "~") => line(["term-prompt", promptFor(location)], " " + typed);
/** { output, styled } from styled lines. */
const screen = (...styled) => ({ output: styled.map((l) => l.parts.map((p) => p[1]).join("")), styled });

// help, with ls, cd, pwd and cat now listed (design decision 1, notes/05-design.md section 9)
const HELP_ROWS = [
    ["help", "list available commands"], ["whoami", "who is this?"], ["about", "a short bio"],
    ["projects", "research and projects"], ["skills", "tools I use"], ["courses", "selected coursework"],
    ["contact", "how to reach me"],
    ["ls", "list a folder"], ["cd", "go to a folder (home if none)"], ["pwd", "show the current folder"], ["cat", "show a file"],
    ["clear", "clear the screen"], ["exit", "close the terminal"],
];
const helpScreen = (typed) => screen(
    echo(typed),
    line(strong("Available commands")),
    ...HELP_ROWS.map(([name, description]) => line(cmd(name.padEnd(10)), muted(description))),
    line(""),
    line(muted("Tip: Tab completes, ↑/↓ browse history. Some commands are not listed.")),
);
const VISIBLE = HELP_ROWS.map(([name]) => name);
const tabbed = (input) => ({ input, defaultPrevented: true });

const HELP_LISTS_FILE_COMMANDS = "help 목록에 ls·cd·pwd·cat이 들어감 (설계 결정 1)";

export const INTENDED_CHANGES = [
    // ----- help lists the file commands -----
    { id: "help", step: "B3", why: HELP_LISTS_FILE_COMMANDS, expected: { ...helpScreen("help"), observed: {} } },
    { id: "case", step: "B3", why: HELP_LISTS_FILE_COMMANDS + ". HELP도 help와 같은 출력", expected: { ...helpScreen("HELP"), observed: {} } },
    {
        id: "reopen", step: "B3", why: HELP_LISTS_FILE_COMMANDS + ". 다시 열어도 그대로인 help 출력이 13줄 → 17줄",
        expected: { ...helpScreen("help"), observed: { linesBefore: 17, linesAfter: 17, historyUp: "help", isOpen: true, fetchCount: 1 } },
    },
    {
        id: "tab-multi", step: "B3", why: "보이는 명령이 된 cd·cat도 c로 시작하는 후보 (등록 순서)",
        expected: { ...screen(tabLine("c"), line(muted("courses   contact   cd   cat   clear"))), observed: tabbed("c") },
    },
    {
        id: "tab-empty", step: "B3", why: "빈 칸 Tab 후보가 보이는 명령 13개",
        expected: { ...screen(tabLine(""), line(muted(VISIBLE.join("   ")))), observed: tabbed("") },
    },
    {
        id: "tab-hidden", step: "B3", why: "ls가 숨은 명령이 아니라서 l이 ls로 완성됨 (su는 여전히 안 됨: tab-hidden2)",
        expected: { ...screen(), observed: tabbed("ls ") },
    },

    // ----- ls, cat and cd work on the file tree -----
    {
        id: "ls-arg", step: "B3", why: "ls가 인자를 무시하지 않고 그 폴더를 보여 줌",
        expected: {
            ...screen(echo("ls projects"),
                line("jepa-latent-dimensions.md   ", "cardiovascular-disease-prediction.md   ", "ml-lab.md   ")),
            observed: {},
        },
    },
    {
        id: "tab-ls", step: "B3", why: "ls가 경로 인자를 밝혀서(argument: path) cat·cd처럼 Tab 완성",
        expected: { ...screen(), observed: tabbed("ls about.txt") },
    },
    {
        id: "cat-dir-noslash", step: "B3", why: "projects는 끝에 /가 없어도 폴더 (예전엔 이름 문자열 비교라 못 찾음)",
        expected: { ...screen(echo("cat projects"), line("cat: projects: Is a directory")), observed: {} },
    },
    { id: "cd-none", step: "B3", why: "인자 없는 cd는 홈으로 이동하고 아무것도 출력하지 않음", expected: { ...screen(echo("cd")), observed: {} } },
    {
        id: "cd-projects", step: "B3", why: "cd projects는 projects 출력이 아니라 ~/projects로 이동 (출력 없음)",
        expected: { ...screen(echo("cd projects")), observed: {} },
    },
    {
        id: "cd-projects-slash", step: "B3", why: "끝의 /는 무시하고 ~/projects로 이동 (출력 없음)",
        expected: { ...screen(echo("cd projects/")), observed: {} },
    },
    { id: "cd-dotdot", step: "B3", why: "루트의 부모는 루트: 홈에 그대로 (출력 없음)", expected: { ...screen(echo("cd ..")), observed: {} } },
    { id: "cd-home", step: "B3", why: "cd ~는 홈으로 (출력 없음)", expected: { ...screen(echo("cd ~")), observed: {} } },
    {
        id: "cd-file", step: "B3", why: "파일로는 이동할 수 없음, 폴더 그대로",
        expected: { ...screen(echo("cd about.txt"), line("cd: about.txt: Not a directory")), observed: {} },
    },

    // ----- Tab completes paths -----
    {
        id: "tab-cat-dir", step: "B4", why: "Tab이 폴더 안까지 들어가 projects/의 파일 3개를 후보로 보여 줌 (이름만, 예전 후보 줄과 같은 모양)",
        expected: {
            ...screen(tabLine("cat projects/"),
                line(muted("jepa-latent-dimensions.md   cardiovascular-disease-prediction.md   ml-lab.md"))),
            observed: tabbed("cat projects/"),
        },
    },
    {
        id: "tab-third", step: "B4", why: "두 번째 단어만이 아니라 마지막 단어를 완성 (cat은 파일을 여러 개 받음)",
        expected: { ...screen(), observed: tabbed("cat about.txt skills.txt") },
    },
];
