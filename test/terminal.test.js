// Terminal on a fake page, for cases outside the recorded scenarios (golden.json).
import test from "node:test";
import assert from "node:assert/strict";
import { startTerminal } from "../assets/js/terminal/terminal.js";
import { SITE_DATA as DATA } from "./helpers/expected.js";
import { createFakePage } from "./helpers/fake-dom.js";
import { Session } from "./helpers/scenarios.js";
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

/** A fetch whose requests are answered by hand: requests[i].ok() or requests[i].fail(). */
function manualFetch() {
    const requests = [];
    const fetch = () => new Promise((resolve, reject) => {
        requests.push({
            ok: () => resolve({ ok: true, status: 200, json: () => Promise.resolve(structuredClone(DATA)) }),
            fail: () => reject(new Error("network error")),
        });
    });
    return { fetch, requests };
}

/** Opens, closes and opens again while loading, so two requests are in flight. */
function openTwiceWhileLoading() {
    const page = createFakePage({ data: DATA });
    const { fetch, requests } = manualFetch();
    const terminal = startTerminal({ document: page.document, window: page.window, fetch });
    terminal.open();
    terminal.close();
    terminal.open();
    const screen = () => page.document.querySelector(".term-out").children.map((line) => line.textContent);
    const submit = (line) => {
        page.document.querySelector(".term-input").value = line;
        page.document.querySelector(".term-form").dispatch("submit");
    };
    return { requests, screen, submit };
}

const WELCOME = "Welcome, guest. You found the terminal.";
const FAILED = "Could not load terminal data. Please refresh and try again.";

test("고친 문제: 데이터가 도착한 뒤 늦게 실패한 요청은 화면을 덮지 않는다", async () => {
    const { requests, screen, submit } = openTwiceWhileLoading();
    assert.equal(requests.length, 2);
    requests[0].ok();
    await settle();
    requests[1].fail();
    await settle();
    assert.equal(screen()[0], WELCOME);
    assert.ok(!screen().includes(FAILED));
    submit("skills");
    assert.equal(screen().at(-1), "Python  ·  PyTorch  ·  C  ·  Linux  ·  Git");
});

test("먼저 실패해도 나중 요청이 성공하면 터미널이 동작한다", async () => {
    const { requests, screen, submit } = openTwiceWhileLoading();
    requests[0].fail();
    await settle();
    assert.deepEqual(screen(), [FAILED]);
    requests[1].ok();
    await settle();
    assert.equal(screen()[0], WELCOME);
    submit("skills");
    assert.equal(screen().at(-1), "Python  ·  PyTorch  ·  C  ·  Linux  ·  Git");
});

// ----- the current folder on the page (step B5) -----

/** A terminal opened by its button on a fresh fake page, with the data already loaded. */
async function openedTerminal() {
    const page = createFakePage({ data: DATA });
    startTerminal({ document: page.document, window: page.window, fetch: page.fetch });
    const session = new Session(page);
    await session.clickOpener();
    return session;
}

test("화면: cd 뒤 입력 줄 프롬프트와 창 제목이 현재 폴더를 보여 준다", async () => {
    const s = await openedTerminal();
    assert.equal(s.promptLabel, "guest@munain0417:~$");
    s.submit("cd projects");
    assert.equal(s.promptLabel, "guest@munain0417:~/projects$");
    assert.equal(s.title.textContent, "guest@munain0417: ~/projects");
    s.submit("pwd");
    assert.deepEqual(s.text().slice(-2), ["guest@munain0417:~/projects$ pwd", "~/projects"]);
    s.submit("cd ..");
    assert.equal(s.promptLabel, "guest@munain0417:~$");
    assert.equal(s.title.textContent, "guest@munain0417: ~");
});

test("화면: 거부된 cd는 프롬프트를 바꾸지 않는다", async () => {
    const s = await openedTerminal();
    s.submit("cd projects");
    s.submit("cd nope");
    s.submit("cd ../about.txt");
    assert.equal(s.promptLabel, "guest@munain0417:~/projects$");
    assert.deepEqual(s.text().slice(-2), ["guest@munain0417:~/projects$ cd ../about.txt", "cd: ../about.txt: Not a directory"]);
});

test("화면: 닫았다 열어도 현재 폴더와 프롬프트가 그대로, 데이터는 다시 받지 않는다", async () => {
    const s = await openedTerminal();
    s.submit("cd projects");
    s.key("Escape");
    assert.equal(s.isOpen, false);
    await s.clickOpener();
    assert.equal(s.isOpen, true);
    assert.equal(s.promptLabel, "guest@munain0417:~/projects$");
    assert.equal(s.title.textContent, "guest@munain0417: ~/projects");
    s.submit("pwd");
    assert.equal(s.text().at(-1), "~/projects");
    assert.equal(s.page.fetchCalls.length, 1);
});

test("화면: exit로 닫았다 열어도 현재 폴더 유지", async () => {
    const s = await openedTerminal();
    s.submit("cd projects");
    s.submit("exit");
    await s.clickOpener();
    assert.equal(s.promptLabel, "guest@munain0417:~/projects$");
});

test("화면: 현재 폴더에서 Tab으로 경로 완성, 후보 줄의 프롬프트도 현재 폴더", async () => {
    const s = await openedTerminal();
    s.submit("cd projects");
    s.input.value = "cat m";
    const event = s.key("Tab");
    assert.equal(event.defaultPrevented, true);
    assert.equal(s.input.value, "cat ml-lab.md");
    s.input.value = "cat ";
    s.key("Tab");
    assert.deepEqual(s.text().slice(-2),
        ["guest@munain0417:~/projects$ cat ", "jepa-latent-dimensions.md   cardiovascular-disease-prediction.md   ml-lab.md"]);
});

test("화면: 입력창에 name이 있어 브라우저 경고(form field should have an id or name)가 나지 않는다", async () => {
    const s = await openedTerminal();
    assert.equal(s.input.getAttribute("name"), "command");
    assert.equal(s.input.getAttribute("aria-label"), "Terminal command");
});
