// Terminal on a fake page, for cases outside the recorded scenarios (golden.json).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { startTerminal } from "../assets/js/terminal/terminal.js";
import { createFakePage } from "./helpers/fake-dom.js";

const DATA = JSON.parse(readFileSync(new URL("fixtures/before-oop/terminal-data.json", import.meta.url), "utf8"));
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
