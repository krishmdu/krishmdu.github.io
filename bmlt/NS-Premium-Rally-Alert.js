```javascript
(function () {
  "use strict";

  /************************************************************
   * NIFTY + SENSEX PREMIUM RALLY ALERT
   *
   * Script ID: PR
   *
   * PR = Premium Rally
   ************************************************************/

  const SCRIPT_ID = "PR";
  const SCRIPT_NAME = "NIFTY + SENSEX Premium Rally Alert";


  /************************************************************
   * STARTUP TEST
   *
   * This should ALWAYS appear in the browser console when
   * the JavaScript is successfully loaded.
   ************************************************************/

  console.log(
    "=============================================="
  );

  console.log(
    "[PR] NS-Premium-Rally-Alert.js LOADED"
  );

  console.log(
    "=============================================="
  );


  /************************************************************
   * Create common script registry
   *
   * Other bookmarklets will use the same registry later.
   ************************************************************/

  if (!window.__krScripts) {
    window.__krScripts = {};
  }


  /************************************************************
   * Prevent duplicate execution
   ************************************************************/

  if (window.__krScripts[SCRIPT_ID]) {

    console.log(
      "[PR] Script is already running."
    );

    alert(
      "PR - Premium Rally Alert is already running."
    );

    return;
  }


  /************************************************************
   * Create the PR badge
   ************************************************************/

  function createBadge() {

    const badge =
      document.createElement("div");

    badge.id =
      "kr-script-badge-" + SCRIPT_ID;

    badge.textContent =
      SCRIPT_ID;

    badge.title =
      SCRIPT_NAME;

    badge.style.cssText = `
      position: fixed;
      right: 10px;
      bottom: 10px;

      width: 22px;
      height: 22px;

      display: flex;
      align-items: center;
      justify-content: center;

      background: #222;
      color: #fff;

      border: 1px solid #fff;
      border-radius: 4px;

      font-family: Arial, sans-serif;
      font-size: 11px;
      font-weight: bold;

      line-height: 22px;

      z-index: 2147483647;

      cursor: default;

      box-shadow:
        0 1px 4px rgba(0, 0, 0, 0.35);
    `;

    document.body.appendChild(badge);

    return badge;
  }


  /************************************************************
   * Register this script
   ************************************************************/

  const badge = createBadge();

  window.__krScripts[SCRIPT_ID] = {

    id: SCRIPT_ID,

    name: SCRIPT_NAME,

    badge: badge,

    startedAt: new Date(),

    timer: null
  };


  /************************************************************
   * Configuration
   *
   * Your requested defaults:
   *
   * Minimum premium       = 3.5
   * Initial rise          = 20%
   * Subsequent rise       = 15%
   * Refresh interval      = 8 seconds
   ************************************************************/

  const CONFIG = {

    MIN_PREMIUM:
      Number(
        prompt(
          "Minimum premium:",
          "3.5"
        )
      ) || 3.5,


    INITIAL_RISE_PCT:
      Number(
        prompt(
          "Initial rise %:",
          "20"
        )
      ) || 20,


    SUBSEQUENT_RISE_PCT:
      Number(
        prompt(
          "Subsequent rise %:",
          "15"
        )
      ) || 15,


    REFRESH_INTERVAL:
      Number(
        prompt(
          "Refresh interval (seconds):",
          "8"
        )
      ) || 8,


    FLASH_INTERVAL: 500
  };


  /************************************************************
   * Internal tracking
   *
   * Each option contract gets its own state.
   *
   * Example:
   *
   * NIFTY 25000 CE
   * ----------------
   * baseline       = 3.70
   * first alert    = 4.44
   *
   * after alert:
   *
   * next alert     = 5.106
   ************************************************************/

  const tracking =
    new Map();


  /************************************************************
   * Inject CSS for alert highlight
   ************************************************************/

  const style =
    document.createElement("style");

  style.id =
    "kr-premium-rally-style";

  style.textContent = `
    .kr-premium-rally-alert,
    .kr-premium-rally-alert .item,
    .kr-premium-rally-alert .item-info,
    .kr-premium-rally-alert .item-info-wrapper {
        background: #fff59d !important;
    }
  `;

  document.head.appendChild(style);


  /************************************************************
   * Beep
   ************************************************************/

  function beep() {

    try {

      const AudioCtx =
        window.AudioContext ||
        window.webkitAudioContext;

      if (!AudioCtx) {
        return;
      }

      const ctx =
        new AudioCtx();

      const oscillator =
        ctx.createOscillator();

      const gain =
        ctx.createGain();

      oscillator.frequency.value =
        900;

      oscillator.connect(gain);

      gain.connect(
        ctx.destination
      );

      oscillator.start();

      oscillator.stop(
        ctx.currentTime + 0.25
      );

      oscillator.onended =
        function () {
          ctx.close();
        };

    } catch (error) {

      console.log(
        "[PR] Beep error:",
        error
      );
    }
  }


  /************************************************************
   * Flash alert row
   ************************************************************/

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
      CONFIG.FLASH_INTERVAL
    );
  }


  /************************************************************
   * Generate alert
   ************************************************************/

  function generateAlert(
    row,
    name,
    premium,
    alertLevel
  ) {

    console.log(
      "[PR] 🚨 PREMIUM RALLY ALERT"
    );

    console.log(
      "    Option      :",
      name
    );

    console.log(
      "    Current     :",
      premium.toFixed(2)
    );

    console.log(
      "    Alert level :",
      alertLevel.toFixed(2)
    );


    beep();

    flashRow(row);
  }


  /************************************************************
   * Scan Kite Watchlist
   ************************************************************/

  function scanWatchlist() {

    const watchlist =
      document.querySelector(
        ".marketwatch-content"
      );


    if (!watchlist) {

      console.log(
        "[PR] Watchlist not found."
      );

      return;
    }


    const rows =
      watchlist.querySelectorAll(
        ".item-wrapper.draggable-item"
      );


    rows.forEach(
      function (row) {

        const info =
          row.querySelector(
            ".item-info"
          );


        if (!info) {
          return;
        }


        /******************************************************
         * Get option name
         ******************************************************/

        const nameElement =
          info.querySelector(
            ".name"
          );


        if (!nameElement) {
          return;
        }


        const name =
          nameElement.innerText.trim();


        /******************************************************
         * Only NIFTY and SENSEX options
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
         ******************************************************/

        const isOption =
          /^(NIFTY|SENSEX)\s+\d+.*\b(CE|PE)$/i.test(
            name
          );


        if (!isOption) {
          return;
        }


        /******************************************************
         * Get current premium
         ******************************************************/

        const priceElement =
          info.querySelector(
            ".last-price"
          );


        if (!priceElement) {
          return;
        }


        const premium =
          parseFloat(
            priceElement.textContent
              .replace(/,/g, "")
              .trim()
          );


        if (isNaN(premium)) {
          return;
        }


        /******************************************************
         * Premium below minimum
         *
         * Reset tracking.
         ******************************************************/

        if (
          premium <
          CONFIG.MIN_PREMIUM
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


          tracking.delete(name);


          row.classList.remove(
            "kr-premium-rally-alert"
          );


          return;
        }


        /******************************************************
         * Start tracking
         *
         * IMPORTANT:
         *
         * There is NO alert here.
         *
         * The first observed premium at or above the
         * minimum becomes the baseline.
         ******************************************************/

        if (
          !tracking.has(name)
        ) {

          const firstAlertPrice =
            premium *
            (
              1 +
              CONFIG.INITIAL_RISE_PCT / 100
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
            "[PR] 📈 Tracking started:",
            name
          );

          console.log(
            "    Baseline    :",
            premium.toFixed(2)
          );

          console.log(
            "    First alert :",
            firstAlertPrice.toFixed(2)
          );


          return;
        }


        /******************************************************
         * Existing tracking
         ******************************************************/

        const state =
          tracking.get(name);


        /******************************************************
         * Has the premium reached the next alert level?
         ******************************************************/

        if (
          premium >=
          state.nextAlertPrice
        ) {

          const alertPrice =
            state.nextAlertPrice;


          /****************************************************
           * Generate alert
           ****************************************************/

          generateAlert(
            row,
            name,
            premium,
            alertPrice
          );


          /****************************************************
           * Calculate next alert
           *
           * Example:
           *
           * Alert 1 = 4.44
           *
           * Alert 2 =
           * 4.44 × 1.15
           * = 5.106
           *
           * Alert 3 =
           * 5.106 × 1.15
           * = 5.8719
           ****************************************************/

          state.nextAlertPrice =
            alertPrice *
            (
              1 +
              CONFIG.SUBSEQUENT_RISE_PCT / 100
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


  /************************************************************
   * START
   ************************************************************/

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
    "[PR] Script ID          :",
    SCRIPT_ID
  );

  console.log(
    "[PR] Minimum premium    :",
    CONFIG.MIN_PREMIUM
  );

  console.log(
    "[PR] Initial rise %     :",
    CONFIG.INITIAL_RISE_PCT
  );

  console.log(
    "[PR] Subsequent rise %  :",
    CONFIG.SUBSEQUENT_RISE_PCT
  );

  console.log(
    "[PR] Refresh interval   :",
    CONFIG.REFRESH_INTERVAL,
    "seconds"
  );

  console.log(
    "=============================================="
  );


  /************************************************************
   * First scan
   ************************************************************/

  scanWatchlist();


  /************************************************************
   * Continue monitoring
   ************************************************************/

  const timer =
    setInterval(
      scanWatchlist,
      CONFIG.REFRESH_INTERVAL * 1000
    );


  /************************************************************
   * Store timer in common registry
   ************************************************************/

  window.__krScripts[SCRIPT_ID].timer =
    timer;


  console.log(
    `[PR] Monitoring every ${CONFIG.REFRESH_INTERVAL} seconds.`
  );

})();
```
