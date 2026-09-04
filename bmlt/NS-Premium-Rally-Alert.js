(function () {
    "use strict";

    /*
     * ==========================================================
     * NIFTY + SENSEX PREMIUM RALLY ALERT
     *
     * Script ID : PR
     *
     * PR = Premium Rally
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
     * Default values:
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
     *
     * Each option contract has its own state.
     *
     * Example:
     *
     * Baseline = 3.70
     *
     * First alert =
     * 3.70 x 1.20
     * = 4.44
     *
     * Subsequent alerts:
     *
     * 4.44 x 1.15 = 5.106
     * 5.106 x 1.15 = 5.8719
     *
     * firstAlertPrice is kept separately because the row
     * highlight must remain ON until the premium falls below
     * this level.
     * ==========================================================
     */

    var tracking =
        new Map();


    /*
     * ==========================================================
     * ALERT CSS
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
     * GENERATE ALERT
     * ==========================================================
     *
     * IMPORTANT:
     *
     * We deliberately DO NOT remove the highlight after a
     * timeout.
     *
     * Once the first alert happens, the row stays highlighted
     * until the premium falls below the first alert level.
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
         * Turn ON permanent highlight
         */

        row.classList.add(
            "kr-premium-rally-alert"
        );


        /*
         * Beep
         */

        beep();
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


        if (!watchlist) {
            return;
        }


        var rows =
            watchlist.querySelectorAll(
                ".item-wrapper.draggable-item"
            );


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
                 * BELOW MINIMUM PREMIUM
                 *
                 * Reset the complete tracking cycle.
                 *
                 * The row highlight is also removed.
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
                 * EXISTING TRACKING STATE
                 *
                 * Check whether the row is currently highlighted
                 * and whether the premium has fallen below the
                 * FIRST alert level.
                 * ------------------------------------------------
                 */

                if (
                    tracking.has(name)
                ) {

                    var existingState =
                        tracking.get(name);


                    /*
                     * If first alert has already happened,
                     * keep the highlight until premium falls
                     * below that first alert level.
                     */

                    if (
                        existingState.alertTriggered &&
                        premium <
                        existingState.firstAlertPrice
                    ) {

                        row.classList.remove(
                            "kr-premium-rally-alert"
                        );


                        existingState.alertTriggered =
                            false;


                        console.log(
                            "[PR] Alert highlight OFF:",
                            name,
                            "Premium:",
                            premium.toFixed(2),
                            "First alert level:",
                            existingState.firstAlertPrice.toFixed(2)
                        );
                    }
                }


                /*
                 * ------------------------------------------------
                 * START TRACKING
                 *
                 * First observed premium at or above the minimum
                 * becomes the baseline.
                 *
                 * No alert yet.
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

                            firstAlertPrice:
                                firstAlertPrice,

                            nextAlertPrice:
                                firstAlertPrice,

                            alertTriggered:
                                false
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
                 * GET TRACKING STATE
                 * ------------------------------------------------
                 */

                var state =
                    tracking.get(name);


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
                     * Mark that the first alert has occurred.
                     *
                     * From now onwards the row remains yellow
                     * until premium falls below firstAlertPrice.
                     */

                    state.alertTriggered =
                        true;


                    /*
                     * Calculate next alert.
                     *
                     * Next alert = 15% above previous alert level.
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

