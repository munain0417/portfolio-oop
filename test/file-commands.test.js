// ls, cd, pwd and cat on the file tree, and the current folder kept by Shell.
// The cases follow the rule table in notes/05-design.md, section 5 (normal, refused + state kept, edges, extension).
import test from "node:test";
import assert from "node:assert/strict";
import { createShell } from "../assets/js/terminal/create-shell.js";
import { COMMANDS } from "../assets/js/terminal/commands.js";
import { NO_SUCH_FILE, NOT_A_DIRECTORY } from "../assets/js/terminal/file-system.js";
import { TextCleaner } from "../assets/js/terminal/text.js";
import { GOLDEN, RECORDED_DATA, SITE_DATA } from "./helpers/expected.js";
import { decodeEntities } from "./helpers/fake-dom.js";
import { MemoryOutput } from "./helpers/memory-output.js";

/** A shell on a copy of the data; log keeps warnings and errors instead of printing them. */
function setUp({ data = structuredClone(SITE_DATA), commands } = {}) {
    const log = { warnings: [], errors: [], warn(m) { this.warnings.push(m); }, error(e) { this.errors.push(e); } };
    const ui = { close() {}, vista: undefined };
    const shell = createShell({ data, text: new TextCleaner(decodeEntities), ui, commands, log });
    return { shell, data, log };
}

/** Runs lines and returns only what they printed (without the echoed command lines). */
function run(shell, ...lines) {
    const output = new MemoryOutput();
    lines.forEach((line) => shell.execute(line, output));
    return output.text().filter((_, i) => !output.styled()[i].className.includes("term-echo"));
}

/** A recorded screen without its echoed command line. */
const recorded = (id) => GOLDEN.get(id).output.slice(1);
const HOME_LIST = "about.txt   projects/   skills.txt   courses.txt   contact.txt   ";
const PROJECTS_LIST = "jepa-latent-dimensions.md   cardiovascular-disease-prediction.md   ml-lab.md   ";

// ----- normal -----

test("정상: cd projects 뒤 pwd는 ~/projects, ls는 파일 3개", () => {
    const { shell } = setUp();
    assert.deepEqual(run(shell, "cd projects", "pwd", "ls"), ["~/projects", PROJECTS_LIST]);
    assert.equal(shell.location(), "~/projects");
    assert.equal(shell.directory.path(), "~/projects");
});

test("정상: 이동하면 다음 명령 줄의 프롬프트와 창 제목이 현재 폴더를 보여 준다", () => {
    const { shell } = setUp();
    const output = new MemoryOutput();
    ["cd projects", "pwd", "cd ..", "pwd"].forEach((line) => shell.execute(line, output));
    assert.deepEqual(output.text(), [
        "guest@munain0417:~$ cd projects",
        "guest@munain0417:~/projects$ pwd",
        "~/projects",
        "guest@munain0417:~/projects$ cd ..",
        "guest@munain0417:~$ pwd",
        "~",
    ]);
    shell.execute("cd projects", output);
    assert.equal(shell.prompt(), "guest@munain0417:~/projects$");
    assert.equal(shell.title(), "guest@munain0417: ~/projects");
});

test("정상: 프로젝트 파일을 cat하면 projects 출력의 그 프로젝트 부분과 같다 (golden: projects)", () => {
    const { shell } = setUp();
    const screen = recorded("projects");
    const mlLab = screen.slice(screen.findIndex((l) => l.startsWith("ml-lab")));
    assert.deepEqual(run(shell, "cd projects", "cat ml-lab.md"), mlLab);
    assert.deepEqual(run(shell, "cd", "cat projects/ml-lab.md"), mlLab);
});

test("정상: 상대·절대 경로 (golden: about, skills, contact)", () => {
    const { shell } = setUp();
    run(shell, "cd projects");
    assert.deepEqual(run(shell, "cat ~/about.txt"), recorded("about"));
    assert.deepEqual(run(shell, "cat ../skills.txt"), recorded("skills"));
    assert.deepEqual(run(shell, "cat /contact.txt"), recorded("contact"));
    assert.deepEqual(run(shell, "cd ../projects", "pwd"), ["~/projects"]);
    assert.deepEqual(run(shell, "cd ./../projects/.", "pwd"), ["~/projects"]);
    assert.deepEqual(run(shell, "cd /", "pwd"), ["~"]);
});

test("정상: cat은 여러 파일을 순서대로, 문제 있는 것만 오류 줄 (golden: cat-multi)", () => {
    const { shell } = setUp();
    run(shell, "cd projects");
    assert.deepEqual(run(shell, "cat ../skills.txt nope.txt ../courses.txt"), recorded("cat-multi"));
});

test("정상: ls에 경로를 주면 그 폴더, 파일을 주면 입력한 그 이름", () => {
    const { shell } = setUp();
    assert.deepEqual(run(shell, "ls projects"), [PROJECTS_LIST]);
    assert.deepEqual(run(shell, "ls ~/projects/"), [PROJECTS_LIST]);
    assert.deepEqual(run(shell, "ls about.txt"), ["about.txt"]);
    assert.deepEqual(run(shell, "ls ./projects/ml-lab.md"), ["./projects/ml-lab.md"]);
    run(shell, "cd projects");
    assert.deepEqual(run(shell, "ls .."), [HOME_LIST]);
    assert.deepEqual(run(shell, "ls ~"), [HOME_LIST]);
});

test("정상: ls에 경로가 여럿이면 폴더마다 제목, 앞에 출력한 것이 있으면 사이에 빈 줄 (오류 줄은 제외)", () => {
    const { shell } = setUp();
    assert.deepEqual(run(shell, "ls about.txt projects ~"), ["about.txt", "", "projects:", PROJECTS_LIST, "", "~:", HOME_LIST]);
    assert.deepEqual(run(shell, "ls projects ~"), ["projects:", PROJECTS_LIST, "", "~:", HOME_LIST]);
});

test("정상: ls는 오류, 파일, 폴더 순서로 찍어서 파일 이름이 폴더 목록 밑에 붙지 않는다", () => {
    const { shell } = setUp();
    // a file typed after a folder still comes first: it must not look like a file in that folder
    assert.deepEqual(run(shell, "ls projects about.txt"), ["about.txt", "", "projects:", PROJECTS_LIST]);
    assert.deepEqual(run(shell, "ls ~ nope projects/ml-lab.md projects skills.txt"), [
        `ls: cannot access 'nope': ${NO_SUCH_FILE}`,
        "projects/ml-lab.md", "skills.txt",
        "", "~:", HOME_LIST,
        "", "projects:", PROJECTS_LIST,
    ]);
});

test("정상: ls의 폴더 이름은 폴더 스타일 (golden: ls와 같은 조각)", () => {
    const { shell } = setUp();
    const output = new MemoryOutput();
    shell.execute("ls", output);
    assert.deepEqual(output.styled(), GOLDEN.get("ls").styled);
});

test("정상: pwd는 인자를 무시한다", () => {
    const { shell } = setUp();
    assert.deepEqual(run(shell, "pwd extra words"), ["~"]);
});

// ----- refused, state kept -----

test("거부 + 상태 유지: 없는 경로로 cd → 오류, 현재 폴더 그대로", () => {
    const { shell } = setUp();
    run(shell, "cd projects");
    const before = shell.directory;
    for (const path of ["missing", "../missing", "~/projects/missing/", "Projects", "../PROJECTS"]) {
        assert.deepEqual(run(shell, `cd ${path}`), [`cd: ${path}: ${NO_SUCH_FILE}`], path);
        assert.equal(shell.directory, before, path);
    }
});

test("거부 + 상태 유지: 파일로 cd → Not a directory, 현재 폴더 그대로", () => {
    const { shell } = setUp();
    run(shell, "cd projects");
    const before = shell.directory;
    for (const path of ["ml-lab.md", "../about.txt", "~/about.txt/", "../about.txt/..", "ml-lab.md/x"]) {
        assert.deepEqual(run(shell, `cd ${path}`), [`cd: ${path}: ${NOT_A_DIRECTORY}`], path);
        assert.equal(shell.directory, before, path);
    }
});

test("거부 + 상태 유지: cd에 인자가 둘 이상이면 이동하지 않는다", () => {
    const { shell } = setUp();
    assert.deepEqual(run(shell, "cd projects ~"), ["cd: too many arguments"]);
    assert.equal(shell.location(), "~");
});

test("거부 + 상태 유지: changeDirectory는 실패하면 { error }만 돌려주고 폴더를 바꾸지 않는다", () => {
    const { shell } = setUp();
    const home = shell.directory;
    assert.deepEqual(shell.changeDirectory("about.txt"), { error: NOT_A_DIRECTORY });
    assert.deepEqual(shell.changeDirectory("nope"), { error: NO_SUCH_FILE });
    assert.equal(shell.directory, home);
    const { entry } = shell.changeDirectory("projects");
    assert.equal(entry, shell.directory);
    assert.equal(shell.directory.isDirectory(), true);
});

test("거부 + 상태 유지: 현재 폴더는 밖에서 바꿀 수 없다", () => {
    const { shell } = setUp();
    assert.throws(() => { shell.directory = null; }, TypeError);
    assert.equal(shell.location(), "~");
});

test("거부: 폴더를 cat → Is a directory, 없는 파일 → No such file or directory", () => {
    const { shell } = setUp();
    for (const path of ["projects", "projects/", ".", "..", "~", "/"]) {
        assert.deepEqual(run(shell, `cat ${path}`), [`cat: ${path}: Is a directory`], path);
    }
    assert.deepEqual(run(shell, "cat nope.md"), [`cat: nope.md: ${NO_SUCH_FILE}`]);
    assert.deepEqual(run(shell, "cat about.txt/"), [`cat: about.txt/: ${NOT_A_DIRECTORY}`]);
    run(shell, "cd projects");
    assert.deepEqual(run(shell, "cat about.txt"), [`cat: about.txt: ${NO_SUCH_FILE}`]);   // it is in ~, not here
    assert.deepEqual(run(shell, "cat"), ["cat: missing file operand"]);
});

test("거부: 없는 경로를 ls → cannot access", () => {
    const { shell } = setUp();
    assert.deepEqual(run(shell, "ls nope"), [`ls: cannot access 'nope': ${NO_SUCH_FILE}`]);
    assert.deepEqual(run(shell, "ls about.txt/"), [`ls: cannot access 'about.txt/': ${NOT_A_DIRECTORY}`]);
    assert.deepEqual(run(shell, "ls nope projects"), [`ls: cannot access 'nope': ${NO_SUCH_FILE}`, "projects:", PROJECTS_LIST]);
});

// ----- edges -----

test("경계: 홈(루트)에서 cd .. → 홈, 인자 없는 cd → 홈", () => {
    const { shell } = setUp();
    assert.deepEqual(run(shell, "cd ..", "pwd", "cd ../../..", "pwd"), ["~", "~"]);
    assert.deepEqual(run(shell, "cd projects", "cd", "pwd"), ["~"]);
    assert.deepEqual(run(shell, "cd projects", "cd ~", "pwd"), ["~"]);
});

test("경계: 빈 폴더를 ls하면 아무것도 출력하지 않는다", () => {
    const data = structuredClone(SITE_DATA);
    data.projects = [];
    const { shell } = setUp({ data });
    assert.deepEqual(run(shell, "ls projects", "cd projects", "ls"), []);
    assert.deepEqual(run(shell, "ls . ~"), [".:", "", "~:", HOME_LIST]);
});

test("경계: slug가 없는 데이터여도 터미널은 동작하고, 빠진 프로젝트는 경고로 알린다", () => {
    const { shell, log } = setUp({ data: structuredClone(RECORDED_DATA) });
    assert.equal(log.warnings.length, 3);
    assert.deepEqual(run(shell, "ls projects"), []);
    assert.deepEqual(run(shell, "cat about.txt"), recorded("about"));
});

// ----- state kept -----

test("상태 유지: 파일 명령을 실행해도 트리와 원본 데이터는 그대로", () => {
    const { shell, data } = setUp();
    const shape = (folder) => folder.list().map((e) => (e.isDirectory() ? { [e.name]: shape(e) } : e.name));
    const home = shell.directory;
    const before = JSON.stringify(shape(home));
    run(shell, "ls", "ls projects ~ nope", "cd projects", "cat ml-lab.md ../about.txt nope", "cd ..", "cd about.txt",
        "cat projects", "pwd", "cd ../../", "ls about.txt/", "cd projects", "cat ../skills.txt ../courses.txt ../contact.txt");
    assert.equal(JSON.stringify(shape(home)), before);
    assert.deepEqual(data, SITE_DATA);
});

// ----- extension -----

test("확장: 데이터에 프로젝트를 하나 넣으면 코드 수정 없이 ls·cat에 나타난다", () => {
    const data = structuredClone(SITE_DATA);
    data.projects.push({ title: "Tiny Parser", slug: "tiny-parser", group: "Projects", summary: "A parser for a small language." });
    const { shell, log } = setUp({ data });
    assert.deepEqual(log.warnings, []);
    assert.deepEqual(run(shell, "ls projects"), [PROJECTS_LIST + "tiny-parser.md   "]);
    assert.deepEqual(run(shell, "cat projects/tiny-parser.md"), ["Tiny Parser", "  A parser for a small language."]);
});

test("확장: pwd는 commands.js의 객체 하나로 추가되었다 (help에 나오고, 다른 곳은 고치지 않음)", () => {
    const pwd = COMMANDS.find((c) => c.name === "pwd");
    assert.deepEqual(Object.keys(pwd).sort(), ["description", "execute", "name"]);
    const { shell } = setUp();
    const output = new MemoryOutput();
    shell.execute("help", output);
    assert.ok(output.text().includes("pwd       show the current folder"));
});

// ----- the command list -----

test("상태 유지: 명령 목록은 잠겨 있어 명령이 실행 중에 새 명령을 등록할 수 없다", () => {
    const sneaky = {
        name: "sneaky", hidden: true,
        execute(args, { registry }) { registry.register({ name: "injected", description: "should not appear", execute() {} }); },
    };
    const { shell, log } = setUp({ commands: [...COMMANDS, sneaky] });
    const helpBefore = run(shell, "help");
    assert.deepEqual(run(shell, "sneaky"), ["sneaky: something went wrong. (details in the browser console)"]);
    assert.match(log.errors[0].message, /locked/);
    assert.deepEqual(run(shell, "help"), helpBefore);
    assert.deepEqual(run(shell, "injected"), ["command not found: injected. Type help."]);
});

// ----- a command that fails -----

test("명령이 예외를 던져도 터미널은 계속 동작하고, 오류는 log로 알린다", () => {
    const boom = new Error("boom");
    const broken = { name: "broken", hidden: true, execute() { throw boom; } };
    const { shell, log } = setUp({ commands: [...COMMANDS, broken] });
    const output = new MemoryOutput();
    shell.execute("broken", output);
    shell.execute("pwd", output);
    assert.deepEqual(output.text(), [
        "guest@munain0417:~$ broken",
        "broken: something went wrong. (details in the browser console)",
        "guest@munain0417:~$ pwd",
        "~",
    ]);
    assert.deepEqual(log.errors, [boom]);
});

test("명령이 예외를 던지기 전에 바꾼 현재 폴더는 그대로 남는다 (Shell은 되돌리지 않음)", () => {
    const halfway = { name: "halfway", hidden: true, execute(args, { shell }) { shell.changeDirectory("projects"); throw new Error("late"); } };
    const { shell, log } = setUp({ commands: [...COMMANDS, halfway] });
    run(shell, "halfway");
    assert.equal(shell.location(), "~/projects");
    assert.equal(log.errors.length, 1);
});
