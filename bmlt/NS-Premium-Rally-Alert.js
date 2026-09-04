(function () {
  "use strict";

  /************************************************************
   * NIFTY + SENSEX Premium Rally Alert
   *
   * Monitors NIFTY and SENSEX option contracts in the
   * Zerodha Kite Watchlist.
   *
   * Logic:
   *
   * 1. When premium reaches the minimum threshold,
   *    start tracking that option.
   *
   * 2. First alert when premium rises by INITIAL_RISE_PCT
   *    from the tracking baseline.
   *
   * 3. After the first alert, every NEXT_RISE_PCT increase
   *    from the previous alert level generates another alert.
   *
   * 4. If premium falls below the minimum threshold,
   *    tracking is reset.
   ************************************************************/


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

    FLASH_INTERVAL: 500,
  };


  /************************************************************
   * Internal State
   *
   * Each option contract gets its own state.
   *
   * Example:
   *
   * NIFTY 25000 CE
   *   baseline = 3.70
   *   nextAlert = 4.44
   *
   * After alert:
   *   nextAlert = 5.106
   ************************************************************/

  const tracking = new Map();


  /************************************************************
   * Inject CSS
   ************************************************************/

  const style = document.createElement("style");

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
      console.log("Beep error:", e);
    }
  }


  /************************************************************
   * Flash the row
   *
   * The yellow highlight remains while the option is being
   * tracked. This flash makes every new alert noticeable.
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
      "🚨 PREMIUM RALLY ALERT",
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
       *
       * Examples:
       *
       * NIFTY 25000 CE
       * NIFTY 25000 PE
       * NIFTY 11th AUG 25000 CE
       *
       * SENSEX 77500 CE
       * SENSEX 77500 PE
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
       * Reset this option completely.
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
       * We do NOT alert here.
       *
       * This premium becomes the baseline.
       ******************************************************/

      if (!tracking.has(name)) {

        const firstAlertPrice =
          premium *
          (1 + CONFIG.INITIAL_RISE_PCT / 100);


        tracking.set(name, {
          baseline: premium,
          nextAlertPrice: firstAlertPrice,
        });


        console.log(
          "📈 Tracking started:",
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
         * Alert 1 = 4.44
         *
         * Next =
         * 4.44 × 1.15
         * = 5.106
         *
         * Next =
         * 5.106 × 1.15
         * = 5.8719
         ****************************************************/

        state.nextAlertPrice =
          alertPrice *
          (1 + CONFIG.SUBSEQUENT_RISE_PCT / 100);


        console.log(
          "Next alert:",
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
    "NIFTY + SENSEX Premium Rally Alert Started"
  );

  console.log(
    "=============================================="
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

  setInterval(
    scanWatchlist,
    CONFIG.REFRESH_INTERVAL * 1000
  );

})();
