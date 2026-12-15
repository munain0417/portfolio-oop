import test from "node:test";
import assert from "node:assert/strict";
import { cmd, link, muted, strong, toPart } from "../assets/js/terminal/output.js";
import { MemoryOutput } from "./helpers/memory-output.js";

test("출력 조각: 문자열, 스타일, 링크 세 가지 모양", () => {
    assert.deepEqual(toPart("plain"), { text: "plain" });
    assert.deepEqual(toPart(muted("quiet")), { text: "quiet", style: "muted" });
    assert.deepEqual(toPart(link("https://github.com/munain0417")),
        { text: "https://github.com/munain0417", href: "https://github.com/munain0417" });
    assert.deepEqual(toPart(link("mailto:a@b.c", "a@b.c")), { text: "a@b.c", href: "mailto:a@b.c" });
});

test("출력 조각: 잘못된 조각은 거부한다", () => {
    assert.throws(() => toPart({ text: "x", style: "bold" }), /unknown output style/);
    assert.throws(() => toPart({ text: "x", style: "constructor" }), /unknown output style/);
    assert.throws(() => toPart({ text: "x", href: "" }), /needs an href/);
    assert.throws(() => toPart({ text: "x", href: "/a", style: "muted" }), /cannot also have a style/);
    assert.throws(() => toPart({ style: "muted" }), TypeError);
    assert.throws(() => toPart(null), TypeError);
    assert.throws(() => toPart(42), TypeError);
});

test("출력 조각: 넘긴 객체와 별개의 새 객체를 돌려준다", () => {
    const original = strong("title");
    const part = toPart(original);
    part.text = "changed";
    assert.equal(original.text, "title");
});

test("MemoryOutput: 줄, 명령 줄, 지우기", () => {
    const out = new MemoryOutput();
    out.command("guest@munain0417:~$", "help");
    out.line(strong("Available commands"));
    out.line(cmd("help      "), muted("list available commands"));
    assert.deepEqual(out.text(), ["guest@munain0417:~$ help", "Available commands", "help      list available commands"]);
    out.clear();
    assert.deepEqual(out.text(), []);
});

test("MemoryOutput: styled()는 golden.json과 같은 모양 (클래스 이름, 링크 주소)", () => {
    const out = new MemoryOutput();
    out.command("guest@munain0417:~$", "contact");
    out.line("github     ", link("https://github.com/munain0417"));
    out.line("");                         // a blank line keeps its one empty part, like the old print("")
    assert.deepEqual(out.styled(), [
        { className: "term-line term-echo", parts: [["term-prompt", "guest@munain0417:~$"], ["", " contact"]] },
        { className: "term-line", parts: [["", "github     "], ["term-link", "https://github.com/munain0417", "https://github.com/munain0417"]] },
        { className: "term-line", parts: [["", ""]] },
    ]);
});

test("MemoryOutput: 잘못된 조각이 섞이면 그 줄은 찍히지 않는다", () => {
    const out = new MemoryOutput();
    out.line("before");
    assert.throws(() => out.line("ok part", { text: "x", style: "bold" }));
    assert.deepEqual(out.text(), ["before"]);
});
