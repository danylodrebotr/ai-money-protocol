(function () {
  "use strict";

  const CONFIG = window.AMP_CONFIG || {};
  const PROMPTS = Array.isArray(window.AMP_PROMPTS) ? window.AMP_PROMPTS : [];
  const STORAGE_KEY_PRO = "amp_pro_license_v1";

  const SAMPLE_STATEMENT = `Date,Merchant,Amount
2026-10-03,NETFLIX.COM,-22.99
2026-11-03,NETFLIX.COM,-22.99
2026-12-03,NETFLIX.COM,-22.99
2026-10-05,SPOTIFY USA,-11.99
2026-11-05,SPOTIFY USA,-11.99
2026-12-05,SPOTIFY USA,-11.99
2026-10-08,ADOBE CREATIVE CLOUD,-59.99
2026-11-08,ADOBE CREATIVE CLOUD,-59.99
2026-12-08,ADOBE CREATIVE CLOUD,-59.99
2026-10-12,EQUINOX / GYM PASS,-49.00
2026-11-12,EQUINOX / GYM PASS,-49.00
2026-12-12,EQUINOX / GYM PASS,-49.00
2026-10-15,ICLOUD+ 2TB,-9.99
2026-11-15,ICLOUD+ 2TB,-9.99
2026-12-15,ICLOUD+ 2TB,-9.99
2026-10-17,DROPBOX PLUS,-11.99
2026-11-17,DROPBOX PLUS,-11.99
2026-12-17,DROPBOX PLUS,-11.99
2026-10-19,PARAMOUNT+ STREAMING,-12.99
2026-11-19,PARAMOUNT+ STREAMING,-12.99
2026-12-19,PARAMOUNT+ STREAMING,-12.99
2026-10-21,CHATGPT PLUS,-20.00
2026-11-21,CHATGPT PLUS,-20.00
2026-12-21,CHATGPT PLUS,-20.00
2026-10-24,COFFEE ROASTERS,-6.50
2026-11-02,TRADER JOES GROCERY,-84.20`;

  const SUB_KEYWORDS = [
    "netflix", "spotify", "hulu", "disney", "max", "paramount", "apple",
    "icloud", "dropbox", "google one", "adobe", "figma", "notion", "slack",
    "chatgpt", "openai", "claude", "midjourney", "gym", "fitness", "equinox",
    "planet fitness", "prime", "amazon prime", "youtube", "patreon", "canva",
    "grammarly", "linkedin", "vpn", "nordvpn", "subscription", "membership",
    "cloud", "plus", "pro", "monthly"
  ];

  const CATEGORY_GROUPS = [
    { key: "streaming", label: "Streaming", match: ["netflix", "hulu", "disney", "max", "paramount", "youtube", "prime"] },
    { key: "cloud", label: "Cloud Storage", match: ["icloud", "dropbox", "google one", "onedrive", "cloud"] },
    { key: "ai_saas", label: "AI & SaaS", match: ["adobe", "figma", "notion", "chatgpt", "openai", "claude", "midjourney", "canva", "grammarly", "slack"] },
    { key: "fitness", label: "Fitness", match: ["gym", "fitness", "equinox", "peloton", "whoop"] },
    { key: "music", label: "Audio", match: ["spotify", "audible", "apple music"] }
  ];

  let state = {
    isPro: false,
    licenseKey: "",
    activeCategory: "All",
    detectedSubs: [],
    selectedCancel: new Set(),
    lastPlan: null
  };

  function $(id) {
    return document.getElementById(id);
  }

  function fmtUSD(num) {
    const val = Number.isFinite(num) ? num : 0;
    return "$" + Math.round(val).toLocaleString("en-US");
  }

  function fmtUSD2(num) {
    const val = Number.isFinite(num) ? num : 0;
    return "$" + val.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function showToast(msg) {
    const el = $("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => el.classList.remove("show"), 2600);
  }

  // ---- Pro License Persistence ----
  function loadProState() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY_PRO) || "null");
      if (saved && saved.active) {
        state.isPro = true;
        state.licenseKey = saved.key || "";
      }
    } catch (_) {
      // Ignore storage errors in private browsing
    }
    updateProUI();
  }

  function saveProState(active, key) {
    state.isPro = !!active;
    state.licenseKey = active ? key : "";
    try {
      if (active) {
        localStorage.setItem(STORAGE_KEY_PRO, JSON.stringify({ active: true, key: key, ts: Date.now() }));
      } else {
        localStorage.removeItem(STORAGE_KEY_PRO);
      }
    } catch (_) {}
    updateProUI();
    renderPrompts();
  }

  function updateProUI() {
    const badge = $("proStatusBadge");
    const openBtn = $("navUpgradeBtn");
    if (badge) badge.classList.toggle("active", state.isPro);
    if (openBtn) openBtn.textContent = state.isPro ? "Manage Pro" : "Unlock Pro — $9/mo";
    const statusBox = $("licenseStatusText");
    if (statusBox) {
      statusBox.textContent = state.isPro
        ? "Active Pro license: " + (state.licenseKey || "VERIFIED")
        : "Enter your Lemon Squeezy license key (or DEMO-PRO-2026 to preview).";
    }
  }

  async function verifyLicenseKey(rawKey) {
    const key = (rawKey || "").trim();
    if (!key) {
      showToast("Please enter a license key.");
      return;
    }
    if (CONFIG.allowDemoKey && key.toUpperCase() === String(CONFIG.demoKeyCode || "DEMO-PRO-2026").toUpperCase()) {
      saveProState(true, key.toUpperCase());
      closeModal();
      showToast("Pro Vault unlocked (Preview Mode)!");
      return;
    }

    const btn = $("activateLicenseBtn");
    if (btn) {
      btn.disabled = true;
      btn.textContent = "Verifying...";
    }
    try {
      const resp = await fetch(CONFIG.lemonSqueezyValidateEndpoint || "https://api.lemonsqueezy.com/v1/licenses/validate", {
        method: "POST",
        headers: {
          "Accept": "application/json",
          "Content-Type": "application/x-www-form-urlencoded"
        },
        body: new URLSearchParams({ license_key: key })
      });
      const data = await resp.json();
      if (data && data.valid === true) {
        saveProState(true, key);
        closeModal();
        showToast("Pro Vault unlocked! Welcome aboard.");
      } else {
        showToast((data && data.error) || "Invalid or expired license key.");
      }
    } catch (_) {
      showToast("Could not reach license server. Try DEMO-PRO-2026 for preview.");
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = "Activate Key";
      }
    }
  }

  // ---- Modal ----
  function openModal() {
    const modal = $("proModal");
    if (!modal) return;
    modal.classList.add("open");
    const mBtn = $("checkoutMonthlyBtn");
    const yBtn = $("checkoutYearlyBtn");
    if (mBtn) {
      if (CONFIG.checkoutMonthlyUrl) {
        mBtn.href = CONFIG.checkoutMonthlyUrl;
        mBtn.target = "_blank";
      } else {
        mBtn.href = "#pricing";
      }
    }
    if (yBtn) {
      if (CONFIG.checkoutYearlyUrl) {
        yBtn.href = CONFIG.checkoutYearlyUrl;
        yBtn.target = "_blank";
      } else {
        yBtn.href = "#pricing";
      }
    }
  }

  function closeModal() {
    const modal = $("proModal");
    if (modal) modal.classList.remove("open");
  }

  // ---- Tabs ----
  function switchTab(tabId) {
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === tabId);
    });
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("active", panel.id === "panel-" + tabId);
    });
  }

  // ---- Tab 1: Subscription Leak Scanner ----
  function normalizeMerchant(name) {
    return String(name || "")
      .replace(/["']/g, "")
      .replace(/\b\d{4,}\b/g, "")
      .replace(/\s+/g, " ")
      .trim()
      .toUpperCase();
  }

  function detectCategory(merchantLower) {
    for (const grp of CATEGORY_GROUPS) {
      if (grp.match.some((kw) => merchantLower.includes(kw))) return grp.label;
    }
    return "Recurring";
  }

  function parseCsvLines(rawText) {
    const lines = String(rawText || "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const records = [];
    for (const line of lines) {
      if (/^date\s*,/i.test(line) && /amount/i.test(line)) continue;
      // Split basic CSV respecting quotes
      const cols = line.match(/(".*?"|[^",\s]+)(?=\s*,|\s*$)/g) || line.split(",");
      let amount = null;
      let merchant = "";
      for (let i = cols.length - 1; i >= 0; i--) {
        const cleaned = cols[i].replace(/["$,\s]/g, "");
        if (/^-?\d+(\.\d{1,2})?$/.test(cleaned)) {
          amount = Math.abs(parseFloat(cleaned));
          const otherCols = cols.filter((_, idx) => idx !== i && !/^\d{4}-\d{2}-\d{2}$/.test(cols[idx].replace(/"/g, "").trim()) && !/^\d{1,2}\/\d{1,2}\/\d{2,4}$/.test(cols[idx].replace(/"/g, "").trim()));
          merchant = otherCols.join(" ").trim();
          break;
        }
      }
      if (amount !== null && amount >= 2 && amount <= 1000 && merchant) {
        records.push({ merchant: normalizeMerchant(merchant), amount: amount });
      }
    }
    return records;
  }

  function fvMonthly(pmt, annualRate, years) {
    const r = annualRate / 12;
    const n = years * 12;
    if (r === 0) return pmt * n;
    return pmt * ((Math.pow(1 + r, n) - 1) / r);
  }

  function runScanner() {
    const text = ($("csvInput") && $("csvInput").value) || "";
    const rows = parseCsvLines(text);
    const byMerchant = new Map();
    for (const row of rows) {
      const key = row.merchant;
      if (!byMerchant.has(key)) byMerchant.set(key, []);
      byMerchant.get(key).push(row.amount);
    }

    const detected = [];
    const catCounts = new Map();

    for (const [merchant, amounts] of byMerchant.entries()) {
      const lower = merchant.toLowerCase();
      const keywordHit = SUB_KEYWORDS.some((kw) => lower.includes(kw));
      const repeats = amounts.length >= 2;
      if (!keywordHit && !repeats) continue;

      const avg = amounts.reduce((a, b) => a + b, 0) / amounts.length;
      const category = detectCategory(lower);
      catCounts.set(category, (catCounts.get(category) || 0) + 1);
      detected.push({
        merchant: merchant,
        category: category,
        monthly: avg,
        annual: avg * 12,
        count: amounts.length,
        duplicate: false,
        highCost: avg >= 35
      });
    }

    for (const item of detected) {
      if (item.category !== "Recurring" && (catCounts.get(item.category) || 0) >= 2) {
        item.duplicate = true;
      }
    }

    detected.sort((a, b) => b.annual - a.annual);
    state.detectedSubs = detected;
    state.selectedCancel = new Set(
      detected.filter((d) => d.duplicate || d.highCost).map((d) => d.merchant)
    );
    renderScannerResults();
  }

  function renderScannerResults() {
    const list = state.detectedSubs;
    const totalMonthly = list.reduce((s, x) => s + x.monthly, 0);
    const cancelMonthly = list
      .filter((x) => state.selectedCancel.has(x.merchant))
      .reduce((s, x) => s + x.monthly, 0);
    const opp10 = fvMonthly(cancelMonthly > 0 ? cancelMonthly : totalMonthly, 0.08, 10);

    $("scanMonthlyTotal").textContent = fmtUSD2(totalMonthly);
    $("scanAnnualTotal").textContent = fmtUSD(totalMonthly * 12);
    $("scanSavingsTotal").textContent = fmtUSD(cancelMonthly * 12) + "/yr";
    $("scanOpportunity10").textContent = fmtUSD(opp10);

    const tbody = $("scanResultsBody");
    if (!tbody) return;
    if (!list.length) {
      tbody.innerHTML = '<tr><td colspan="5" style="color:var(--muted);text-align:center;padding:22px;">No recurring charges detected yet. Click <strong>Load Sample Statement</strong> or paste CSV lines above.</td></tr>';
      return;
    }

    tbody.innerHTML = list.map((item) => {
      const checked = state.selectedCancel.has(item.merchant) ? "checked" : "";
      const badge = item.duplicate
        ? '<span class="tag tag-warn">Duplicate ' + escapeHtml(item.category) + '</span>'
        : (item.highCost ? '<span class="tag tag-gold">High Cost</span>' : '<span class="tag tag-ok">' + escapeHtml(item.category) + '</span>');
      return `<tr>
        <td><input type="checkbox" class="cancel-toggle" data-merchant="${escapeHtml(item.merchant)}" ${checked}></td>
        <td><strong>${escapeHtml(item.merchant)}</strong><div style="font-size:0.76rem;color:var(--muted);">${item.count} charge(s) detected</div></td>
        <td>${badge}</td>
        <td class="num">${fmtUSD2(item.monthly)}/mo</td>
        <td class="num"><strong>${fmtUSD(item.annual)}/yr</strong></td>
      </tr>`;
    }).join("");

    tbody.querySelectorAll(".cancel-toggle").forEach((cb) => {
      cb.addEventListener("change", (e) => {
        const m = e.target.dataset.merchant;
        if (e.target.checked) state.selectedCancel.add(m);
        else state.selectedCancel.delete(m);
        renderScannerSummaryAndEmail();
      });
    });

    renderScannerSummaryAndEmail();
  }

  function renderScannerSummaryAndEmail() {
    const cancelList = state.detectedSubs.filter((x) => state.selectedCancel.has(x.merchant));
    const cancelMonthly = cancelList.reduce((s, x) => s + x.monthly, 0);
    const totalMonthly = state.detectedSubs.reduce((s, x) => s + x.monthly, 0);
    $("scanSavingsTotal").textContent = fmtUSD(cancelMonthly * 12) + "/yr";
    $("scanOpportunity10").textContent = fmtUSD(fvMonthly(cancelMonthly > 0 ? cancelMonthly : totalMonthly, 0.08, 10));

    const names = cancelList.map((x) => x.merchant).join(", ") || "[SERVICE NAME]";
    const emailBox = $("cancelEmailPreview");
    if (emailBox) {
      emailBox.textContent =
        "Subject: Cancellation Request — Stop Recurring Billing\n\n" +
        "Hello Support Team,\n\n" +
        "Please cancel my active subscription (" + names + ") effective immediately and confirm in writing that no further recurring charges will be processed.\n\n" +
        "Account Email: [YOUR EMAIL]\n" +
        "Thank you for your prompt confirmation.";
    }
  }

  // ---- Tab 2: 50/30/20 Payday Automator ----
  function compoundSeries(startBalance, monthlyContrib, annualRate, years) {
    const points = [];
    let bal = startBalance;
    const r = annualRate / 12;
    for (let y = 0; y <= years; y++) {
      points.push({ year: y, value: bal });
      for (let m = 0; m < 12; m++) {
        bal = bal * (1 + r) + monthlyContrib;
      }
    }
    return points;
  }

  function renderWealthChart(investSeries, idleSeries) {
    const svg = $("wealthChartSvg");
    if (!svg) return;
    const w = 720;
    const h = 250;
    const padL = 62;
    const padR = 20;
    const padT = 18;
    const padB = 34;
    const maxVal = Math.max(
      1000,
      ...investSeries.map((p) => p.value),
      ...idleSeries.map((p) => p.value)
    );
    const maxYear = investSeries[investSeries.length - 1].year || 1;

    const sx = (yr) => padL + (yr / maxYear) * (w - padL - padR);
    const sy = (val) => h - padB - (val / maxVal) * (h - padT - padB);

    const pathFor = (series) =>
      series.map((p, i) => (i === 0 ? "M" : "L") + sx(p.year).toFixed(1) + "," + sy(p.value).toFixed(1)).join(" ");

    const areaPath =
      pathFor(investSeries) +
      ` L${sx(maxYear).toFixed(1)},${sy(0).toFixed(1)} L${sx(0).toFixed(1)},${sy(0).toFixed(1)} Z`;

    const gridLines = [0, 0.25, 0.5, 0.75, 1].map((f) => {
      const y = sy(maxVal * f);
      return `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${w - padR}" y2="${y.toFixed(1)}" stroke="rgba(148,163,184,0.14)" stroke-dasharray="4 4"/>
              <text x="${padL - 8}" y="${(y + 4).toFixed(1)}" fill="#94a3b8" font-size="11" text-anchor="end">${fmtUSD(maxVal * f)}</text>`;
    }).join("");

    const yearTicks = [0, 5, 10, 15, 20, 25, 30].filter((yr) => yr <= maxYear).map((yr) =>
      `<text x="${sx(yr).toFixed(1)}" y="${h - 10}" fill="#94a3b8" font-size="11" text-anchor="middle">Y${yr}</text>`
    ).join("");

    svg.innerHTML = `
      <defs>
        <linearGradient id="emeraldGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#10b981" stop-opacity="0.32"/>
          <stop offset="100%" stop-color="#10b981" stop-opacity="0.02"/>
        </linearGradient>
      </defs>
      ${gridLines}
      ${yearTicks}
      <path d="${areaPath}" fill="url(#emeraldGrad)"/>
      <path d="${pathFor(idleSeries)}" fill="none" stroke="#94a3b8" stroke-width="2.5" stroke-dasharray="6 5"/>
      <path d="${pathFor(investSeries)}" fill="none" stroke="#10b981" stroke-width="3.2" stroke-linecap="round"/>
    `;
  }

  function updatePaydayAutomator() {
    const income = Math.max(0, Number($("incomeInput").value) || 0);
    const startBal = Math.max(0, Number($("startSavingsInput").value) || 0);
    const needsPct = Math.max(0, Math.min(90, Number($("needsPctRange").value) || 50));
    const wantsPct = Math.max(0, Math.min(90 - needsPct, Number($("wantsPctRange").value) || 30));
    const investPct = Math.max(0, 100 - needsPct - wantsPct);
    const annualRet = Math.max(1, Number($("returnRateRange").value) || 8) / 100;
    const years = Math.max(5, Number($("yearsRange").value) || 20);

    $("needsPctLabel").textContent = needsPct + "%";
    $("wantsPctLabel").textContent = wantsPct + "%";
    $("investPctLabel").textContent = investPct + "%";
    $("returnRateLabel").textContent = Math.round(annualRet * 100) + "%";
    $("yearsLabel").textContent = years + " yrs";

    const needsAmt = income * (needsPct / 100);
    const wantsAmt = income * (wantsPct / 100);
    const investAmt = income * (investPct / 100);

    $("bucketNeedsVal").textContent = fmtUSD(needsAmt) + "/mo";
    $("bucketWantsVal").textContent = fmtUSD(wantsAmt) + "/mo";
    $("bucketInvestVal").textContent = fmtUSD(investAmt) + "/mo";

    const investSeries = compoundSeries(startBal, investAmt, annualRet, years);
    const idleSeries = compoundSeries(startBal, investAmt, 0.0001, years);
    const finalInvest = investSeries[investSeries.length - 1].value;
    const finalIdle = idleSeries[idleSeries.length - 1].value;
    $("projectedWealthVal").textContent = fmtUSD(finalInvest);
    $("projectedAdvantageVal").textContent = "+" + fmtUSD(finalInvest - finalIdle);

    renderWealthChart(investSeries, idleSeries);

    const routingList = $("paydayRoutingList");
    if (routingList) {
      routingList.innerHTML = `
        <li class="routing-item"><div><strong>Day +1: Essentials Checking</strong><span>Rent, utilities, groceries, minimum debt</span></div><span class="num tag tag-ok">${fmtUSD(needsAmt)}</span></li>
        <li class="routing-item"><div><strong>Day +1: Automated Index Investing</strong><span>Broad low-cost ETF auto-buy</span></div><span class="num tag tag-gold">${fmtUSD(investAmt)}</span></li>
        <li class="routing-item"><div><strong>Day +2: Guilt-Free Spending Card</strong><span>Dining, travel, fun without budgeting stress</span></div><span class="num tag tag-ok">${fmtUSD(wantsAmt)}</span></li>
      `;
    }

    state.lastPlan = { income, needsPct, wantsPct, investPct, needsAmt, wantsAmt, investAmt, years, annualRet, finalInvest };
  }

  // ---- Tab 3: Fee Destroyer ----
  function updateFeeDestroyer() {
    const startBal = Math.max(0, Number($("feeStartInput").value) || 0);
    const monthly = Math.max(0, Number($("feeMonthlyInput").value) || 0);
    const years = Math.max(5, Number($("feeYearsRange").value) || 30);
    const gross = Math.max(2, Number($("feeGrossRange").value) || 8) / 100;
    const lowFee = 0.0005;
    const highFee = Math.max(0.1, Number($("feeHighRange").value) || 1.2) / 100;

    $("feeYearsLabel").textContent = years + " yrs";
    $("feeGrossLabel").textContent = (gross * 100).toFixed(1) + "%";
    $("feeHighLabel").textContent = (highFee * 100).toFixed(2) + "%";

    const lowSeries = compoundSeries(startBal, monthly, Math.max(0, gross - lowFee), years);
    const highSeries = compoundSeries(startBal, monthly, Math.max(0, gross - highFee), years);
    const lowFinal = lowSeries[lowSeries.length - 1].value;
    const highFinal = highSeries[highSeries.length - 1].value;
    const lost = Math.max(0, lowFinal - highFinal);
    const lostPct = lowFinal > 0 ? (lost / lowFinal) * 100 : 0;

    $("feeLowFinal").textContent = fmtUSD(lowFinal);
    $("feeHighFinal").textContent = fmtUSD(highFinal);
    $("feeLostTotal").textContent = fmtUSD(lost);
    $("feeLostPct").textContent = lostPct.toFixed(1) + "%";

    const highRatio = lowFinal > 0 ? Math.max(10, (highFinal / lowFinal) * 100) : 50;
    const barSvg = $("feeBarSvg");
    if (barSvg) {
      barSvg.innerHTML = `
        <text x="10" y="28" fill="#cbd5e1" font-size="13" font-weight="700">Low-Cost Index (0.05% fee): ${fmtUSD(lowFinal)}</text>
        <rect x="10" y="38" width="680" height="32" rx="8" fill="#10b981"/>
        <text x="10" y="102" fill="#cbd5e1" font-size="13" font-weight="700">High-Fee Fund (${(highFee * 100).toFixed(2)}% fee): ${fmtUSD(highFinal)}</text>
        <rect x="10" y="112" width="${(680 * (highRatio / 100)).toFixed(1)}" height="32" rx="8" fill="#f5c542"/>
        <rect x="${(10 + 680 * (highRatio / 100)).toFixed(1)}" y="112" width="${Math.max(0, 680 * (1 - highRatio / 100)).toFixed(1)}" height="32" rx="6" fill="rgba(244,63,94,0.45)"/>
        <text x="10" y="168" fill="#fda4af" font-size="12" font-weight="700">Red zone = ${fmtUSD(lost)} quietly lost to compounded fees (${lostPct.toFixed(1)}% of future wealth)</text>
      `;
    }
  }

  // ---- Tab 4: Prompt Vault ----
  function renderFilterBar() {
    const bar = $("promptFilterBar");
    if (!bar) return;
    const cats = ["All", ...Array.from(new Set(PROMPTS.map((p) => p.category)))];
    bar.innerHTML = cats.map((c) =>
      `<button class="filter-pill ${state.activeCategory === c ? "active" : ""}" data-cat="${escapeHtml(c)}">${escapeHtml(c)}</button>`
    ).join("");
    bar.querySelectorAll(".filter-pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.activeCategory = btn.dataset.cat;
        renderFilterBar();
        renderPrompts();
      });
    });
  }

  function renderPrompts() {
    const grid = $("promptGrid");
    if (!grid) return;
    const filtered = state.activeCategory === "All"
      ? PROMPTS
      : PROMPTS.filter((p) => p.category === state.activeCategory);

    grid.innerHTML = filtered.map((p) => {
      const unlocked = p.free || state.isPro;
      const badge = p.free
        ? '<span class="tag tag-ok">Free</span>'
        : (state.isPro ? '<span class="tag tag-gold">Pro Unlocked</span>' : '<span class="tag tag-gold">Pro Vault</span>');
      const actionBtn = unlocked
        ? `<button class="btn btn-outline btn-sm copy-prompt-btn" data-id="${escapeHtml(p.id)}">Copy Prompt</button>`
        : `<button class="btn btn-gold btn-sm unlock-trigger-btn">Unlock Pro</button>`;
      return `<article class="prompt-card">
        <div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
            <span style="font-size:0.74rem;color:var(--muted);font-weight:700;text-transform:uppercase;">${escapeHtml(p.category)}</span>
            ${badge}
          </div>
          <h3>${escapeHtml(p.title)}</h3>
          <p>${escapeHtml(p.summary)}</p>
        </div>
        <div class="prompt-text ${unlocked ? "" : "locked"}">${escapeHtml(unlocked ? p.prompt : "Upgrade to AI Money Protocol Pro to unlock this complete copy-paste workflow prompt and 19 more high-leverage systems.")}</div>
        <div class="prompt-footer">
          <span style="font-size:0.75rem;color:var(--muted);">${unlocked ? "Ready for ChatGPT / Gemini / Claude" : "Included in $9/mo Pro"}</span>
          ${actionBtn}
        </div>
      </article>`;
    }).join("");

    grid.querySelectorAll(".copy-prompt-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = PROMPTS.find((p) => p.id === btn.dataset.id);
        if (!item) return;
        navigator.clipboard.writeText(item.prompt).then(
          () => showToast("Prompt copied to clipboard!"),
          () => showToast("Select and copy manually from the card.")
        );
      });
    });

    grid.querySelectorAll(".unlock-trigger-btn").forEach((btn) => {
      btn.addEventListener("click", openModal);
    });
  }

  // ---- Blueprint Export (Pro) ----
  function exportBlueprintMarkdown() {
    if (!state.isPro) {
      openModal();
      showToast("Pro feature — enter DEMO-PRO-2026 to preview export.");
      return;
    }
    const plan = state.lastPlan || {};
    const cancels = state.detectedSubs.filter((x) => state.selectedCancel.has(x.merchant));
    const lines = [
      "# AI Money Protocol — Personal Money Automation Blueprint",
      "",
      "Generated locally in your browser (zero bank data uploaded).",
      "",
      "## 1. Payday Automation Plan",
      `- Monthly Net Income: ${fmtUSD(plan.income || 0)}`,
      `- Essentials (${plan.needsPct || 50}%): ${fmtUSD(plan.needsAmt || 0)}/mo`,
      `- Automated Investing (${plan.investPct || 20}%): ${fmtUSD(plan.investAmt || 0)}/mo`,
      `- Guilt-Free Spending (${plan.wantsPct || 30}%): ${fmtUSD(plan.wantsAmt || 0)}/mo`,
      `- Projected Wealth (${plan.years || 20} yrs): ${fmtUSD(plan.finalInvest || 0)}`,
      "",
      "## 2. Subscription Leaks Flagged to Cancel",
      ...(cancels.length
        ? cancels.map((c) => `- **${c.merchant}**: ${fmtUSD2(c.monthly)}/mo (${fmtUSD(c.annual)}/yr)`)
        : ["- None flagged yet. Run the CSV Scanner to populate."]),
      "",
      "## 3. Ready-to-Send Cancellation Notice",
      "```",
      ($("cancelEmailPreview") && $("cancelEmailPreview").textContent) || "",
      "```",
      "",
      "*Educational tool only — not licensed financial advice.*"
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "ai-money-protocol-blueprint.md";
    a.click();
    URL.revokeObjectURL(url);
    showToast("Downloaded blueprint (.md)!");
  }

  // ---- Init ----
  function init() {
    loadProState();

    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });

    const loadSampleBtn = $("loadSampleCsvBtn");
    if (loadSampleBtn) {
      loadSampleBtn.addEventListener("click", () => {
        $("csvInput").value = SAMPLE_STATEMENT;
        runScanner();
        showToast("Loaded sample 3-month bank statement.");
      });
    }

    const runScanBtn = $("runScanBtn");
    if (runScanBtn) runScanBtn.addEventListener("click", runScanner);

    const fileInput = $("csvFileInput");
    if (fileInput) {
      fileInput.addEventListener("change", (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          $("csvInput").value = String(reader.result || "");
          runScanner();
          showToast("Scanned " + file.name + " privately in browser.");
        };
        reader.readAsText(file);
      });
    }

    const copyEmailBtn = $("copyCancelEmailBtn");
    if (copyEmailBtn) {
      copyEmailBtn.addEventListener("click", () => {
        const text = ($("cancelEmailPreview") && $("cancelEmailPreview").textContent) || "";
        navigator.clipboard.writeText(text).then(
          () => showToast("Cancellation email copied!"),
          () => showToast("Could not copy automatically.")
        );
      });
    }

    ["incomeInput", "startSavingsInput", "needsPctRange", "wantsPctRange", "returnRateRange", "yearsRange"].forEach((id) => {
      const el = $(id);
      if (el) el.addEventListener("input", updatePaydayAutomator);
    });

    ["feeStartInput", "feeMonthlyInput", "feeYearsRange", "feeGrossRange", "feeHighRange"].forEach((id) => {
      const el = $(id);
      if (el) el.addEventListener("input", updateFeeDestroyer);
    });

    const exportMdBtn = $("exportMdBtn");
    if (exportMdBtn) exportMdBtn.addEventListener("click", exportBlueprintMarkdown);
    const printPdfBtn = $("printPdfBtn");
    if (printPdfBtn) {
      printPdfBtn.addEventListener("click", () => {
        if (!state.isPro) {
          openModal();
          showToast("Pro feature — enter DEMO-PRO-2026 to preview PDF export.");
          return;
        }
        window.print();
      });
    }

    document.querySelectorAll(".open-pro-modal").forEach((btn) => btn.addEventListener("click", openModal));
    const closeBtn = $("closeModalBtn");
    if (closeBtn) closeBtn.addEventListener("click", closeModal);
    const backdrop = $("proModal");
    if (backdrop) {
      backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) closeModal();
      });
    }
    const activateBtn = $("activateLicenseBtn");
    if (activateBtn) {
      activateBtn.addEventListener("click", () => verifyLicenseKey($("licenseKeyInput").value));
    }
    const deactivateBtn = $("deactivateLicenseBtn");
    if (deactivateBtn) {
      deactivateBtn.addEventListener("click", () => {
        saveProState(false, "");
        showToast("License removed from this browser.");
      });
    }

    renderFilterBar();
    renderPrompts();
    // Auto-load sample statement so visitors immediately see rich interactive output
    if ($("csvInput")) {
      $("csvInput").value = SAMPLE_STATEMENT;
      runScanner();
    }
    updatePaydayAutomator();
    updateFeeDestroyer();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
