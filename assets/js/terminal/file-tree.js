// The file tree the terminal shows, built from the site data (terminal-data.json):
//
//   ~/
//   ├── about.txt          the about view
//   ├── projects/
//   │   └── <slug>.md      one per project, in the data's order (newest first); the project view
//   ├── skills.txt
//   ├── courses.txt
//   └── contact.txt
//
// Home keeps the order ls has always listed, so ls in home prints what it printed before.
// A file holds no text: it points to the same view the matching command uses (about.txt → views.about),
// so `about` and `cat about.txt` cannot drift apart, and the files follow the data when it changes.
// A project file keeps the project it was made from; the other views read context.data when read,
// so the tree must be built from the same data the commands get.
//
// Rules:
//   - a project's file name is its slug (the _showcase file name) + ".md"; a slug must match SLUG
//   - a project whose slug is missing, does not match, or is already taken is left out, with a warning;
//     the first project with a slug keeps it. The rest of the tree is built as usual
//   - the finished tree is locked: nothing can be added to it afterwards
//   - building reads the data and never changes it
import { Directory, File, FileSystem } from "./file-system.js";
import * as views from "./views.js";

export const PROJECTS_FOLDER = "projects";
export const SLUG = /^[a-z0-9][a-z0-9._-]*$/;

/**
 * data: terminal-data.json. warn: where to report a project that is left out (the browser console by default).
 * Returns a locked FileSystem.
 */
export function buildFileTree(data, { warn = console.warn } = {}) {
    const fs = new FileSystem();
    const home = fs.root;
    home.add(new File("about.txt", views.about));
    addProjects(home.add(new Directory(PROJECTS_FOLDER)), data.projects, warn);
    home.add(new File("skills.txt", views.skills));
    home.add(new File("courses.txt", views.courses));
    home.add(new File("contact.txt", views.contact));
    return fs.lock();
}

function addProjects(folder, projects, warn) {
    if (!Array.isArray(projects)) return;
    projects.forEach((project, i) => {
        const slug = project?.slug;
        const skip = (reason) => warn(`terminal: left out project ${i + 1} (${JSON.stringify(project?.title ?? "")}): ${reason}`);
        if (typeof slug !== "string" || !SLUG.test(slug)) {
            skip(`slug ${JSON.stringify(slug)} is not a file name (it must match ${SLUG})`);
            return;
        }
        const name = slug + ".md";
        if (folder.get(name)) {
            skip(`${PROJECTS_FOLDER}/${name} is already taken by an earlier project`);
            return;
        }
        folder.add(new File(name, (context) => views.project(context, project)));
    });
}
