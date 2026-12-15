// The file tree built from the site data. What the files show is compared with the screens recorded from
// the old terminal (golden.json): site-data.json is the recorded data with a slug added to each project.
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { buildFileTree, SLUG } from "../assets/js/terminal/file-tree.js";
import { Directory, File, NO_SUCH_FILE } from "../assets/js/terminal/file-system.js";
import { TextCleaner } from "../assets/js/terminal/text.js";
import { decodeEntities } from "./helpers/fake-dom.js";
import { MemoryOutput } from "./helpers/memory-output.js";

const json = (path) => JSON.parse(readFileSync(new URL(`fixtures/${path}`, import.meta.url), "utf8"));
const SITE_DATA = json("site-data.json");
const RECORDED_DATA = json("before-oop/terminal-data.json");
const golden = new Map(json("before-oop/golden.json").scenarios.map((s) => [s.id, s]));
const text = new TextCleaner(decodeEntities);

/** Builds the tree from a copy of the data and keeps the warnings. */
function build(data = structuredClone(SITE_DATA)) {
    const warnings = [];
    const fs = buildFileTree(data, { warn: (message) => warnings.push(message) });
    return { fs, data, warnings, projects: fs.root.get("projects") };
}

/** What reading a file prints, as golden.json stores it: text lines and styled lines. */
function read(file, data) {
    const output = new MemoryOutput();
    file.write({ output, data, text });
    return { text: output.text(), styled: output.styled() };
}

/** A recorded screen without its first line (the echoed command). */
const recorded = (id) => ({ text: golden.get(id).output.slice(1), styled: golden.get(id).styled.slice(1) });

const names = (folder) => folder.list().map((entry) => entry.name);

test("데이터 준비: site-data.json은 기록 데이터에 slug만 붙인 것", () => {
    const withoutSlugs = structuredClone(SITE_DATA);
    withoutSlugs.projects.forEach((p) => delete p.slug);
    assert.deepEqual(withoutSlugs, RECORDED_DATA);
    assert.deepEqual(SITE_DATA.projects.map((p) => p.slug),
        ["jepa-latent-dimensions", "cardiovascular-disease-prediction", "ml-lab"]);
});

test("파일 트리: 홈의 이름·순서·종류가 예전 ls 출력과 같다 (golden: ls)", () => {
    const { fs, warnings } = build();
    const lsLine = golden.get("ls").styled[1].parts;     // [class, "about.txt   "], [term-dir, "projects/   "], ...
    assert.deepEqual(
        fs.root.list().map((e) => [e.isDirectory() ? "term-dir" : "", e.name + (e.isDirectory() ? "/" : "")]),
        lsLine.map(([className, label]) => [className, label.trim()]),
    );
    assert.deepEqual(warnings, []);
});

test("파일 트리: projects/ 안은 slug.md, projects 명령과 같은 순서(최신 먼저)", () => {
    const { projects } = build();
    assert.equal(projects.path(), "~/projects");
    assert.deepEqual(names(projects),
        ["jepa-latent-dimensions.md", "cardiovascular-disease-prediction.md", "ml-lab.md"]);
    assert.ok(projects.list().every((entry) => !entry.isDirectory()));
});

test("파일 내용: 홈의 파일은 같은 이름의 명령과 똑같이 보인다 (golden: about, skills, courses, contact, cat-about)", () => {
    const { fs, data } = build();
    for (const [file, id] of [["about.txt", "about"], ["skills.txt", "skills"], ["courses.txt", "courses"], ["contact.txt", "contact"]]) {
        assert.deepEqual(read(fs.root.get(file), data), recorded(id), file);
    }
    assert.deepEqual(read(fs.root.get("about.txt"), data), recorded("cat-about"));
});

test("파일 내용: 프로젝트 파일들을 차례로 읽으면 projects 출력에서 그룹 제목과 빈 줄만 빠진 것 (golden: projects)", () => {
    const { projects, data } = build();
    const screen = recorded("projects");
    const isProjectLine = (_, i) => !screen.text[i].startsWith("# ") && screen.text[i] !== "";
    const files = projects.list().map((file) => read(file, data));
    assert.deepEqual(files.flatMap((f) => f.text), screen.text.filter(isProjectLine));
    assert.deepEqual(files.flatMap((f) => f.styled), screen.styled.filter(isProjectLine));
    assert.match(files[2].text[0], /^ml-lab\b/);        // each file is one project, starting at its title
});

test("파일 내용: 데이터를 바꾸면 다시 만들지 않아도 내용이 따라 바뀐다", () => {
    const { fs, data } = build();
    data.skills = ["Rust"];
    assert.deepEqual(read(fs.root.get("skills.txt"), data).text, ["Rust"]);
});

test("잘못된 slug: 그 프로젝트만 빠지고 경고, 나머지는 정상", () => {
    const bad = [undefined, null, 42, "", "ML-Lab", "ml lab", "ml/lab", "../ml-lab", ".hidden", "-dash", "ml-lab.md/x", "한글"];
    for (const slug of bad) {
        const data = structuredClone(SITE_DATA);
        if (slug === undefined) delete data.projects[1].slug;
        else data.projects[1].slug = slug;
        const { fs, projects, warnings } = build(data);
        assert.deepEqual(names(projects), ["jepa-latent-dimensions.md", "ml-lab.md"], String(slug));
        assert.equal(warnings.length, 1, String(slug));
        assert.match(warnings[0], /^terminal: left out project 2 \("HUFSCARE: Multimodal Cardiovascular Risk Prediction"\): slug .* is not a file name/);
        assert.equal(fs.root.list().length, 5);
    }
});

test("중복 slug: 먼저 나온 프로젝트가 이름을 갖고, 뒤의 것만 빠지며 경고", () => {
    const data = structuredClone(SITE_DATA);
    data.projects[2].slug = "jepa-latent-dimensions";
    const { projects, warnings } = build(data);
    assert.deepEqual(names(projects), ["jepa-latent-dimensions.md", "cardiovascular-disease-prediction.md"]);
    assert.equal(read(projects.get("jepa-latent-dimensions.md"), data).text[0].startsWith("Concept-Level"), true);
    assert.deepEqual(warnings, ['terminal: left out project 3 ("ml-lab"): projects/jepa-latent-dimensions.md is already taken by an earlier project']);
});

test("slug가 없는 기록 데이터: 프로젝트 파일만 없고 홈은 그대로 (그래서 템플릿에 slug를 추가함)", () => {
    const { fs, projects, warnings } = build(structuredClone(RECORDED_DATA));
    assert.deepEqual(names(projects), []);
    assert.equal(warnings.length, 3);
    assert.deepEqual(names(fs.root), ["about.txt", "projects", "skills.txt", "courses.txt", "contact.txt"]);
});

test("프로젝트가 없거나 목록이 아니면 빈 projects/ 폴더, 경고 없음", () => {
    for (const projectsValue of [undefined, null, [], {}, "ml-lab"]) {
        const data = structuredClone(SITE_DATA);
        data.projects = projectsValue;
        const { projects, warnings } = build(data);
        assert.deepEqual(names(projects), [], String(projectsValue));
        assert.deepEqual(warnings, []);
    }
});

test("확장: 데이터에 프로젝트를 하나 넣으면 코드 수정 없이 파일이 생기고 읽힌다", () => {
    const data = structuredClone(SITE_DATA);
    data.projects.splice(1, 0, {
        title: "Tiny Parser", slug: "tiny-parser", group: data.projects[0].group, status: "Done",
        summary: "A parser for a small language.", tags: ["Rust"], repo: "https://github.com/example/tiny-parser",
    });
    const { fs, projects, warnings } = build(data);
    assert.deepEqual(warnings, []);
    assert.deepEqual(names(projects),
        ["jepa-latent-dimensions.md", "tiny-parser.md", "cardiovascular-disease-prediction.md", "ml-lab.md"]);
    const { entry } = fs.resolve("~/projects/tiny-parser.md");
    assert.deepEqual(read(entry, data).text, [
        "Tiny Parser  (Done)",
        "  A parser for a small language.",
        "  tags: Rust",
        "  https://github.com/example/tiny-parser",
    ]);
});

test("잠금: 다 만든 트리에는 아무것도 더할 수 없고 트리는 그대로", () => {
    const { fs, projects } = build();
    assert.equal(fs.locked, true);
    assert.throws(() => fs.root.add(new File("secret.txt", () => {})), /~ is read-only/);
    assert.throws(() => projects.add(new File("injected.md", () => {})), /~\/projects is read-only/);
    assert.throws(() => fs.root.add(new Directory("tmp")), /read-only/);
    assert.deepEqual(names(fs.root), ["about.txt", "projects", "skills.txt", "courses.txt", "contact.txt"]);
    assert.equal(names(projects).length, 3);
    assert.deepEqual(fs.resolve("projects/injected.md"), { error: NO_SUCH_FILE });
});

test("상태 유지: 트리를 만들고 모든 파일을 읽어도 원본 데이터는 그대로", () => {
    const { fs, data } = build();
    const readAll = (folder) => folder.list().forEach((e) => e.isDirectory() ? readAll(e) : read(e, data));
    readAll(fs.root);
    assert.deepEqual(data, SITE_DATA);
});

test("slug 규칙: 저장소의 _showcase 파일 이름은 모두 규칙에 맞는다 (새 프로젝트가 빠지지 않게)", () => {
    const files = readdirSync(new URL("../_showcase/", import.meta.url)).filter((name) => name.endsWith(".md"));
    assert.ok(files.length >= 3);
    for (const file of files) assert.match(file.replace(/\.md$/, ""), SLUG, file);
});
