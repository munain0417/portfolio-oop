import test from "node:test";
import assert from "node:assert/strict";
import { CommandRegistry } from "../assets/js/terminal/command-registry.js";

const noop = () => {};
const visible = (name, description = name + " description") => ({ name, description, execute: noop });
const hidden = (name) => ({ name, hidden: true, execute: noop });

// The same names, order and visibility as the old terminal.
const registryLikeBefore = () => {
    const registry = new CommandRegistry();
    ["help", "whoami", "about", "projects", "skills", "courses", "contact", "clear", "exit"]
        .forEach((name) => registry.register(visible(name)));
    ["ls", "cat", "cd", "tokens", "vista", "echo", "sudo"].forEach((name) => registry.register(hidden(name)));
    return registry;
};

test("명령 목록: 이름으로 찾되 대소문자는 무시한다 (golden: case)", () => {
    const registry = registryLikeBefore();
    assert.equal(registry.find("help").name, "help");
    assert.equal(registry.find("HELP").name, "help");
    assert.equal(registry.find("Sudo").name, "sudo");
});

test("명령 목록: 없는 이름과 객체 기본 속성 이름은 찾지 못한다 (golden: unknown, proto, proto2)", () => {
    const registry = registryLikeBefore();
    for (const name of ["foo", "constructor", "toString", "__proto__", "hasOwnProperty", ""]) {
        assert.equal(registry.find(name), null, name);
    }
});

test("명령 목록: 보이는 명령은 등록 순서대로, 숨은 명령은 빠진다 (help 목록 순서)", () => {
    assert.deepEqual(registryLikeBefore().visible().map((c) => c.name),
        ["help", "whoami", "about", "projects", "skills", "courses", "contact", "clear", "exit"]);
});

test("명령 목록: Tab 후보 (golden: tab-unique, tab-multi, tab-empty, tab-none, tab-hidden, tab-case)", () => {
    const registry = registryLikeBefore();
    assert.deepEqual(registry.complete("he"), ["help"]);
    assert.deepEqual(registry.complete("c"), ["courses", "contact", "clear"]);
    assert.equal(registry.complete("").length, 9);
    assert.deepEqual(registry.complete("x"), []);
    assert.deepEqual(registry.complete("l"), []);    // ls is hidden
    assert.deepEqual(registry.complete("su"), []);   // sudo is hidden
    assert.deepEqual(registry.complete("HE"), []);   // Tab matches case, unlike find()
});

test("명령 목록: 같은 이름을 다시 등록하면 거부하고 원래 명령을 유지한다", () => {
    const registry = registryLikeBefore();
    const original = registry.find("help");
    assert.throws(() => registry.register(visible("help", "an impostor")), /already registered: help/);
    assert.equal(registry.find("help"), original);
    assert.equal(registry.size, 16);
});

test("명령 목록: 모양이 틀린 명령은 거부하고 목록은 그대로", () => {
    const registry = registryLikeBefore();
    const bad = [
        null,
        "help",
        { description: "no name", execute: noop },
        { name: "", description: "empty", execute: noop },
        { name: "Help", description: "uppercase", execute: noop },
        { name: "two words", description: "space", execute: noop },
        { name: "1st", description: "starts with a digit", execute: noop },
        { name: "noexec", description: "no execute" },
        { name: "notfn", description: "execute is not a function", execute: "run" },
        { name: "nodesc", execute: noop },                       // listed by help but nothing to show
        { name: "blankdesc", description: "  ", execute: noop },
        { name: "hidetext", hidden: "yes", execute: noop },
        { name: "badarg", description: "x", argument: "file", execute: noop },
    ];
    for (const command of bad) {
        assert.throws(() => registry.register(command), TypeError, JSON.stringify(command));
    }
    assert.equal(registry.size, 16);
    assert.deepEqual(registry.complete("").length, 9);
});

test("명령 목록: 숨은 명령은 설명이 없어도 되고, argument는 path/directory만", () => {
    const registry = new CommandRegistry();
    registry.register(hidden("tokens"))
        .register({ ...visible("cat"), argument: "path" })
        .register({ ...visible("cd"), argument: "directory" });
    assert.equal(registry.size, 3);
});

test("명령 목록: 잠근 뒤에는 어떤 등록도 거부하고 목록은 그대로", () => {
    const registry = registryLikeBefore();
    assert.equal(registry.locked, false);
    assert.equal(registry.lock(), registry);
    assert.equal(registry.locked, true);
    assert.throws(() => registry.register(visible("uptime")), /locked/);
    assert.throws(() => registry.register(null), /locked/);    // refused before the shape is even looked at
    registry.lock();                                           // locking again changes nothing
    assert.equal(registry.locked, true);
    assert.equal(registry.size, 16);
    assert.equal(registry.find("uptime"), null);
    assert.equal(registry.complete("").length, 9);              // reading still works
});
