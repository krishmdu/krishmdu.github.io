(async function () {
  "use strict";

  /*
   * ==========================================================
   * PRICE AND MARKET DEPTH CAPTURE
   *
   * Script ID : MD
   * ==========================================================
   */

  var SCRIPT_ID = "MD";
  var SCRIPT_NAME = "F&O Price & Market Depth Capture";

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
    alert("MD - Price & Market Depth Capture is already running.");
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
      title.textContent = "Select F&O instruments to capture";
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
   * CAPTURE SETTINGS - SINGLE FORM
   * ==========================================================
   */

  function getCaptureSettings() {
    return new Promise(function (resolve) {
      var overlay = document.createElement("div");
      var panel = document.createElement("div");
      var heading = document.createElement("div");
      var note = document.createElement("div");
      var form = document.createElement("form");
      var iterationLabel = document.createElement("label");
      var iterationInput = document.createElement("input");
      var intervalLabel = document.createElement("label");
      var intervalInput = document.createElement("input");
      var footer = document.createElement("div");
      var cancel = document.createElement("button");
      var start = document.createElement("button");
      var closed = false;

      overlay.style.cssText =
        "position:fixed;inset:0;background:rgba(0,0,0,.58);z-index:2147483646;display:flex;align-items:center;justify-content:center;padding:16px;";
      panel.style.cssText =
        "width:min(390px,96vw);background:#fff;color:#222;border-radius:10px;padding:20px;box-shadow:0 12px 40px rgba(0,0,0,.35);font:14px Arial,sans-serif;";
      heading.textContent = "Price & Market Depth Capture";
      heading.style.cssText =
        "font-size:19px;font-weight:700;margin-bottom:7px;";
      note.textContent =
        "Set how many snapshots to capture and the time between snapshots.";
      note.style.cssText =
        "font-size:12px;color:#666;line-height:1.45;margin-bottom:16px;";
      form.style.cssText = "display:flex;flex-direction:column;gap:7px;";
      [iterationLabel, intervalLabel].forEach(function (label) {
        label.style.cssText = "font-weight:600;margin-top:7px;";
      });
      iterationLabel.textContent = "Number of iterations";
      iterationInput.type = "number";
      iterationInput.min = "1";
      iterationInput.step = "1";
      iterationInput.value = "1000";
      intervalLabel.textContent = "Interval (seconds)";
      intervalInput.type = "number";
      intervalInput.min = "1";
      intervalInput.step = "1";
      intervalInput.value = "10";
      [iterationInput, intervalInput].forEach(function (input) {
        input.style.cssText =
          "box-sizing:border-box;width:100%;padding:10px;border:1px solid #bbb;border-radius:6px;font-size:14px;";
      });
      footer.style.cssText =
        "display:flex;justify-content:flex-end;gap:8px;margin-top:18px;";
      [cancel, start].forEach(function (button) {
        button.type = "button";
        button.style.cssText =
          "border:0;border-radius:6px;padding:10px 16px;font-weight:700;cursor:pointer;";
      });
      cancel.textContent = "Cancel";
      cancel.style.background = "#eee";
      start.textContent = "Start Capture";
      start.style.background = "#1677d2";
      start.style.color = "#fff";

      function finish(value) {
        if (closed) return;
        closed = true;
        if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
        resolve(value);
      }
      cancel.addEventListener("click", function () {
        finish(null);
      });
      start.addEventListener("click", function () {
        var iterations = Number(iterationInput.value);
        var interval = Number(intervalInput.value);
        if (
          !Number.isInteger(iterations) ||
          iterations < 1 ||
          !Number.isInteger(interval) ||
          interval < 1
        ) {
          alert("Enter a whole number of at least 1 for both fields.");
          return;
        }
        finish({ iterations: iterations, interval: interval });
      });
      form.addEventListener("submit", function (event) {
        event.preventDefault();
        start.click();
      });
      overlay.addEventListener("click", function (event) {
        if (event.target === overlay) finish(null);
      });
      form.appendChild(iterationLabel);
      form.appendChild(iterationInput);
      form.appendChild(intervalLabel);
      form.appendChild(intervalInput);
      footer.appendChild(cancel);
      footer.appendChild(start);
      panel.appendChild(heading);
      panel.appendChild(note);
      panel.appendChild(form);
      panel.appendChild(footer);
      overlay.appendChild(panel);
      document.body.appendChild(overlay);
      iterationInput.focus();
      iterationInput.select();
    });
  }

  var settings = await getCaptureSettings();
  if (!settings) return;

  /*
   * ==========================================================
   * CAPTURE HELPERS
   * ==========================================================
   */

  function cleanText(element) {
    return element
      ? (element.innerText || element.textContent || "")
          .replace(/\s+/g, " ")
          .trim()
      : "";
  }

  function numberText(value) {
    if (!value) return "";
    var parsed = Number(String(value).replace(/,/g, "").trim());
    return Number.isFinite(parsed) ? String(parsed) : String(value).trim();
  }

  function valueByLabel(root, labelText) {
    var labels = root.querySelectorAll(".others label");
    for (var i = 0; i < labels.length; i++) {
      if (cleanText(labels[i]).toLowerCase() === labelText.toLowerCase()) {
        var holder = labels[i].parentElement;
        return cleanText(holder ? holder.querySelector(".value") : null);
      }
    }
    return "";
  }

  function fieldValue(root, selector) {
    return cleanText(root.querySelector(selector));
  }

  function readDepthTable(table) {
    if (!table) return { levels: [], total: "" };
    var levels = [];
    table.querySelectorAll("tbody tr").forEach(function (tr) {
      var cells = tr.querySelectorAll("td");
      if (cells.length >= 3) {
        levels.push({
          price: cleanText(cells[0]),
          orders: cleanText(cells[1]),
          quantity: cleanText(cells[2]),
        });
      }
    });
    return {
      levels: levels,
      total: cleanText(table.querySelector("tfoot .total-value")),
    };
  }

  function findDepthRoot(row, instrumentId) {
    var token = instrumentId.split(":")[1];
    return (
      row.querySelector(".market-depth.market-depth-" + token) ||
      document.querySelector(".market-depth.market-depth-" + token) ||
      row.querySelector(".market-depth")
    );
  }

  function captureInstrument(contract) {
    var rows = document.querySelectorAll(
      ".marketwatch-content .item-wrapper.draggable-item",
    );
    var row = null;
    for (var i = 0; i < rows.length; i++) {
      if (rows[i].getAttribute("data-id") === contract.id) {
        row = rows[i];
        break;
      }
    }
    if (!row)
      return {
        name: contract.name,
        id: contract.id,
        unavailable: "Instrument row not found in current watchlist",
      };

    var depthRoot = findDepthRoot(row, contract.id);
    var buy = readDepthTable(depthRoot && depthRoot.querySelector("table.buy"));
    var sell = readDepthTable(
      depthRoot && depthRoot.querySelector("table.sell"),
    );
    var ltp = fieldValue(row, ".last-price");
    var change = fieldValue(row, ".change-absolute");
    var changePercent = fieldValue(row, ".change-percentage");
    var ohlcRoot = depthRoot || row;
    var othersRoot = depthRoot || row;
    var underlying = "";
    if (depthRoot) {
      var underlyingRow = depthRoot.querySelector(".others .underlying .value");
      underlying = cleanText(underlyingRow);
    }

    return {
      name: contract.name,
      id: contract.id,
      ltp: ltp,
      change: change,
      changePercent: changePercent,
      bid: buy,
      offer: sell,
      open: fieldValue(ohlcRoot, ".ohlc .open .value"),
      low: fieldValue(ohlcRoot, ".ohlc .low .value"),
      previousClose: fieldValue(ohlcRoot, ".ohlc .prev-close .value"),
      high: fieldValue(ohlcRoot, ".ohlc .high .value"),
      volume: valueByLabel(othersRoot, "Volume"),
      averagePrice: valueByLabel(othersRoot, "Avg. price"),
      lowerCircuit: valueByLabel(othersRoot, "Lower circuit"),
      upperCircuit: valueByLabel(othersRoot, "Upper circuit"),
      ltq: valueByLabel(othersRoot, "LTQ"),
      ltt: valueByLabel(othersRoot, "LTT"),
      expiry: valueByLabel(othersRoot, "Expiry"),
      oi: valueByLabel(othersRoot, "OI"),
      underlying: underlying,
      depthAvailable:
        !!depthRoot &&
        !!depthRoot.querySelector("table.buy") &&
        !!depthRoot.querySelector("table.sell"),
    };
  }

  function localTimestamp(date) {
    var pad = function (n) {
      return String(n).padStart(2, "0");
    };
    return (
      date.getFullYear() +
      "-" +
      pad(date.getMonth() + 1) +
      "-" +
      pad(date.getDate()) +
      " " +
      pad(date.getHours()) +
      ":" +
      pad(date.getMinutes()) +
      ":" +
      pad(date.getSeconds())
    );
  }

  var snapshots = [];
  var iteration = 0;
  var stopped = false;
  var timer = null;
  var downloadCreated = false;

  function appendLine(lines, label, value) {
    lines.push(
      label +
        ": " +
        (value === undefined || value === null || value === "" ? "N/A" : value),
    );
  }

  function formatSnapshot(snapshot, timestamp, round) {
    var lines = [];
    lines.push("=".repeat(78));
    lines.push("CAPTURE TIME: " + timestamp);
    lines.push("ITERATION: " + round);
    lines.push("INSTRUMENT: " + snapshot.name + " (" + snapshot.id + ")");
    lines.push("-".repeat(78));
    if (snapshot.unavailable) {
      appendLine(lines, "STATUS", snapshot.unavailable);
      return lines.join("\r\n");
    }
    appendLine(lines, "LTP", snapshot.ltp);
    appendLine(lines, "Change", snapshot.change);
    appendLine(lines, "Change %", snapshot.changePercent);
    lines.push("");
    lines.push("BUY DEPTH (BID)");
    appendLine(lines, "Total Buy Quantity", snapshot.bid.total);
    snapshot.bid.levels.forEach(function (level, index) {
      lines.push(
        "  Level " +
          (index + 1) +
          " | Price: " +
          (level.price || "N/A") +
          " | Orders: " +
          (level.orders || "N/A") +
          " | Qty: " +
          (level.quantity || "N/A"),
      );
    });
    if (!snapshot.bid.levels.length)
      appendLine(lines, "Depth", "Not available in the current Kite DOM");
    lines.push("");
    lines.push("SELL DEPTH (OFFER)");
    appendLine(lines, "Total Sell Quantity", snapshot.offer.total);
    snapshot.offer.levels.forEach(function (level, index) {
      lines.push(
        "  Level " +
          (index + 1) +
          " | Price: " +
          (level.price || "N/A") +
          " | Orders: " +
          (level.orders || "N/A") +
          " | Qty: " +
          (level.quantity || "N/A"),
      );
    });
    if (!snapshot.offer.levels.length)
      appendLine(lines, "Depth", "Not available in the current Kite DOM");
    lines.push("");
    lines.push("DAY RANGE / OHLC");
    appendLine(lines, "Open", snapshot.open);
    appendLine(lines, "High", snapshot.high);
    appendLine(lines, "Low", snapshot.low);
    appendLine(lines, "Previous Close", snapshot.previousClose);
    lines.push("");
    lines.push("OTHER DETAILS");
    appendLine(lines, "Volume", snapshot.volume);
    appendLine(lines, "Average Price", snapshot.averagePrice);
    appendLine(lines, "Lower Circuit", snapshot.lowerCircuit);
    appendLine(lines, "Upper Circuit", snapshot.upperCircuit);
    appendLine(lines, "LTQ", snapshot.ltq);
    appendLine(lines, "LTT", snapshot.ltt);
    appendLine(lines, "Expiry", snapshot.expiry);
    appendLine(lines, "OI", snapshot.oi);
    appendLine(lines, "Underlying", snapshot.underlying);
    appendLine(
      lines,
      "Market Depth Available",
      snapshot.depthAvailable ? "Yes" : "No",
    );
    return lines.join("\r\n");
  }

  function downloadTxt(reason) {
    if (downloadCreated) return;
    downloadCreated = true;
    var header = [
      "KITE PRICE AND MARKET DEPTH CAPTURE",
      "Script: " + SCRIPT_NAME,
      "Started: " + localTimestamp(startedAt),
      "Stopped: " + localTimestamp(new Date()),
      "Stop reason: " + reason,
      "Configured iterations: " + settings.iterations,
      "Configured interval (seconds): " + settings.interval,
      "Selected instruments: " +
        selectedContracts
          .map(function (item) {
            return item.name;
          })
          .join(" | "),
      "Snapshots captured: " + snapshots.length,
      "",
    ].join("\r\n");
    var body = snapshots
      .map(function (item) {
        return item.text;
      })
      .join("\r\n\r\n");
    var blob = new Blob(["\uFEFF", header, "\r\n", body], {
      type: "text/plain;charset=utf-8",
    });
    var url = URL.createObjectURL(blob);
    var link = document.createElement("a");
    var stamp = localTimestamp(new Date()).replace(/[: ]/g, "-");
    link.href = url;
    link.download = "Kite-Price-Market-Depth-" + stamp + ".txt";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 5000);
    console.log(
      "[MD] TXT file download requested. Snapshots:",
      snapshots.length,
    );
  }

  function captureRound() {
    if (stopped) return;
    iteration += 1;
    var timestamp = localTimestamp(new Date());
    selectedContracts.forEach(function (contract) {
      var snapshot = captureInstrument(contract);
      snapshots.push({ text: formatSnapshot(snapshot, timestamp, iteration) });
    });
    badge.textContent = "MD " + iteration + "/" + settings.iterations;
    badge.title = SCRIPT_NAME + " - Click to stop and download TXT";
    console.log(
      "[MD] Captured iteration " + iteration + "/" + settings.iterations,
    );
    if (iteration >= settings.iterations)
      stopCapture("Completed configured iterations");
  }

  function stopCapture(reason) {
    if (stopped) return;
    stopped = true;
    if (timer) clearInterval(timer);
    if (badge.parentNode) badge.parentNode.removeChild(badge);
    delete window.__krScripts[SCRIPT_ID];
    downloadTxt(reason);
    alert(
      "MD - Capture stopped. " +
        snapshots.length +
        " instrument snapshots saved to TXT.",
    );
  }

  /*
   * ==========================================================
   * START CAPTURE / REGISTER BADGE
   * ==========================================================
   */

  var startedAt = new Date();
  var badge = document.createElement("div");
  badge.id = "kr-script-badge-" + SCRIPT_ID;
  badge.textContent = "MD";
  badge.title = SCRIPT_NAME + " - Click to stop and download TXT";
  badge.style.cssText =
    "position:fixed;right:10px;bottom:42px;min-width:28px;height:24px;padding:0 5px;display:flex;align-items:center;justify-content:center;background:#222;color:#fff;border:1px solid #fff;border-radius:4px;font:bold 10px Arial;z-index:2147483647;cursor:pointer;box-shadow:0 1px 4px rgba(0,0,0,.35);";
  document.body.appendChild(badge);

  window.__krScripts[SCRIPT_ID] = {
    id: SCRIPT_ID,
    name: SCRIPT_NAME,
    badge: badge,
    startedAt: startedAt,
    timer: null,
  };
  badge.addEventListener("click", function () {
    stopCapture("Stopped manually by user");
  });

  console.log("[MD] Price and Market Depth Capture started.");
  console.log(
    "[MD] Instruments:",
    selectedContracts.map(function (item) {
      return item.name;
    }),
  );
  console.log(
    "[MD] Iterations:",
    settings.iterations,
    "Interval:",
    settings.interval,
    "seconds",
  );

  captureRound();
  if (!stopped) {
    timer = setInterval(captureRound, settings.interval * 1000);
    window.__krScripts[SCRIPT_ID].timer = timer;
  }
})();
