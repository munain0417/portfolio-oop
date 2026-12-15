// The ↑/↓ cases mirror the history scenarios recorded from the old terminal (golden.json: hist-*).
import test from "node:test";
import assert from "node:assert/strict";
import { CommandHistory } from "../assets/js/terminal/history.js";

const filled = (...lines) => {
    const history = new CommandHistory();
    lines.forEach((line) => history.add(line));
    return history;
};

test("기록: ↑ ↑ ↓ ↓ ↓ 탐색 (golden: hist-nav)", () => {
    const history = filled("echo a", "echo b", "echo c");
    assert.deepEqual(
        [history.previous(), history.previous(), history.next(), history.next(), history.next()],
        ["echo c", "echo b", "echo c", "", null],   // null: already past the newest, the input stays ""
    );
});

test("기록: 맨 앞에서 ↑를 더 눌러도 맨 앞에 머문다 (golden: hist-top)", () => {
    const history = filled("echo a");
    assert.deepEqual([history.previous(), history.previous(), history.previous()], ["echo a", null, null]);
    assert.equal(history.cursor, 0);
});

test("기록: 빈 줄·공백 줄은 거부하고 기존 기록은 그대로, 연속 중복은 저장 (golden: hist-blank-dup)", () => {
    const history = filled("echo a");
    assert.equal(history.add(""), false);
    assert.equal(history.add("   "), false);
    assert.deepEqual(history.lines(), ["echo a"]);
    assert.equal(history.add("echo a"), true);
    assert.deepEqual(history.lines(), ["echo a", "echo a"]);
});

test("기록: 50개를 넘으면 가장 오래된 것부터 버린다 (golden: hist-max)", () => {
    const history = new CommandHistory();
    for (let i = 1; i <= 60; i++) history.add("echo " + i);
    assert.equal(history.size, 50);
    assert.equal(history.lines()[0], "echo 11");
    assert.equal(history.lines().at(-1), "echo 60");
});

test("기록: 입력한 그대로 저장한다 (앞뒤 공백 포함)", () => {
    assert.deepEqual(filled("   whoami   ").lines(), ["   whoami   "]);
});

test("기록: 쓰던 글자는 따로 보관하지 않는다 — ↑ 후 ↓는 빈 칸 (golden: hist-typed-lost)", () => {
    const history = filled("echo a");
    assert.equal(history.previous(), "echo a");
    assert.equal(history.next(), "");
});

test("기록: 새 줄을 입력하면 거부되더라도 탐색 위치는 맨 끝으로", () => {
    const history = filled("echo a", "echo b", "echo c");
    history.previous();
    history.previous();
    assert.equal(history.cursor, 1);
    history.add("");                        // rejected, but browsing ends
    assert.equal(history.cursor, 3);
    assert.equal(history.previous(), "echo c");
});

test("기록: 빈 기록에서 ↑/↓는 아무것도 바꾸지 않는다", () => {
    const history = new CommandHistory();
    assert.equal(history.previous(), null);
    assert.equal(history.next(), null);
    assert.equal(history.cursor, 0);
});

test("기록: 커서는 항상 0 이상, 기록 개수 이하", () => {
    const history = filled("a", "b");
    const keys = ["previous", "previous", "previous", "next", "next", "next", "next", "previous"];
    for (const key of keys) {
        history[key]();
        assert.ok(history.cursor >= 0 && history.cursor <= history.size, `${key} → cursor ${history.cursor}`);
    }
});

test("기록: lines()로 받은 배열을 바꿔도 기록은 그대로", () => {
    const history = filled("echo a");
    const copy = history.lines();
    copy.push("injected");
    copy[0] = "changed";
    assert.deepEqual(history.lines(), ["echo a"]);
});

test("기록: 한도는 양의 정수만, 다른 한도도 같은 규칙", () => {
    for (const bad of [0, -1, 1.5, "50", null]) assert.throws(() => new CommandHistory(bad), RangeError);
    const small = new CommandHistory(2);
    ["a", "b", "c"].forEach((line) => small.add(line));
    assert.deepEqual(small.lines(), ["b", "c"]);
});
