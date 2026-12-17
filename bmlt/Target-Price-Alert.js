(async function () {
  "use strict";

  var SCRIPT_ID = "TP";
  var SCRIPT_NAME = "F&O Target Price Alert";

  if (!window.__krScripts) window.__krScripts = {};

  if (window.__krScripts[SCRIPT_ID]) {
    alert("TP - Target Price Alert is already running.");
    return;
  }

  // ----------------------------------------------------------
  // DISCOVER AVAILABLE F&O CONTRACTS
  // ----------------------------------------------------------

  function getAvailableContracts() {
    var rows = document.querySelectorAll(
      ".marketwatch-content .item-wrapper.draggable-item",
    );
    var contracts = [];

    rows.forEach(function (row) {
      var id = row.getAttribute("data-id") || "";
      var nameElement = row.querySelector(".name");
      var priceElement = row.querySelector(".last-price");

      if (!id || !nameElement || !priceElement) return;

      var name = nameElement.innerText.replace(/\s+/g, " ").trim();
      var exchange = id.split(":")[0].toUpperCase();

      if (!["NFO", "BFO", "MCX"].includes(exchange)) return;
      if (!/\b(CE|PE|FUT)$/i.test(name)) return;

      var price = parseFloat(priceElement.innerText.replace(/,/g, "").trim());
      if (!Number.isFinite(price)) return;

      contracts.push({ id: id, name: name, price: price });
    });

    return contracts;
  }

  var availableContracts = getAvailableContracts();

  if (!availableContracts.length) {
    alert("No F&O contracts found in the current Kite watchlist.");
    return;
  }

  // ----------------------------------------------------------
  // SEARCHABLE INSTRUMENT SELECTION
  // ----------------------------------------------------------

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
              var price = parseFloat(
                priceElement.innerText.replace(/,/g, "").trim(),
              );

              if (Number.isFinite(price)) return price;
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
            "border:0;background:transparent;color:#245b91;font-size:17px;" +
            "cursor:pointer;padding:0 2px;";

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
          var state = document.createElement("span");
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

          state.textContent = isSelected ? "✓ Selected" : "+ Select";
          state.style.cssText =
            "white-space:nowrap;font-size:12px;color:" +
            (isSelected ? "#16803b" : "#1677d2") +
            ";font-weight:700;";

          textWrap.appendChild(name);
          textWrap.appendChild(price);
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
        if (selected.size) {
          finish(
            Array.from(selected.values()).map(function (contract) {
              return {
                id: contract.id,
                name: contract.name,
                price: getLivePrice(contract),
              };
            }),
          );
        }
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

  if (!selectedContracts || !selectedContracts.length) return;

  // ----------------------------------------------------------
  // SINGLE-SCREEN ALERT CONFIGURATION
  // ----------------------------------------------------------

  function configureAlerts(contracts) {
    return new Promise(function (resolve) {
      var overlay = document.createElement("div");
      var panel = document.createElement("div");
      var title = document.createElement("div");
      var subtitle = document.createElement("div");
      var contractArea = document.createElement("div");
      var settings = document.createElement("div");
      var error = document.createElement("div");
      var footer = document.createElement("div");
      var cancelButton = document.createElement("button");
      var startButton = document.createElement("button");
      var rows = [];
      var closed = false;
      var ltpTimer = null;

      overlay.style.cssText =
        "position:fixed;inset:0;background:rgba(0,0,0,.58);z-index:2147483646;" +
        "display:flex;align-items:center;justify-content:center;padding:16px;";

      panel.style.cssText =
        "box-sizing:border-box;width:min(760px,96vw);max-height:90vh;overflow-y:auto;" +
        "background:#fff;color:#222;border-radius:10px;padding:18px;" +
        "box-shadow:0 12px 40px rgba(0,0,0,.35);font:14px Arial,sans-serif;";

      title.textContent = "TP - Target Price Alert Configuration";
      title.style.cssText = "font-size:19px;font-weight:700;margin-bottom:6px;";

      subtitle.textContent =
        "Enter lower and/or upper target for each instrument. Leave unused targets blank or enter 0.";
      subtitle.style.cssText =
        "font-size:12px;color:#666;margin-bottom:14px;line-height:1.5;";

      contractArea.style.cssText =
        "display:flex;flex-direction:column;gap:10px;";

      settings.style.cssText =
        "display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:18px;" +
        "padding:13px;background:#f5f6f7;border-radius:7px;";

      error.style.cssText =
        "display:none;color:#b00020;font-size:12px;margin-top:10px;";

      footer.style.cssText =
        "display:flex;justify-content:flex-end;gap:8px;margin-top:16px;";

      function makeField(labelText, placeholder, defaultValue) {
        var wrap = document.createElement("label");
        var label = document.createElement("div");
        var input = document.createElement("input");

        label.textContent = labelText;
        label.style.cssText =
          "font-size:12px;font-weight:600;margin-bottom:5px;color:#444;";

        input.type = "number";
        input.step = "any";
        input.placeholder = placeholder;
        input.value = defaultValue || "";
        input.style.cssText =
          "box-sizing:border-box;width:100%;padding:9px;border:1px solid #bbb;" +
          "border-radius:5px;font-size:14px;min-width:0;";

        wrap.appendChild(label);
        wrap.appendChild(input);

        return { wrap: wrap, input: input };
      }

      contracts.forEach(function (contract) {
        var card = document.createElement("div");
        var name = document.createElement("div");
        var ltpLine = document.createElement("div");
        var ltp = document.createElement("strong");
        var fields = document.createElement("div");

        var lower = makeField("Lower target (≤)", "Blank or 0 = disabled", "");

        var upper = makeField("Upper target (≥)", "Blank or 0 = disabled", "");

        card.style.cssText =
          "border:1px solid #ddd;border-radius:7px;padding:11px;display:flex;" +
          "flex-direction:column;gap:8px;";

        name.textContent = contract.name;
        name.style.cssText = "font-weight:700;overflow-wrap:anywhere;";

        ltpLine.style.cssText = "font-size:12px;color:#555;";
        ltp.textContent = Number(contract.price).toFixed(2);
        ltp.style.cssText = "font-size:16px;color:#16803b;margin-left:5px;";

        ltpLine.appendChild(document.createTextNode("Live LTP: "));
        ltpLine.appendChild(ltp);

        fields.style.cssText =
          "display:grid;grid-template-columns:1fr 1fr;gap:10px;";

        fields.appendChild(lower.wrap);
        fields.appendChild(upper.wrap);

        card.appendChild(name);
        card.appendChild(ltpLine);
        card.appendChild(fields);
        contractArea.appendChild(card);

        rows.push({
          contract: contract,
          ltp: ltp,
          lower: lower.input,
          upper: upper.input,
        });
      });

      var iterationsField = makeField("Iterations", "Number of scans", "2000");

      var refreshField = makeField(
        "Refresh interval (seconds)",
        "Seconds",
        "10",
      );

      settings.appendChild(iterationsField.wrap);
      settings.appendChild(refreshField.wrap);

      [cancelButton, startButton].forEach(function (button) {
        button.type = "button";
        button.style.cssText =
          "border:0;border-radius:6px;padding:10px 16px;font-weight:700;cursor:pointer;";
      });

      cancelButton.textContent = "Cancel";
      cancelButton.style.background = "#eee";

      startButton.textContent = "Start Monitoring";
      startButton.style.background = "#1677d2";
      startButton.style.color = "#fff";

      function readLivePrice(contract) {
        var watchlistRows = document.querySelectorAll(
          ".marketwatch-content .item-wrapper.draggable-item",
        );

        for (var i = 0; i < watchlistRows.length; i++) {
          if (watchlistRows[i].getAttribute("data-id") === contract.id) {
            var priceElement = watchlistRows[i].querySelector(".last-price");

            if (!priceElement) return null;

            var price = parseFloat(
              priceElement.innerText.replace(/,/g, "").trim(),
            );

            return Number.isFinite(price) ? price : null;
          }
        }

        return null;
      }

      function finish(value) {
        if (closed) return;

        closed = true;

        if (ltpTimer) clearInterval(ltpTimer);

        document.removeEventListener("keydown", onKeyDown, true);

        if (overlay.parentNode) {
          overlay.parentNode.removeChild(overlay);
        }

        resolve(value);
      }

      function onKeyDown(event) {
        if (event.key === "Escape") finish(null);
      }

      function updateLTPs() {
        rows.forEach(function (item) {
          var price = readLivePrice(item.contract);

          if (price !== null) {
            item.ltp.textContent = price.toFixed(2);
          }
        });
      }

      cancelButton.addEventListener("click", function () {
        finish(null);
      });

      startButton.addEventListener("click", function () {
        error.style.display = "none";

        var configurations = [];

        for (var i = 0; i < rows.length; i++) {
          var item = rows[i];

          var lowerText = item.lower.value.trim();
          var upperText = item.upper.value.trim();

          var lowerValue = lowerText === "" ? 0 : Number(lowerText);
          var upperValue = upperText === "" ? 0 : Number(upperText);

          if (
            !Number.isFinite(lowerValue) ||
            lowerValue < 0 ||
            !Number.isFinite(upperValue) ||
            upperValue < 0
          ) {
            error.textContent =
              "Targets must be positive numbers, 0, or left blank.";
            error.style.display = "block";
            return;
          }

          if (lowerValue === 0 && upperValue === 0) {
            error.textContent =
              "Enter at least one target (Lower or Upper) for: " +
              item.contract.name;
            error.style.display = "block";
            return;
          }

          if (lowerValue > 0 && upperValue > 0 && lowerValue >= upperValue) {
            error.textContent =
              "For " +
              item.contract.name +
              ", Lower target must be less than Upper target.";
            error.style.display = "block";
            return;
          }

          configurations.push({
            id: item.contract.id,
            name: item.contract.name,
            lowerTarget: lowerValue > 0 ? lowerValue : null,
            upperTarget: upperValue > 0 ? upperValue : null,
            lowerTriggered: false,
            upperTriggered: false,
          });
        }

        var iterations = Number(iterationsField.input.value.trim());
        var refreshInterval = Number(refreshField.input.value.trim());

        if (!Number.isInteger(iterations) || iterations < 1) {
          error.textContent =
            "Iterations must be a whole number greater than 0.";
          error.style.display = "block";
          return;
        }

        if (!Number.isFinite(refreshInterval) || refreshInterval < 1) {
          error.textContent = "Refresh interval must be at least 1 second.";
          error.style.display = "block";
          return;
        }

        finish({
          configurations: configurations,
          iterations: iterations,
          refreshInterval: refreshInterval,
        });
      });

      overlay.addEventListener("click", function (event) {
        if (event.target === overlay) finish(null);
      });

      document.addEventListener("keydown", onKeyDown, true);

      footer.appendChild(cancelButton);
      footer.appendChild(startButton);

      panel.appendChild(title);
      panel.appendChild(subtitle);
      panel.appendChild(contractArea);
      panel.appendChild(settings);
      panel.appendChild(error);
      panel.appendChild(footer);

      overlay.appendChild(panel);
      document.body.appendChild(overlay);

      updateLTPs();
      ltpTimer = setInterval(updateLTPs, 1000);
    });
  }

  var setup = await configureAlerts(selectedContracts);

  if (!setup) return;

  var configurations = setup.configurations;
  var iterations = setup.iterations;
  var refreshInterval = setup.refreshInterval;
  var completedIterations = 0;
  var timer = null;

  // ----------------------------------------------------------
  // CREATE TP BADGE
  // ----------------------------------------------------------

  var badge = document.createElement("div");

  badge.id = "kr-script-badge-" + SCRIPT_ID;
  badge.innerText = SCRIPT_ID;
  badge.title = SCRIPT_NAME + " - Click to stop";

  badge.style.cssText =
    "position:fixed;right:10px;bottom:10px;width:22px;height:22px;" +
    "display:flex;align-items:center;justify-content:center;" +
    "background:#222;color:#fff;border:1px solid #fff;border-radius:4px;" +
    "font:bold 11px Arial;z-index:2147483647;cursor:pointer;" +
    "box-shadow:0 1px 4px rgba(0,0,0,0.35);";

  document.body.appendChild(badge);

  // ----------------------------------------------------------
  // REGISTER SCRIPT
  // ----------------------------------------------------------

  window.__krScripts[SCRIPT_ID] = {
    id: SCRIPT_ID,
    name: SCRIPT_NAME,
    badge: badge,
    startedAt: new Date(),
    timer: null,
  };

  // ----------------------------------------------------------
  // HIGHLIGHT CSS
  // ----------------------------------------------------------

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

  // ----------------------------------------------------------
  // BEEP
  // ----------------------------------------------------------

  function beep() {
    try {
      var AudioContext = window.AudioContext || window.webkitAudioContext;

      if (!AudioContext) return;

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

  // ----------------------------------------------------------
  // FIND CURRENT WATCHLIST ROW
  // ----------------------------------------------------------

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

  // ----------------------------------------------------------
  // GENERATE ALERT
  // ----------------------------------------------------------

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

  // ----------------------------------------------------------
  // STOP MONITORING
  // ----------------------------------------------------------

  function stopMonitoring(reason) {
    if (timer) clearInterval(timer);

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

    console.log("[TP] Monitoring stopped.", reason || "Stopped by user.");

    alert(
      reason
        ? "TP - Target Price Alert stopped.\n" + reason
        : "TP - Target Price Alert stopped.",
    );
  }

  badge.addEventListener("click", function () {
    stopMonitoring();
  });

  // ----------------------------------------------------------
  // SCAN WATCHLIST
  // ----------------------------------------------------------

  function scanWatchlist() {
    if (completedIterations >= iterations) return;

    configurations.forEach(function (config) {
      var row = findRow(config.id);

      if (!row) return;

      var priceElement = row.querySelector(".last-price");

      if (!priceElement) return;

      var price = parseFloat(priceElement.innerText.replace(/,/g, "").trim());

      if (!Number.isFinite(price)) return;

      var highlight = false;

      // LOWER TARGET: alert when LTP <= lower target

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

      // UPPER TARGET: alert when LTP >= upper target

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

      // Keep highlight while either condition is satisfied

      if (highlight) {
        row.classList.add("kr-target-price-alert");
      } else {
        row.classList.remove("kr-target-price-alert");
      }
    });

    completedIterations++;

    if (completedIterations >= iterations) {
      stopMonitoring("Iteration limit reached (" + iterations + ").");
    }
  }

  // ----------------------------------------------------------
  // START MONITORING
  // ----------------------------------------------------------

  console.log("==================================");
  console.log("[TP] TARGET PRICE ALERT STARTED");
  console.log("[TP] Selected contracts:", configurations.length);
  console.log("[TP] Refresh interval:", refreshInterval, "seconds");
  console.log("[TP] Maximum iterations:", iterations);

  configurations.forEach(function (config) {
    console.log(
      "[TP] Monitoring:",
      config.name,
      "Lower target:",
      config.lowerTarget === null ? "Disabled" : config.lowerTarget,
      "Upper target:",
      config.upperTarget === null ? "Disabled" : config.upperTarget,
    );
  });

  console.log("==================================");

  timer = setInterval(scanWatchlist, refreshInterval * 1000);

  window.__krScripts[SCRIPT_ID].timer = timer;

  // First scan happens immediately; it counts as iteration 1.
  scanWatchlist();

  if (window.__krScripts[SCRIPT_ID]) {
    console.log("[TP] Monitoring is ACTIVE.");
  }
})();
