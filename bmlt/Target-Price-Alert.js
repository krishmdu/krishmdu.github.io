(function () {
  "use strict";

  /*
   * ==========================================================
   * TARGET PRICE ALERT
   *
   * Script ID : TP
   * ==========================================================
   */

  var SCRIPT_ID = "TP";
  var SCRIPT_NAME = "F&O Target Price Alert";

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
    alert("TP - Target Price Alert is already running.");
    return;
  }

  /*
   * ==========================================================
   * DISCOVER AVAILABLE F&O CONTRACTS
   * ==========================================================
   */

  function getAvailableContracts() {
    var rows = document.querySelectorAll(
      ".marketwatch-content .item-wrapper.draggable-item",
    );

    var contracts = [];

    rows.forEach(function (row) {
      var instrumentId = row.getAttribute("data-id") || "";

      var nameElement = row.querySelector(".name");

      var priceElement = row.querySelector(".last-price");

      if (!instrumentId || !nameElement || !priceElement) {
        return;
      }

      var name = nameElement.innerText.replace(/\s+/g, " ").trim();

      var exchange = instrumentId.split(":")[0].toUpperCase();

      // Supported F&O exchanges
      if (!["NFO", "BFO", "MCX"].includes(exchange)) {
        return;
      }

      // Options and futures only
      if (!/\b(CE|PE|FUT)$/i.test(name)) {
        return;
      }

      var price = parseFloat(priceElement.innerText.replace(/,/g, "").trim());

      if (!Number.isFinite(price)) {
        return;
      }

      contracts.push({
        id: instrumentId,
        name: name,
        price: price,
      });
    });

    return contracts;
  }

  var availableContracts = getAvailableContracts();

  if (availableContracts.length === 0) {
    alert("No F&O contracts found in the current Kite watchlist.");

    return;
  }

  /*
   * ==========================================================
   * DISPLAY AVAILABLE CONTRACTS
   * ==========================================================
   */

  var contractList = "";

  availableContracts.forEach(function (contract, index) {
    contractList +=
      index +
      1 +
      ". " +
      contract.name +
      " | LTP: " +
      contract.price.toFixed(2) +
      "\n";
  });

  var selectionInput = prompt(
    "AVAILABLE F&O CONTRACTS\n\n" +
      contractList +
      "\nEnter contract numbers (comma separated):",
    "",
  );

  if (selectionInput === null || !selectionInput.trim()) {
    return;
  }

  /*
   * ==========================================================
   * PROCESS USER SELECTION
   * ==========================================================
   */

  var selectedIndexes = selectionInput.split(",").map(function (value) {
    return parseInt(value.trim(), 10);
  });

  if (
    selectedIndexes.some(function (index) {
      return (
        !Number.isInteger(index) ||
        index < 1 ||
        index > availableContracts.length
      );
    })
  ) {
    alert("Invalid contract selection.");
    return;
  }

  selectedIndexes = [...new Set(selectedIndexes)];

  var selectedContracts = selectedIndexes.map(function (index) {
    return availableContracts[index - 1];
  });

  /*
   * ==========================================================
   * SELECT CONDITION
   * ==========================================================
   */

  var conditionInput = prompt(
    "SELECT ALERT CONDITION\n\n" +
      "1. <=  (Less than or equal)\n" +
      "2. >=  (Greater than or equal)\n" +
      "3. BOTH\n\n" +
      "Enter 1, 2 or 3:",
    "3",
  );

  if (conditionInput === null) {
    return;
  }

  var conditionChoice = conditionInput.trim();

  if (!["1", "2", "3"].includes(conditionChoice)) {
    alert("Invalid condition selection.");
    return;
  }

  /*
   * ==========================================================
   * GET TARGET PRICES
   * ==========================================================
   */

  var configurations = [];

  function getValidPrice(message) {
    var input = prompt(message, "");

    if (input === null) {
      return null;
    }

    var price = Number(input.trim());

    if (!Number.isFinite(price) || price <= 0) {
      alert("Please enter a valid positive price.");
      return undefined;
    }

    return price;
  }

  for (var i = 0; i < selectedContracts.length; i++) {
    var contract = selectedContracts[i];

    var config = {
      id: contract.id,
      name: contract.name,
      condition: conditionChoice,
      lowerTarget: null,
      upperTarget: null,
      lowerTriggered: false,
      upperTriggered: false,
    };

    /*
     * <= TARGET
     */

    if (conditionChoice === "1" || conditionChoice === "3") {
      var lowerPrice = getValidPrice(
        "Instrument: " +
          contract.name +
          "\nCurrent LTP: " +
          contract.price.toFixed(2) +
          "\n\nEnter LOWER target (<=):",
      );

      if (lowerPrice === null || lowerPrice === undefined) {
        alert("Configuration cancelled.");
        return;
      }

      config.lowerTarget = lowerPrice;
    }

    /*
     * >= TARGET
     */

    if (conditionChoice === "2" || conditionChoice === "3") {
      var upperPrice = getValidPrice(
        "Instrument: " +
          contract.name +
          "\nCurrent LTP: " +
          contract.price.toFixed(2) +
          "\n\nEnter UPPER target (>=):",
      );

      if (upperPrice === null || upperPrice === undefined) {
        alert("Configuration cancelled.");
        return;
      }

      config.upperTarget = upperPrice;
    }

    /*
     * VALIDATE BOTH TARGETS
     */

    if (
      config.lowerTarget !== null &&
      config.upperTarget !== null &&
      config.lowerTarget >= config.upperTarget
    ) {
      alert(
        "Invalid targets for " +
          contract.name +
          "\n\nThe LOWER target must be less than the UPPER target.",
      );

      return;
    }

    configurations.push(config);
  }

  /*
   * ==========================================================
   * REFRESH INTERVAL
   * ==========================================================
   */

  var refreshInput = prompt("Refresh interval (seconds):", "2");

  if (refreshInput === null) {
    return;
  }

  var refreshInterval = Number(refreshInput.trim());

  if (!Number.isFinite(refreshInterval) || refreshInterval < 1) {
    alert("Please enter a valid refresh interval of at least 1 second.");
    return;
  }

  /*
   * ==========================================================
   * CREATE TP BADGE
   * ==========================================================
   */

  var badge = document.createElement("div");

  badge.id = "kr-script-badge-" + SCRIPT_ID;

  badge.innerText = SCRIPT_ID;

  badge.title = SCRIPT_NAME + " - Click to stop";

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
    "color:#fff;" +
    "border:1px solid #fff;" +
    "border-radius:4px;" +
    "font: bold 11px Arial;" +
    "z-index:2147483647;" +
    "cursor:pointer;" +
    "box-shadow:0 1px 4px rgba(0,0,0,0.35);";

  document.body.appendChild(badge);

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

    timer: null,
  };

  /*
   * ==========================================================
   * HIGHLIGHT CSS
   * ==========================================================
   */

  var style = document.createElement("style");

  style.id = "kr-target-price-alert-style";

  style.innerHTML =
    ".kr-target-price-alert," +
    ".kr-target-price-alert .item," +
    ".kr-target-price-alert .item-info," +
    ".kr-target-price-alert .item-info-wrapper {" +
    "background:#fff59d !important;" +
    "}";

  document.head.appendChild(style);

  /*
   * ==========================================================
   * BEEP
   * ==========================================================
   */

  function beep() {
    try {
      var AudioContext = window.AudioContext || window.webkitAudioContext;

      if (!AudioContext) {
        return;
      }

      var context = new AudioContext();

      var oscillator = context.createOscillator();

      oscillator.frequency.value = 900;

      oscillator.connect(context.destination);

      oscillator.start();

      oscillator.stop(context.currentTime + 0.25);

      oscillator.onended = function () {
        context.close();
      };
    } catch (error) {
      console.log("[TP] Beep error:", error);
    }
  }

  /*
   * ==========================================================
   * FIND CURRENT WATCHLIST ROW
   * ==========================================================
   */

  function findRow(instrumentId) {
    var rows = document.querySelectorAll(
      ".marketwatch-content .item-wrapper.draggable-item",
    );

    for (var i = 0; i < rows.length; i++) {
      if (rows[i].getAttribute("data-id") === instrumentId) {
        return rows[i];
      }
    }

    return null;
  }

  /*
   * ==========================================================
   * GENERATE ALERT
   * ==========================================================
   */

  function generateAlert(config, price, condition, target) {
    console.log("----------------------------------");

    console.log("[TP] TARGET PRICE ALERT");

    console.log("[TP] Instrument:", config.name);

    console.log("[TP] Condition:", condition);

    console.log("[TP] Target:", target);

    console.log("[TP] Current LTP:", price);

    console.log("----------------------------------");

    beep();
  }

  /*
   * ==========================================================
   * MONITOR SELECTED CONTRACTS
   * ==========================================================
   */

  function scanWatchlist() {
    configurations.forEach(function (config) {
      var row = findRow(config.id);

      if (!row) {
        return;
      }

      var priceElement = row.querySelector(".last-price");

      if (!priceElement) {
        return;
      }

      var price = parseFloat(priceElement.innerText.replace(/,/g, "").trim());

      if (!Number.isFinite(price)) {
        return;
      }

      var highlight = false;

      /*
       * LOWER TARGET
       *
       * Alert when price <= target.
       */

      if (config.lowerTarget !== null) {
        if (price <= config.lowerTarget) {
          highlight = true;

          if (!config.lowerTriggered) {
            generateAlert(config, price, "<=", config.lowerTarget);

            config.lowerTriggered = true;
          }
        } else {
          config.lowerTriggered = false;
        }
      }

      /*
       * UPPER TARGET
       *
       * Alert when price >= target.
       */

      if (config.upperTarget !== null) {
        if (price >= config.upperTarget) {
          highlight = true;

          if (!config.upperTriggered) {
            generateAlert(config, price, ">=", config.upperTarget);

            config.upperTriggered = true;
          }
        } else {
          config.upperTriggered = false;
        }
      }

      /*
       * UPDATE ROW HIGHLIGHT
       */

      if (highlight) {
        row.classList.add("kr-target-price-alert");
      } else {
        row.classList.remove("kr-target-price-alert");
      }
    });
  }

  /*
   * ==========================================================
   * STOP MONITORING
   * ==========================================================
   */

  function stopMonitoring() {
    clearInterval(timer);

    document.querySelectorAll(".kr-target-price-alert").forEach(function (row) {
      row.classList.remove("kr-target-price-alert");
    });

    if (style.parentNode) {
      style.parentNode.removeChild(style);
    }

    if (badge.parentNode) {
      badge.parentNode.removeChild(badge);
    }

    delete window.__krScripts[SCRIPT_ID];

    console.log("[TP] Monitoring stopped.");

    alert("TP - Target Price Alert stopped.");
  }

  badge.addEventListener("click", stopMonitoring);

  /*
   * ==========================================================
   * START MONITORING
   * ==========================================================
   */

  console.log("==================================");

  console.log("[TP] TARGET PRICE ALERT STARTED");

  console.log("[TP] Selected contracts:", configurations.length);

  console.log("[TP] Refresh interval:", refreshInterval, "seconds");

  configurations.forEach(function (config) {
    console.log(
      "[TP] Monitoring:",
      config.name,
      "Condition:",
      config.condition === "1"
        ? "<= " + config.lowerTarget
        : config.condition === "2"
          ? ">= " + config.upperTarget
          : "<= " + config.lowerTarget + " AND >= " + config.upperTarget,
    );
  });

  console.log("==================================");

  /*
   * INITIAL SCAN
   */

  scanWatchlist();

  /*
   * CONTINUOUS MONITORING
   */

  var timer = setInterval(scanWatchlist, refreshInterval * 1000);

  /*
   * SAVE TIMER
   */

  window.__krScripts[SCRIPT_ID].timer = timer;

  console.log("[TP] Monitoring is ACTIVE.");
})();
