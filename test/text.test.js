import test from "node:test";
import assert from "node:assert/strict";
import { TextCleaner } from "../assets/js/terminal/text.js";
import { decodeEntities } from "./helpers/fake-dom.js";

const text = new TextCleaner(decodeEntities);

test("TextCleaner: 엔티티를 풀어 일반 글자로 만든다", () => {
    assert.equal(text.plain("ELLT &amp; Language Technology"), "ELLT & Language Technology");
    assert.equal(text.plain("a&#10;&#10;b"), "a\n\nb");
});

test("TextCleaner: null·undefined는 빈 문자열, 숫자는 글자로", () => {
    assert.equal(text.plain(null), "");
    assert.equal(text.plain(undefined), "");
    assert.equal(text.oneLine(null), "");
    assert.equal(text.plain(2026), "2026");
});

test("TextCleaner: oneLine은 줄바꿈·연속 공백을 한 칸으로, 앞뒤 공백 제거", () => {
    assert.equal(text.oneLine("  Hi,\n  I'm   here &amp; there\n"), "Hi, I'm here & there");
});

test("TextCleaner: 디코더는 밖에서 주입받는다 (브라우저와 테스트가 다른 디코더를 씀)", () => {
    const calls = [];
    const spy = new TextCleaner((s) => { calls.push(s); return s.toUpperCase(); });
    assert.equal(spy.oneLine(" a  b "), "A B");
    assert.deepEqual(calls, [" a  b "]);
});

test("TextCleaner: 디코더 없이 만들 수 없다", () => {
    assert.throws(() => new TextCleaner(), TypeError);
    assert.throws(() => new TextCleaner("not a function"), TypeError);
});
