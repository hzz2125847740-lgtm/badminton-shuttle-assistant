(() => {
  const $ = id => document.getElementById(id);
  const escape = value => String(value ?? "").replace(/[&<>"']/g, c => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
  ));
  const systems = Core.SYSTEMS;
  const products = Decision.catalogue(DATA);
  const byId = new Map(products.map(p => [String(p.ball.id), p]));
  const name = ball => ball.brand.split(" ")[0] + " " + ball.model;
  const options = products.map(({ ball }) => '<option value="' + ball.id + '">' + escape(name(ball)) + '</option>').join("");
  const money = value => "¥" + value.toFixed(2);
  const range = (values, format) => values[0] === values[1] ? format(values[0]) : values.map(format).join("–");
  const count = value => String(Number(value.toFixed(2)));
  const settingsKey = "shuttle-assistant-v3";
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(settingsKey)) || {}; } catch {}
  const quotes = Object.create(null);
  for (const id of byId.keys()) {
    const offer = Decision.quote(saved.quotes?.[id]);
    if (offer) quotes[id] = offer;
  }
  const comparisons = Array.isArray(saved.comparisons)
    ? [...new Set(saved.comparisons.map(String).filter(id => byId.has(id)))].slice(0, 3) : [];
  let selected = byId.has(String(saved.selected)) ? String(saved.selected) : "";
  const legacyHash = Decision.readLegacy(location.hash);
  let legacy = legacyHash;
  if (!legacy && !saved.fields && !saved.selected) {
    try {
      const previous = JSON.parse(localStorage.getItem("shuttle-assistant-v2"));
      if (previous && typeof previous === "object" && !Array.isArray(previous)) legacy = previous;
    } catch {}
  }
  const fieldIds = ["temp", "alt", "system", "use", "care", "budget", "hours", "people", "sessions", "format", "used"];

  $("speed-model").insertAdjacentHTML("beforeend", options);
  $("purchase-model").insertAdjacentHTML("beforeend", options);
  $("use").innerHTML = Object.entries(Core.USES).map(([key, use]) =>
    '<option value="' + key + '">' + escape(use.label) + '</option>').join("");
  $("use").value = "duel";
  const cities = DATA.cities.flatMap(([, entries]) => entries);
  $("city").insertAdjacentHTML("beforeend", cities.map(([city, altitude], i) =>
    '<option value="' + i + '">' + escape(city) + ' · 约 ' + altitude + ' 米</option>').join(""));

  function restore(id, value) {
    const field = $(id);
    if (typeof value !== "string" && typeof value !== "number") return;
    const previous = field.value;
    field.value = value;
    if (!field.validity.valid || (field.tagName === "SELECT" && !field.value)) field.value = previous;
  }
  for (const id of fieldIds) restore(id, saved.fields?.[id]);
  if (byId.has(String(saved.speedModel))) $("speed-model").value = String(saved.speedModel);

  if (legacy) {
    const legacyProduct = byId.get(String(legacy.ballId));
    restore("temp", legacy.temp);
    restore("alt", legacy.alt);
    restore("use", legacy.use);
    restore("care", legacy.care);
    restore("hours", legacy.hours);
    restore("people", legacy.players);
    restore("sessions", legacy.freq);
    restore("format", legacy.singles === true ? "singles" : "doubles");
    restore("budget", Number(legacy.budget) === 999 ? "" : legacy.budget);
    if (!legacy.custom && legacyProduct) {
      selected = String(legacyProduct.ball.id);
      $("speed-model").value = selected;
    } else {
      selected = "";
      $("speed-model").value = "";
    }
    $("used").value = "";
    restore("system", Object.hasOwn(systems, legacy.sysOverride) ? legacy.sysOverride
      : legacy.custom?.sys || legacyProduct?.ball.sys);
    $("legacy").hidden = false;
    if (legacyHash) $("legacy-link").href += location.hash;
  }

  const pick = () => byId.get(selected);
  const play = () => Decision.scenario($("use").value, $("hours").value, $("people").value,
    $("sessions").value, $("format").value === "singles");
  const prefsBudget = () => Decision.number($("budget").value, 0, 100000);
  function persist() {
    try {
      const fields = Object.fromEntries(fieldIds.filter(id => $(id).validity.valid).map(id => [id, $(id).value]));
      localStorage.setItem(settingsKey, JSON.stringify({ fields, comparisons, selected, speedModel: $("speed-model").value, quotes }));
      return true;
    } catch { return false; }
  }

  function speedFor(system, ball) {
    if (!$("temp").validity.valid || !$("alt").validity.valid) return null;
    return Decision.speed(system, $("temp").value, $("alt").value, ball?.model);
  }
  const speedLabels = (system, result) => result?.options.map(n => systems[system].label(n)).join(" / ");
  function clearTrial() {
    $("landing").value = "";
    const system = $("system").value;
    const scale = systems[system];
    $("tested").innerHTML = scale.scale.map(n => '<option value="' + n + '">' + escape(scale.label(n)) + '</option>').join("");
    $("tested").value = String(speedFor(system, byId.get($("speed-model").value)?.ball)?.options[0] ?? scale.min);
  }
  function trialFor(system, ball) {
    const landing = $("landing").value;
    const tested = Decision.number($("tested").value, systems[system].min, systems[system].max, true);
    if (!landing || tested === null || system !== $("system").value ||
        String(ball?.id ?? "") !== $("speed-model").value) return null;
    return Core.applyTest(system, tested, landing);
  }
  function renderSpeed() {
    const system = $("system").value;
    const ball = byId.get($("speed-model").value)?.ball;
    const result = speedFor(system, ball);
    const root = $("speed-result");
    if (!result) {
      root.innerHTML = '<p class="notice">请输入范围内的馆温（−10 至 45°C）和海拔（0 至 5,000 米）。</p>';
      return;
    }
    const trial = trialFor(system, ball);
    const label = trial ? (trial.atLimit ? "" : systems[system].label(trial.n)) : speedLabels(system, result);
    const warning = trial?.atLimit ? "试球结果超出档位范围，请核对实际可购规格。" : result.warning;
    root.innerHTML = '<p class="meta">' + (trial ? "现场试球结果" : result.grade) + '</p>' +
      '<p class="result-value">' + escape(label || "先确认当地规格") + '</p>' +
      '<p class="meta">' + escape((ball ? name(ball) + ' · ' : '') + $("temp").value + '°C · 海拔 ' + $("alt").value + ' 米') + '</p>' +
      (warning ? '<p class="notice">' + escape(warning) + '</p>' : "") +
      '<p class="meta">' + (trial ? "请在同型号、同场地复测。" : result.options.length > 1
        ? "两个档位相邻或温区重叠，可向球馆确认后试球。" : "先核对球筒可选档位，再到场试落点。") + '</p>' +
      '<a href="#sources">查看试球规则与依据</a>';
  }

  function compareButton(id) {
    const checked = comparisons.includes(String(id));
    return '<button type="button" data-compare="' + id + '" aria-pressed="' + checked + '">' +
      (checked ? "移出对比" : "加入对比") + '</button>';
  }
  function renderPicks() {
    const current = play();
    const query = $("search").value;
    const balls = new Set(Core.searchBalls(DATA, query).map(ball => ball.id));
    const list = products.filter(p => balls.has(p.ball.id));
    const context = current || Decision.scenario($("use").value, 2, 4, 2.5, false);
    const result = Decision.rank(list, context, $("care").value, prefsBudget(), quotes);
    const card = ({ ball, rec, parts, score }) => {
      const offer = quotes[ball.id];
      return '<article class="card"><h3>' + escape(name(ball)) + '</h3><p class="meta">' +
        escape(ball.mat + " · " + ball.use) + '</p><p>' + (offer ? money(offer.total) + " / " + offer.tubes + " 筒结算" : "结算价待记录") +
        '</p><details><summary>推荐理由 · ' + score + ' 分</summary><p class="meta">用途 ' + parts[0] +
        ' · 耐打 ' + parts[1] + ' · 飞行 ' + parts[2] + ' · 省心 ' + parts[3] +
        '。用途与偏好分来自 V2 主观分档。</p><p class="meta">' + escape(rec.caveat) +
        '</p></details><div class="actions"><button type="button" data-open="' + ball.id +
        '">查看购买卡</button>' + compareButton(ball.id) + '</div></article>';
    };
    const group = (label, entries, first) => {
      if (!entries.length) return "";
      const rest = entries.slice(first);
      return '<h3 class="group-title">' + label + ' · ' + entries.length + ' 款</h3><div class="card-grid">' +
        entries.slice(0, first).map(card).join("") + '</div>' +
        (rest.length ? '<details><summary>展开其余 ' + rest.length + ' 款</summary><div class="card-grid">' +
          rest.map(card).join("") + '</div></details>' : "");
    };
    const validBudget = $("budget").validity.valid;
    $("picks-result").innerHTML = (!validBudget ? '<p class="notice">预算须为 0–100,000 元，最多两位小数。</p>' : "") +
      (validBudget ? group(prefsBudget() === null ? "已记录报价" : "预算内报价", result.in, 3) : "") +
      group(prefsBudget() === null ? "匹配型号 · 价格待核对" : "预算待核对", result.unknown, 3) +
      (validBudget ? group("报价超预算", result.over, 3) : "") +
      (!result.in.length && !result.unknown.length && !result.over.length ?
        '<p class="notice">当前条件下没有匹配的推荐。可在球库直接查看型号。</p>' : "");
    $("library-count").textContent = "（" + list.length + "）";
    $("library-list").innerHTML = list.map(({ ball }) => '<button type="button" data-open="' + ball.id +
      '">' + escape(name(ball)) + '</button>').join("") || '<p class="meta">球库里没有匹配型号，可按通用标法查球速。</p>';
  }

  function metrics(rows, extra = "") {
    return '<dl class="metrics ' + extra + '">' + rows.map(([label, value]) =>
      '<div><dt>' + escape(label) + '</dt><dd>' + escape(value) + '</dd></div>').join("") + '</dl>';
  }
  function renderCompare() {
    $("compare-count").textContent = comparisons.length ? " (" + comparisons.length + ")" : "";
    const context = play();
    $("compare-result").innerHTML = comparisons.length ? '<div class="compare-grid" style="--count:' +
      comparisons.length + '">' + comparisons.map(id => {
        const { ball, rec } = byId.get(id);
        const offer = quotes[id];
        const used = Decision.estimate(ball, rec, context);
        const costs = Decision.cost(offer, used, context);
        return '<article><h3>' + escape(name(ball)) + '</h3>' + metrics([
          ["材质 / 定位", ball.mat + " · " + ball.use],
          ["记录的订单规格", offer ? offer.variant + " · " + offer.pack + " 只 / 筒" : "待核对"],
          ["实付订单", offer ? money(offer.total) + " / " + offer.tubes + " 筒" : "待记录"],
          ["每筒折算", offer ? money(offer.total / offer.tubes) : "待记录"],
          ["报价日期 / 来源", offer ? offer.date + " · " + offer.source : "待记录"],
          ["单球成本", offer ? money(offer.total / offer.tubes / offer.pack) : "待记录"],
          ["耗球估算 · 只 / 场", used ? range(used, count) : "缺少可靠区间"],
          ["人均每小时 · 估算", costs ? range(costs.hourly, money) : "暂无"],
          ["耐打 / 飞行主观分档", rec ? rec.dur + " / " + rec.fly + "（各 5 档）" : "无分档"]
        ]) + '<div class="actions"><button type="button" data-open="' + id + '">查看购买卡</button>' +
          compareButton(id) + '</div></article>';
      }).join("") + '</div>' : '<p>在推荐结果或购买卡中加入型号，比较规格、实付金额和球费。</p>';
  }

  function purchaseSpeed(ball) {
    const trial = trialFor(ball.sys, ball);
    if (trial) return trial.atLimit ? "现场试球超出档位" : systems[ball.sys].label(trial.n) + "（现场试球）";
    const result = speedFor(ball.sys, ball);
    return speedLabels(ball.sys, result) || (result ? "先确认当地规格" : "待输入有效馆温与海拔");
  }
  function costData() {
    const current = pick();
    const context = play();
    const observed = $("used").value !== "";
    const value = Decision.number($("used").value, 0, 1000);
    const used = observed ? (value === null ? null : [value, value])
      : current && Decision.estimate(current.ball, current.rec, context);
    return { context, observed, used, costs: Decision.cost(quotes[selected], used, context) };
  }
  function renderPurchase() {
    const current = pick();
    $("quote-panel").hidden = !current;
    if (!current) {
      $("purchase-result").innerHTML = '<p>从球库或上方下拉框选择型号。</p>';
      return;
    }
    const { ball, rec } = current;
    const offer = quotes[selected];
    const { costs, observed } = costData();
    const budget = prefsBudget();
    const budgetText = !$("budget").validity.valid ? "预算输入无效" : budget === null ? "未设预算" :
      offer ? (offer.total <= budget ? "预算内" : "超预算 " + money(offer.total - budget)) : "缺少可用结算价";
    const stale = offer && Date.now() - Date.parse(offer.date) >= 30 * 86400000;
    $("purchase-result").innerHTML = '<h3>' + escape(name(ball)) + '</h3><p class="meta">' +
      escape(ball.mat + " · " + ball.use) + '</p>' + metrics([
        ["试球起点 / 核对球速", purchaseSpeed(ball)],
        ["报价中的球速 / 规格", offer?.variant || "待核对"],
        ["每筒只数", offer ? offer.pack + " 只（自录）" : rec ? rec.pack + " 只（V2 目录，待核对）" : "待核对"],
        ["实付订单", offer ? money(offer.total) + " / " + offer.tubes + " 筒" : "待记录"],
        ["每筒折算", offer ? money(offer.total / offer.tubes) : "待记录"],
        ["预算判断", budgetText],
        ["单球成本", offer ? money(offer.total / offer.tubes / offer.pack) : "待记录"],
        ["整场球费" + (observed ? " · 按实测" : " · 估算"), costs ? range(costs.session, money) : "暂无"],
        ["人均每小时", costs ? range(costs.hourly, money) : "暂无"]
      ], "purchase-metrics") +
      (offer ? '<p class="meta">报价来源：' + escape(offer.source + " · " + offer.date + " · 用户自录") + " · " +
        (offer.url ? '<a href="' + escape(offer.url) + '" target="_blank" rel="noopener noreferrer">复核链接</a>' : "无公开链接") + '</p>' : "") +
      (stale ? '<p class="notice">记录已满约 30 天，下单前请重新检查价格。</p>' : "") +
      '<p class="notice">先核对型号、球速和装量。条件允许时先试一筒，试准再囤。' +
      (offer && offer.tubes > 1 ? ' 该报价值需整笔购买 ' + offer.tubes + ' 筒。' : '') + '</p>' +
      (rec ? '<details><summary>查看 V2 历史参考（未复核）</summary><p class="meta">' +
        escape(rec.checked + " · " + rec.chan + " · 原记载约 " + money(rec.single) + " / 筒。 " + rec.basis) +
        '。缺少对应商品页，历史记录不参与预算和球费计算。</p></details>' : "") +
      '<div class="actions"><button type="button" data-speed="' + ball.id + '">用此型号查球速</button>' +
      compareButton(ball.id) + '<a class="button" href="#cost">查看球费</a></div>';
  }

  function renderCost() {
    const current = pick();
    const offer = quotes[selected];
    const { context, observed, used, costs } = costData();
    $("cost-context").textContent = current ? "计算型号：" + name(current.ball) + " · " +
      Core.USES[$("use").value].label : "先在购买决策卡选择型号并记录报价。";
    const root = $("cost-result");
    if (!$("cost-form").checkValidity() || !context) {
      root.innerHTML = '<p class="notice">请检查时长、人数、每周场次与耗球输入。</p>';
      return;
    }
    const label = observed ? "按你记录的平均耗球" : "按 V2 经验区间估算";
    root.innerHTML = '<p class="meta">' + label + '</p><p class="result-value">' +
      (costs ? range(costs.hourly, money) : "待补充数据") + '</p><p class="meta">人均每小时球费</p>' +
      (costs ? metrics([["整场耗球", range(used, count) + " 只"], ["整场球费", range(costs.session, money)],
        ["月均用量", range(costs.monthlyTubes, count) + " 筒 · 按一年 52 周"]]) :
        '<p>' + (!offer ? "请先记录该型号的实际结算报价。" : "该型号缺少可用的默认耗球区间，请填入现场记录。") + '</p>') +
      '<p class="meta">球费按消耗分摊。首次购买需支付整笔订单金额。球场费及其他费用另计。</p>';
  }

  function loadQuoteForm() {
    const record = quotes[selected];
    const form = $("quote-form");
    for (const field of ["total", "tubes", "pack", "date", "variant", "source", "url"]) {
      form.elements[field].value = record?.[field] ?? (field === "date" ? new Date().toISOString().slice(0, 10) : "");
    }
    $("remove-quote").disabled = !record;
    $("quote-msg").textContent = "";
  }
  function select(id) {
    if (selected !== id) $("used").value = "";
    selected = id;
    $("purchase-model").value = selected;
    $("quote-panel").open = false;
    loadQuoteForm();
    renderPurchase();
    renderCost();
    persist();
  }
  function syncComparisonButtons() {
    for (const button of document.querySelectorAll("[data-compare]")) {
      const has = comparisons.includes(button.dataset.compare);
      button.setAttribute("aria-pressed", String(has));
      button.textContent = has ? "移出对比" : "加入对比";
    }
  }
  function setLocation(section) {
    const heading = $(section).querySelector("h2");
    heading.tabIndex = -1;
    location.hash = section;
    heading.focus({ preventScroll: true });
  }
  document.addEventListener("click", e => {
    const action = e.target.closest("button[data-open],button[data-compare],button[data-speed]");
    if (!action) return;
    if (action.dataset.open !== undefined) {
      select(action.dataset.open);
      setLocation("purchase");
    } else if (action.dataset.speed !== undefined) {
      const { ball } = byId.get(action.dataset.speed);
      $("speed-model").value = String(ball.id);
      $("system").value = ball.sys;
      updateSpeed();
      setLocation("speed");
    } else {
      const id = action.dataset.compare;
      const index = comparisons.indexOf(id);
      if (index >= 0) comparisons.splice(index, 1);
      else if (comparisons.length < 3) comparisons.push(id);
      else {
        $("compare-status").textContent = "最多比较三款，请先移出一款。";
        return;
      }
      $("compare-status").textContent = "已选 " + comparisons.length + " 款对比。";
      renderCompare();
      syncComparisonButtons();
      if (!action.isConnected) $("compare-title").focus();
      persist();
    }
  });

  function updateSpeed() {
    clearTrial();
    renderSpeed();
    renderPurchase();
    persist();
  }
  $("speed-form").addEventListener("submit", e => e.preventDefault());
  $("cost-form").addEventListener("submit", e => e.preventDefault());
  $("speed-model").addEventListener("change", () => {
    const item = byId.get($("speed-model").value);
    if (item) $("system").value = item.ball.sys;
    updateSpeed();
  });
  $("system").addEventListener("change", () => {
    $("speed-model").value = "";
    updateSpeed();
  });
  $("city").addEventListener("change", () => {
    if ($("city").value !== "") $("alt").value = cities[Number($("city").value)][1];
    updateSpeed();
  });
  for (const id of ["temp", "alt"]) $(id).addEventListener("input", () => {
    if (id === "alt") $("city").value = "";
    updateSpeed();
  });
  for (const id of ["tested", "landing"]) $(id).addEventListener("change", () => {
    renderSpeed();
    renderPurchase();
  });
  function refresh() {
    renderPicks();
    renderCompare();
    renderPurchase();
    renderCost();
  }
  for (const id of ["use", "care", "budget", "hours", "people", "sessions", "format", "used"]) {
    $(id).addEventListener("input", () => {
      if (["use", "care", "budget"].includes(id)) refresh();
      else {
        renderCompare();
        renderPurchase();
        renderCost();
      }
      persist();
    });
  }
  $("search").addEventListener("input", renderPicks);
  $("purchase-model").addEventListener("change", () => select($("purchase-model").value));
  $("quote-form").addEventListener("submit", e => {
    e.preventDefault();
    const offer = Decision.quote(Object.fromEntries(new FormData(e.currentTarget)));
    if (!offer || !pick()) {
      $("quote-msg").textContent = "请检查金额、日期、规格、店铺和链接。日期不可晚于今天。";
      return;
    }
    quotes[selected] = offer;
    $("remove-quote").disabled = false;
    refresh();
    $("quote-msg").textContent = persist() ? "报价已保存在此浏览器。" : "报价已用于当前页面，浏览器未能保存。";
  });
  $("remove-quote").addEventListener("click", () => {
    delete quotes[selected];
    loadQuoteForm();
    refresh();
    $("quote-msg").textContent = persist() ? "报价已删除。" : "当前页面已移除报价，浏览器未能保存变更。";
  });

  $("purchase-model").value = selected;
  clearTrial();
  loadQuoteForm();
  renderSpeed();
  refresh();
})();
