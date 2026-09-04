```javascript
(function () {
    "use strict";

    /*
     * ==========================================================
     * NIFTY + SENSEX PREMIUM RALLY ALERT
     *
     * Script ID: PR
     * ==========================================================
     */

    var SCRIPT_ID = "PR";
    var SCRIPT_NAME = "NIFTY + SENSEX Premium Rally Alert";


    /*
     * ==========================================================
     * Common script registry
     * ==========================================================
     */

    if (!window.__krScripts) {
        window.__krScripts = {};
    }


    /*
     * ==========================================================
     * Prevent duplicate execution
     * ==========================================================
     */

    if (window.__krScripts[SCRIPT_ID]) {

        alert("PR - Premium Rally Alert is already running.");

        console.log(
            "[PR] Script is already running."
        );

        return;
    }


    /*
     * ==========================================================
     * Create PR badge
     * ==========================================================
     */

    var badge = document.createElement("div");

    badge.id = "kr-script-badge-" + SCRIPT_ID;

    badge.innerText = SCRIPT_ID;

    badge.title = SCRIPT_NAME;

    badge.style.position = "fixed";
    badge.style.right = "10px";
    badge.style.bottom = "10px";

    badge.style.width = "22px";
    badge.style.height = "22px";

    badge.style.display = "flex";
    badge.style.alignItems = "center";
    badge.style.justifyContent = "center";

    badge.style.background = "#222";
    badge.style.color = "#fff";

    badge.style.border = "1px solid #fff";
    badge.style.borderRadius = "4px";

    badge.style.fontFamily = "Arial, sans-serif";
    badge.style.fontSize = "11px";
    badge.style.fontWeight = "bold";

    badge.style.lineHeight = "22px";

    badge.style.zIndex = "2147483647";

    badge.style.cursor = "default";

    badge.style.boxShadow =
        "0 1px 4px rgba(0,0,0,0.35)";


    /*
     * Add badge to page
     */

    document.body.appendChild(badge);


    /*
     * ==========================================================
     * Register script
     * ==========================================================
     */

    window.__krScripts[SCRIPT_ID] = {
        id: SCRIPT_ID,
        name: SCRIPT_NAME,
        badge: badge,
        startedAt: new Date(),
        timer: null
    };


    /*
     * ==========================================================
     * STARTUP CONFIRMATION
     * ==========================================================
     *
     * If you see this prompt, we know the script is definitely
     * running.
     */

    console.log(
        "[PR] NS-Premium-Rally-Alert.js loaded successfully."
    );


    /*
     * ==========================================================
     * Configuration
     * ==========================================================
     */

    var minimumPremium =
        Number(
            prompt(
                "Minimum premium:",
                "3.5"
            )
        );

    if (!minimumPremium) {
        minimumPremium = 3.5;
    }


    var initialRisePct =
        Number(
            prompt(
                "Initial rise %:",
                "20"
            )
        );

    if (!initialRisePct) {
        initialRisePct = 20;
    }


    var subsequentRisePct =
        Number(
            prompt(
                "Subsequent rise %:",
                "15"
            )
        );

    if (!subsequentRisePct) {
        subsequentRisePct = 15;
    }


    var refreshInterval =
        Number(
            prompt(
                "Refresh interval (seconds):",
                "8"
            )
        );

    if (!refreshInterval) {
        refreshInterval = 8;
    }


    /*
     * ==========================================================
     * Internal tracking
     * ==========================================================
     *
     * Each option contract has its own tracking information.
     */

    var tracking = new Map();


    /*
     * ==========================================================
     * Alert CSS
     * ==========================================================
     */

    var style =
        document.createElement("style");

    style.id =
        "kr-premium-rally-style";

    style.innerHTML =
        ".kr-premium-rally-alert," +
        ".kr-premium-rally-alert .item," +
        ".kr-premium-rally-alert .item-info," +
        ".kr-premium-rally-alert .item-info-wrapper {" +
        "background:#fff59d !important;" +
        "}";

    document.head.appendChild(style);


    /*
     * ==========================================================
     * Beep
     * ==========================================================
     */

    function beep() {

        try {

            var AudioContext =
                window.AudioContext ||
                window.webkitAudioContext;

            if (!AudioContext) {
                return;
            }

            var context =
                new AudioContext();

            var oscillator =
                context.createOscillator();

            oscillator.frequency.value = 900;

            oscillator.connect(
                context.destination
            );

            oscillator.start();

            oscillator.stop(
                context.currentTime + 0.25
            );

            oscillator.onended =
                function () {

                    context.close();

                };

        } catch (error) {

            console.log(
                "[PR] Beep error:",
                error
            );
        }
    }


    /*
     * ==========================================================
     * Flash option row
     * ==========================================================
     */

    function flashRow(row) {

        row.classList.add(
            "kr-premium-rally-alert"
        );

        setTimeout(
            function () {

                row.classList.remove(
                    "kr-premium-rally-alert"
                );

            },
            500
        );
    }


    /*
     * ==========================================================
     * Generate alert
     * ==========================================================
     */

    function generateAlert(
        row,
        name,
        premium,
        alertLevel
    ) {

        console.log(
            "[PR] PREMIUM RALLY ALERT"
        );

        console.log(
            "[PR] Option:",
            name
        );

        console.log(
            "[PR] Current premium:",
            premium.toFixed(2)
        );

        console.log(
            "[PR] Alert level:",
            alertLevel.toFixed(2)
        );

        beep();

        flashRow(row);
    }


    /*
     * ==========================================================
     * Scan Watchlist
     * ==========================================================
     */

    function scanWatchlist() {

        var watchlist =
            document.querySelector(
                ".marketwatch-content"
            );


        if (!watchlist) {
            return;
        }


        var rows =
            watchlist.querySelectorAll(
                ".item-wrapper.draggable-item"
            );


        rows.forEach(
            function (row) {

                var info =
                    row.querySelector(
                        ".item-info"
                    );


                if (!info) {
                    return;
                }


                /*
                 * ------------------------------------------------
                 * Get option name
                 * ------------------------------------------------
                 */

                var nameElement =
                    info.querySelector(
                        ".name"
                    );


                if (!nameElement) {
                    return;
                }


                var name =
                    nameElement.innerText.trim();


                /*
                 * ------------------------------------------------
                 * Only NIFTY and SENSEX options
                 * ------------------------------------------------
                 */

                var isOption =
                    /^(NIFTY|SENSEX)\s+\d+.*\b(CE|PE)$/i.test(
                        name
                    );


                if (!isOption) {
                    return;
                }


                /*
                 * ------------------------------------------------
                 * Get current premium
                 * ------------------------------------------------
                 */

                var priceElement =
                    info.querySelector(
                        ".last-price"
                    );


                if (!priceElement) {
                    return;
                }


                var premium =
                    parseFloat(
                        priceElement.textContent
                            .replace(/,/g, "")
                            .trim()
                    );


                if (isNaN(premium)) {
                    return;
                }


                /*
                 * ------------------------------------------------
                 * Premium below minimum
                 *
                 * Reset tracking.
                 * ------------------------------------------------
                 */

                if (
                    premium <
                    minimumPremium
                ) {

                    tracking.delete(name);

                    row.classList.remove(
                        "kr-premium-rally-alert"
                    );

                    return;
                }


                /*
                 * ------------------------------------------------
                 * Start tracking
                 *
                 * No alert yet.
                 * ------------------------------------------------
                 */

                if (!tracking.has(name)) {

                    var firstAlertPrice =
                        premium *
                        (
                            1 +
                            initialRisePct / 100
                        );


                    tracking.set(
                        name,
                        {
                            baseline: premium,
                            nextAlertPrice: firstAlertPrice
                        }
                    );


                    console.log(
                        "[PR] Tracking started:",
                        name,
                        "Baseline:",
                        premium.toFixed(2),
                        "First alert:",
                        firstAlertPrice.toFixed(2)
                    );


                    return;
                }


                /*
                 * ------------------------------------------------
                 * Existing tracking
                 * ------------------------------------------------
                 */

                var state =
                    tracking.get(name);


                /*
                 * ------------------------------------------------
                 * Check next alert level
                 * ------------------------------------------------
                 */

                if (
                    premium >=
                    state.nextAlertPrice
                ) {

                    var alertPrice =
                        state.nextAlertPrice;


                    /*
                     * Generate alert
                     */

                    generateAlert(
                        row,
                        name,
                        premium,
                        alertPrice
                    );


                    /*
                     * Calculate next alert
                     */

                    state.nextAlertPrice =
                        alertPrice *
                        (
                            1 +
                            subsequentRisePct / 100
                        );


                    console.log(
                        "[PR] Next alert for",
                        name,
                        ":",
                        state.nextAlertPrice.toFixed(2)
                    );
                }

            }
        );
    }


    /*
     * ==========================================================
     * START
     * ==========================================================
     */

    console.log(
        "=============================================="
    );

    console.log(
        "[PR] NIFTY + SENSEX Premium Rally Alert STARTED"
    );

    console.log(
        "=============================================="
    );

    console.log(
        "[PR] Script ID:",
        SCRIPT_ID
    );

    console.log(
        "[PR] Minimum premium:",
        minimumPremium
    );

    console.log(
        "[PR] Initial rise %:",
        initialRisePct
    );

    console.log(
        "[PR] Subsequent rise %:",
        subsequentRisePct
    );

    console.log(
        "[PR] Refresh interval:",
        refreshInterval,
        "seconds"
    );

    console.log(
        "=============================================="
    );


    /*
     * ==========================================================
     * First scan
     * ==========================================================
     */

    scanWatchlist();


    /*
     * ==========================================================
     * Continue monitoring
     * ==========================================================
     */

    var timer =
        setInterval(
            scanWatchlist,
            refreshInterval * 1000
        );


    /*
     * Save timer in registry
     */

    window.__krScripts[SCRIPT_ID].timer =
        timer;


    console.log(
        "[PR] Monitoring is active."
    );

})();
```
