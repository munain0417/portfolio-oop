// Token-highlighted intro line (About Me).
// - Hover a token: its ID shows (pure CSS).
// - Tap/click a token: toggles its ID (for touch screens, where there is no hover).
// - "Show token IDs" button: shows every ID at once (also the keyboard / screen-reader path).
(function () {
    "use strict";

    function init(root) {
        var tokens = root.querySelectorAll(".tok");
        var toggle = root.querySelector(".token-intro-toggle");

        function clearActive(except) {
            for (var i = 0; i < tokens.length; i++) {
                if (tokens[i] !== except) tokens[i].classList.remove("is-active");
            }
        }

        for (var i = 0; i < tokens.length; i++) {
            tokens[i].addEventListener("click", function (e) {
                e.stopPropagation();
                clearActive(this);
                this.classList.toggle("is-active");
            });
        }

        document.addEventListener("click", function () { clearActive(null); });
        document.addEventListener("keydown", function (e) {
            if (e.key === "Escape") clearActive(null);
        });

        if (toggle) {
            toggle.addEventListener("click", function () {
                var on = root.classList.toggle("show-ids");
                toggle.setAttribute("aria-pressed", on ? "true" : "false");
                toggle.textContent = on ? "Hide token IDs" : "Show token IDs";
                clearActive(null);
            });
        }
    }

    function start() {
        var roots = document.querySelectorAll("[data-token-intro]");
        for (var i = 0; i < roots.length; i++) init(roots[i]);
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", start);
    } else {
        start();
    }
})();
