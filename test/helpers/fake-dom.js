// A tiny fake DOM with only the parts the terminal touches, so the terminal can run in Node.
// It is not a browser: no CSS, layout, real focus rings or scrolling. Those are checked by hand.

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: "\u00a0", times: "\u00d7" };

// What a browser does when it parses text written to innerHTML (enough for this site's data).
// Also the decoder the unit tests give to TextCleaner in place of the browser's.
export function decodeEntities(s) {
    return String(s).replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, e) => {
        if (e[0] !== "#") return ENTITIES[e] ?? match;
        const hex = e[1] === "x" || e[1] === "X";
        return String.fromCodePoint(hex ? parseInt(e.slice(2), 16) : Number(e.slice(1)));
    });
}

export class FakeText {
    constructor(text) {
        this.nodeType = 3;
        this.data = String(text);
        this.parentNode = null;
    }
    get textContent() { return this.data; }
}

export class FakeElement {
    constructor(ownerDocument, tagName) {
        this.ownerDocument = ownerDocument;
        this.nodeType = 1;
        this.tagName = tagName.toUpperCase();
        this.childNodes = [];
        this.parentNode = null;
        this.attributes = {};
        this.listeners = {};
        this.className = "";
        this.id = "";
        this.hidden = false;
        this.value = "";
        this.isContentEditable = false;
        this.scrollTop = 0;
        this.scrollHeight = 0;
        this.offsetWidth = 0;
        const el = this;
        this.classList = {
            contains: (c) => el.className.split(/\s+/).includes(c),
            add: (c) => { if (!el.classList.contains(c)) el.className = (el.className + " " + c).trim(); },
            remove: (c) => { el.className = el.className.split(/\s+/).filter((x) => x && x !== c).join(" "); },
        };
    }

    appendChild(node) {
        this.childNodes.push(node);
        node.parentNode = this;
        return node;
    }
    get children() { return this.childNodes.filter((n) => n instanceof FakeElement); }

    get textContent() { return this.childNodes.map((n) => n.textContent).join(""); }
    set textContent(text) {
        this.childNodes = [];
        if (text !== "" && text != null) this.appendChild(new FakeText(text));
    }
    // Only plain text with entities is ever written to innerHTML (the decoder trick and "&times;").
    set innerHTML(html) {
        const text = decodeEntities(html);
        this.textContent = text;
        this.value = text;
    }

    setAttribute(name, value) { this.attributes[name] = String(value); }
    getAttribute(name) { return Object.hasOwn(this.attributes, name) ? this.attributes[name] : null; }
    hasAttribute(name) { return Object.hasOwn(this.attributes, name); }

    addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }

    // Dispatches an event that bubbles to the document, like a real keydown/click/submit.
    dispatch(type, props = {}) {
        const event = {
            type, target: this, defaultPrevented: false,
            key: undefined, shiftKey: false, ctrlKey: false, metaKey: false, altKey: false,
            ...props,
            preventDefault() { this.defaultPrevented = true; },
        };
        for (let node = this; node; node = node.parentNode) {
            for (const fn of node.listeners[type] || []) fn.call(node, event);
        }
        for (const fn of this.ownerDocument.listeners[type] || []) fn.call(this.ownerDocument, event);
        return event;
    }

    focus() { this.ownerDocument.activeElement = this; }
    blur() { if (this.ownerDocument.activeElement === this) this.ownerDocument.activeElement = this.ownerDocument.body; }
    closest() { return null; }

    // Supports the two selector forms used here: ".class" and "[attribute]".
    matches(selector) {
        if (selector.startsWith(".")) return this.classList.contains(selector.slice(1));
        const attr = /^\[([\w-]+)\]$/.exec(selector);
        return attr ? this.hasAttribute(attr[1]) : false;
    }
    querySelector(selector) {
        for (const child of this.children) {
            if (child.matches(selector)) return child;
            const found = child.querySelector(selector);
            if (found) return found;
        }
        return null;
    }
}

export class FakeDocument {
    constructor() {
        this.listeners = {};
        this.documentElement = new FakeElement(this, "html");
        this.body = this.documentElement.appendChild(new FakeElement(this, "body"));
        this.activeElement = this.body;
    }
    createElement(tagName) { return new FakeElement(this, tagName); }
    createTextNode(text) { return new FakeText(text); }
    addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }
    querySelector(selector) { return this.documentElement.querySelector(selector); }
}

/**
 * A page that has the terminal's opener button and one unrelated text field, as on the real site.
 * fetchMode: "ok" (data arrives at once), "slow" (arrives when release() is called), "fail".
 * vista: whether window.siteVista (assets/js/vista.js) exists.
 */
export function createFakePage({ data, fetchMode = "ok", vista = true } = {}) {
    const document = new FakeDocument();

    const opener = document.body.appendChild(document.createElement("button"));
    opener.setAttribute("data-terminal-open", "");
    opener.setAttribute("data-terminal-src", "/portfolio-oop/assets/terminal-data.json");
    opener.setAttribute("aria-expanded", "false");
    const otherField = document.body.appendChild(document.createElement("input"));

    let release;
    const arrived = new Promise((resolve) => { release = resolve; });
    const fetchCalls = [];
    const fetch = (url, options) => {
        fetchCalls.push(url);
        if (fetchMode === "fail") return Promise.reject(new Error("network error"));
        const response = { ok: true, status: 200, json: () => Promise.resolve(structuredClone(data)) };
        return fetchMode === "slow" ? arrived.then(() => response) : Promise.resolve(response);
    };

    const vistaState = { on: false };
    const window = {
        getSelection: () => "",
        siteVista: vista ? {
            set: (on) => (vistaState.on = Boolean(on)),
            toggle: () => (vistaState.on = !vistaState.on),
        } : undefined,
    };

    return { document, window, fetch, opener, otherField, vistaState, fetchCalls, release };
}
