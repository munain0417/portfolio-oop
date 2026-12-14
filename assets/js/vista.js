// Vista mode toggle: adds/removes `vista` on <html>; styles live in assets/css/vista.css.
// The saved choice is applied before first paint by a tiny inline script in _layouts/default.html,
// so this file only wires up the button and remembers the choice.
(function () {
    "use strict";

    var KEY = "site-theme";
    var html = document.documentElement;
    var buttons = document.querySelectorAll("[data-vista-toggle]");

    function save(on) {
        try {
            if (on) localStorage.setItem(KEY, "vista");
            else localStorage.removeItem(KEY);
        } catch (e) { /* private mode / storage disabled: the toggle still works for this page view */ }
    }

    function sync() {
        var on = html.classList.contains("vista");
        for (var i = 0; i < buttons.length; i++) {
            buttons[i].setAttribute("aria-pressed", on ? "true" : "false");
            buttons[i].title = on ? "Back to the normal theme" : "Vista mode";
        }
    }

    function set(on) {
        html.classList.toggle("vista", on);
        save(on);
        sync();
        return on;
    }

    function toggle() {
        return set(!html.classList.contains("vista"));
    }

    for (var i = 0; i < buttons.length; i++) {
        buttons[i].addEventListener("click", toggle);
    }
    sync();

    // used by the terminal's hidden `vista` command
    window.siteVista = { toggle: toggle, set: set, isOn: function () { return html.classList.contains("vista"); } };
})();
