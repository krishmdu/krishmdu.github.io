(function () {
    "use strict";

    var SCRIPT_ID = "PR";
    var SCRIPT_NAME = "Premium Rally";

    console.log("[PR] SCRIPT LOADED");

    if (!window.__krScripts) {
        window.__krScripts = {};
    }

    if (window.__krScripts[SCRIPT_ID]) {
        alert("PR is already running.");
        return;
    }

    var badge = document.createElement("div");

    badge.id = "kr-script-badge-PR";
    badge.textContent = "PR";
    badge.title = SCRIPT_NAME;

    badge.style.cssText =
        "position:fixed;" +
        "right:10px;" +
        "bottom:10px;" +
        "width:22px;" +
        "height:22px;" +
        "display:flex;" +
        "align-items:center;" +
        "justify-content:center;" +
        "background:#222;" +
        "color:white;" +
        "border:1px solid white;" +
        "border-radius:4px;" +
        "font-family:Arial,sans-serif;" +
        "font-size:11px;" +
        "font-weight:bold;" +
        "z-index:2147483647;";

    document.body.appendChild(badge);

    window.__krScripts[SCRIPT_ID] = {
        id: SCRIPT_ID,
        name: SCRIPT_NAME,
        badge: badge
    };

    alert(
        "PR SCRIPT IS RUNNING\n\n" +
        "If you can see this message and the PR badge, " +
        "the bookmarklet is working correctly."
    );

})();
