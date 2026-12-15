// The path cases follow the rule table in notes/05-design.md, section 4, one row at a time.
import test from "node:test";
import assert from "node:assert/strict";
import {
    Directory, Entry, File, FileSystem, HOME_NAME, NO_SUCH_FILE, NOT_A_DIRECTORY,
} from "../assets/js/terminal/file-system.js";

const noop = () => {};

// The tree from the design (section 2), with a stand-in content for each file.
const siteTree = () => {
    const fs = new FileSystem();
    const { root } = fs;
    root.add(new File("about.txt", noop));
    const projects = root.add(new Directory("projects"));
    ["jepa-latent-dimensions.md", "cardiovascular-disease-prediction.md", "ml-lab.md"]
        .forEach((name) => projects.add(new File(name, noop)));
    ["skills.txt", "courses.txt", "contact.txt"].forEach((name) => root.add(new File(name, noop)));
    return { fs, root, projects };
};

/** The path of what `path` resolves to from `from`, or the error. */
const where = (fs, path, from) => {
    const result = fs.resolve(path, from);
    return result.error ? result.error : result.entry.path();
};

// ----- entries -----

test("파일 트리: 경로는 홈(~)부터 이름을 /로 잇는다", () => {
    const { root, projects } = siteTree();
    assert.equal(root.path(), "~");
    assert.equal(root.name, HOME_NAME);
    assert.equal(root.parent, null);
    assert.equal(projects.path(), "~/projects");
    assert.equal(projects.get("ml-lab.md").path(), "~/projects/ml-lab.md");
    assert.equal(projects.get("ml-lab.md").parent, projects);
});

test("파일 트리: 폴더와 파일을 구분한다", () => {
    const { root, projects } = siteTree();
    assert.equal(root.isDirectory(), true);
    assert.equal(projects.isDirectory(), true);
    assert.equal(root.get("about.txt").isDirectory(), false);
});

test("파일 트리: list()는 추가한 순서대로", () => {
    const { root, projects } = siteTree();
    assert.deepEqual(root.list().map((e) => e.name),
        ["about.txt", "projects", "skills.txt", "courses.txt", "contact.txt"]);
    assert.deepEqual(projects.list().map((e) => e.name),
        ["jepa-latent-dimensions.md", "cardiovascular-disease-prediction.md", "ml-lab.md"]);
});

test("파일 트리: list()로 받은 배열을 바꿔도 폴더는 그대로", () => {
    const { root } = siteTree();
    const copy = root.list();
    copy.pop();
    copy.push(new File("injected.txt", noop));
    copy[0] = null;
    assert.deepEqual(root.list().map((e) => e.name),
        ["about.txt", "projects", "skills.txt", "courses.txt", "contact.txt"]);
    assert.equal(root.get("injected.txt"), null);
});

test("파일 트리: 이름과 부모는 밖에서 바꿀 수 없다", () => {
    const { root, projects } = siteTree();
    const file = root.get("about.txt");
    assert.throws(() => { file.name = "hacked.txt"; }, TypeError);
    assert.throws(() => { file.parent = projects; }, TypeError);
    assert.equal(file.path(), "~/about.txt");
});

test("파일 트리: get은 이름이 정확히 같을 때만, 객체 기본 속성 이름은 찾지 못한다", () => {
    const { root } = siteTree();
    for (const name of ["About.txt", "about", "constructor", "toString", "__proto__", "hasOwnProperty"]) {
        assert.equal(root.get(name), null, name);
    }
});

test("파일 트리: 파일을 읽으면 내용 함수가 같은 context로 한 번 불린다", () => {
    const calls = [];
    const file = new File("about.txt", (context) => calls.push(context));
    const context = { output: "out", data: "data" };
    file.write(context);
    assert.deepEqual(calls, [context]);
    assert.equal(calls[0], context);
});

// ----- refused -----

test("파일 트리: 잘못된 이름의 항목은 만들 수 없다", () => {
    for (const bad of ["", ".", "..", "a/b", "/", "projects/", "two words", "tab\there", "line\nbreak", null, undefined, 42]) {
        assert.throws(() => new File(bad, noop), TypeError, JSON.stringify(bad));
        assert.throws(() => new Directory(bad), TypeError, JSON.stringify(bad));
    }
});

test("파일 트리: Entry는 직접 만들 수 없고, 파일에는 내용 함수가 있어야 한다", () => {
    assert.throws(() => new Entry("x"), /only a base/);
    for (const content of [undefined, null, "text", {}]) {
        assert.throws(() => new File("x.txt", content), /content function/, String(content));
    }
});

test("파일 트리: add는 같은 이름을 거부하고 원래 항목을 유지한다", () => {
    const { root } = siteTree();
    const original = root.get("about.txt");
    const impostor = new File("about.txt", noop);
    assert.throws(() => root.add(impostor), /already has about\.txt/);
    assert.throws(() => root.add(new Directory("about.txt")), /already has about\.txt/);
    assert.equal(root.get("about.txt"), original);
    assert.equal(impostor.parent, null);
    assert.equal(root.list().length, 5);
});

test("파일 트리: 이미 부모가 있는 항목은 다른 폴더에 넣을 수 없다", () => {
    const { root, projects } = siteTree();
    const about = root.get("about.txt");
    assert.throws(() => projects.add(about), /already in ~/);
    assert.throws(() => root.add(about), /already in ~/);
    assert.equal(about.parent, root);
    assert.equal(projects.get("about.txt"), null);
    assert.equal(projects.list().length, 3);
});

test("파일 트리: 폴더를 자기 자신이나 자기 안에 넣을 수 없다 (트리가 고리가 되지 않음)", () => {
    const { root, projects } = siteTree();
    const deeper = projects.add(new Directory("deeper"));
    assert.throws(() => root.add(root), /inside itself/);
    assert.throws(() => deeper.add(root), /inside itself/);      // root has no parent, but is an ancestor
    assert.equal(root.parent, null);
    assert.equal(deeper.list().length, 0);
    assert.equal(deeper.path(), "~/projects/deeper");
});

test("파일 트리: 항목이 아닌 것은 add할 수 없다", () => {
    const { root } = siteTree();
    for (const bad of [null, "about.txt", { name: "fake.txt", parent: null }]) {
        assert.throws(() => root.add(bad), TypeError, String(bad));
    }
    assert.equal(root.list().length, 5);
});

// ----- paths (design section 4) -----

test("경로: ~ / ~/x /x 는 루트(홈)부터", () => {
    const { fs, projects } = siteTree();
    assert.equal(where(fs, "~", projects), "~");
    assert.equal(where(fs, "/", projects), "~");
    assert.equal(where(fs, "~/about.txt", projects), "~/about.txt");
    assert.equal(where(fs, "/about.txt", projects), "~/about.txt");
    assert.equal(where(fs, "~/projects/ml-lab.md", projects), "~/projects/ml-lab.md");
});

test("경로: 그 밖은 현재 폴더부터", () => {
    const { fs, root, projects } = siteTree();
    assert.equal(where(fs, "ml-lab.md", projects), "~/projects/ml-lab.md");
    assert.equal(where(fs, "about.txt", projects), NO_SUCH_FILE);      // it is in ~, not here
    assert.equal(where(fs, "projects/ml-lab.md", root), "~/projects/ml-lab.md");
    assert.equal(where(fs, "projects"), "~/projects");                  // from defaults to the root
});

test("경로: . 은 그대로, .. 은 부모, 루트의 부모는 루트", () => {
    const { fs, root, projects } = siteTree();
    assert.equal(where(fs, ".", projects), "~/projects");
    assert.equal(where(fs, "..", projects), "~");
    assert.equal(where(fs, "../projects", projects), "~/projects");
    assert.equal(where(fs, "../about.txt", projects), "~/about.txt");
    assert.equal(where(fs, "..", root), "~");
    assert.equal(where(fs, "../../..", projects), "~");
    assert.equal(where(fs, "/../projects/./ml-lab.md", root), "~/projects/ml-lab.md");
});

test("경로: 빈 조각(겹친 /, 끝의 /)은 무시하고, 빈 경로는 현재 폴더", () => {
    const { fs, root, projects } = siteTree();
    assert.equal(where(fs, "projects//", root), "~/projects");
    assert.equal(where(fs, "projects/", root), "~/projects");
    assert.equal(where(fs, "//projects///ml-lab.md", projects), "~/projects/ml-lab.md");
    assert.equal(where(fs, "~/", projects), "~");
    assert.equal(where(fs, "", projects), "~/projects");
});

test("경로: 중간 조각이 파일이거나 파일 뒤에 / 가 오면 Not a directory", () => {
    const { fs, root } = siteTree();
    for (const path of ["about.txt/x", "about.txt/", "about.txt/.", "about.txt/..", "~/about.txt/", "projects/ml-lab.md/x"]) {
        assert.equal(where(fs, path, root), NOT_A_DIRECTORY, path);
    }
});

test("경로: 없는 이름은 No such file or directory (처음 막힌 곳 기준)", () => {
    const { fs, root, projects } = siteTree();
    for (const path of ["missing", "missing/about.txt", "projects/missing.md", "~/missing/", "../missing"]) {
        assert.equal(where(fs, path, projects), NO_SUCH_FILE, path);
    }
    assert.equal(where(fs, "missing/about.txt/x", root), NO_SUCH_FILE);
});

test("경로: 대소문자를 구분한다", () => {
    const { fs, root } = siteTree();
    for (const path of ["About.txt", "PROJECTS", "Projects/ml-lab.md", "projects/ML-LAB.md"]) {
        assert.equal(where(fs, path, root), NO_SUCH_FILE, path);
    }
});

test("경로: ~ 는 맨 앞에서만 홈이다", () => {
    const { fs, root } = siteTree();
    assert.equal(where(fs, "projects/~", root), NO_SUCH_FILE);
    assert.equal(where(fs, "~about.txt", root), NO_SUCH_FILE);
    assert.equal(where(fs, "./~", root), NO_SUCH_FILE);
});

test("경로: 결과는 { entry } 또는 { error } 중 하나", () => {
    const { fs, projects } = siteTree();
    assert.deepEqual(Object.keys(fs.resolve("~/projects")), ["entry"]);
    assert.equal(fs.resolve("~/projects").entry, projects);
    assert.deepEqual(fs.resolve("nope"), { error: NO_SUCH_FILE });
    assert.deepEqual(fs.resolve("about.txt/"), { error: NOT_A_DIRECTORY });
});

test("경로: 해석해도 트리는 그대로", () => {
    const { fs, root, projects } = siteTree();
    const shape = (dir) => dir.list().map((e) => e.isDirectory() ? { [e.name]: shape(e) } : e.name);
    const before = JSON.stringify(shape(root));
    for (const path of ["~", "/", "..", "../..", "projects/new.md", "about.txt/x", "a//b", "new/", "constructor"]) {
        fs.resolve(path, projects);
        fs.resolve(path, root);
    }
    assert.equal(JSON.stringify(shape(root)), before);
});

test("경로: 이 트리의 폴더에서만 시작할 수 있다", () => {
    const { fs, root } = siteTree();
    const other = new FileSystem();
    const stray = new Directory("stray");
    assert.throws(() => fs.resolve("x", root.get("about.txt")), /read from a folder/);
    assert.throws(() => fs.resolve("x", other.root), /not in this file system/);
    assert.throws(() => fs.resolve("x", stray), /not in this file system/);
    assert.throws(() => fs.resolve("x", null), /read from a folder/);
    assert.throws(() => fs.resolve(undefined, root), /must be a string/);
});

// ----- lock -----

test("잠금: lock() 뒤에는 깊은 폴더까지 add를 거부하고 트리는 그대로", () => {
    const { fs, root, projects } = siteTree();
    const deeper = projects.add(new Directory("deeper"));
    assert.equal(fs.locked, false);
    assert.equal(fs.lock(), fs);
    assert.equal(fs.locked, true);
    for (const folder of [root, projects, deeper]) {
        assert.equal(folder.locked, true, folder.path());
        const file = new File("new.txt", noop);
        assert.throws(() => folder.add(file), /is read-only/, folder.path());
        assert.equal(file.parent, null);
        assert.equal(folder.get("new.txt"), null);
    }
    assert.equal(root.list().length, 5);
    assert.equal(fs.lock(), fs);                     // locking again changes nothing
});

test("잠금: 잠긴 트리도 경로 해석은 그대로, 트리 밖 폴더는 잠기지 않음", () => {
    const { fs } = siteTree();
    const stray = new Directory("stray");
    fs.lock();
    assert.equal(where(fs, "../projects/ml-lab.md", fs.root.get("projects")), "~/projects/ml-lab.md");
    assert.equal(stray.locked, false);
    stray.add(new File("ok.txt", noop));
    assert.equal(stray.list().length, 1);
});

// ----- completion -----

test("경로 완성: 마지막 / 뒤의 글자로 시작하는 항목, 앞부분은 입력한 그대로", () => {
    const { fs, root, projects } = siteTree();
    assert.deepEqual(fs.complete("a", root), ["about.txt"]);
    assert.deepEqual(fs.complete("projects/m", root), ["projects/ml-lab.md"]);
    assert.deepEqual(fs.complete("~/pro", projects), ["~/projects/"]);
    assert.deepEqual(fs.complete("../p", projects), ["../projects/"]);
    assert.deepEqual(fs.complete("./c", root), ["./courses.txt", "./contact.txt"]);
    assert.deepEqual(fs.complete("/s", projects), ["/skills.txt"]);
    assert.deepEqual(fs.complete("projects", root), ["projects/"]);              // a folder ends with "/"
});

test("경로 완성: 빈 조각이면 그 폴더의 모든 항목을 추가한 순서대로", () => {
    const { fs, root, projects } = siteTree();
    assert.deepEqual(fs.complete("", root), ["about.txt", "projects/", "skills.txt", "courses.txt", "contact.txt"]);
    assert.deepEqual(fs.complete("", projects),
        ["jepa-latent-dimensions.md", "cardiovascular-disease-prediction.md", "ml-lab.md"]);
    assert.deepEqual(fs.complete("projects/", root),
        ["projects/jepa-latent-dimensions.md", "projects/cardiovascular-disease-prediction.md", "projects/ml-lab.md"]);
});

test("경로 완성: directoriesOnly면 폴더만", () => {
    const { fs, root, projects } = siteTree();
    assert.deepEqual(fs.complete("", root, { directoriesOnly: true }), ["projects/"]);
    assert.deepEqual(fs.complete("a", root, { directoriesOnly: true }), []);
    assert.deepEqual(fs.complete("", projects, { directoriesOnly: true }), []);
});

test("경로 완성: 앞부분이 폴더가 아니거나 없으면 후보 없음, 대소문자 구분", () => {
    const { fs, root } = siteTree();
    for (const partial of ["about.txt/", "about.txt/x", "nope/", "nope/a", "P", "Projects/", "~", "x"]) {
        assert.deepEqual(fs.complete(partial, root), [], partial);
    }
});

test("경로 완성: 트리를 바꾸지 않고, 이 트리의 폴더에서만 시작", () => {
    const { fs, root } = siteTree();
    const copy = fs.complete("", root);
    copy.push("injected");
    assert.equal(root.list().length, 5);
    assert.throws(() => fs.complete("a", new FileSystem().root), /not in this file system/);
    assert.throws(() => fs.complete(null, root), /must be a string/);
});
