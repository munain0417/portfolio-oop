// Loads the terminal exactly as it was at the git tag before-oop, as a start function for the scenarios.
// The old file is an ordinary (non-module) script that reads the globals window, document and fetch,
// so it is run with those three passed in.
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

export const BEFORE_OOP_REF = "before-oop:assets/js/terminal.js";
const repoRoot = fileURLToPath(new URL("../..", import.meta.url));

/** Returns start({ window, document, fetch }), or throws if git or the tag is not available. */
export function loadBeforeOop() {
    const source = execFileSync("git", ["show", BEFORE_OOP_REF], { cwd: repoRoot, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
    const script = new Function("window", "document", "fetch", source);
    return ({ window, document, fetch }) => script(window, document, fetch);
}
