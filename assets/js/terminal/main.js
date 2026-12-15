// Entry point on the site (loaded by _layouts/default.html as a module): starts the terminal easter egg
// with the real page. The tests start the same Terminal with a fake page instead.
import { startTerminal } from "./terminal.js";

startTerminal({ document, window, fetch: (url, options) => window.fetch(url, options) });
