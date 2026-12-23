(async function () {
  "use strict";

  var SCRIPT_ID = "TP";
  var SCRIPT_NAME = "F&O Target Price Alert";

  if (!window.__krScripts) window.__krScripts = {};

  if (window.__krScripts[SCRIPT_ID]) {
    var existingTP = window.__krScripts[SCRIPT_ID];
    if (typeof existingTP.manage === "function") {
      existingTP.manage();
    } else {
      alert(
        "An older TP version is running. Click its TP badge to stop it, then run the updated bookmarklet again.",
      );
    }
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

  function configureAlerts(contracts, isAdditional) {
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

      title.textContent = isAdditional
        ? "TP - Add Instruments - Configure Targets"
        : "TP - Target Price Alert Configuration";
      title.style.cssText = "font-size:19px;font-weight:700;margin-bottom:6px;";

      subtitle.textContent = isAdditional
        ? "Enter lower and/or upper target for each newly selected instrument. Leave unused targets blank or enter 0."
        : "Enter lower and/or upper target for each instrument. Leave unused targets blank or enter 0.";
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
      if (isAdditional) settings.style.display = "none";

      [cancelButton, startButton].forEach(function (button) {
        button.type = "button";
        button.style.cssText =
          "border:0;border-radius:6px;padding:10px 16px;font-weight:700;cursor:pointer;";
      });

      cancelButton.textContent = "Cancel";
      cancelButton.style.background = "#eee";

      startButton.textContent = isAdditional
        ? "Add to Monitoring"
        : "Start Monitoring";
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
            lowerMetCount: 0,
            upperMetCount: 0,
            lowerLastMetAt: null,
            upperLastMetAt: null,
            paused: false,
          });
        }

        if (isAdditional) {
          finish({ configurations: configurations });
          return;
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
  var ohlcCache = new Map();
  var ohlcBusy = false;
  var stopped = false;
  var scheduleVersion = 0;
  function dayKey() {
    return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  }

  async function getDayHighLow(id, version) {
    var opened = false;
    var simulatedHover = false;
    var selector = 'button[aria-label="Market depth"]';

    function simulateHover(row, enter) {
      var item = row.querySelector(".item") || row;
      var events = enter
        ? ["mouseover", "mouseenter", "mousemove"]
        : ["mouseout", "mouseleave"];
      Array.from(new Set([row, item])).forEach(function (element) {
        events.forEach(function (eventName) {
          element.dispatchEvent(
            new MouseEvent(eventName, {
              bubbles: eventName !== "mouseenter" && eventName !== "mouseleave",
              cancelable: true,
              view: window,
            }),
          );
        });
      });
    }

    async function findDepthButton() {
      var row = findRow(id);
      if (!row) return null;
      var button = row.querySelector(selector);
      if (button) return button;
      simulatedHover = true;
      simulateHover(row, true);
      for (var i = 0; i < 5; i++) {
        await new Promise(function (resolve) {
          setTimeout(resolve, 100);
        });
        row = findRow(id);
        if (!row) return null;
        button = row.querySelector(selector);
        if (button) return button;
      }
      return null;
    }

    function read() {
      var row = findRow(id);
      if (!row) return null;
      var h = row.querySelector(".ohlc .high .value");
      var l = row.querySelector(".ohlc .low .value");
      if (!h || !l) return null;
      var high = Number(h.textContent.replace(/,/g, "").trim());
      var low = Number(l.textContent.replace(/,/g, "").trim());
      if (
        !h.textContent.trim() ||
        !l.textContent.trim() ||
        !Number.isFinite(high) ||
        !Number.isFinite(low) ||
        low < 0 ||
        high < low
      )
        return null;
      return { high: high, low: low, day: dayKey(), fetchedAt: new Date() };
    }
    try {
      var row = findRow(id);
      if (!row) return null;
      var result = read();
      if (result) return result;
      if (!row.querySelector(".ohlc")) {
        var button = await findDepthButton();
        if (!button || stopped || version !== scheduleVersion) return null;
        button.click();
        opened = true;
      }
      for (var i = 0; i < 10; i++) {
        await new Promise(function (resolve) {
          setTimeout(resolve, 200);
        });
        if (stopped || version !== scheduleVersion) return null;
        result = read();
        if (result) return result;
      }
      return null;
    } finally {
      try {
        if (opened) {
          var current = findRow(id);
          if (current && current.querySelector(".ohlc")) {
            var close = await findDepthButton();
            current = findRow(id);
            if (close && current && current.querySelector(".ohlc"))
              close.click();
          }
        }
      } finally {
        if (simulatedHover) {
          var currentRow = findRow(id);
          if (currentRow) simulateHover(currentRow, false);
        }
      }
    }
  }

  async function refreshOHLC() {
    if (ohlcBusy || stopped || globalPaused) return;
    ohlcBusy = true;
    var version = scheduleVersion;
    try {
      var fetched = new Set();
      for (var config of configurations.slice()) {
        if (stopped || globalPaused || version !== scheduleVersion) break;
        if (config.paused || !configurations.includes(config)) continue;
        var underlying = readUnderlyingQuote(config);
        var ids = [config.id];
        if (underlying && underlying.id) ids.push(underlying.id);
        for (var id of ids) {
          if (
            stopped ||
            globalPaused ||
            version !== scheduleVersion ||
            config.paused ||
            !configurations.includes(config)
          )
            break;
          if (fetched.has(id)) continue;
          fetched.add(id);
          try {
            var result = await getDayHighLow(id, version);
            if (result && !stopped && version === scheduleVersion) {
              ohlcCache.set(id, result);
            }
          } catch (error) {
            console.warn("[TP] OHLC retrieval failed", id, error);
          }
        }
      }
    } finally {
      ohlcBusy = false;
      if (!stopped && managerOverlay && managerOverlay.style.display !== "none")
        refreshManager();
    }
  }

  function editScanSettings() {
    var overlay = document.createElement("div");
    overlay.style.cssText =
      "position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:2147483647;display:flex;align-items:center;justify-content:center;";
    var panel = document.createElement("div");
    panel.style.cssText =
      "background:white;color:#222;padding:20px;border-radius:10px;width:min(380px,90vw);font:14px Arial;";
    var title = document.createElement("h3");
    title.textContent = "Edit monitoring settings";
    panel.appendChild(title);
    function field(label, value) {
      var wrap = document.createElement("label");
      wrap.style.cssText = "display:block;margin:12px 0;";
      wrap.textContent = label;
      var input = document.createElement("input");
      input.type = "number";
      input.min = "1";
      input.value = value;
      input.style.cssText =
        "display:block;width:100%;padding:8px;box-sizing:border-box;";
      wrap.appendChild(input);
      panel.appendChild(wrap);
      return input;
    }
    var count = field("Iterations", iterations);
    var interval = field("Refresh interval (seconds)", refreshInterval);
    interval.step = "any";
    var error = document.createElement("div");
    error.style.color = "#b00020";
    panel.appendChild(error);
    function button(label, action) {
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = label;
      b.style.cssText =
        "padding:8px 14px;margin:8px 8px 0 0;" +
        "cursor:pointer;border:0;border-radius:5px;" +
        "color:#fff;font-weight:700;font-size:13px;" +
        "background:" +
        (label === "Cancel" ? "#666666" : "#1677d2") +
        ";";
      b.addEventListener("click", action);
      panel.appendChild(b);
    }
    button("Cancel", function () {
      overlay.remove();
    });
    button("Save & restart", function () {
      var n = Number(count.value),
        seconds = Number(interval.value);
      if (
        !Number.isSafeInteger(n) ||
        n < 1 ||
        !Number.isFinite(seconds) ||
        seconds < 1 ||
        seconds * 1000 > 2147483647
      ) {
        error.textContent =
          "Enter valid iterations and interval (at least 1 second).";
        return;
      }
      if (stopped) {
        overlay.remove();
        return;
      }
      iterations = n;
      refreshInterval = seconds;
      completedIterations = 0;
      scheduleVersion++;
      clearInterval(timer);
      timer = setInterval(scanWatchlist, refreshInterval * 1000);
      window.__krScripts[SCRIPT_ID].timer = timer;
      overlay.remove();
      refreshManager();
    });
    overlay.appendChild(panel);
    document.body.appendChild(overlay);
  }
  var timer = null;

  // ----------------------------------------------------------
  // CREATE TP BADGE
  // ----------------------------------------------------------

  var badge = document.createElement("div");

  badge.id = "kr-script-badge-" + SCRIPT_ID;
  badge.innerText = SCRIPT_ID;
  badge.title = SCRIPT_NAME + " - Click to manage conditions";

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
  // MANAGEMENT DASHBOARD
  // ----------------------------------------------------------

  var managerOverlay = null;
  var managerRefreshTimer = null;
  var globalPaused = false;

  // Older saved configurations may not have a paused flag.
  configurations.forEach(function (config) {
    if (typeof config.paused !== "boolean") config.paused = false;
    // Preserve counters for existing conditions; initialise older sessions safely.
    if (!Number.isFinite(config.lowerMetCount)) config.lowerMetCount = 0;
    if (!Number.isFinite(config.upperMetCount)) config.upperMetCount = 0;
    if (typeof config.lowerLastMetAt === "undefined")
      config.lowerLastMetAt = null;
    if (typeof config.upperLastMetAt === "undefined")
      config.upperLastMetAt = null;
  });

  function readCurrentPrice(config) {
    var row = findRow(config.id);
    if (!row) return null;
    var priceElement = row.querySelector(".last-price");
    if (!priceElement) return null;
    var price = parseFloat(priceElement.innerText.replace(/,/g, "").trim());
    return Number.isFinite(price) ? price : null;
  }

  // Read the underlying spot from the Kite watchlist.
  // Index contracts use their cash-index aliases; stock and commodity F&O
  // contracts use the underlying symbol at the start of the contract name.
  function readUnderlyingQuote(config) {
    var name = String(config.name || "")
      .toUpperCase()
      .replace(/\s+/g, " ")
      .trim();
    var aliases = [];

    // Known index contracts: match the corresponding cash index explicitly.
    if (/^BANKNIFTY\b/.test(name)) aliases = ["NIFTY BANK", "BANKNIFTY"];
    else if (/^SENSEX\b/.test(name)) aliases = ["SENSEX"];
    else if (/^FINNIFTY\b/.test(name))
      aliases = ["NIFTY FIN SERVICE", "FINNIFTY"];
    else if (/^MIDCPNIFTY\b/.test(name))
      aliases = ["NIFTY MID SELECT", "MIDCPNIFTY"];
    else if (/^NIFTY\b/.test(name)) aliases = ["NIFTY 50", "NIFTY"];
    else {
      // Stock/commodity contracts generally begin with the underlying symbol,
      // e.g. RELIANCE DEC 1160 PE or GOLD 05 JAN FUT.
      var firstToken = name.split(" ")[0];
      if (!firstToken) return null;
      aliases = [firstToken];
    }

    var rows = document.querySelectorAll(
      ".marketwatch-content .item-wrapper.draggable-item",
    );

    function normaliseSymbol(value) {
      return String(value || "")
        .replace(/\s+/g, " ")
        .trim()
        .toUpperCase()
        .replace(/^(NSE|BSE|NFO|BFO|MCX)[: -]+/, "");
    }

    for (var i = 0; i < rows.length; i++) {
      var nameElement = rows[i].querySelector(".name");
      var priceElement = rows[i].querySelector(".last-price");
      if (!nameElement || !priceElement) continue;

      var candidate = normaliseSymbol(nameElement.innerText);
      if (aliases.indexOf(candidate) === -1) continue;

      var spot = parseFloat(priceElement.innerText.replace(/,/g, "").trim());
      if (Number.isFinite(spot))
        return { price: spot, id: rows[i].getAttribute("data-id") };
    }
    return null;
  }

  function formatLastMetTime(value) {
    if (!value) return "—";
    var date = new Date(value);
    if (!Number.isFinite(date.getTime())) return "—";
    return date.toLocaleTimeString("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    });
  }

  function conditionStatus(config, side, price) {
    var target = side === "lower" ? config.lowerTarget : config.upperTarget;
    var triggered =
      side === "lower" ? config.lowerTriggered : config.upperTriggered;
    if (target === null) return "Disabled";
    if (triggered) return "Triggered - waiting to re-arm";
    if (price === null) return "Armed - LTP unavailable";
    if (side === "lower" && price <= target)
      return "Armed - next scan will trigger";
    if (side === "upper" && price >= target)
      return "Armed - next scan will trigger";
    return "Armed";
  }

  // Edit targets in an on-screen form; never use browser prompt() dialogs.
  // When a target value changes, reset only that condition's count and last-met time.
  function editCondition(config, side) {
    var isLower = side === "lower";
    var current = isLower ? config.lowerTarget : config.upperTarget;
    var overlay = document.createElement("div");
    var panel = document.createElement("div");
    var heading = document.createElement("div");
    var instruction = document.createElement("div");
    var input = document.createElement("input");
    var error = document.createElement("div");
    var buttons = document.createElement("div");
    var cancel = document.createElement("button");
    var save = document.createElement("button");

    overlay.style.cssText =
      "position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:2147483647;display:flex;align-items:center;justify-content:center;padding:16px;";
    panel.style.cssText =
      "width:min(420px,96vw);background:#fff;color:#222;border-radius:10px;padding:20px;box-shadow:0 12px 40px rgba(0,0,0,.35);font:14px Arial,sans-serif;";
    heading.textContent =
      "Edit " + (isLower ? "Lower" : "Upper") + " Condition";
    heading.style.cssText = "font-size:18px;font-weight:700;margin-bottom:8px;";
    instruction.textContent =
      config.name + " · " + (isLower ? "LTP ≤ target" : "LTP ≥ target");
    instruction.style.cssText = "color:#555;margin-bottom:12px;";
    input.type = "number";
    input.step = "any";
    input.min = "0";
    input.placeholder = "Enter a positive target (blank disables)";
    input.value = current === null ? "" : String(current);
    input.style.cssText =
      "box-sizing:border-box;width:100%;padding:10px;border:1px solid #aaa;border-radius:6px;font-size:16px;";
    error.style.cssText = "display:none;color:#b00020;margin-top:8px;";
    buttons.style.cssText =
      "display:flex;justify-content:flex-end;gap:8px;margin-top:16px;";
    [cancel, save].forEach(function (button) {
      button.type = "button";
      button.style.cssText =
        "padding:8px 14px;border:1px solid #bbb;border-radius:6px;cursor:pointer;font-size:14px;";
    });
    cancel.textContent = "Cancel";
    cancel.style.background = "#f3f3f3";
    save.textContent = "Save";
    save.style.background = "#e7f1ff";

    function close() {
      if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
    }
    cancel.addEventListener("click", close);
    overlay.addEventListener("click", function (event) {
      if (event.target === overlay) close();
    });
    save.addEventListener("click", function () {
      var raw = input.value.trim();
      var value = raw === "" ? null : Number(raw);
      if (value !== null && (!Number.isFinite(value) || value <= 0)) {
        error.textContent =
          "Enter a positive number, or leave blank to disable this condition.";
        error.style.display = "block";
        input.focus();
        return;
      }
      var other = isLower ? config.upperTarget : config.lowerTarget;
      if (
        value !== null &&
        other !== null &&
        ((isLower && value >= other) || (!isLower && value <= other))
      ) {
        error.textContent = "Lower target must be less than Upper target.";
        error.style.display = "block";
        input.focus();
        return;
      }

      // Reset count, timestamp and trigger state only if this target changed.
      var targetChanged = current !== value;
      if (isLower) {
        if (targetChanged) {
          config.lowerMetCount = 0;
          config.lowerLastMetAt = null;
          config.lowerTriggered = false;
        }
        config.lowerTarget = value;
      } else {
        if (targetChanged) {
          config.upperMetCount = 0;
          config.upperLastMetAt = null;
          config.upperTriggered = false;
        }
        config.upperTarget = value;
      }

      if (config.lowerTarget === null && config.upperTarget === null) {
        configurations = configurations.filter(function (item) {
          return item.id !== config.id;
        });
      }
      close();
      refreshManager();
    });
    buttons.appendChild(cancel);
    buttons.appendChild(save);
    panel.appendChild(heading);
    panel.appendChild(instruction);
    panel.appendChild(input);
    panel.appendChild(error);
    panel.appendChild(buttons);
    overlay.appendChild(panel);
    document.body.appendChild(overlay);
    input.focus();
    input.select();
  }

  function deleteCondition(config, side) {
    if (!confirm("Delete the " + side + " condition for " + config.name + "?"))
      return;
    if (side === "lower") {
      config.lowerTarget = null;
      config.lowerTriggered = false;
    } else {
      config.upperTarget = null;
      config.upperTriggered = false;
    }
    if (config.lowerTarget === null && config.upperTarget === null) {
      configurations = configurations.filter(function (item) {
        return item.id !== config.id;
      });
      var row = findRow(config.id);
      if (row) row.classList.remove("kr-target-price-alert");
    }
    refreshManager();
  }

  async function addInstruments() {
    var existingIds = new Set(
      configurations.map(function (c) {
        return c.id;
      }),
    );
    var candidates = getAvailableContracts().filter(function (c) {
      return !existingIds.has(c.id);
    });
    if (!candidates.length) {
      alert(
        "No additional F&O instruments are available in the current Kite watchlist.",
      );
      return;
    }
    var picked = await selectContracts(candidates);
    if (!picked || !picked.length) return;

    // Reuse the same on-screen target-entry form used during initial setup.
    // No prompt() dialogs are used when adding instruments.
    var setupForAdd = await configureAlerts(picked, true);
    if (!setupForAdd || !setupForAdd.configurations.length) return;

    setupForAdd.configurations.forEach(function (item) {
      item.paused = false;
      configurations.push(item);
    });

    console.log(
      "[TP] Added instruments:",
      setupForAdd.configurations.map(function (c) {
        return c.name;
      }),
    );
    refreshManager();
  }

  function removeInstrument(config) {
    if (!confirm("Delete " + config.name + " and all its target conditions?"))
      return;
    configurations = configurations.filter(function (item) {
      return item.id !== config.id;
    });
    var row = findRow(config.id);
    if (row) row.classList.remove("kr-target-price-alert");
    refreshManager();
  }

  function toggleInstrumentPause(config) {
    config.paused = !config.paused;
    var row = findRow(config.id);
    if (config.paused && row) row.classList.remove("kr-target-price-alert");
    console.log("[TP]", config.name, config.paused ? "paused" : "resumed");
    refreshManager();
  }

  function toggleAllPause() {
    globalPaused = !globalPaused;
    if (globalPaused) {
      document
        .querySelectorAll(".kr-target-price-alert")
        .forEach(function (row) {
          row.classList.remove("kr-target-price-alert");
        });
    }
    console.log("[TP] All monitoring", globalPaused ? "paused" : "resumed");
    refreshManager();
  }

  function openManager() {
    if (managerOverlay && managerOverlay.parentNode) {
      managerOverlay.style.display = "flex";
      refreshManager();
      return;
    }
    managerOverlay = document.createElement("div");
    managerOverlay.style.cssText =
      "position:fixed;inset:0;background:rgba(0,0,0,.58);z-index:2147483646;display:flex;align-items:center;justify-content:center;padding:14px;";
    var panel = document.createElement("div");
    panel.style.cssText =
      "box-sizing:border-box;width:min(1180px,98vw);max-height:90vh;overflow:auto;background:#fff;color:#222;border-radius:10px;padding:16px;box-shadow:0 12px 40px rgba(0,0,0,.35);font:13px Arial,sans-serif;";
    var heading = document.createElement("div");
    heading.textContent = "TP - Target Price Alert Manager";
    heading.style.cssText = "font-size:19px;font-weight:700;margin-bottom:6px;";
    var summary = document.createElement("div");
    summary.id = "kr-tp-manager-summary";
    summary.style.cssText = "color:#555;margin-bottom:12px;line-height:1.5;";
    var tableWrap = document.createElement("div");
    tableWrap.id = "kr-tp-manager-table";
    tableWrap.style.cssText = "overflow-x:auto;";
    var controls = document.createElement("div");
    controls.style.cssText =
      "display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:10px;margin-top:14px;width:100%;";
    var leftControls = document.createElement("div");
    var middleControls = document.createElement("div");
    var rightControls = document.createElement("div");
    leftControls.style.cssText =
      "display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-start;";
    middleControls.style.cssText =
      "display:flex;flex-wrap:wrap;gap:8px;justify-content:center;";
    rightControls.style.cssText =
      "display:flex;gap:8px;justify-content:flex-end;";
    function makeButton(label, color, handler) {
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = label;
      b.style.cssText =
        "border:0;border-radius:5px;padding:9px 12px;font-weight:700;cursor:pointer;background:" +
        color +
        ";color:" +
        (color === "#eee" ? "#222" : "#fff") +
        ";";
      b.addEventListener("click", handler);
      return b;
    }
    var pauseAllButton = makeButton("", "#8a5a00", toggleAllPause);
    pauseAllButton.id = "kr-tp-pause-all";
    leftControls.appendChild(pauseAllButton);
    leftControls.appendChild(
      makeButton("STOP ALL", "#b00020", function () {
        if (confirm("Stop all TP monitoring and remove the TP badge?"))
          stopMonitoring();
      }),
    );
    middleControls.appendChild(
      makeButton("+ Add instruments", "#1677d2", addInstruments),
    );
    middleControls.appendChild(makeButton("Refresh", "#555", refreshManager));
    middleControls.appendChild(
      makeButton("Edit settings", "#555", editScanSettings),
    );
    rightControls.appendChild(
      makeButton("Close", "#eee", function () {
        managerOverlay.style.display = "none";
      }),
    );
    controls.appendChild(leftControls);
    controls.appendChild(middleControls);
    controls.appendChild(rightControls);
    panel.appendChild(heading);
    panel.appendChild(summary);
    panel.appendChild(tableWrap);
    panel.appendChild(controls);
    var footerResponsiveStyle = document.createElement("style");
    footerResponsiveStyle.textContent =
      "@media (max-width:700px){#kr-tp-manager-footer{grid-template-columns:1fr!important;}#kr-tp-manager-footer-left,#kr-tp-manager-footer-middle,#kr-tp-manager-footer-right{justify-content:flex-start!important;}}";
    controls.id = "kr-tp-manager-footer";
    leftControls.id = "kr-tp-manager-footer-left";
    middleControls.id = "kr-tp-manager-footer-middle";
    rightControls.id = "kr-tp-manager-footer-right";
    panel.appendChild(footerResponsiveStyle);
    managerOverlay.appendChild(panel);
    document.body.appendChild(managerOverlay);
    managerOverlay.addEventListener("click", function (event) {
      if (event.target === managerOverlay)
        managerOverlay.style.display = "none";
    });
    refreshManager();
    // Dashboard data refresh follows the configured scan interval.
  }

  function refreshManager() {
    if (!managerOverlay || !managerOverlay.parentNode) return;
    var summary = managerOverlay.querySelector("#kr-tp-manager-summary");
    var tableWrap = managerOverlay.querySelector("#kr-tp-manager-table");
    var pauseAllButton = managerOverlay.querySelector("#kr-tp-pause-all");
    if (!summary || !tableWrap) return;
    summary.textContent =
      "Monitoring " +
      configurations.length +
      " instrument(s) | Scan " +
      completedIterations +
      " / " +
      iterations +
      " | Refresh " +
      refreshInterval +
      " sec | " +
      (globalPaused ? "ALL MONITORING PAUSED" : "Global monitoring active") +
      " | Pausing does not reset alert states.";
    if (pauseAllButton) {
      pauseAllButton.textContent = globalPaused ? "RESUME ALL" : "PAUSE ALL";
      pauseAllButton.style.background = globalPaused ? "#16803b" : "#8a5a00";
    }
    tableWrap.innerHTML = "";
    if (!configurations.length) {
      tableWrap.textContent =
        "No instruments are currently configured. Use + Add instruments to add contracts.";
      return;
    }
    var table = document.createElement("table");
    table.style.cssText =
      "width:100%;border-collapse:collapse;min-width:1020px;";
    var headers = [
      "Instrument",
      "Option LTP",
      "Underlying spot",
      "Lower condition",
      "Upper condition",
      "Instrument controls",
    ];
    var head = document.createElement("tr");
    headers.forEach(function (h) {
      var th = document.createElement("th");
      th.textContent = h;
      th.style.cssText =
        "text-align:left;padding:9px 8px;background:#f0f2f4;border-bottom:1px solid #ddd;";
      head.appendChild(th);
    });
    table.appendChild(head);

    function makeActionButton(label, handler, color) {
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = label;
      b.style.cssText =
        "margin:2px;padding:6px 9px;border:1px solid #ccc;border-radius:5px;background:" +
        (color || "#fff") +
        ";color:#222;cursor:pointer;font-size:12px;white-space:nowrap;";
      b.addEventListener("click", handler);
      return b;
    }

    function conditionCard(config, side, price) {
      var isLower = side === "lower";
      var target = isLower ? config.lowerTarget : config.upperTarget;
      var disabled = target === null;
      var lastMetAt = isLower ? config.lowerLastMetAt : config.upperLastMetAt;
      var card = document.createElement("div");
      card.style.cssText =
        "box-sizing:border-box;min-width:205px;border:1px solid " +
        (disabled ? "#d5d5d5" : "#d8dce1") +
        ";border-radius:7px;padding:8px;background:" +
        (disabled ? "#eeeeee" : "#fafbfc") +
        ";color:" +
        (disabled ? "#888" : "#222") +
        ";opacity:" +
        (disabled ? "0.72" : "1") +
        ";display:flex;flex-direction:column;gap:6px;";
      var value = document.createElement("div");
      value.style.cssText =
        "font-size:15px;font-weight:700;color:" +
        (disabled ? "#888" : "#222") +
        ";";
      value.textContent =
        (isLower ? "≤ " : "≥ ") + (disabled ? "Disabled" : target);
      var status = document.createElement("div");
      status.style.cssText =
        "font-size:11px;color:" +
        (disabled ? "#888" : "#555") +
        ";line-height:1.35;";
      status.textContent =
        (globalPaused || config.paused ? "Paused · " : "") +
        conditionStatus(config, side, price);
      var count = document.createElement("div");
      count.style.cssText =
        "font-size:12px;color:" +
        (disabled ? "#888" : "#176b3a") +
        ";font-weight:600;";
      count.textContent =
        "Met count: " + (isLower ? config.lowerMetCount : config.upperMetCount);
      var lastMet = document.createElement("div");
      lastMet.style.cssText =
        "font-size:11px;color:" + (disabled ? "#999" : "#555") + ";";
      lastMet.textContent = "Last met: " + formatLastMetTime(lastMetAt);
      var buttons = document.createElement("div");
      buttons.style.cssText = "display:flex;flex-wrap:wrap;gap:3px;";
      buttons.appendChild(
        makeActionButton("Edit", function () {
          editCondition(config, side);
        }),
      );
      buttons.appendChild(
        makeActionButton(
          "Delete",
          function () {
            deleteCondition(config, side);
          },
          "#fff3f3",
        ),
      );
      card.appendChild(value);
      card.appendChild(status);
      card.appendChild(count);
      card.appendChild(lastMet);
      card.appendChild(buttons);
      return card;
    }

    configurations.forEach(function (config) {
      var tr = document.createElement("tr");
      tr.style.borderBottom = "1px solid #e5e5e5";
      var price = readCurrentPrice(config);
      var nameCell = document.createElement("td");
      nameCell.textContent = config.name;
      nameCell.style.cssText =
        "padding:10px 8px;vertical-align:middle;font-weight:600;min-width:150px;";
      var priceCell = document.createElement("td");
      var live = document.createElement("strong");
      live.textContent = price === null ? "—" : price.toFixed(2);
      live.style.cssText = "font-size:14px;font-weight:700;";
      var range = document.createElement("span");
      range.style.cssText =
        "display:inline-flex;flex-direction:column;vertical-align:middle;margin-left:9px;font-size:11px;font-weight:400;color:#666;";
      var quote = ohlcCache.get(config.id);
      if (quote && quote.day !== dayKey()) quote = null;
      [
        "H: " + (quote ? quote.high.toFixed(2) : "—"),
        "L: " + (quote ? quote.low.toFixed(2) : "—"),
      ].forEach(function (value) {
        var line = document.createElement("span");
        line.textContent = value;
        range.appendChild(line);
      });
      range.title = quote
        ? "Last fetched: " +
          quote.fetchedAt.toLocaleTimeString("en-GB", {
            timeZone: "Asia/Kolkata",
          }) +
          " IST"
        : "Day High/Low unavailable";
      priceCell.appendChild(live);
      priceCell.appendChild(range);
      priceCell.style.cssText =
        "padding:10px 8px;vertical-align:middle;white-space:nowrap;";
      var underlying = readUnderlyingQuote(config);
      var spotCell = document.createElement("td");
      spotCell.style.cssText =
        "padding:10px 8px;vertical-align:middle;white-space:nowrap;";
      if (!underlying) {
        spotCell.textContent = "spot not available in watchlist";
        spotCell.style.color = "#777";
        spotCell.style.fontSize = "11px";
      } else {
        var spotLive = document.createElement("strong");
        spotLive.textContent = underlying.price.toLocaleString("en-IN", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        });
        spotLive.style.cssText =
          "font-size:14px;font-weight:700;color:#176b3a;";
        var spotRange = document.createElement("span");
        spotRange.style.cssText = range.style.cssText;
        var spotQuote = ohlcCache.get(underlying.id);
        if (spotQuote && spotQuote.day !== dayKey()) spotQuote = null;
        [
          "H: " + (spotQuote ? spotQuote.high.toFixed(2) : "—"),
          "L: " + (spotQuote ? spotQuote.low.toFixed(2) : "—"),
        ].forEach(function (value) {
          var line = document.createElement("span");
          line.textContent = value;
          spotRange.appendChild(line);
        });
        spotRange.title = spotQuote
          ? "Last fetched: " +
            spotQuote.fetchedAt.toLocaleTimeString("en-GB", {
              timeZone: "Asia/Kolkata",
            }) +
            " IST"
          : "Underlying Day High/Low unavailable";
        spotCell.appendChild(spotLive);
        spotCell.appendChild(spotRange);
      }
      var lowerCell = document.createElement("td");
      lowerCell.style.cssText = "padding:7px;vertical-align:top;";
      lowerCell.appendChild(conditionCard(config, "lower", price));
      var upperCell = document.createElement("td");
      upperCell.style.cssText = "padding:7px;vertical-align:top;";
      upperCell.appendChild(conditionCard(config, "upper", price));
      var actions = document.createElement("td");
      actions.style.cssText =
        "padding:7px;vertical-align:middle;min-width:125px;";
      actions.appendChild(
        makeActionButton(
          config.paused ? "Resume tracking" : "Pause tracking",
          function () {
            toggleInstrumentPause(config);
          },
          config.paused ? "#e8f5e9" : "#fff7e6",
        ),
      );
      actions.appendChild(
        makeActionButton(
          "Delete instrument",
          function () {
            removeInstrument(config);
          },
          "#fff3f3",
        ),
      );
      tr.appendChild(nameCell);
      tr.appendChild(priceCell);
      tr.appendChild(spotCell);
      tr.appendChild(lowerCell);
      tr.appendChild(upperCell);
      tr.appendChild(actions);
      table.appendChild(tr);
    });
    tableWrap.appendChild(table);
  }

  // ----------------------------------------------------------
  // STOP MONITORING
  // ----------------------------------------------------------

  function stopMonitoring(reason) {
    stopped = true;
    scheduleVersion++;
    ohlcCache.clear();
    if (timer) clearInterval(timer);
    if (managerRefreshTimer) clearInterval(managerRefreshTimer);
    if (managerOverlay && managerOverlay.parentNode)
      managerOverlay.parentNode.removeChild(managerOverlay);
    document.querySelectorAll(".kr-target-price-alert").forEach(function (row) {
      row.classList.remove("kr-target-price-alert");
    });
    if (style.parentNode) style.parentNode.removeChild(style);
    if (badge.parentNode) badge.parentNode.removeChild(badge);
    delete window.__krScripts[SCRIPT_ID];
    console.log("[TP] Monitoring stopped.", reason || "Stopped by user.");
    alert(
      reason
        ? "TP - Target Price Alert stopped.\n" + reason
        : "TP - Target Price Alert stopped.",
    );
  }

  badge.addEventListener("click", openManager);
  badge.title = SCRIPT_NAME + " - Click to manage conditions";
  window.__krScripts[SCRIPT_ID].manage = openManager;
  window.__krScripts[SCRIPT_ID].stop = stopMonitoring;

  // ----------------------------------------------------------
  // SCAN WATCHLIST
  // ----------------------------------------------------------

  function scanWatchlist() {
    if (completedIterations >= iterations) return;
    if (globalPaused) {
      if (managerOverlay && managerOverlay.style.display !== "none")
        refreshManager();
      return;
    }

    configurations.forEach(function (config) {
      var row = findRow(config.id);

      if (!row) return;
      if (config.paused) {
        row.classList.remove("kr-target-price-alert");
        return;
      }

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
            config.lowerMetCount++;
            config.lowerLastMetAt = new Date().toISOString();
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
            config.upperMetCount++;
            config.upperLastMetAt = new Date().toISOString();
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
    if (completedIterations < iterations) refreshOHLC();
    if (managerOverlay && managerOverlay.style.display !== "none")
      refreshManager();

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
