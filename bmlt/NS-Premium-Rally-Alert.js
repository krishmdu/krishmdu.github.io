```javascript
(function () {
  "use strict";

  /************************************************************
   * SCRIPT ID
   *
   * Every custom bookmarklet will have its own 2-character ID.
   *
   * PR = Premium Rally
   ************************************************************/

  const SCRIPT_ID = "PR";
  const SCRIPT_NAME = "NIFTY + SENSEX Premium Rally Alert";


  /************************************************************
   * Running Script Registry
   *
   * This registry lives on the Kite page itself.
   *
   * It allows different bookmarklets to know which of our
   * custom scripts are already running.
   ************************************************************/

  if (!window.__krScripts) {
    window.__krScripts = {};
  }


  /************************************************************
   * Prevent the same script from running twice
   ************************************************************/

  if (window.__krScripts[SCRIPT_ID]) {

    console.log(
      `[${SCRIPT_ID}] ${SCRIPT_NAME} is already running.`
    );

    return;
  }


  /************************************************************
   * Create the badge
   ************************************************************/

  function createBadge() {

    const badge = document.createElement("div");

    badge.id = `kr-script-badge-${SCRIPT_ID}`;

    badge.textContent = SCRIPT_ID;

    badge.title = SCRIPT_NAME;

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

      box-shadow: 0 1px 4px rgba(0, 0, 0, 0.35);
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
    startedAt: new Date()
  };


  /************************************************************
   * Configuration
   ************************************************************/

  const CONFIG = {

    MIN_PREMIUM:
      Number(
        prompt("Minimum premium:", "3.5")
      ) || 3.5,

    INITIAL_RISE_PCT:
      Number(
        prompt("Initial rise %:", "20")
      ) || 20,

    SUBSEQUENT_RISE_PCT:
      Number(
        prompt("Subsequent rise %:", "15")
      ) || 15,

    REFRESH_INTERVAL:
      Number(
        prompt("Refresh interval (seconds):", "8")
      ) || 8,

    FLASH_INTERVAL: 500
  };


  /************************************************************
   * Internal State
   *
   * Each option contract has its own tracking state.
   ************************************************************/

  const tracking = new Map();


  /************************************************************
   * Inject CSS
   ************************************************************/

  const style = document.createElement("style");

  style.id = "kr-premium-rally-style";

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

      if (!AudioCtx) return;

      const ctx = new AudioCtx();

      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();

      oscillator.frequency.value = 900;

      oscillator.connect(gain);
      gain.connect(ctx.destination);

      oscillator.start();

      oscillator.stop(
        ctx.currentTime + 0.25
      );

      oscillator.onended = function () {
        ctx.close();
      };

    } catch (e) {

      console.log(
        `[${SCRIPT_ID}] Beep error:`,
        e
      );

    }
  }


  /************************************************************
   * Flash the row
   ************************************************************/

  function flashRow(row) {

    row.classList.add(
      "kr-premium-rally-alert"
    );

    setTimeout(function () {

      row.classList.remove(
        "kr-premium-rally-alert"
      );

    }, CONFIG.FLASH_INTERVAL);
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
      `[${SCRIPT_ID}] 🚨 PREMIUM RALLY ALERT`,
      name,
      "Premium:",
      premium.toFixed(2),
      "Alert level:",
      alertLevel.toFixed(2)
    );

    beep();

    flashRow(row);
  }


  /************************************************************
   * Scan Watchlist
   ************************************************************/

  function scanWatchlist() {

    const watchlist =
      document.querySelector(
        ".marketwatch-content"
      );

    if (!watchlist) {
      return;
    }


    const rows =
      watchlist.querySelectorAll(
        ".item-wrapper.draggable-item"
      );


    rows.forEach(function (row) {

      const info =
        row.querySelector(".item-info");

      if (!info) {
        return;
      }


      /******************************************************
       * Get option name
       ******************************************************/

      const nameElement =
        info.querySelector(".name");

      if (!nameElement) {
        return;
      }

      const name =
        nameElement.innerText.trim();


      /******************************************************
       * Only NIFTY and SENSEX option contracts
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
        info.querySelector(".last-price");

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
       * Below minimum premium
       *
       * Reset tracking completely.
       ******************************************************/

      if (premium < CONFIG.MIN_PREMIUM) {

        tracking.delete(name);

        row.classList.remove(
          "kr-premium-rally-alert"
        );

        return;
      }


      /******************************************************
       * Start tracking
       *
       * No alert is generated here.
       *
       * The current premium becomes the baseline.
       ******************************************************/

      if (!tracking.has(name)) {

        const firstAlertPrice =
          premium *
          (1 + CONFIG.INITIAL_RISE_PCT / 100);


        tracking.set(name, {

          baseline: premium,

          nextAlertPrice: firstAlertPrice

        });


        console.log(
          `[${SCRIPT_ID}] 📈 Tracking started:`,
          name,
          "Baseline:",
          premium.toFixed(2),
          "First alert:",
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
       * Has premium reached the next alert level?
       ******************************************************/

      if (
        premium >= state.nextAlertPrice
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
         * Calculate next alert level
         *
         * Example:
         *
         * First alert = 4.44
         *
         * Next =
         * 4.44 × 1.15
         * = 5.106
         ****************************************************/

        state.nextAlertPrice =
          alertPrice *
          (1 + CONFIG.SUBSEQUENT_RISE_PCT / 100);


        console.log(
          `[${SCRIPT_ID}] Next alert:`,
          name,
          state.nextAlertPrice.toFixed(2)
        );
      }

    });
  }


  /************************************************************
   * Start
   ************************************************************/

  console.clear();

  console.log(
    "=============================================="
  );

  console.log(
    `[${SCRIPT_ID}] ${SCRIPT_NAME} Started`
  );

  console.log(
    "=============================================="
  );

  console.log(
    "Script ID           :",
    SCRIPT_ID
  );

  console.log(
    "Minimum premium     :",
    CONFIG.MIN_PREMIUM
  );

  console.log(
    "Initial rise %      :",
    CONFIG.INITIAL_RISE_PCT
  );

  console.log(
    "Subsequent rise %   :",
    CONFIG.SUBSEQUENT_RISE_PCT
  );

  console.log(
    "Refresh interval    :",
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
   * Store timer in registry
   *
   * This is useful for future scripts because it gives us
   * the ability to stop/cleanup a running script later.
   ************************************************************/

  window.__krScripts[SCRIPT_ID].timer = timer;

})();
```
