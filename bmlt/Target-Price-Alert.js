(async function () {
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
   * SEARCHABLE INSTRUMENT SELECTION POPUP
   * ==========================================================
   */

  function selectContracts(contracts) {
    return new Promise(function (resolve) {
      var selected = new Map();
      var overlay = document.createElement("div");
      var panel = document.createElement("div");
      var title = document.createElement("div");
      var subtitle = document.createElement("div");
      var search = document.createElement("input");
      var results = document.createElement("div");
      var selectedTitle = document.createElement("div");
      var selectedList = document.createElement("div");
      var footer = document.createElement("div");
      var cancelButton = document.createElement("button");
      var continueButton = document.createElement("button");
      var closed = false;

      overlay.style.cssText =
        "position:fixed;inset:0;background:rgba(0,0,0,.58);z-index:2147483646;" +
        "display:flex;align-items:center;justify-content:center;padding:16px;";
      panel.style.cssText =
        "width:min(540px,96vw);max-height:85vh;background:#fff;color:#222;" +
        "border-radius:10px;box-shadow:0 12px 40px rgba(0,0,0,.35);padding:18px;" +
        "display:flex;flex-direction:column;font:14px Arial,sans-serif;";
      title.textContent = "Select F&O instruments";
      title.style.cssText = "font-size:19px;font-weight:700;margin-bottom:6px;";
      subtitle.textContent =
        "Type to search, then click an instrument. You can select multiple.";
      subtitle.style.cssText =
        "font-size:12px;color:#666;margin-bottom:12px;line-height:1.4;";
      search.type = "search";
      search.placeholder = "Search NIFTY, BANKNIFTY, GOLDM, strike, etc.";
      search.autocomplete = "off";
      search.style.cssText =
        "box-sizing:border-box;width:100%;padding:11px 12px;border:1px solid #bbb;" +
        "border-radius:6px;font-size:14px;outline:none;margin-bottom:9px;";
      results.style.cssText =
        "overflow-y:auto;min-height:90px;max-height:260px;border:1px solid #e2e2e2;" +
        "border-radius:6px;";
      selectedTitle.style.cssText = "font-weight:700;margin:13px 0 7px;";
      selectedList.style.cssText =
        "display:flex;flex-wrap:wrap;gap:6px;max-height:100px;overflow-y:auto;";
      footer.style.cssText =
        "display:flex;justify-content:flex-end;gap:8px;margin-top:16px;";
      [cancelButton, continueButton].forEach(function (button) {
        button.type = "button";
        button.style.cssText =
          "border:0;border-radius:6px;padding:10px 16px;font-weight:700;cursor:pointer;";
      });
      cancelButton.textContent = "Cancel";
      cancelButton.style.background = "#eee";
      continueButton.textContent = "Continue (0)";
      continueButton.style.background = "#1677d2";
      continueButton.style.color = "#fff";
      continueButton.disabled = true;
      continueButton.style.opacity = ".5";

      function getLivePrice(contract) {
        var rows = document.querySelectorAll(
          ".marketwatch-content .item-wrapper.draggable-item",
        );
        for (var i = 0; i < rows.length; i++) {
          if (rows[i].getAttribute("data-id") === contract.id) {
            var priceElement = rows[i].querySelector(".last-price");
            if (priceElement) {
              var livePrice = parseFloat(
                priceElement.innerText.replace(/,/g, "").trim(),
              );
              if (Number.isFinite(livePrice)) return livePrice;
            }
          }
        }
        return contract.price;
      }

      function finish(value) {
        if (closed) return;
        closed = true;
        document.removeEventListener("keydown", onKeyDown, true);
        if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
        resolve(value);
      }

      function onKeyDown(event) {
        if (event.key === "Escape") finish(null);
      }

      function renderSelected() {
        selectedList.innerHTML = "";
        selected.forEach(function (contract) {
          var tag = document.createElement("span");
          var label = document.createElement("span");
          var remove = document.createElement("button");
          tag.style.cssText =
            "display:inline-flex;align-items:center;gap:6px;background:#e8f2ff;" +
            "border:1px solid #b9d7f5;border-radius:16px;padding:5px 8px;font-size:12px;";
          label.textContent = contract.name;
          remove.textContent = "×";
          remove.title = "Remove " + contract.name;
          remove.style.cssText =
            "border:0;background:transparent;color:#245b91;font-size:17px;cursor:pointer;padding:0 2px;";
          remove.addEventListener("click", function () {
            selected.delete(contract.id);
            renderSelected();
            renderResults();
          });
          tag.appendChild(label);
          tag.appendChild(remove);
          selectedList.appendChild(tag);
        });
        selectedTitle.textContent =
          "Selected instruments (" + selected.size + ")";
        continueButton.textContent = "Continue (" + selected.size + ")";
        continueButton.disabled = selected.size === 0;
        continueButton.style.opacity = selected.size === 0 ? ".5" : "1";
      }

      function renderResults() {
        results.innerHTML = "";
        var query = search.value.trim().toLowerCase();
        var matches = contracts.filter(function (contract) {
          return !query || contract.name.toLowerCase().includes(query);
        });
        if (!matches.length) {
          var empty = document.createElement("div");
          empty.textContent = "No matching instruments found.";
          empty.style.cssText = "padding:16px;color:#777;text-align:center;";
          results.appendChild(empty);
          return;
        }
        matches.forEach(function (contract) {
          var item = document.createElement("button");
          var textWrap = document.createElement("span");
          var name = document.createElement("span");
          var price = document.createElement("span");
          var isSelected = selected.has(contract.id);
          item.type = "button";
          item.style.cssText =
            "box-sizing:border-box;width:100%;display:flex;justify-content:space-between;" +
            "align-items:center;gap:10px;text-align:left;padding:10px 11px;border:0;" +
            "border-bottom:1px solid #eee;cursor:pointer;background:" +
            (isSelected ? "#eaf5ea" : "#fff") +
            ";color:#222;";
          textWrap.style.cssText =
            "display:flex;flex-direction:column;gap:3px;min-width:0;";
          name.textContent = contract.name;
          name.style.cssText = "font-weight:600;overflow-wrap:anywhere;";
          price.textContent = "LTP: " + getLivePrice(contract).toFixed(2);
          price.style.cssText = "font-size:11px;color:#666;";
          textWrap.appendChild(name);
          textWrap.appendChild(price);
          var state = document.createElement("span");
          state.textContent = isSelected ? "✓ Selected" : "+ Select";
          state.style.cssText =
            "white-space:nowrap;font-size:12px;color:" +
            (isSelected ? "#16803b" : "#1677d2") +
            ";font-weight:700;";
          item.appendChild(textWrap);
          item.appendChild(state);
          item.addEventListener("click", function () {
            if (selected.has(contract.id)) selected.delete(contract.id);
            else selected.set(contract.id, contract);
            renderSelected();
            renderResults();
          });
          results.appendChild(item);
        });
      }

      search.addEventListener("input", renderResults);
      cancelButton.addEventListener("click", function () {
        finish(null);
      });
      continueButton.addEventListener("click", function () {
        if (selected.size)
          finish(
            Array.from(selected.values()).map(function (contract) {
              return {
                id: contract.id,
                name: contract.name,
                price: getLivePrice(contract),
              };
            }),
          );
      });
      overlay.addEventListener("click", function (event) {
        if (event.target === overlay) finish(null);
      });
      document.addEventListener("keydown", onKeyDown, true);

      footer.appendChild(cancelButton);
      footer.appendChild(continueButton);
      panel.appendChild(title);
      panel.appendChild(subtitle);
      panel.appendChild(search);
      panel.appendChild(results);
      panel.appendChild(selectedTitle);
      panel.appendChild(selectedList);
      panel.appendChild(footer);
      overlay.appendChild(panel);
      document.body.appendChild(overlay);
      renderSelected();
      renderResults();
      search.focus();
    });
  }

  var selectedContracts = await selectContracts(availableContracts);

  if (!selectedContracts || selectedContracts.length === 0) {
    return;
  }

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
