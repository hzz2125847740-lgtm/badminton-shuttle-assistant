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
  const fieldIds = ["city", "temp", "alt", "system", "use", "care", "budget", "hours", "people", "sessions", "format", "used", "mode", "pref", "hum"];

  $("speed-model").insertAdjacentHTML("beforeend", options);
  $("purchase-model").insertAdjacentHTML("beforeend", options);
  const cares = { balanced: "均衡", durable: "耐打", flight: "打感", easy: "性价比" };
  const uses = Object.fromEntries(Object.entries(Core.USES).map(([key, item]) => [key, item.label]));
  const choiceNotes = {
    beginner: "刚入门，球别太贵、别太飘", training: "固定球局，多球与对抗都有",
    duel: "日常双打对抗，飞行要稳", match: "正式比赛，状态优先",
    balanced: "耐打、打感、性价比都别太差", durable: "一筒打得久，少换球",
    flight: "飞行稳、击球脆，对抗局不飘", easy: "人均每小时球费尽量低"
  };
  for (const [id, choices] of [["use", uses], ["care", cares]]) {
    $(id + "-options").innerHTML = Object.entries(choices).map(([key, label]) =>
      '<button type="button" data-choice="' + id + '" data-value="' + key + '"><span class="tick" aria-hidden="true">✓</span><b>' +
      escape(label) + '</b><small>' + escape(choiceNotes[key] || "") + '</small></button>').join("");
  }
  const cities = DATA.cities.flatMap(([, entries]) => entries);
  const cityByName = new Map(cities.map(city => [city[0], city]));
  let recentCities = Array.isArray(saved.recentCities)
    ? [...new Set(saved.recentCities.filter(name => cityByName.has(name)))].slice(0, 4) : [];
  function renderCityQuick() {
    const quick = [...new Set([...recentCities, "广州", "深圳", "北京", "上海", "成都", "杭州", "武汉", "西安"])]
      .filter(name => cityByName.has(name)).slice(0, 8);
    $("city-quick").innerHTML = quick.map(name =>
      '<button type="button" data-city="' + escape(name) + '" aria-pressed="' +
      String($("city").value === name) + '">' + escape(name) + '</button>').join("");
  }
  function cityNote(city) {
    $("city-note").textContent = city
      ? city[0] + "（" + city[4] + "）海拔约 " + city[1] + " 米，已填入下方，可再改。"
      : "已收录 " + cities.length + " 个城市（含常去的国外城市）。找不到就选邻近城市，或直接在下面填海拔。";
  }
  function selectCity(name, announce = true) {
    const city = cityByName.get(name);
    if (!city) return;
    $("city").value = city[0];
    $("city-search").value = city[0];
    $("alt").value = city[1];
    $("city-results").hidden = true;
    recentCities = [city[0], ...recentCities.filter(item => item !== city[0])].slice(0, 4);
    renderCityQuick();
    cityNote(city);
    if (announce) updateSpeed();
  }
  function renderCityResults() {
    const query = $("city-search").value.trim();
    const box = $("city-results");
    if (!query || query === $("city").value) { box.hidden = true; box.innerHTML = ""; return; }
    const found = Decision.searchCities(cities, query);
    box.innerHTML = found.length ? found.map(city =>
      '<button type="button" role="option" data-city="' + escape(city[0]) + '"><span>' +
      escape(city[0]) + ' · ' + escape(city[4]) + '</span><span class="city-alt">约 ' + city[1] + ' 米</span></button>').join("")
      : '<p class="city-empty">没找到「' + escape(query) + '」。试试拼音或首字母，或选邻近城市、直接填海拔。</p>';
    box.hidden = false;
  }
  renderCityQuick();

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
    if (legacy.v === 32 && legacy.fields) {
      for (const id of fieldIds) restore(id, legacy.fields[id]);
      if (byId.has(String(legacy.selected))) { selected = String(legacy.selected); $("speed-model").value = selected; }
      $("legacy").innerHTML = "已打开分享的购买建议。";
    } else if (legacy.budget !== undefined && Number(legacy.budget) !== 999) {
      $("legacy").innerHTML = "已读取旧版设置。预算口径为<b>每筒预算</b>，与旧版一致；实付报价按每筒折算比较。 " +
        '<a id="legacy-link" href="archive/v2-index.html">查看原 V2 结果</a>';
      if (legacyHash) $("legacy-link").href += location.hash;
    }
  }

  if (cityByName.has($("city").value)) {
    $("city-search").value = $("city").value;
    cityNote(cityByName.get($("city").value));
    renderCityQuick();
  } else $("city").value = "";
  const pick = () => byId.get(selected);
  const play = () => Decision.scenario($("use").value, $("hours").value, $("people").value,
    $("sessions").value, $("format").value === "singles");
  const prefsBudget = () => Decision.number($("budget").value, 0, 100000);
  const lowest = Decision.lowestTubePrice(products);
  const budgetMin = lowest ? lowest.price : 60;
  $("budget-slider").min = budgetMin;
  $("budget-min-label").textContent = lowest
    ? "滑杆最左是球库最低价：¥" + lowest.price + "（" + name(lowest.product.ball) + "，单筒参考价）。"
    : "";
  $("budget-ticks").innerHTML = Decision.BUDGET_NODES.map(node =>
    '<span style="left:' + ((node - budgetMin) / (Decision.BUDGET_UNLIMITED - budgetMin) * 100).toFixed(1) +
    '%">' + node + "</span>").join("") + '<span class="tick-end">不限</span>';
  const heroPrices = products.filter(product => Decision.heroFor(product))
    .map(product => Decision.reference(product)?.total).filter(price => price > 0);
  function syncBudgetUI() {
    const budget = prefsBudget();
    const slider = $("budget-slider");
    slider.value = Decision.sliderFromBudget(budget, budgetMin);
    const label = budget === null ? "不限预算" : "每筒 ¥" + budget + " 以内";
    $("budget-display").textContent = label;
    slider.setAttribute("aria-valuetext", label);
    const within = budget === null ? heroPrices.length
      : heroPrices.filter(price => price <= budget).length;
    $("budget-hint").textContent = budget === null
      ? "主力 15 款都在考虑范围内，滑杆往左可以设上限。"
      : "主力 15 款里有 " + within + " 款在这个预算内（按参考价）。";
  }
  const lastValid = { ...(saved.fields || {}) };
  function persist() {
    try {
      for (const id of fieldIds) if ($(id).validity.valid) lastValid[id] = $(id).value;
      localStorage.setItem(settingsKey, JSON.stringify({ fields: { ...lastValid }, comparisons, selected, speedModel: $("speed-model").value, quotes, recentCities }));
      return true;
    } catch { return false; }
  }

  function priceFor(product) {
    return product && (quotes[product.ball.id] || Decision.reference(product));
  }
  const isQuote = product => !!quotes[product?.ball.id];
  const priceBadge = product => {
    const price = priceFor(product);
    if (!price) return '<span class="badge warn">价格待核实</span>';
    if (isQuote(product)) return '<span class="badge paid">自录实付</span>';
    return price.expired ? '<span class="badge warn">参考价已过期</span>'
      : '<span class="badge ref">参考价 · ' + escape(price.date) + '</span>';
  };
  const heroBadge = product => Decision.heroFor(product)
    ? '<span class="badge hero">主力款</span>' : "";
  const priceLine = product => {
    const price = priceFor(product);
    if (!price) return "价格待核实";
    return isQuote(product)
      ? money(price.total) + " / " + price.tubes + " 筒（折 " + money(price.total / price.tubes) + "/筒）"
      : "约 " + displayPrice(price.total) + " / 筒";
  };
  function speedFor(system, ball) {
    if (!$("temp").validity.valid || !$("alt").validity.valid) return null;
    return Decision.speed(system, $("temp").value, $("alt").value, ball?.model, Core,
      { mode: $("mode").value, pref: Number($("pref").value), hum: $("hum").value });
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
  function renderHome() {
    const result = speedFor("metric", null);
    const city = $("city").value || "自填海拔";
    $("home-where").textContent = city + " · 馆温 " + $("temp").value + "°C";
    $("home-speed-note").textContent = "海拔约 " + $("alt").value + " 米 · 落点校验后再微调";
    $("home-speed").innerHTML = result && result.options.length
      ? escape(result.options.join(" / ")) + "<small> 速</small>" : "—";
    const heroes = products.filter(product => Decision.heroFor(product)).slice(0, 4);
    $("home-heroes").innerHTML = heroes.map(product => {
      const price = Decision.reference(product);
      return '<a class="listitem" href="#preferences"><span><b>' + escape(name(product.ball)) +
        '</b> <span class="badge hero">主力款</span><small>' + escape(product.ball.mat + " · " +
        product.ball.use + "定位 · 单筒参考价") + '</small></span><span class="price num">' +
        (price ? escape(displayPrice(price.total)) : "待核实") + '</span></a>';
    }).join("");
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
  function scoreBars(product, hourMid) {
    const context = play();
    const anchor = context ? Decision.heroAnchor(products, context) : null;
    const list = Decision.metrics(product, hourMid, { anchor, care: $("care").value });
    if (!list) return "";
    return '<div class="scores" aria-label="经验评分">' + list.map(item =>
      '<div><div class="score-head"><span>' + escape(item.label) + '</span>' +
      '<span class="score-num">' + escape(item.display) + '</span></div>' +
      '<div class="score-bar"><div class="score-fill' + (item.bar < 50 ? " low" : "") +
      '" style="width:' + item.bar + '%"></div></div></div>').join("") + '</div>' +
      '<details class="scores-detail"><summary>评分依据与可信度</summary>' +
      list.map(item => '<p class="meta">' + escape(item.label) + '（可信度' + escape(item.conf) + '）：' +
        escape(item.basis) + '</p>').join("") +
      '<p class="meta">耐打/打感为口碑分档、非实验室实测；性价比为相对指数（主力款球费中位数=100）。</p></details>';
  }
  function renderPicks() {
    const context = play() || Decision.scenario($("use").value, 2, 4, 2.5, false);
    const budget = prefsBudget();
    const limit = $("budget").validity.valid ? budget : null;
    const pool = Decision.rank(products, context, $("care").value, limit, quotes);
    const roles = ["首选", "备选", "备选"];
    const card = (item, role) => {
      const { ball, rec, parts } = item;
      return '<article class="card' + (role === "首选" ? ' first' : '') + '"><div class="card-head"><div><h3>' +
        (role ? '<span class="badge role">' + role + '</span> ' : "") + escape(name(ball)) + " " + heroBadge(item) +
        '</h3><p class="meta">' + escape(ball.mat + " · " + ball.use) + '</p></div></div>' +
        '<p class="card-price">' + escape(priceLine(item)) + " " + priceBadge(item) + '</p>' + scoreBars(item, item.hourMid) +
        '<p class="meta">为什么排这里：' + escape(item.reason) + '</p>' +
        '<p class="meta">' + escape(rec.why) + '</p><p class="meta">不足：' + escape(rec.caveat) + '</p>' +
        (item.hourMid !== null ? '<p class="meta">人均每小时球费约 ' + money(item.hourMid) + '（估算）</p>' : "") +
        '<details><summary>依据与分项</summary>' +
        (item.offer && !item.isQuote ? '<p class="meta">' + escape(item.offer.ptype + " · " + item.offer.source +
          " · " + item.offer.date + "核查 · 可信度" + item.offer.conf + "。" + item.offer.basis) + '</p>' : "") +
        (item.hero ? '<p class="meta">主力款销量信号：' + escape(item.hero.signal + "（" + item.hero.channel + "，" +
          item.hero.checked + "，可信度" + item.hero.conf + "）") + '</p>' : "") +
        '<p class="meta">同档内分项：场景适配 ' + parts.scene.toFixed(1) + ' · 耐打 ' + parts.dur.toFixed(1) +
        ' · 打感 ' + parts.fly.toFixed(1) + ' · 性价比 ' + parts.value.toFixed(1) +
        ' · 定位与主力信号 ' + parts.position.toFixed(1) +
        '。打感/耐打优先时先比档位，价格只在完全同分时作最后参考（主观分档）。</p></details>' +
        '<div class="actions"><button type="button" class="primary" data-open="' + ball.id + '">选这款</button>' +
        compareButton(ball.id) + '</div></article>';
    };
    const top = pool.in.slice(0, 3);
    const rest = pool.in.slice(3);
    $("picks-result").innerHTML =
      (top.length ? top.map((item, i) => card(item, roles[i])).join("")
        : '<div class="panel empty"><p class="serif">这个预算内暂时没有匹配款</p><p class="muted">把预算滑杆往右放宽一点，或从下面超预算候选里看。</p><a href="#preferences">回去调预算 ›</a></div>') +
      (rest.length ? '<details class="panel"><summary>更多预算内候选（' + rest.length + '）</summary>' +
        rest.map(item => card(item, "")).join("") + '</details>' : "") +
      (pool.over.length ? '<details class="panel"><summary>超每筒预算（' + pool.over.length + '）</summary>' +
        pool.over.slice(0, 6).map(item => card(item, "")).join("") + '</details>' : "") +
      (pool.unknown.length ? '<details class="panel"><summary>价格待核实（' + pool.unknown.length + '）</summary>' +
        pool.unknown.slice(0, 6).map(item => card(item, "")).join("") + '</details>' : "");
    const q = $("search").value.trim();
    const list = q ? products.filter(p => new Set(Core.searchBalls(DATA, q).map(b => b.id)).has(p.ball.id)).slice(0, 20) : [];
    $("library-count").textContent = q ? "（" + list.length + "）" : "";
    $("library-list").innerHTML = !q ? '<p class="meta">输入型号搜索全库 97 款，例如 AS-05、大师6。</p>'
      : list.map(({ ball }) => '<button type="button" data-open="' + ball.id + '">' + escape(name(ball)) + '</button>').join("")
        || '<p class="meta">没有搜到该型号。</p>';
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
      const est = Decision.estimate(ball, rec, context);
      const used = est?.used;
      const costs = Decision.cost(offer, used, context);
      return { id, name: name(ball), values: [
        ball.mat + " · " + ball.use, priceLine(product), offer ? offer.pack + " 只 / 筒" : "待核对",
        offer ? money(offer.total / offer.tubes) : "暂无", offer ? money(offer.total / offer.tubes / offer.pack) : "暂无",
        used ? range(used, count) + " 只" + (est.graded ? "" : "（材质估算）") : "暂无",
        costs ? range(costs.hourly, money) : "暂无",
        rec ? "耐打 " + rec.dur + "/5 · 打感 " + rec.fly + "/5" : "无分档", offer ? offer.date + (isQuote(product) ? " · " + offer.source : "") : "暂无"
      ], scores: scoreBars(product, costs ? (costs.hourly[0] + costs.hourly[1]) / 2 : null) };
    });
    const fields = ["材质 / 定位", "价格与口径", "规格", "每筒折算", "单球成本", "场均耗球估算", "人均每小时估算", "耐打 / 打感分档", "日期 / 自录渠道"];
    /* 对比页不用宽表格：手机上纵向逐款卡片，一屏宽内完整可读、无横向滚动；
       桌面宽屏三列并排。 */
    $("compare-result").innerHTML = columns.length ? '<div class="compare-grid">' +
      columns.map(c => '<article class="card compare-card"><h3>' + escape(c.name) + '</h3>' +
        (c.scores || '<p class="meta">无分档</p>') +
        metrics(fields.map((field, i) => [field, c.values[i]])) +
        '<div class="actions"><button type="button" class="primary" data-open="' + c.id +
        '">选这款</button>' + compareButton(c.id) + '</div></article>').join("") + '</div>' :
      '<div class="panel empty"><p class="serif">还没有要对比的球</p><p class="muted">在推荐结果或购买建议里点「加入对比」，最多三款，放在一起看价格、球费和分档。</p><a href="#picks">去挑球 ›</a></div>';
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
  function costData(current) {
    const context = play();
    const offer = priceFor(current);
    const observed = $("used").value !== "";
    const value = Decision.number($("used").value, 0, 1000);
    const est = current && Decision.estimate(current.ball, current.rec, context);
    const used = observed ? (value === null ? null : [value, value]) : est?.used;
    return { context, observed, used, est, costs: Decision.cost(offer, used, context) };
  }
  function shareText(current, speed, offer, costs, observed) {
    const lines = ["羽毛球购买建议：" + name(current.ball) + " · " + speed.label,
      "价格：" + priceLine(current) + (isQuote(current) ? "（自录实付）" : "（参考价 " + (offer?.date || "") + " 核查，下单复核）")];
    if (costs) lines.push("整场球费约 " + range(costs.session, money) + "，人均每小时约 " +
      range(costs.hourly, money) + (observed ? "（按实测耗球）" : "（估算）"));
    lines.push("先试一筒，确认球速再补货。");
    return lines.join("\n");
  }
  /* 产品图：仅当 PRODUCT_IMAGES 里有授权真图时才显示；无图时不渲染任何占位图形，
     决策卡型号区为纯文字排版。将来取得品牌授权图或自拍球筒后在此映射逐款接入。 */
  function productArt(ball) {
    const brand = ball.brand.split(" ")[0];
    const img = (typeof PRODUCT_IMAGES !== "undefined" && PRODUCT_IMAGES[brand + " " + ball.model]) || "";
    if (!img) return "";
    return '<figure class="dc-art"><img src="' + img + '" alt="' + escape(name(ball)) +
      ' 产品图" loading="lazy"></figure>';
  }
  function renderPurchase() {
    const current = pick();
    $("quote-panel").hidden = !current;
    $("cost-panel").hidden = !current;
    if (!current) {
      $("purchase-result").innerHTML = '<div class="empty"><p class="serif">先选一款球</p><p class="muted">选好型号后，这里会给出球速、参考价、球费和先买几筒。</p><a href="#preferences">去挑球 ›</a></div>';
      return;
    }
    const { ball, rec } = current;
    const quote = quotes[selected];
    const offer = priceFor(current);
    const { context, costs, observed, est } = costData(current);
    const budget = prefsBudget();
    const tube = Decision.perTube(offer);
    const budgetText = budget === null ? "未设每筒预算" : !offer ? "价格待核实" :
      (quote ? "实付折算 " : "参考价 ") + money(tube) + "/筒，" +
      (tube <= budget ? "在每筒预算内" : "超每筒预算 " + money(tube - budget));
    const speed = purchaseSpeed(ball);
    const tubes = context ? Core.tubesAdvice(ball, rec, context.use, context.sessions,
      { hours: context.hours, players: context.people, singles: context.singles }) : null;
    const warnings = [];
    if (quote && rec && quote.pack !== rec.pack)
      warnings.push("你填的每筒 " + quote.pack + " 只，与目录规格 " + rec.pack + " 只不一致，下单前核对。");
    const variantNum = quote?.variant.match(/\d{2}/)?.[0];
    if (variantNum && speed.label.includes("速") && !speed.label.includes(variantNum))
      warnings.push("你填的规格是 " + quote.variant + "，与建议 " + speed.label + " 不一致，确认后再下单。");
    if (quote && Decision.daysBetween(quote.date, Decision.todayBeijing()) >= 30)
      warnings.push("你填的价格已经超过 30 天了，建议再看一眼现在的价格。");
    if (offer && !quote && offer.expired)
      warnings.push("参考价核查已超过 45 天，可能过期，下单前复核或录入实付。");
    const fields = [
      ["规格", offer ? offer.pack + " 只 / 筒" : rec ? rec.pack + " 只 / 筒（目录）" : "待核对"],
      ["订单条件", quote ? (quote.variant || "未填规格") + " · " + quote.tubes + " 筒 · 整笔 " + money(quote.total) : "请核对型号和球速"],
      ["预算", budgetText],
      ["单球成本", offer ? money(offer.total / offer.tubes / offer.pack) : "暂无"],
      ["整场球费" + (observed ? "（按实测耗球）" : "（经验估算）"), costs ? range(costs.session, money) : "暂无"],
      ["人均每小时", costs ? range(costs.hourly, money) : "暂无"],
      ["先买几筒", tubes ? tubes.first + " 筒（月均约 " + range(tubes.monthly, count) + " 筒）" : "暂无"]
    ];
    const scene = uses[$("use").value] + " · " + cares[$("care").value] + "优先";
    const place = ($("city").value || "自填海拔") + " · 馆温 " + $("temp").value + "°C";
    const priceBig = !offer ? "价格待核实" : isQuote(current)
      ? displayPrice(offer.total / offer.tubes) : displayPrice(offer.total);
    const searchTerm = name(ball) + " " + speed.label.replace(/\s*\/\s*/g, " ");
    const hourMid = costs ? (costs.hourly[0] + costs.hourly[1]) / 2 : null;
    const rankReason = Decision.reasonFor(current, { care: $("care").value, budget,
      hourMid, anchor: context ? Decision.heroAnchor(products, context) : null });
    $("purchase-result").innerHTML = '<article class="decision-card">' +
      '<header class="dc-head"><div class="dc-title"><p class="dc-eyebrow">你的推荐球款 ' + heroBadge(current) +
      '</p><h3>' + escape(name(ball)) + '</h3><p class="dc-scene">' + escape(scene) + '</p></div>' +
      productArt(ball) + '</header>' +
      '<div class="dc-grid">' +
      '<div><p class="dc-label">建议球速</p><p class="dc-speed">' + escape(speed.label) + '</p>' +
      '<p class="dc-sub">' + escape(place) + (speed.note ? " · " + escape(speed.note) : "") + '</p></div>' +
      '<div><p class="dc-label">' + (isQuote(current) ? "你的实付价（每筒）" : "单筒参考价") + '</p>' +
      '<p class="dc-price">' + escape(priceBig) + '</p><p class="dc-sub">' +
      escape((offer ? offer.pack : (rec?.pack ?? 12)) + " 只装") + " " + priceBadge(current) + '</p></div>' +
      '<div><p class="dc-label">预计人均每小时球费</p><p class="dc-num">' +
      (costs ? escape(range(costs.hourly, v => "¥" + Number(v.toFixed(1)))) : "暂无") + '</p>' +
      '<p class="dc-sub">' + (costs ? "整场约 " + escape(range(costs.session, money)) +
        (observed ? "（按实测耗球）" : "（经验估算）") : "填了价格就能算") + '</p></div>' +
      '<div><p class="dc-label">首次购买建议</p><p class="dc-num">' +
      (tubes ? tubes.first + " 筒" : "1 筒") + '</p><p class="dc-sub">试打后再补货' +
      (tubes ? " · 月均约 " + escape(range(tubes.monthly, count)) + " 筒" : "") + '</p></div></div>' +
      warnings.map(w => '<p class="notice">' + escape(w) + '</p>').join("") +
      (rec ? '<div class="dc-why"><h4>为什么推荐它？</h4><p>' + escape(rankReason) +
        '</p><p>' + escape(rec.why) +
        '</p><p class="dc-caveat">不足：' + escape(rec.caveat) + '</p></div>' : "") +
      scoreBars(current, costs ? (costs.hourly[0] + costs.hourly[1]) / 2 : null) +
      '<details class="dc-evidence"><summary>查看推荐依据及价格来源</summary>' +
      metrics(fields) +
      (quote ? '<p class="meta">自录实付：' + escape((quote.source || "未填渠道") + " · " + quote.date) +
        (quote.url ? ' · <a href="' + escape(quote.url) + '" target="_blank" rel="noopener noreferrer">复核链接</a>' : "") + '</p>' : "") +
      (rec ? '<p class="meta">参考价依据：' + escape(rec.ptype + " · " + rec.chan + " · " + rec.checked +
        "核查 · 可信度" + rec.conf + "。" + rec.basis + "。来源：" + rec.source) + '</p>'
        : '<p class="meta">该型号暂无价格记录。</p>') +
      (Decision.heroFor(current) ? '<p class="meta">主力款销量信号：' +
        escape(Decision.heroFor(current).signal + "（" + Decision.heroFor(current).channel + "，" +
        Decision.heroFor(current).checked + "）") + '</p>' : "") +
      '</details>' +
      '<details class="dc-buy"><summary class="dc-buy-btn">查看购买渠道</summary><div class="dc-buy-body">' +
      (rec ? '<p>参考价来自 <b>' + escape(rec.chan) + '</b>，' + escape(rec.ptype) + '，' +
        escape(rec.checked) + ' 核查（可信度' + escape(rec.conf) + '）。' + escape(rec.basis) + '。</p>'
        : '<p>这款暂时没有核实过的价格记录。</p>') +
      '<p>还没接电商直达链接。去拼多多 / 淘宝 / 京东搜下面这串，认准型号和球速规格再下单，别买合并链接里的低配款：</p>' +
      '<p class="dc-search"><code>' + escape(searchTerm) + '</code>' +
      '<button type="button" data-copy="' + escape(searchTerm) + '">复制搜索词</button></p>' +
      '<p class="meta">下单前复核实际价格；买到后可在下方「改成我的实付价」录入，球费会按你的价格算。</p>' +
      '</div></details>' +
      '<div class="sharecard" aria-label="分享结果卡预览"><p class="eyebrow">分享方案预览</p>' +
      '<div class="row"><div><p class="model">' + escape(name(ball)) + " · " + escape(speed.label) + '</p>' +
      '<p class="sub">' + escape(place) + " · " + (isQuote(current) ? "实付 " : "参考价 ") +
      escape(priceBig) + "/筒" + (costs ? "<br>人均每小时约 " +
        escape(range(costs.hourly, v => "¥" + Number(v.toFixed(1)))) : "") + '</p></div>' +
      '<div class="bignum num">' + escape(speed.label.replace(/\s*\/\s*/g, "/").replace(/\s*速$/, "") || "—") +
      "<small> 速</small></div></div></div>" +
      '<div class="dc-secondary"><a class="button" href="#picks">更换推荐</a>' +
      '<button type="button" data-share="text">分享方案</button>' +
      '<button type="button" data-share="link">复制链接</button>' + compareButton(ball.id) + '</div>' +
      '<p class="status" id="share-status" role="status"></p>' +
      '<div class="actions utility"><button type="button" data-speed="' + ball.id + '">复查球速与试球</button>' +
      '<a class="button" href="#compare">看对比</a></div></article>';
    $("purchase-result").dataset.shareText = shareText(current, speed, offer, costs, observed);
  }

  function loadQuoteForm() {
    const record = quotes[selected];
    const form = $("quote-form");
    const defaults = { date: Decision.todayBeijing(), tubes: 1, pack: pick()?.rec?.pack ?? 12 };
    for (const field of ["total", "tubes", "pack", "date", "variant", "source", "url"]) {
      form.elements[field].value = record?.[field] ?? defaults[field] ?? "";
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
    persist();
  }
  function syncComparisonButtons() {
    for (const button of document.querySelectorAll("[data-compare]")) {
      const has = comparisons.includes(button.dataset.compare);
      button.setAttribute("aria-pressed", String(has));
      button.textContent = has ? "移出对比" : "加入对比";
    }
  }
  const routes = ["home", "preferences", "picks", "place", "purchase", "speed", "compare", "sources"];
  const parents = { preferences: "home", picks: "preferences", place: "picks", purchase: "place", speed: "home",
    compare: "picks", sources: "home" };
  let active = "";
  let compareBack = "picks";
  let speedBack = "home";
  function showRoute(focus = true) {
    let route = location.hash.slice(1).split("?")[0];
    if (route === "result" || route === "cost") route = selected ? "purchase" : "preferences";
    if (!routes.includes(route)) route = "home";
    if (route === "place" && !pick()) route = "picks";
    $("back").hidden = route === "home";
    const previous = { compare: compareBack, speed: speedBack }[route] || parents[route];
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
  window.addEventListener("hashchange", () => { $("menu").open = false; showRoute(); });
  document.querySelector(".skip").addEventListener("click", e => {
    e.preventDefault();
    const heading = $(active + "-title");
    heading.tabIndex = -1;
    heading.focus();
  });

  function syncChoices() {
    for (const button of document.querySelectorAll("[data-choice]")) {
      button.setAttribute("aria-pressed", String($(button.dataset.choice).value === button.dataset.value));
    }
  }

  document.addEventListener("click", e => {
    const action = e.target.closest("button, a");
    if (!action) return;
    const data = action.dataset;
    if (action.getAttribute("href") === "#compare") compareBack = active;
    if (action.getAttribute("href") === "#speed") speedBack = "home";
    if (data.choice) {
      $(data.choice).value = data.value;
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
    } else if (data.copy !== undefined) {
      const status = $("share-status");
      const done = () => { if (status) status.textContent = "已复制搜索词，去电商 App 粘贴搜索。"; };
      if (navigator.clipboard?.writeText) navigator.clipboard.writeText(data.copy).then(done, () => {
        if (status) status.textContent = data.copy;
      });
      else if (status) status.textContent = data.copy;
    } else if (data.share !== undefined) {
      const status = $("share-status");
      const fields = Object.fromEntries(fieldIds.map(id => [id, $(id).value]));
      const text = data.share === "link"
        ? location.origin + location.pathname + "#purchase?s=" +
          Decision.encodeState({ v: 32, selected, fields })
        : $("purchase-result").dataset.shareText || "";
      const done = () => { if (status) status.textContent = "已复制，可粘贴到微信群。"; };
      if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(done, () => {
        if (status) status.textContent = text;
      });
      else if (status) status.textContent = text;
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
  $("preferences-form").addEventListener("submit", e => {
    e.preventDefault();
    setLocation("picks");
  });
  $("show-decision").addEventListener("click", () => {
    if ($("speed-form").reportValidity()) setLocation("purchase");
  });

  function updateSpeed() {
    clearTrial();
    renderHome();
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
  $("city-search").addEventListener("input", () => {
    if ($("city-search").value.trim() !== $("city").value) {
      $("city").value = "";
      renderCityQuick();
      cityNote(null);
    }
    renderCityResults();
  });
  $("city-search").addEventListener("focus", renderCityResults);
  document.addEventListener("click", e => {
    const button = e.target.closest?.("[data-city]");
    if (button) selectCity(button.dataset.city);
    else if (!e.target.closest?.(".city-picker")) $("city-results").hidden = true;
  });
  for (const id of ["temp", "alt"]) $(id).addEventListener("input", () => {
    if (id === "alt" && $("city").value) {
      $("city").value = "";
      renderCityQuick();
      $("city-note").textContent = "已按自填海拔计算。想换城市就在上面搜索。";
    }
    updateSpeed();
  });
  for (const id of ["mode", "pref", "hum"]) $(id).addEventListener("input", updateSpeed);
  for (const id of ["tested", "landing"]) $(id).addEventListener("change", () => {
    renderSpeed();
    renderPurchase();
  });
  function refresh() {
    renderPicks();
    renderCompare();
    renderPurchase();
  }
  for (const id of ["budget", "hours", "people", "sessions", "format", "used"]) {
    $(id).addEventListener("input", () => {
      if (id === "budget") { syncBudgetUI(); refresh(); }
      else {
        renderCompare();
        renderPurchase();
      }
      persist();
    });
  }
  $("budget-slider").addEventListener("input", () => {
    const budget = Decision.budgetFromSlider($("budget-slider").value, budgetMin);
    $("budget").value = budget === null ? "" : budget;
    syncBudgetUI();
    refresh();
    persist();
  });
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
    $("quote-msg").textContent = persist() ? "已按你的价格算，并保存在这台设备上。" : "已按你的价格算，但浏览器没能保存。";
  });
  $("remove-quote").addEventListener("click", () => {
    delete quotes[selected];
    loadQuoteForm();
    refresh();
    $("quote-msg").textContent = persist() ? "已删掉你填的价格，回到参考价。" : "已回到参考价，但浏览器没能保存变更。";
  });

  $("purchase-model").value = selected;
  clearTrial();
  loadQuoteForm();
  renderHome();
  renderSpeed();
  refresh();
  syncChoices();
  syncBudgetUI();
  showRoute(false);
})();
