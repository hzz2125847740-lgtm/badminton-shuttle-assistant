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
  const displayPrice = value => Number.isInteger(value) ? "¥" + value : money(value);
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
  const fieldIds = ["temp", "alt", "system", "use", "care", "budget", "hours", "people", "sessions", "format", "used", "cost-price", "cost-pack"];

  $("cost-model").insertAdjacentHTML("beforeend", options);
  $("speed-model").insertAdjacentHTML("beforeend", options);
  $("purchase-model").insertAdjacentHTML("beforeend", options);
  const cares = { balanced: "均衡", durable: "耐打", flight: "飞行", easy: "省心" };
  const uses = Object.fromEntries(Object.entries(Core.USES).map(([key, item]) => [key, item.label]));
  for (const [id, choices] of [["use", uses], ["care", cares]]) {
    $(id + "-options").innerHTML = Object.entries(choices).map(([key, label]) =>
      '<button type="button" data-choice="' + id + '" data-value="' + key + '">' + escape(label) + '</button>').join("");
  }
  const cities = DATA.cities.flatMap(([, entries]) => entries);
  $("city").insertAdjacentHTML("beforeend", cities.map(([city, altitude], i) =>
    '<option value="' + i + '">' + escape(city) + ' · 约 ' + altitude + ' 米</option>').join(""));

  function restore(id, value) {
    const field = $(id);
    if (typeof value !== "string" && typeof value !== "number") return;
    if ((id === "use" && !Object.hasOwn(uses, value)) || (id === "care" && !Object.hasOwn(cares, value))) return;
    const previous = field.value;
    field.value = value;
    if (!field.validity.valid || (field.tagName === "SELECT" && !field.value)) field.value = previous;
  }
  for (const id of fieldIds) restore(id, saved.fields?.[id]);
  for (const [id, values] of [["use", uses], ["care", cares]]) {
    if (!Object.hasOwn(values, $(id).value)) $(id).value = id === "use" ? "duel" : "balanced";
  }
  if (byId.has(String(saved.costId ?? saved.selected))) $("cost-model").value = String(saved.costId ?? saved.selected);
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
      localStorage.setItem(settingsKey, JSON.stringify({ fields, comparisons, selected, costId: $("cost-model").value, speedModel: $("speed-model").value, quotes }));
      return true;
    } catch { return false; }
  }

  function priceFor(product) {
    return product && (quotes[product.ball.id] || Decision.reference(product));
  }
  const isQuote = product => !!quotes[product?.ball.id];
  const priceLine = product => {
    const price = priceFor(product);
    if (!price) return "价格待核实";
    return isQuote(product) ? money(price.total) + " / " + price.tubes + " 筒 · 自录实付"
      : "约 " + displayPrice(price.total) + " / 筒 · 历史参考";
  };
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
    for (const button of $("temp-presets").querySelectorAll("button")) {
      button.setAttribute("aria-pressed", String(button.dataset.temp === $("temp").value));
    }
    const label = trial ? (trial.atLimit ? "" : systems[system].label(trial.n)) : speedLabels(system, result);
    const warning = trial?.atLimit ? "试球结果超出档位范围，请核对实际可购规格。" : result.warning;
    root.innerHTML = '<p class="meta">' + (trial ? "现场试球结果" : result.grade) + '</p>' +
      '<p class="result-value">' + escape(label || "先确认当地规格") + '</p>' +
      '<p class="meta">' + escape((ball ? name(ball) + ' · ' : '') + $("temp").value + '°C · 海拔 ' + $("alt").value + ' 米') + '</p>' +
      (warning ? '<p class="notice">' + escape(warning) + '</p>' : "") +
      '<a href="#sources">试球规则</a>';
  }

  function compareButton(id) {
    const checked = comparisons.includes(String(id));
    return '<button type="button" data-compare="' + id + '" aria-pressed="' + checked + '">' +
      (checked ? "移出对比" : "加入对比") + '</button>';
  }
  function renderPicks() {
    const matches = new Set(Core.searchBalls(DATA, $("search").value).map(ball => ball.id));
    const context = play() || Decision.scenario($("use").value, 2, 4, 2.5, false);
    const budget = prefsBudget();
    const limit = $("budget").validity.valid ? budget : null;
    const pool = Decision.rank(products, context, $("care").value, limit, quotes);
    const reference = { inside: [], outside: [], missing: [] };
    for (const item of pool.unknown) {
      const price = Decision.reference(item);
      reference[!price ? "missing" : limit === null || price.total <= limit ? "inside" : "outside"].push(item);
    }
    const card = (item, first) => {
      const { ball, rec, parts } = item;
      return '<article class="card' + (first ? ' first' : '') + '"><div class="card-head"><div><h3>' + escape(name(ball)) +
        '</h3><p class="meta">' + escape(ball.mat + " · " + ball.use) + '</p></div></div><p class="card-price">' +
        escape(priceLine(item)) + '</p><details><summary>推荐理由</summary><p class="meta">' +
        escape(rec.why) + '</p><p class="meta">' + escape(rec.caveat) +
        '</p><p class="meta">用途 ' + parts[0] + ' · 耐打 ' + parts[1] + ' · 飞行 ' + parts[2] +
        ' · 省心 ' + parts[3] + '（主观分档）</p></details><div class="actions"><button type="button" class="primary" data-open="' +
        ball.id + '">选这款</button>' + compareButton(ball.id) + '</div></article>';
    };
    const group = (label, entries, count, featured = false) => {
      if (!entries.length) return "";
      const more = entries.slice(count);
      return '<div class="pick-group">' + (count ? '<h3 class="group-title">' + label + '</h3>' +
        entries.slice(0, count).map((item, i) => card(item, featured && i === 0)).join("") : "") +
        (more.length ? '<details class="panel"><summary>' + (count ? "更多" + label : label) + '（' + more.length +
          '）</summary>' + more.map(item => card(item, false)).join("") + '</details>' : "") + '</div>';
    };
    $("picks-result").innerHTML =
      group(limit === null ? "自录报价" : "实付在预算内", pool.in, 2, true) +
      group(limit === null ? "按偏好推荐" : "按参考价匹配预算", reference.inside, 3, !pool.in.length) +
      group("价格待核实", reference.missing, !pool.in.length && !reference.inside.length ? 2 : 0) +
      group("超预算报价", pool.over, 0) + group("参考价高于预算", reference.outside, 0) +
      (!pool.in.length && !reference.inside.length ? '<p class="notice">暂时没有匹配的预算内价格。也可以查看其他候选或搜索球库。</p>' : "");
    const list = products.filter(p => matches.has(p.ball.id));
    $("library-count").textContent = "（" + list.length + "）";
    $("library-list").innerHTML = list.map(({ ball }) => '<button type="button" data-open="' + ball.id +
      '">' + escape(name(ball)) + '</button>').join("") || '<p class="meta">没有搜到该型号。</p>';
  }

  function metrics(rows, extra = "") {
    return '<dl class="metrics ' + extra + '">' + rows.map(([label, value]) =>
      '<div><dt>' + escape(label) + '</dt><dd>' + escape(value) + '</dd></div>').join("") + '</dl>';
  }
  function renderCompare() {
    $("compare-count").textContent = comparisons.length ? "（" + comparisons.length + "）" : "";
    const context = play();
    const columns = comparisons.map(id => {
      const product = byId.get(id);
      const { ball, rec } = product;
      const offer = priceFor(product);
      const used = Decision.estimate(ball, rec, context);
      const costs = Decision.cost(offer, used, context);
      return { id, name: name(ball), values: [
        ball.mat + " · " + ball.use, priceLine(product), offer ? offer.pack + " 只 / 筒" : "待核对",
        offer ? money(offer.total / offer.tubes) : "暂无", offer ? money(offer.total / offer.tubes / offer.pack) : "暂无",
        used ? range(used, count) + " 只" : "暂无", costs ? range(costs.hourly, money) : "暂无",
        rec ? rec.dur + " / " + rec.fly : "无分档", offer ? offer.date + (isQuote(product) ? " · " + offer.source : "") : "暂无"
      ] };
    });
    const fields = ["材质 / 定位", "价格与口径", "规格", "每筒折算", "单球成本", "场均耗球估算", "人均每小时估算", "耐打 / 飞行分档", "日期 / 自录渠道"];
    $("compare-result").innerHTML = columns.length ? '<div class="table-scroll" tabindex="0" aria-label="商品比较表"><table><thead><tr><th scope="col">项目</th>' +
      columns.map(c => '<th scope="col">' + escape(c.name) + '</th>').join("") + '</tr></thead><tbody>' +
      fields.map((field, i) => '<tr><th scope="row">' + field + '</th>' +
        columns.map(c => '<td>' + escape(c.values[i]) + '</td>').join("") + '</tr>').join("") +
      '<tr><th scope="row">操作</th>' + columns.map(c => '<td><button type="button" data-open="' + c.id +
        '">选择</button>' + compareButton(c.id) + '</td>').join("") + '</tr></tbody></table></div>' :
      '<p>在推荐结果或购买建议中加入球款。</p><a href="#picks">去挑球</a>';
  }

  function purchaseSpeed(ball) {
    const trial = trialFor(ball.sys, ball);
    if (trial) return { label: trial.atLimit ? "超出档位" : systems[ball.sys].label(trial.n), note: "现场试球" };
    const result = speedFor(ball.sys, ball);
    return {
      label: speedLabels(ball.sys, result) || (result ? "先确认当地规格" : "请填写馆温和海拔"),
      note: result?.warning || result?.grade || ""
    };
  }
  function costData(current, standalone = false) {
    const context = play();
    let offer = priceFor(current);
    let origin = !offer ? "" : isQuote(current) ? "自录实付" : "历史参考价";
    if (standalone && ($("cost-price").value !== "" || $("cost-pack").value !== "")) {
      const price = $("cost-price").value === "" ? offer?.total / offer?.tubes
        : Decision.number($("cost-price").value, 0.01, 100000);
      const pack = $("cost-pack").value === "" ? offer?.pack : Decision.number($("cost-pack").value, 1, 100, true);
      offer = Number.isFinite(price) && price > 0 && pack ? { total: price, tubes: 1, pack } : null;
      origin = offer ? "本次输入价格" : "";
    }
    const canUseObserved = standalone || (current && String(current.ball.id) === $("cost-model").value);
    const observed = canUseObserved && $("used").value !== "";
    const value = Decision.number($("used").value, 0, 1000);
    const used = observed ? (value === null ? null : [value, value])
      : current && Decision.estimate(current.ball, current.rec, context);
    return { context, observed, used, origin, costs: Decision.cost(offer, used, context) };
  }
  function renderPurchase() {
    const current = pick();
    $("quote-panel").hidden = !current;
    if (!current) {
      $("purchase-result").innerHTML = '<p>先选一款球。</p><a href="#picks">去挑球</a>';
      return;
    }
    const { ball, rec } = current;
    const quote = quotes[selected];
    const offer = priceFor(current);
    const { costs, observed } = costData(current);
    const budget = prefsBudget();
    const budgetText = budget === null ? "未设预算" : !offer ? "价格待核实" :
      (quote ? "实际下单" : "按历史参考价") + (offer.total <= budget ? "在预算内" : "超预算 " + money(offer.total - budget));
    const speed = purchaseSpeed(ball);
    const fields = [
      ["规格", offer ? offer.pack + " 只 / 筒" : rec ? rec.pack + " 只 / 筒（目录）" : "待核对"],
      ["订单条件", quote ? quote.variant + " · " + quote.tubes + " 筒" : "请核对型号和球速"],
      ["预算", budgetText], ["单球成本", offer ? money(offer.total / offer.tubes / offer.pack) : "暂无"],
      ["整场球费" + (observed ? "（按实测）" : "（估算）"), costs ? range(costs.session, money) : "暂无"],
      ["人均每小时", costs ? range(costs.hourly, money) : "暂无"]
    ];
    $("purchase-result").innerHTML = '<div class="result decision"><p class="meta">' + escape(name(ball)) +
      '</p><p class="result-value">' + escape(speed.label) + '</p><p class="meta">' +
      escape($("temp").value + "°C · 海拔 " + $("alt").value + " 米") + '</p>' +
      (speed.note ? '<p class="meta">' + escape(speed.note) + '</p>' : "") + '</div><div class="decision-info"><h3>'  +
      escape(priceLine(current)) + '</h3><p class="meta">先试一筒，确认球速再补货。</p>' +
      '<div class="actions"><button class="primary" type="button" data-cost="' + ball.id + '">算这款球费</button>' +
      compareButton(ball.id) + '</div><details><summary>购买明细</summary>' + metrics(fields) +
      '</details><details><summary>价格来源与核对记录</summary>' +
      (quote ? '<p class="meta">' + escape(quote.source + " · " + quote.date + " · 用户自录") +
        (quote.url ? ' · <a href="' + escape(quote.url) + '" target="_blank" rel="noopener noreferrer">复核链接</a>' : ' · 无公开链接') +
        (Date.now() - Date.parse(quote.date) >= 30 * 86400000 ? ' · 已满 30 天，建议复核' : '') + '</p>' : "") +
      (rec ? '<p class="meta">' + escape(rec.checked + " · " + rec.basis) +
        '。V2 历史渠道记录，缺少当前逐款商品链接。</p>' : '<p class="meta">该型号暂无历史价格。</p>') +
      '</details><div class="actions utility"><button type="button" data-speed="' + ball.id + '">复查球速与试球</button>' +
      '<a class="button" href="#compare">看对比</a></div></div>';
  }

  function renderCost() {
    const current = byId.get($("cost-model").value);
    const offer = priceFor(current);
    $("cost-price").placeholder = offer ? count(offer.total / offer.tubes) : "例如 120";
    $("cost-pack").placeholder = offer ? String(offer.pack) : "例如 12";
    const { context, observed, used, costs, origin } = costData(current, true);
    $("cost-context").textContent = current ? priceLine(current) : "";
    const root = $("cost-result");
    if (!$("cost-form").checkValidity() || !context) {
      root.innerHTML = '<p class="notice">请检查价格、装量、时长、人数与耗球输入。</p>';
      return;
    }
    root.innerHTML = '<p class="meta">人均每小时球费</p><p class="result-value">' +
      (costs ? range(costs.hourly, money) : "—") + '</p>' +
      (costs ? '<p class="meta">' + (observed ? "实测耗球" : "估算耗球") + ' · ' + origin + '</p>' +
      '<details><summary>整场 ' + range(costs.session, money) + '</summary>' +
      metrics([["整场耗球", range(used, count) + " 只"], ["月均用量", range(costs.monthlyTubes, count) + " 筒"]]) +
      '</details>' : '<p class="meta">' + (!origin ? "填写价格与每筒只数，或选择球款。" : "填写平均每场耗球数。") + '</p>');
  }

  function loadQuoteForm() {
    const record = quotes[selected];
    const form = $("quote-form");
    const defaults = { date: new Date().toISOString().slice(0, 10), tubes: 1, pack: pick()?.rec?.pack ?? "" };
    for (const field of ["total", "tubes", "pack", "date", "variant", "source", "url"]) {
      form.elements[field].value = record?.[field] ?? defaults[field] ?? "";
    }
    $("remove-quote").disabled = !record;
    $("quote-msg").textContent = "";
  }
  function select(id) {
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
  const routes = ["home", "preferences", "picks", "place", "purchase", "speed", "cost", "compare", "sources"];
  const parents = { preferences: "home", picks: "preferences", place: "picks", purchase: "place", speed: "home",
    cost: "home", compare: "picks", sources: "home" };
  let active = "";
  let compareBack = "picks";
  let costBack = "home";
  let speedBack = "home";
  function showRoute(focus = true) {
    let route = location.hash.slice(1).split("?")[0];
    if (route === "result") route = selected ? "purchase" : "speed";
    if (!routes.includes(route)) route = "home";
    if (route === "place" && !pick()) route = "picks";
    $("back").hidden = route === "home";
    const previous = { compare: compareBack, cost: costBack, speed: speedBack }[route] || parents[route];
    $("back").href = "#" + (previous || "home");
    for (const id of routes) $(id).hidden = id !== route;
    (route === "place" ? $("pick-conditions") : $("quick-conditions")).append($("speed-form"));
    $("speed-advanced").hidden = route === "place";
    $("system").closest("label").hidden = route === "place";
    if (route === "place" && pick()) {
      const ball = pick().ball;
      if ($("speed-model").value !== selected || $("system").value !== ball.sys) {
        $("speed-model").value = selected;
        $("system").value = ball.sys;
        updateSpeed();
      }
      $("place-ball").textContent = name(ball);
    }
    if (route === active) return;
    active = route;
    window.scrollTo(0, 0);
    if (focus) {
      const heading = $(route + "-title");
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
  }
  function setLocation(section) {
    if (location.hash !== "#" + section) location.hash = section;
    showRoute();
  }
  window.addEventListener("hashchange", () => showRoute());
  document.querySelector(".skip").addEventListener("click", e => {
    e.preventDefault();
    const heading = $(active + "-title");
    heading.tabIndex = -1;
    heading.focus();
  });

  function syncChoices() {
    for (const button of document.querySelectorAll("[data-choice], [data-budget]")) {
      const id = button.dataset.choice || "budget";
      button.setAttribute("aria-pressed", String($(id).value === (button.dataset.value ?? button.dataset.budget)));
    }
  }

  document.addEventListener("click", e => {
    const action = e.target.closest("button, a");
    if (!action) return;
    const data = action.dataset;
    if (action.getAttribute("href") === "#compare") compareBack = active;
    if (action.getAttribute("href") === "#cost") costBack = "home";
    if (action.getAttribute("href") === "#speed") speedBack = "home";
    if (data.choice) {
      $(data.choice).value = data.value;
      syncChoices();
      refresh();
      persist();
    } else if (data.budget !== undefined) {
      $("budget").value = data.budget;
      syncChoices();
      refresh();
      persist();
    } else if (data.temp !== undefined) {
      $("temp").value = data.temp;
      updateSpeed();
    } else if (data.open !== undefined) {
      select(data.open);
      setLocation("place");
    } else if (data.speed !== undefined) {
      const { ball } = byId.get(data.speed);
      $("speed-model").value = String(ball.id);
      $("system").value = ball.sys;
      updateSpeed();
      speedBack = "purchase";
      setLocation("speed");
    } else if (data.cost !== undefined) {
      chooseCost(data.cost);
      costBack = "purchase";
      setLocation("cost");
    } else if (data.compare !== undefined) {
      const id = data.compare;
      const index = comparisons.indexOf(id);
      if (index >= 0) comparisons.splice(index, 1);
      else if (comparisons.length < 3) comparisons.push(id);
      else {
        $("compare-status").textContent = "最多比较三款，请先移出一款。";
        action.textContent = "已满三款";
        setTimeout(syncComparisonButtons, 1600);
        return;
      }
      $("compare-status").textContent = "已选 " + comparisons.length + " 款对比。";
      renderCompare();
      syncComparisonButtons();
      if (!action.isConnected) $("compare-title").focus();
      persist();
    }
  });
  function chooseCost(id) {
    if (costModelId !== id) for (const key of ["cost-price", "cost-pack", "used"]) $(key).value = "";
    $("cost-model").value = id;
    costModelId = id;
    renderCost();
    renderPurchase();
    persist();
  }
  let costModelId = $("cost-model").value;
  $("cost-model").addEventListener("change", () => chooseCost($("cost-model").value));
  $("preferences-form").addEventListener("submit", e => {
    e.preventDefault();
    setLocation("picks");
  });
  $("show-decision").addEventListener("click", () => {
    if ($("speed-form").reportValidity()) setLocation("purchase");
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
  for (const id of ["budget", "hours", "people", "sessions", "format", "used", "cost-price", "cost-pack"]) {
    $(id).addEventListener("input", () => {
      if (id === "budget") { syncChoices(); refresh(); }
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
  syncChoices();
  showRoute(false);
})();
