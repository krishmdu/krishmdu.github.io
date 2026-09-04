```javascript
(function () {
    "use strict";

    /*
     * ==========================================================
     * NIFTY + SENSEX PREMIUM RALLY ALERT
     *
     * Script ID : PR
     *
     * PR = Premium Rally
     *
     * Monitors NIFTY and SENSEX option contracts in the
     * Zerodha Kite Watchlist.
     * ==========================================================
     */


    /*
     * ==========================================================
     * SCRIPT INFORMATION
     * ==========================================================
     */

    var SCRIPT_ID = "PR";
    var SCRIPT_NAME = "NIFTY + SENSEX Premium Rally Alert";


    /*
     * ==========================================================
     * COMMON SCRIPT REGISTRY
     *
     * This allows all our bookmarklets to know which scripts
     * are currently running on the Kite page.
     * ==========================================================
     */

    if (!window.__krScripts) {
        window.__krScripts = {};
    }


    /*
     * ==========================================================
     * PREVENT DUPLICATE EXECUTION
     * ==========================================================
     */

    if (window.__krScripts[SCRIPT_ID]) {

        alert(
            "PR - Premium Rally Alert is already running."
        );

        console.log(
            "[PR] Script is already running."
        );

        return;
    }


    /*
     * ==========================================================
     * CREATE PR BADGE
     * ==========================================================
     *
     * A small PR badge appears at the bottom-right of Kite.
     *
     * Later, other bookmarklets will create their own badges.
     * ==========================================================
     */

    var badge =
        document.createElement("div");

    badge.id =
        "kr-script-badge-" + SCRIPT_ID;

    badge.innerText =
        SCRIPT_ID;

    badge.title =
        SCRIPT_NAME;

    badge.style.position =
        "fixed";

    badge.style.right =
        "10px";

    badge.style.bottom =
        "10px";

    badge.style.width =
        "22px";

    badge.style.height =
        "22px";

    badge.style.display =
        "flex";

    badge.style.alignItems =
        "center";

    badge.style.justifyContent =
        "center";

    badge.style.background =
        "#222";

    badge.style.color =
        "#fff";

    badge.style.border =
        "1px solid #fff";

    badge.style.borderRadius =
        "4px";

    badge.style.fontFamily =
        "Arial, sans-serif";

    badge.style.fontSize =
        "11px";

    badge.style.fontWeight =
        "bold";

    badge.style.lineHeight =
        "22px";

    badge.style.zIndex =
        "2147483647";

    badge.style.cursor =
        "default";

    badge.style.boxShadow =
        "0 1px 4px rgba(0,0,0,0.35)";


    /*
     * Add badge to Kite page
     */

    document.body.appendChild(
        badge
    );


    /*
     * ==========================================================
     * REGISTER SCRIPT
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
     * SCRIPT LOADED CONFIRMATION
     * ==========================================================
     */

    console.log(
        "[PR] NS-Premium-Rally-Alert.js loaded successfully."
    );


    /*
     * ==========================================================
     * CONFIGURATION
     *
     * Default values requested:
     *
     * Minimum premium       : 3.5
     * Initial rise           : 20%
     * Subsequent rise        : 15%
     * Refresh interval       : 8 seconds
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
     * TRACKING STATE
     * ==========================================================
     *
     * Each option contract is tracked independently.
     *
     * Example:
     *
     * NIFTY 25000 CE
     *
     * Baseline = 3.70
     *
     * First alert:
     *
     * 3.70 x 1.20 = 4.44
     *
     * Next alert:
     *
     * 4.44 x 1.15 = 5.106
     *
     * Next:
     *
     * 5.106 x 1.15 = 5.8719
     * ==========================================================
     */

    var tracking =
        new Map();


    /*
     * ==========================================================
     * ALERT HIGHLIGHT CSS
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

    document.head.appendChild(
        style
    );


    /*
     * ==========================================================
     * BEEP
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


            oscillator.frequency.value =
                900;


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
     * FLASH OPTION ROW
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
     * GENERATE ALERT
     * ==========================================================
     */

    function generateAlert(
        row,
        name,
        premium,
        alertLevel
    ) {

        console.log(
            "[PR] ================================"
        );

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

        console.log(
            "[PR] ================================"
        );


        /*
         * Beep
         */

        beep();


        /*
         * Highlight option row
         */

        flashRow(row);
    }


    /*
     * ==========================================================
     * SCAN KITE WATCHLIST
     * ==========================================================
     */

    function scanWatchlist() {

        var watchlist =
            document.querySelector(
                ".marketwatch-content"
            );


        /*
         * Watchlist not available
         */

        if (!watchlist) {
            return;
        }


        /*
         * Get all watchlist rows
         */

        var rows =
            watchlist.querySelectorAll(
                ".item-wrapper.draggable-item"
            );


        /*
         * Process every row
         */

        rows.forEach(
            function (row) {


                /*
                 * ------------------------------------------------
                 * Get item information
                 * ------------------------------------------------
                 */

                var info =
                    row.querySelector(
                        ".item-info"
                    );


                if (!info) {
                    return;
                }


                /*
                 * ------------------------------------------------
                 * Get contract name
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
                 * Only NIFTY and SENSEX option contracts
                 *
                 * Examples:
                 *
                 * NIFTY 25000 CE
                 * NIFTY 25000 PE
                 *
                 * NIFTY 11th AUG 25000 CE
                 *
                 * SENSEX 77500 CE
                 * SENSEX 77500 PE
                 *
                 * SENSEX 13th AUG 77500 PE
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
                 * PREMIUM BELOW MINIMUM
                 *
                 * Reset tracking.
                 *
                 * Example:
                 *
                 * Premium was tracking at 5.00
                 *
                 * If it falls below 3.50,
                 * the tracking cycle is reset.
                 * ------------------------------------------------
                 */

                if (
                    premium <
                    minimumPremium
                ) {

                    if (
                        tracking.has(name)
                    ) {

                        console.log(
                            "[PR] Tracking reset:",
                            name,
                            "Premium:",
                            premium.toFixed(2)
                        );
                    }


                    tracking.delete(
                        name
                    );


                    row.classList.remove(
                        "kr-premium-rally-alert"
                    );


                    return;
                }


                /*
                 * ------------------------------------------------
                 * START TRACKING
                 *
                 * The first observed premium at or above
                 * minimumPremium becomes the baseline.
                 *
                 * No alert is generated at this point.
                 * ------------------------------------------------
                 */

                if (
                    !tracking.has(name)
                ) {

                    var firstAlertPrice =
                        premium *
                        (
                            1 +
                            initialRisePct / 100
                        );


                    tracking.set(
                        name,
                        {
                            baseline:
                                premium,

                            nextAlertPrice:
                                firstAlertPrice
                        }
                    );


                    console.log(
                        "[PR] Tracking started:",
                        name
                    );

                    console.log(
                        "[PR] Baseline:",
                        premium.toFixed(2)
                    );

                    console.log(
                        "[PR] First alert:",
                        firstAlertPrice.toFixed(2)
                    );


                    return;
                }


                /*
                 * ------------------------------------------------
                 * GET EXISTING TRACKING STATE
                 * ------------------------------------------------
                 */

                var state =
                    tracking.get(
                        name
                    );


                /*
                 * ------------------------------------------------
                 * CHECK NEXT ALERT LEVEL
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
                     * Calculate next alert.
                     *
                     * The next alert is 15% above
                     * the previous alert level.
                     */

                    state.nextAlertPrice =
                        alertPrice *
                        (
                            1 +
                            subsequentRisePct / 100
                        );


                    console.log(
                        "[PR] Next alert:",
                        name,
                        state.nextAlertPrice.toFixed(2)
                    );
                }

            }
        );
    }


    /*
     * ==========================================================
     * STARTUP INFORMATION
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
     * FIRST SCAN
     * ==========================================================
     */

    scanWatchlist();


    /*
     * ==========================================================
     * CONTINUOUS MONITORING
     * ==========================================================
     */

    var timer =
        setInterval(
            scanWatchlist,
            refreshInterval * 1000
        );


    /*
     * Save timer in common registry
     */

    window.__krScripts[SCRIPT_ID].timer =
        timer;


    /*
     * Final confirmation
     */

    console.log(
        "[PR] Monitoring is ACTIVE."
    );

})();
```
