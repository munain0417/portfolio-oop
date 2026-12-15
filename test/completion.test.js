// Tab on paths, through Shell (what the page calls). The recorded Tab scenarios are compared in shell.test.js;
// these are the new cases from the plan (notes/06-plan.md, B4) and the rules in completer.js.
import test from "node:test";
import assert from "node:assert/strict";
import { createShell } from "../assets/js/terminal/create-shell.js";
import { TextCleaner } from "../assets/js/terminal/text.js";
import { SITE_DATA } from "./helpers/expected.js";
import { decodeEntities } from "./helpers/fake-dom.js";
import { MemoryOutput } from "./helpers/memory-output.js";

function setUp(data = structuredClone(SITE_DATA)) {
    const log = { warn() {}, error(e) { throw e; } };
    return createShell({ data, text: new TextCleaner(decodeEntities), ui: { close() {} }, log });
}

/** Presses Tab on value: the new input, and what was printed. */
function tab(shell, value) {
    const output = new MemoryOutput();
    return { value: shell.complete(value, output), printed: output.text() };
}
const completesTo = (shell, value, expected) => assert.deepEqual(tab(shell, value), { value: expected, printed: [] }, value);
const unchanged = (shell, value) => completesTo(shell, value, value);

test("경로 Tab: 폴더 안까지 완성한다", () => {
    const shell = setUp();
    completesTo(shell, "cat projects/m", "cat projects/ml-lab.md");
    completesTo(shell, "cat projects/j", "cat projects/jepa-latent-dimensions.md");
    completesTo(shell, "ls ~/projects/c", "ls ~/projects/cardiovascular-disease-prediction.md");
});

test("경로 Tab: 상대·절대 경로 (cd ../p, cat ~/pro)", () => {
    const shell = setUp();
    completesTo(shell, "cat ~/pro", "cat ~/projects/");
    shell.execute("cd projects", new MemoryOutput());
    completesTo(shell, "cd ../p", "cd ../projects/");
    completesTo(shell, "cat ../a", "cat ../about.txt");
    completesTo(shell, "cat /s", "cat /skills.txt");
});

test("경로 Tab: 현재 폴더를 기준으로 한다", () => {
    const shell = setUp();
    shell.execute("cd projects", new MemoryOutput());
    completesTo(shell, "cat m", "cat ml-lab.md");
    unchanged(shell, "cat a");                                  // about.txt is in ~, not here
});

test("경로 Tab: 후보가 여럿이면 입력은 그대로, 프롬프트 줄과 이름만 나열 (예전 후보 줄과 같은 모양)", () => {
    const shell = setUp();
    assert.deepEqual(tab(shell, "cat ./c"), {
        value: "cat ./c",
        printed: ["guest@munain0417:~$ cat ./c", "courses.txt   contact.txt"],
    });
    shell.execute("cd projects", new MemoryOutput());
    assert.deepEqual(tab(shell, "cat "), {
        value: "cat ",
        printed: ["guest@munain0417:~/projects$ cat ", "jepa-latent-dimensions.md   cardiovascular-disease-prediction.md   ml-lab.md"],
    });
});

test("경로 Tab: 경로에 / 가 여럿이어도 후보는 마지막 / 뒤의 이름만", () => {
    const shell = setUp();
    assert.deepEqual(tab(shell, "cat ~/projects/").printed[1],
        "jepa-latent-dimensions.md   cardiovascular-disease-prediction.md   ml-lab.md");
    shell.execute("cd projects", new MemoryOutput());
    assert.deepEqual(tab(shell, "ls ../projects/./").printed[1],
        "jepa-latent-dimensions.md   cardiovascular-disease-prediction.md   ml-lab.md");
});

test("경로 Tab: 후보 줄 스타일은 예전과 같다 (프롬프트 + 흐린 후보)", () => {
    const shell = setUp();
    const output = new MemoryOutput();
    shell.complete("cat projects/", output);
    assert.deepEqual(output.styled().map((l) => l.parts.map(([className]) => className)), [["term-prompt", ""], ["term-muted"]]);
});

test("경로 Tab: 여러 후보의 공통 앞부분은 채우지 않는다 (예전과 같음)", () => {
    const shell = setUp();
    const { value, printed } = tab(shell, "cat co");          // courses.txt, contact.txt share "co"
    assert.equal(value, "cat co");
    assert.equal(printed[1], "courses.txt   contact.txt");
});

test("경로 Tab: 폴더는 / 로 끝나고, 한 번 더 누르면 그 안의 후보", () => {
    const shell = setUp();
    completesTo(shell, "cat p", "cat projects/");
    assert.equal(tab(shell, "cat projects/").printed.length, 2);
});

test("경로 Tab: cd는 폴더만 완성한다", () => {
    const shell = setUp();
    completesTo(shell, "cd ", "cd projects/");                  // the only folder in ~
    unchanged(shell, "cd a");                                    // about.txt is a file
    unchanged(shell, "cd projects/");                            // no folders inside
    shell.execute("cd projects", new MemoryOutput());
    completesTo(shell, "cd ../", "cd ../projects/");
    unchanged(shell, "cd m");
});

test("경로 Tab: ls·cat은 파일과 폴더를 모두 완성한다", () => {
    const shell = setUp();
    assert.equal(tab(shell, "ls ").printed[1], "about.txt   projects/   skills.txt   courses.txt   contact.txt");
    completesTo(shell, "ls p", "ls projects/");
    completesTo(shell, "ls a", "ls about.txt");
});

test("경로 Tab: 마지막 단어만 완성한다", () => {
    const shell = setUp();
    completesTo(shell, "cat about.txt projects/m", "cat about.txt projects/ml-lab.md");
    completesTo(shell, "ls projects s", "ls projects skills.txt");
    completesTo(shell, "cat  a", "cat  about.txt");               // spaces typed are kept
    assert.deepEqual(tab(shell, "cat a "), {                     // the last word is empty: all five are listed
        value: "cat a ",
        printed: ["guest@munain0417:~$ cat a ", "about.txt   projects/   skills.txt   courses.txt   contact.txt"],
    });
});

test("경로 Tab: 완성하지 않는 경우 (인자 없는 명령, 대소문자가 다른 명령, 폴더가 아닌 앞부분)", () => {
    const shell = setUp();
    for (const value of ["echo a", "pwd a", "CAT a", "Cat a", "cat about.txt/", "cat nope/", "cat ABOUT", "cat x"]) {
        unchanged(shell, value);
    }
});

test("경로 Tab: 첫 단어는 여전히 명령 이름 (보이는 명령만, 등록 순서)", () => {
    const shell = setUp();
    assert.equal(tab(shell, "p").printed[1], "projects   pwd");
    completesTo(shell, "pw", "pwd ");
    unchanged(shell, "to");                                      // tokens is hidden
});

test("확장: 데이터에 프로젝트를 하나 넣으면 Tab 후보에도 나타난다", () => {
    const data = structuredClone(SITE_DATA);
    data.projects.push({ title: "Tiny Parser", slug: "tiny-parser", summary: "A parser." });
    const shell = setUp(data);
    completesTo(shell, "cat projects/t", "cat projects/tiny-parser.md");
    assert.equal(tab(shell, "ls projects/").printed[1],
        "jepa-latent-dimensions.md   cardiovascular-disease-prediction.md   ml-lab.md   tiny-parser.md");
});

test("상태 유지: Tab은 현재 폴더도 트리도 바꾸지 않는다", () => {
    const shell = setUp();
    const home = shell.directory;
    for (const value of ["cd p", "cd ", "cat projects/", "ls ../", "cat ~/pro"]) tab(shell, value);
    assert.equal(shell.directory, home);
    assert.equal(home.list().length, 5);
    assert.equal(home.get("projects").list().length, 3);
});
