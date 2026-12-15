// Shell with the real commands, without a page. Most cases are the recorded scenarios (golden.json):
// the same lines entered, the same screen lines and styles expected.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createShell } from "../assets/js/terminal/create-shell.js";
import { COMMANDS } from "../assets/js/terminal/commands.js";
import { TextCleaner } from "../assets/js/terminal/text.js";
import { decodeEntities } from "./helpers/fake-dom.js";
import { MemoryOutput } from "./helpers/memory-output.js";
import { SCENARIOS } from "./helpers/scenarios.js";

const fixture = (name) => JSON.parse(readFileSync(new URL(`fixtures/before-oop/${name}`, import.meta.url), "utf8"));
const DATA = fixture("terminal-data.json");
const golden = new Map(fixture("golden.json").scenarios.map((s) => [s.id, s]));

/** A shell on a copy of the data, with a fake page side that records what commands asked of it. */
function setUp({ vista = true, data = structuredClone(DATA), commands } = {}) {
    const page = { closed: 0, vistaOn: false };
    const ui = {
        close: () => { page.closed++; },
        vista: vista ? { set: (on) => (page.vistaOn = on), toggle: () => (page.vistaOn = !page.vistaOn) } : undefined,
    };
    const shell = createShell({ data, text: new TextCleaner(decodeEntities), ui, commands });
    return { shell, page, data, output: new MemoryOutput() };
}

test("기존 동작 유지: 명령 시나리오가 golden.json과 같은 화면을 만든다", async (t) => {
    for (const scenario of SCENARIOS.filter((s) => s.lines)) {
        await t.test(`${scenario.id}: ${scenario.description}`, () => {
            const { shell, page, output } = setUp(scenario.page);
            scenario.lines.forEach((line) => shell.execute(line, output));
            const expected = golden.get(scenario.id);
            assert.deepEqual(output.text(), expected.output);
            assert.deepEqual(output.styled(), expected.styled);
            if ("vistaOn" in expected.observed) assert.equal(page.vistaOn, expected.observed.vistaOn);
            if ("isOpen" in expected.observed) assert.equal(page.closed, expected.observed.isOpen ? 0 : 1);
        });
    }
});

test("기존 동작 유지: Tab 시나리오가 golden.json과 같은 입력값·후보 출력을 만든다", async (t) => {
    for (const scenario of SCENARIOS.filter((s) => s.typed !== undefined && !s.page)) {
        await t.test(`${scenario.id}: ${scenario.description}`, () => {
            const { shell, output } = setUp();
            const value = shell.complete(scenario.typed, output);
            const expected = golden.get(scenario.id);
            assert.equal(value, expected.observed.input);
            assert.deepEqual(output.text(), expected.output);
            assert.deepEqual(output.styled(), expected.styled);
        });
    }
});

test("Tab: 명령 이름은 정확히 입력해야 파일을 완성한다 (기존과 같음)", () => {
    const { shell, output } = setUp();
    assert.equal(shell.complete("CAT a", output), "CAT a");
    assert.equal(shell.complete("echo a", output), "echo a");   // echo takes no file
    assert.deepEqual(output.text(), []);
});

test("프롬프트와 창 제목", () => {
    const { shell } = setUp();
    assert.equal(shell.prompt(), "guest@munain0417:~$");
    assert.equal(shell.title(), "guest@munain0417: ~");
});

test("상태 유지: 모든 명령을 실행해도 원본 데이터는 바뀌지 않는다", () => {
    const { shell, data, output } = setUp();
    for (const command of COMMANDS) {
        for (const args of [[], ["about.txt"], ["projects/"], ["hire-me"], ["on"]]) {
            shell.execute([command.name, ...args].join(" "), output);
        }
    }
    assert.deepEqual(data, DATA);
});

test("고친 버그: cat constructor 같은 이름은 '없는 파일'로 처리 (예전 코드는 여기서 예외가 났음)", () => {
    const { shell, output } = setUp();
    shell.execute("cat constructor toString", output);
    assert.deepEqual(output.text().slice(1), [
        "cat: constructor: No such file or directory",
        "cat: toString: No such file or directory",
    ]);
});

test("확장: 명령 객체 하나를 추가하면 실행, help 목록, Tab에 모두 나타난다", () => {
    const uptime = {
        name: "uptime",
        description: "how long the site has been up",
        execute: (args, { output, data }) => output.line(`up since ${data.news.at(-1).date}`),
    };
    const { shell, output } = setUp({ commands: [...COMMANDS, uptime] });
    shell.execute("uptime", output);
    shell.execute("help", output);
    const screen = output.text();
    assert.equal(screen[1], "up since 2026-11-26");
    assert.ok(screen.includes("uptime    how long the site has been up"));
    assert.equal(shell.complete("up", output), "uptime ");
});

test("명령은 context로 필요한 것을 받는다 (전역 변수를 쓰지 않음)", () => {
    let received;
    const probe = { name: "probe", hidden: true, execute: (args, context) => { received = { args, context }; } };
    const { shell, data, output } = setUp({ commands: [probe] });
    shell.execute("PROBE  one   two ", output);
    assert.deepEqual(received.args, ["one", "two"]);
    assert.deepEqual(Object.keys(received.context).sort(), ["data", "output", "registry", "shell", "text", "ui"]);
    assert.equal(received.context.output, output);
    assert.equal(received.context.data, data);
    assert.equal(received.context.shell, shell);
});
