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
  /* 估算金额别给假精度：整场/区间取整到元，人均每小时保留一位小数。 */
  const moneyRound = value => "¥" + Math.round(value);
  const moneyHour = value => "¥" + Number(value.toFixed(1));
  const displayPrice = value => Number.isInteger(value) ? "¥" + value : money(value);
  const range = (values, format) => values[0] === values[1] ? format(values[0]) : values.map(format).join("–");
  const count = value => String(Number(value.toFixed(2)));
  const settingsKey = "shuttle-assistant-v3";
  let toastTimer = 0;
  function showToast(text) {
    const toast = $("toast");
    toast.textContent = text;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.hidden = true; }, 2200);
  }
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
  /* 打开别人分享的链接只看不存，避免覆盖自己本机的偏好；用户动手改了才开始保存。 */
  let suppressPersist = !!legacyHash;
  for (const type of ["click", "input", "change"]) {
    document.addEventListener(type, () => { suppressPersist = false; }, true);
  }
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
      const sharedQuote = Decision.quote(legacy.quote);
      if (sharedQuote && selected) quotes[selected] = sharedQuote;
      $("legacy-text").textContent = "已打开分享的购买建议。改动后会保存在这台设备上。";
      $("legacy-link").hidden = true;
    } else if (legacy.budget !== undefined && Number(legacy.budget) !== 999) {
      $("legacy-text").innerHTML = "已读取旧版设置。预算口径为<b>每筒预算</b>，与旧版一致；实付报价按每筒折算比较。";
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
  /* 预算填错不能悄悄当不限：空=不限，填了但超出范围=填错，界面明说并保留输入。 */
  const budgetInvalid = () => $("budget").value.trim() !== "" && prefsBudget() === null;
  const lowest = Decision.lowestTubePrice(products);
  const budgetMin = lowest ? lowest.price : 60;
  $("budget-slider").min = budgetMin;
  $("budget-min-label").textContent = lowest
    ? "滑杆最左是球库最低价：¥" + lowest.price + "（" + name(lowest.product.ball) + "，单筒参考价）。"
    : "公开参考价已过期，暂时没有可用的当前报价；预算先按你填的数字看，录入实付后按你的价格算。";
  $("budget-ticks").innerHTML = [budgetMin, ...Decision.BUDGET_NODES.filter(node => node - budgetMin >= 12)]
    .map(node => '<span style="left:' +
      ((node - budgetMin) / (Decision.BUDGET_UNLIMITED - budgetMin) * 100).toFixed(1) +
      '%">' + node + "</span>").join("") + '<span class="tick-end">不限</span>';
  /* 首页预算提示只数当前可用参考价，历史价不判定预算内。 */
  const heroPrices = products.filter(product => Decision.heroFor(product))
    .map(product => Decision.priceState(product).offer?.total).filter(price => price > 0);
  function syncBudgetUI() {
    const budget = prefsBudget();
    const slider = $("budget-slider");
    slider.value = Decision.sliderFromBudget(budget, budgetMin);
    if (budgetInvalid()) {
      $("budget-display").textContent = "预算填错了";
      slider.setAttribute("aria-valuetext", "预算填错了");
      $("budget-hint").textContent = "每筒预算填 0–100000 之间的数字，或留空表示不限。你填的数字还留着，改对就行；现在先按不限给你看推荐。";
      return;
    }
    const label = budget === null ? "不限预算" : "每筒 ¥" + budget + " 以内";
    $("budget-display").textContent = label;
    slider.setAttribute("aria-valuetext", label);
    const within = budget === null ? heroPrices.length
      : heroPrices.filter(price => price <= budget).length;
    $("budget-hint").textContent = !heroPrices.length
      ? "主力款公开参考价已过期，显示价格待核实，暂时不判定哪些在预算内。耐打、打感推荐照常；录入实付后按你的价格算球费。"
      : budget === null
        ? "主力 15 款都在考虑范围内，滑杆往左可以设上限。"
        : lowest && budget < budgetMin
          ? "低于球库最低价 ¥" + budgetMin + "，这个预算内暂时没有款。把预算放宽到 ¥" + budgetMin + " 以上再看。"
          : "主力 15 款里有 " + within + " 款在这个预算内（按当前可用参考价）。";
  }
  const lastValid = { ...(saved.fields || {}) };
  function persist() {
    if (suppressPersist) return true;
    try {
      for (const id of fieldIds) if ($(id).validity.valid) lastValid[id] = $(id).value;
      localStorage.setItem(settingsKey, JSON.stringify({ fields: { ...lastValid }, comparisons, selected, speedModel: $("speed-model").value, quotes, recentCities, trial: { tested: $("tested").value, landing: $("landing").value } }));
      return true;
    } catch { return false; }
  }

  const priceStateFor = product => product
    ? Decision.priceState(product, quotes[product.ball.id] || null) : null;
  function priceFor(product) { return priceStateFor(product)?.offer || null; }
  const isQuote = product => !!quotes[product?.ball.id];
  const historicalLine = product => {
    const hist = priceStateFor(product)?.historical;
    return hist ? "历史参考价 " + displayPrice(hist.total) + "/筒（" + hist.date +
      "核查，已过期，仅作参考，不参与预算、排序和球费）" : "";
  };
  const priceBadge = product => {
    const state = priceStateFor(product);
    if (!state?.offer) return '<span class="badge warn">价格待核实</span>';
    if (state.kind === "paid") return '<span class="badge paid">自录实付 · ' + escape(state.offer.date) + '</span>';
    return '<span class="badge ref">参考价 · ' + escape(state.offer.date) + '</span>';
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
  const speedLabels = (system, result) => {
    const labels = result?.options.map(n => systems[system].label(n)) || [];
    if (labels.length === 2 && (system === "metric" || system === "yonex" || system === "old")) {
      const unit = systems[system].unit;
      return result.options.join("/") + (unit ? " " + unit : "");
    }
    return labels.join(" / ");
  };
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
    const heroes = products.filter(product => Decision.heroFor(product)).slice(0, 4);
    $("home-heroes").innerHTML = heroes.map(product => {
      const state = priceStateFor(product);
      const price = state.offer;
      const note = price ? (state.kind === "paid" ? "自录实付（" + price.date + "）"
          : "单筒参考价（" + price.date + "核查）")
        : state.historical ? "价格待核实 · 历史参考价 " + displayPrice(state.historical.total) +
          "（" + state.historical.date + "核查，已过期）" : "价格待核实";
      return '<button type="button" class="listitem" data-open="' + product.ball.id + '"><span><b>' +
        escape(name(product.ball)) +
        '</b> <span class="badge hero">主力款</span><small>' + escape(product.ball.mat + " · " +
        product.ball.use + "定位 · " + note) +
        '</small></span><span class="price num">' +
        (price ? escape(displayPrice(state.kind === "paid" ? price.total / price.tubes : price.total)) : "待核实") +
        ' <span aria-hidden="true">›</span></span></button>';
    }).join("");
    $("home-compare-link").textContent = comparisons.length
      ? "我的对比（" + comparisons.length + "）" : "我的对比";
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
    const humInvalid = $("hum").value.trim() !== "" && Decision.number($("hum").value, 5, 100) === null;
    const warning = [trial?.atLimit ? "试球结果超出档位范围，请核对实际可购规格。" : result.warning,
      humInvalid ? "湿度填错了：填 5–100 之间的数字，或清空不填。先按不填湿度算。" : ""]
      .filter(Boolean).join(" ");
    root.innerHTML = '<p class="meta">' + (trial ? "现场试球结果" : result.grade) + '</p>' +
      '<p class="result-value">' + escape(label || "先确认当地规格") + '</p>' +
      '<p class="meta">' + escape((ball ? name(ball) + ' · ' : '') + $("temp").value + '°C · 海拔 ' + $("alt").value + ' 米') + '</p>' +
      (warning ? '<p class="notice">' + escape(warning) + '</p>' : "") +
      (ball && ball.model === "Mavis 600"
        ? '<p class="meta">尤尼克斯官页：天然软木、每筒 6 只；绿盖慢速 22–33°C、蓝盖中速 12–23°C、红盖快速 0–13°C。' +
          ' <a href="https://www.yonex.com/badminton/shuttlecocks/m-600" target="_blank" rel="noopener noreferrer">看官页</a></p>' : "") +
      '<a href="#sources">试球规则</a>';
  }

  function compareButton(id) {
    const checked = comparisons.includes(String(id));
    return '<button type="button" data-compare="' + id + '" aria-pressed="' + checked + '">' +
      (checked ? "移出对比" : "加入对比") + '</button>';
  }
  /* 数据来源与证据：逐款口碑挂到对应型号，方法论与官方规格在依据页。
     口碑分是中羽累计总分，不是耐打/打感实测分，文案必须说清。 */
  function modelReview(product) {
    if (!product.rec || typeof MODEL_REVIEWS === "undefined") return null;
    return MODEL_REVIEWS[product.rec.brand + "|" + product.rec.model] || null;
  }
  function reviewLine(product) {
    const review = modelReview(product);
    if (!review) return "";
    const head = review.score === null
      ? "外部口碑：中羽在线评分与样本未核到（未覆盖，不编造）"
      : "外部口碑：中羽在线累计 " + review.score.toFixed(1) + " 分（" + review.sample +
        "，可信度" + review.conf + "；总分不是耐打/打感实测分）";
    return '<p class="meta">' + escape(head) +
      ' <a href="' + escape(review.url) + '" target="_blank" rel="noopener noreferrer">看来源</a>' +
      (review.extra ? "<br>" + escape(review.extra) +
        ' <a href="' + escape(review.extraUrl) + '" target="_blank" rel="noopener noreferrer">看实测/讨论</a>' : "") +
      "<br>没有覆盖主力款的公开逐款实测数据库，更多来源见<a href=\"#sources\">数据与依据</a>。</p>";
  }
  function renderReviews() {
    const sources = typeof REVIEW_SOURCES !== "undefined" ? REVIEW_SOURCES : [];
    let group = "";
    $("reviews-sources").innerHTML = sources.map(item => {
      const head = item.group !== group ? '<p class="review-group">' + escape(item.group) + "</p>" : "";
      group = item.group;
      return head + '<p><strong><a href="' + escape(item.url) +
        '" target="_blank" rel="noopener noreferrer">' + escape(item.title) + "</a></strong>" +
        ' <span class="chip">' + escape(item.kind) + "</span> 可信度" + escape(item.conf) +
        " · " + escape(item.date) + "<br>" + escape(item.what) +
        "<br>覆盖：" + escape(item.cover) + "</p>";
    }).join("");
    $("reviews-models").innerHTML = (typeof HEROES !== "undefined" ? HEROES : []).map(hero => {
      const review = MODEL_REVIEWS[hero.brand + "|" + hero.model];
      if (!review) return "";
      return "<p><strong>" + escape(hero.brand + " " + hero.model) + "</strong> " +
        (review.score === null ? "中羽评分未核到（未覆盖）"
          : "中羽口碑 " + review.score.toFixed(1) + " 分 · " + escape(review.sample)) +
        " · 可信度" + escape(review.conf) +
        ' <a href="' + escape(review.url) + '" target="_blank" rel="noopener noreferrer">看来源</a>' +
        (review.extra ? "<br>" + escape(review.extra) +
          ' <a href="' + escape(review.extraUrl) + '" target="_blank" rel="noopener noreferrer">看实测/讨论</a>' : "") +
        "</p>";
    }).join("");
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
    const context = play() || Decision.scenario($("use").value, 2, 4, 2, false);
    const budget = prefsBudget();
    const limit = $("budget").validity.valid ? budget : null;
    const pool = Decision.rank(products, context, $("care").value, limit, quotes);
    const roles = ["首选", "备选", "备选"];
    const card = (item, role) => {
      const { ball, rec, parts } = item;
      return '<article class="card' + (role === "首选" ? ' first' : '') + '"><div class="card-head"><div><h3>' +
        (role ? '<span class="badge role">' + role + '</span> ' : "") + escape(name(ball)) + " " + heroBadge(item) +
        '</h3><p class="meta">' + escape(ball.mat + " · " + ball.use) + '</p></div></div>' +
        '<p class="card-price">' + escape(priceLine(item)) + " " + priceBadge(item) + '</p>' +
        (promoPriceNote(item, item.offer && !item.isQuote ? Decision.perTube(item.offer) : null)
          ? '<p class="meta">' + escape(promoPriceNote(item, item.offer && !item.isQuote ? Decision.perTube(item.offer) : null)) + '</p>' : "") +
        (historicalLine(item) && !item.isQuote ? '<p class="meta">' + escape(historicalLine(item)) + '</p>' : "") +
        scoreBars(item, item.hourMid) +
        '<p class="meta">为什么排这里：' + escape(item.reason) + '</p>' +
        '<p class="meta">' + escape(rec.why) + '</p><p class="meta">不足：' + escape(rec.caveat) + '</p>' +
        (item.hourMid !== null ? '<p class="meta">人均每小时球费约 ' + moneyHour(item.hourMid) + '（估算）</p>' : "") +
        '<details><summary>依据与分项</summary>' +
        (item.offer && !item.isQuote ? '<p class="meta">' + escape(item.offer.ptype + " · " + item.offer.source +
          " · " + item.offer.date + "核查 · 可信度" + item.offer.conf + "。" + item.offer.basis) + '</p>' : "") +
        (item.historical && !item.isQuote ? '<p class="meta">历史参考价依据：' +
          escape(item.historical.ptype + " · " + item.historical.source + " · " + item.historical.date +
          "核查 · 可信度" + item.historical.conf + "。" + item.historical.basis +
          "。已过期，只作历史参考。") + '</p>' : "") +
        (item.hero ? '<p class="meta">为什么算主力款：' + escape(item.hero.signal + "（" + item.hero.channel + "，" +
          item.hero.checked + "，可信度" + item.hero.conf + "）") + '</p>' : "") +
        reviewLine(item) +
        '<p class="meta">排序参考分（只用来同档排序，不是评分）：场景适配 ' + count(parts.scene) +
        ' · 耐打 ' + count(parts.dur) + ' · 打感 ' + count(parts.fly) +
        ' · 性价比 ' + count(parts.value) + ' · 定位与主力款加分 ' + count(parts.position) +
        '。打感/耐打优先时先比档位，价格只在完全同分时作最后参考。</p></details>' +
        '<div class="actions"><button type="button" class="primary" data-open="' + ball.id + '">选这款</button>' +
        compareButton(ball.id) + '</div></article>';
    };
    /* 没有可用价时不判定预算内/超预算，但耐打、打感等推荐照常展示：
       价格待核实款升到主列表并明说，不拿历史价冒充预算内。 */
    const promoted = !pool.in.length && pool.unknown.length;
    const top = (promoted ? pool.unknown : pool.in).slice(0, 3);
    const rest = pool.in.slice(3);
    const restUnknown = promoted ? pool.unknown.slice(3) : pool.unknown;
    const note = $("picks-note");
    const notes = [];
    if (budgetInvalid()) notes.push("预算填错了，先按不限给你排。回去把每筒预算改成 0–100000 的数字，或留空表示不限。");
    if (!play()) notes.push("球局设置（时长/人数/一周几场）有填错的，先按 2 小时、4 人、一周 2 场估算。在购买建议页「按我的球局算球费」里改对。");
    if ($("care").value === "balanced") notes.push("名次按场景适配、耐打、打感、定位和主力款一起排；卡上的「均衡」分只作参考，所以均衡分高的不一定排在前面。");
    if (promoted) notes.push("这些款公开参考价已过期，显示价格待核实：不判定是否符合预算，也不算性价比和球费。先按耐打、打感和场景排；录入你的实付后，个人球费能恢复计算。");
    note.textContent = notes.join(" ");
    note.hidden = !notes.length;
    $("picks-result").innerHTML =
      (top.length ? top.map((item, i) => card(item, roles[i])).join("")
        : '<div class="panel empty"><p class="serif">这个预算内暂时没有匹配款</p><p class="muted">把预算滑杆往右放宽一点，或从下面超预算候选里看。</p><a href="#preferences">回去调预算 ›</a></div>') +
      (rest.length ? '<details class="panel"><summary>' +
        (limit === null ? "更多候选" : "更多预算内候选") + '（' + rest.length + '）</summary>' +
        rest.slice(0, 12).map(item => card(item, "")).join("") +
        (rest.length > 12 ? '<p class="meta">还有 ' + (rest.length - 12) +
          ' 款排名更靠后，想找特定型号用上面「搜索球库」。</p>' : "") + '</details>' : "") +
      (pool.over.length ? '<details class="panel"><summary>超每筒预算（' + pool.over.length + '）</summary>' +
        pool.over.slice(0, 6).map(item => card(item, "")).join("") +
        (pool.over.length > 6 ? '<p class="meta">还有 ' + (pool.over.length - 6) + ' 款超预算，未全部列出。</p>' : "") +
        '</details>' : "") +
      (restUnknown.length ? '<details class="panel"><summary>' +
        (promoted ? "更多价格待核实候选" : "价格待核实") + '（' + restUnknown.length + '）</summary>' +
        restUnknown.slice(0, 6).map(item => card(item, "")).join("") +
        (restUnknown.length > 6 ? '<p class="meta">还有 ' + (restUnknown.length - 6) + ' 款价格待核实，未全部列出。</p>' : "") +
        '</details>' : "");
    const q = $("search").value.trim();
    const found = q ? products.filter(p => new Set(Core.searchBalls(DATA, q).map(b => b.id)).has(p.ball.id)) : [];
    const list = found.slice(0, 20);
    $("library-count").textContent = q ? "（共 " + found.length + " 款）" : "";
    $("library-list").innerHTML = !q ? '<p class="meta">输入型号搜索全库 97 款，例如 AS-05、大师6。点一款直接看购买建议。</p>'
      : (list.map(product => '<button type="button" data-open="' + product.ball.id + '">' +
          escape(name(product.ball)) + '<small>' + escape(product.ball.mat + " · " + product.ball.use +
          (priceFor(product) ? " · " + priceLine(product)
            : priceStateFor(product)?.historical ? " · 价格待核实（历史参考价已过期）" : " · 价格待核实")) +
          '</small></button>').join("") +
        (found.length > list.length ? '<p class="meta">只显示前 ' + list.length + ' 款，再多打几个字缩小范围。</p>' : ""))
        || '<p class="meta">没有搜到该型号。试试只打品牌或数字，例如「大师」「05」。</p>';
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
      const state = priceStateFor(product);
      const offer = state.offer;
      const est = Decision.estimate(ball, rec, context);
      const used = est?.used;
      const costs = Decision.cost(offer, used, context);
      return { id, name: name(ball), values: [
        ball.mat + " · " + ball.use,
        offer ? priceLine(product) : "价格待核实" + (state.historical
          ? "（历史参考价 " + displayPrice(state.historical.total) + "/筒，已过期）" : ""),
        offer ? offer.pack + " 只 / 筒" : rec ? rec.pack + " 只 / 筒（目录）" : "待核对",
        offer ? money(offer.total / offer.tubes) : "价格待核实",
        offer ? money(offer.total / offer.tubes / offer.pack) : "价格待核实",
        used ? range(used, count) + " 只" + (est.graded ? "" : "（材质估算）") : "暂无",
        costs ? range(costs.hourly, moneyHour) : "价格待核实，不算球费",
        rec ? "耐打 " + rec.dur + "/5 · 打感 " + rec.fly + "/5" : "无分档",
        offer ? offer.date + (isQuote(product) ? " · 自录实付" + (offer.source ? " · " + offer.source : "") : " · 参考价")
          : state.historical ? state.historical.date + "核查 · 历史参考价已过期" : "暂无"
      ], scores: scoreBars(product, costs ? (costs.hourly[0] + costs.hourly[1]) / 2 : null) };
    });
    const fields = ["材质 / 定位", "价格与口径", "规格", "每筒折算", "单球成本", "场均耗球估算", "人均每小时估算", "耐打 / 打感分档", "价格日期 / 来源"];
    /* 对比页不用宽表格：手机上纵向逐款卡片，一屏宽内完整可读、无横向滚动；
       桌面宽屏三列并排。 */
    let summary = "";
    if (columns.length > 1) {
      const withCost = comparisons.map(id => {
        const product = byId.get(id);
        const est = Decision.estimate(product.ball, product.rec, context);
        const costs = Decision.cost(priceFor(product), est?.used, context);
        return { product, hour: costs ? (costs.hourly[0] + costs.hourly[1]) / 2 : null };
      }).filter(x => x.hour !== null);
      const bits = [];
      if (withCost.length > 1) {
        const cheapest = withCost.reduce((a, b) => b.hour < a.hour ? b : a);
        bits.push("人均每小时最省的是 " + name(cheapest.product.ball) + "（约 " + moneyHour(cheapest.hour) + "）");
      }
      const graded = comparisons.map(id => byId.get(id)).filter(x => x.rec);
      if (graded.length > 1) {
        const dur = graded.reduce((a, b) => b.rec.dur > a.rec.dur ? b : a);
        const fly = graded.reduce((a, b) => b.rec.fly > a.rec.fly ? b : a);
        bits.push("耐打最高 " + name(dur.ball) + "（" + dur.rec.dur + "/5档）");
        bits.push("打感最高 " + name(fly.ball) + "（" + fly.rec.fly + "/5档）");
      }
      if (bits.length) summary = '<div class="panel compare-summary"><p><b>一眼结论：</b>' +
        escape(bits.join("；")) + '。分档是口碑经验，跨材质别直接比。</p></div>';
    }
    if (!context && columns.length) summary += '<p class="notice">球局设置有填错的，球费暂时算不了。在购买建议页「按我的球局算球费」里把时长、人数、一周几场改对。</p>';
    $("compare-result").innerHTML = columns.length ? summary + '<div class="compare-grid">' +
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
    const usedInvalid = observed && value === null;
    return { context, observed, used, est, usedInvalid,
      costs: Decision.cost(offer, used, context) };
  }
  function shareText(current, speed, offer, costs, observed, advice) {
    const state = priceStateFor(current);
    const priceText = state.kind === "paid"
      ? "自录实付 " + priceLine(current) + "（" + (offer.source || "未填渠道") + "，" + offer.date +
        "；这是分享者自己的价格，不是当前公开报价）"
      : offer ? "参考价 " + priceLine(current) + "（" + offer.date + " 核查，下单复核）"
        : "价格待核实" + (state.historical ? "（历史参考价 " + displayPrice(state.historical.total) +
          "/筒，" + state.historical.date + "核查，已过期，不作当前报价）" : "");
    const lines = ["羽毛球购买建议：" + name(current.ball) + " · " + speed.label, "价格：" + priceText];
    if (costs) lines.push("整场球费约 " + range(costs.session, moneyRound) + "，人均每小时约 " +
      range(costs.hourly, moneyHour) + (observed ? "（按实测耗球）" : "（估算）") +
      (state.kind === "paid" ? "（按分享者实付算）" : ""));
    else if (!offer) lines.push("价格待核实，暂不估球费；确认现价或录入实付后再算。");
    if (advice) lines.push("第一次试打：" + advice.firstText + "；预计月用量：" + advice.monthlyText + "。");
    else lines.push("先试一筒，确认球速再补货。");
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
  function buyLinkFor(product) {
    return product.rec && typeof BUY_LINKS !== "undefined"
      ? BUY_LINKS[product.rec.brand + "|" + product.rec.model] : null;
  }
  /* 参考价与推广链接页面价并列标明来源：推广规格未核对时不算差价，
     避免拿未确认球速/装量的页面价与单筒参考价比贵贱。NCS PRO 单独说明。 */
  function promoPriceNote(product, refTube) {
    const link = buyLinkFor(product);
    if (!link || !link.promoUrl || link.promoPrice == null) return "";
    if (product.rec.model.includes("NCS PRO"))
      return "PRO 价格待核实，进店选新碳音 PRO 后看价（" + link.checked + " 核查；页面默认价是普通版的，不能和上面参考价直接比）。";
    if (!link.specVerified)
      return "拼多多推广链接页面价 ¥" + link.promoPrice + "（" + link.checked + " 核查，" + link.priceNote +
        "）；还没确认这个价对应推荐球速和 12 只装，所以不和上面参考价算差价。上面参考价是多渠道核查的单筒常见价，用来算预算和球费；下单时选对规格后以页面为准。";
    if (refTube == null)
      return "拼多多推广链接抢购价 ¥" + link.promoPrice + "（" + link.checked + " 核查，" + link.priceNote + "）；下单时以页面为准。";
    const diff = Math.round((link.promoPrice - refTube) * 100) / 100;
    const diffText = diff === 0 ? "和参考价一致"
      : diff > 0 ? "比参考价贵 ¥" + Math.abs(diff) : "比参考价便宜 ¥" + Math.abs(diff);
    return "拼多多推广链接抢购价 ¥" + link.promoPrice + "（" + link.checked + " 核查，" + link.priceNote + "），" +
      diffText + "。上面参考价是多渠道核查的单筒常见价，用来算预算和球费；下单时以页面为准。";
  }
  function buyLinkHtml(product, searchTerm, speedLabel) {
    const link = buyLinkFor(product);
    const direct = link && (link.promoUrl || link.directUrl);
    if (direct) return (link.promoUrl
      ? '<p class="dc-ad-label"><span class="dc-ad-badge">广告</span> 推广链接，成交后本站可能获佣，佣金不影响推荐排序</p>'
      : "") +
      '<p class="dc-buy-main-wrap"><a class="dc-buy-main" href="' + escape(direct) +
      '" target="_blank" rel="noopener noreferrer">' +
      (link.specVerified ? "查看同款" : "去拼多多核对规格") + ' ›</a>' +
      (link.specNote ? ' <span class="meta">' + escape(link.specNote) +
        (speedLabel ? "，球速选上面推荐的 " + escape(speedLabel) : "") + '</span>' : "") + '</p>' +
      '<p class="meta">' + (link.promoUrl
        ? "" +
          (product.rec.model.includes("NCS PRO")
            ? link.priceNote + "（2026-12-14 核查）"
            : "链接抢购价 ¥" + link.promoPrice + "（2026-12-14 核查，" + link.priceNote + "，下单时以页面为准）") +
          (link.merchantRefPrice ? "；商家标注的 ¥" + link.merchantRefPrice + " 参考价不是售价，别按它判断贵贱" : "") +
          "，价格口径以证据卡为准。"
        : "在售链接，非广告，排序与链接无关；当前无佣金。链接价格与参考价不一致时以证据卡为准。") +
      '下单前核对型号、球速和单筒规格。微信里拼多多链接可能被拦，可复制下面搜索词去拼多多搜。</p>';
    return '<p>这款暂无核实过的拼多多直达链接（' + escape(link ? link.checked : "2026-12-14") +
      ' 查聚合渠道，在售条目可见但公开页不暴露直达链接），不挂假链接。</p>' +
      (link && link.priority && link.sourceUrl ? '<p><a href="' + escape(link.sourceUrl) +
        '" target="_blank" rel="noopener noreferrer">看在售条目来源（中羽在线）›</a>' +
        (link.specNote ? ' <span class="meta">去拼多多买时核对规格：' + escape(link.specNote) + '，球速按上面推荐（' + escape(searchTerm) + '）</span>' : "") + '</p>' : "") +
      '<p class="meta">在售链接非广告，排序与链接无关，当前无佣金。微信里拼多多链接可能被拦，复制下面搜索词去拼多多搜，认准型号和球速，别买合并链接低配款：</p>';
  }
  function renderPurchase() {
    const current = pick();
    $("quote-panel").hidden = !current;
    $("cost-panel").hidden = !current;
    $("product-field").hidden = !!current;
    if (!current) {
      $("purchase-result").innerHTML = '<div class="empty"><p class="serif">先选一款球</p><p class="muted">在上面选型号，或去挑球。选好后这里会给出球速、参考价、球费和先买几筒。</p><a href="#preferences">去挑球 ›</a></div>';
      return;
    }
    const { ball, rec } = current;
    const quote = quotes[selected];
    const state = priceStateFor(current);
    const offer = state.offer;
    const historical = state.historical;
    const { context, costs, observed, est, usedInvalid } = costData(current);
    const budget = prefsBudget();
    const tube = Decision.perTube(offer);
    const budgetText = !offer ? "价格待核实，不判定是否符合预算"
      : budget === null ? "未设每筒预算（" + (quote ? "自录实付折算 " : "参考价 ") + money(tube) + "/筒）"
      : (quote ? "自录实付折算 " : "参考价 ") + money(tube) + "/筒，" +
        (tube <= budget ? "在每筒预算内" : "超每筒预算 " + money(tube - budget));
    const speed = purchaseSpeed(ball);
    const tubes = context ? Core.tubesAdvice(ball, rec, context.use, context.sessions,
      { hours: context.hours, players: context.people, singles: context.singles }) : null;
    /* 第一次试打与预计月用量分开：没打过且有可核实的单筒条件才默认 1 筒；
       单筒条件未知（无可用参考价、或价格类型没写单筒）先确认，不默认囤 2 筒。
       月用量按球局参数独立估算，不依赖价格。 */
    const tried = !!quote || $("landing").value !== "";
    const singleVerified = !!offer && !quote && /单筒/.test((offer.ptype || "") + (offer.basis || ""));
    const monthlyText = tubes ? "约 " + range(tubes.monthly, v => String(Number(v.toFixed(1)))) + " 筒/月（按球局估算）" : "暂无（先把球局参数填对）";
    const advice = tried
      ? { firstText: quote ? "已录入实付，按月用量补货" : "已记录试球，按月用量补货", monthlyText }
      : singleVerified
        ? { firstText: "先买 1 筒试打，确认球速和打感再补货", monthlyText }
        : { firstText: "先确认支持单筒购买，再买 1 筒试打，不要先囤多筒", monthlyText };
    const warnings = [];
    if (!context) warnings.push("球局设置有填错的：时长填 0.5–6 小时、人数填 1–12 的整数、一周几场填 0–7。改对前球费和先买几筒先不算，你填的数字还留着。");
    if (usedInvalid) warnings.push("「一场打坏几只球」填错了：填 0–1000 之间的数字（可以是小数），或清空按经验估。");
    if (budgetInvalid()) warnings.push("每筒预算填错了，先按未设预算显示。回去把预算改成 0–100000 的数字，或留空表示不限。");
    if ($("hum").value.trim() !== "" && Decision.number($("hum").value, 5, 100) === null)
      warnings.push("湿度填错了：填 5–100 之间的数字，或清空不填。");
    if (quote && rec && quote.pack !== rec.pack)
      warnings.push("你填的每筒 " + quote.pack + " 只，与目录规格 " + rec.pack + " 只不一致，下单前核对。");
    const variantNum = quote?.variant.match(/(\d{2})\s*速/)?.[1];
    if (variantNum && speed.label.includes("速") && !speed.label.includes(variantNum))
      warnings.push("你填的规格是 " + quote.variant + "，与建议 " + speed.label + " 不一致，确认后再下单。");
    if (quote && Decision.daysBetween(quote.date, Decision.todayBeijing()) >= 30)
      warnings.push("你填的价格已经超过 30 天了，建议再看一眼现在的价格。");
    if (!offer && historical)
      warnings.push("公开参考价核查已超过 45 天，现为历史参考价：不参与预算、性价比和球费。下单前确认现价，或录入你的实付后按个人价格算。");
    const fields = [
      ["规格", offer ? offer.pack + " 只 / 筒" : rec ? rec.pack + " 只 / 筒（目录）" : "待核对"],
      ["订单条件", quote ? (quote.variant || "未填规格") + " · " + quote.tubes + " 筒 · 整笔 " + money(quote.total) : "请核对型号和球速"],
      ["预算", budgetText],
      ["单球成本", offer ? money(offer.total / offer.tubes / offer.pack) : "暂无"],
      ["整场球费" + (observed ? "（按实测耗球）" : "（经验估算）"), costs ? range(costs.session, moneyRound) : "暂无"],
      ["人均每小时", costs ? range(costs.hourly, moneyHour) : "暂无"],
      ["第一次试打", advice.firstText],
      ["预计月用量", advice.monthlyText]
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
      '<div><p class="dc-label">' + (isQuote(current) ? "你的实付价（每筒）" : offer ? "单筒参考价" : "价格状态") + '</p>' +
      '<p class="dc-price">' + escape(priceBig) + '</p><p class="dc-sub">' +
      escape((offer ? offer.pack : (rec?.pack ?? 12)) + " 只装") + " " + priceBadge(current) +
      (!offer && historical ? "<br>" + escape(historicalLine(current)) : "") +
      (promoPriceNote(current, offer && !quote ? tube : null)
        ? "<br>" + escape(promoPriceNote(current, offer && !quote ? tube : null)) : "") + '</p></div>' +
      '<div><p class="dc-label">预计人均每小时球费</p><p class="dc-num">' +
      (costs ? escape(range(costs.hourly, moneyHour)) : "暂无") + '</p>' +
      '<p class="dc-sub">' + (costs ? "整场约 " + escape(range(costs.session, moneyRound)) +
        (observed ? "（按实测耗球）" : "（经验估算）") : "价格待核实，不拿历史价算球费") + '</p></div>' +
      '<div><p class="dc-label">第一次试打</p><p class="dc-num">' +
      escape(tried ? "按月补货" : singleVerified ? "1 筒" : "先确认单筒") + '</p><p class="dc-sub">' +
      escape(advice.firstText) + '<br>预计月用量：' + escape(advice.monthlyText) + '</p></div></div>' +
      '<section class="dc-buy" aria-label="购买渠道"><div class="dc-buy-body">' +
      (quote ? '<p>你已录入自录实付：' + escape(priceLine(current)) + '（' +
          escape((quote.source || "未填渠道") + "，" + quote.date) +
          '）。这是你自己的价格，不是当前公开报价；再买前复核现价。</p>'
        : rec && !historical ? '<p>参考价来自 <b>' + escape(rec.chan) + '</b>，' + escape(rec.ptype) + '，' +
          escape(rec.checked) + ' 核查（可信度' + escape(rec.conf) + '）。' + escape(rec.basis) + '。</p>'
        : rec ? '<p>价格待核实。历史参考价来自 <b>' + escape(rec.chan) + '</b>，' + escape(rec.ptype) + '，' +
          escape(rec.checked) + ' 核查，已过期，只作历史参考，不能当当前报价。下单前确认现价。</p>'
        : '<p>这款暂时没有核实过的价格记录。</p>') +
      buyLinkHtml(current, searchTerm, speed.label) +
      '<p class="dc-search"><code>' + escape(searchTerm) + '</code>' +
      '<button type="button" data-copy="' + escape(searchTerm) + '">复制搜索词</button></p>' +
      '<p class="meta">下单前复核实际价格；买到后可在下方「改成我的实付价」录入，球费会按你的价格算。</p>' +
      '</div></section>' +
      warnings.map(w => '<p class="notice">' + escape(w) + '</p>').join("") +
      (rec ? '<div class="dc-why"><h4>为什么推荐它？</h4><p>' + escape(rankReason) +
        '</p><p>' + escape(rec.why) +
        '</p><p class="dc-caveat">不足：' + escape(rec.caveat) + '</p></div>' : "") +
      scoreBars(current, costs ? (costs.hourly[0] + costs.hourly[1]) / 2 : null) +
      '<details class="dc-evidence"><summary>查看推荐依据及价格来源</summary>' +
      metrics(fields) +
      (quote ? '<p class="meta">自录实付：' + escape((quote.source || "未填渠道") + " · " + quote.date) +
        (quote.url ? ' · <a href="' + escape(quote.url) + '" target="_blank" rel="noopener noreferrer">复核链接</a>' : "") + '</p>' : "") +
      (rec ? '<p class="meta">' + (historical && !quote ? "历史参考价依据（已过期，不参与决策）：" : "参考价依据：") +
        escape(rec.ptype + " · " + rec.chan + " · " + rec.checked +
        "核查 · 可信度" + rec.conf + "。" + rec.basis + "。来源：" + rec.source) + '</p>'
        : '<p class="meta">该型号暂无价格记录。</p>') +
      (Decision.heroFor(current) ? '<p class="meta">为什么算主力款：' +
        escape(Decision.heroFor(current).signal + "（" + Decision.heroFor(current).channel + "，" +
        Decision.heroFor(current).checked + "）") + '</p>' : "") +
      reviewLine(current) +
      '</details>' +
      '<div class="sharecard" aria-label="分享结果卡预览"><p class="eyebrow">分享方案预览</p>' +
      '<div class="row"><div><p class="model">' + escape(name(ball)) + " · " + escape(speed.label) + '</p>' +
      '<p class="sub">' + escape(place) + " · " +
      (offer ? (isQuote(current) ? "自录实付 " : "参考价 ") + escape(priceBig) + "/筒" : "价格待核实") +
      (costs ? "<br>人均每小时约 " + escape(range(costs.hourly, moneyHour)) : "") + '</p></div>' +
      '<div class="bignum num">' + escape(speed.label.replace(/\s*\/\s*/g, "/").replace(/\s*速$/, "") || "—") +
      "<small> 速</small></div></div></div>" +
      '<div class="dc-secondary"><a class="button" href="#picks">更换推荐</a>' +
      '<button type="button" data-share="text">分享方案</button>' +
      '<button type="button" data-share="link">复制链接</button>' + compareButton(ball.id) + '</div>' +
      '<p class="status" id="share-status" role="status"></p>' +
      '<div class="actions utility"><button type="button" data-speed="' + ball.id + '">复查球速与试球</button>' +
      '<a class="button" href="#compare">看对比</a></div></article>';
    $("purchase-result").dataset.shareText = shareText(current, speed, offer, costs, observed, advice);
    $("cost-msg").textContent = !context
      ? "有填错的：时长 0.5–6 小时、人数 1–12 整数、一周 0–7 场。改对后球费自动重算。"
      : usedInvalid ? "「一场打坏几只球」填 0–1000，或清空按经验估。" : "";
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
    if (action.closest("#menu") && action.getAttribute("href") === location.hash) $("menu").open = false;
    if (action.id === "legacy-close") { $("legacy").hidden = true; return; }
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
      const done = () => { if (status) status.textContent = "已复制搜索词，去电商 App 粘贴搜索。"; showToast("已复制搜索词"); };
      if (navigator.clipboard?.writeText) navigator.clipboard.writeText(data.copy).then(done, () => {
        if (status) status.textContent = data.copy;
      });
      else if (status) status.textContent = data.copy;
    } else if (data.share !== undefined) {
      const status = $("share-status");
      const fields = Object.fromEntries(fieldIds.map(id => [id, $(id).value]));
      const text = data.share === "link"
        ? location.origin + location.pathname + "#purchase?s=" +
          Decision.encodeState({ v: 32, selected, fields,
            quote: quotes[selected] ? { ...quotes[selected], url: "" } : undefined,
            trial: { tested: $("tested").value, landing: $("landing").value } })
        : $("purchase-result").dataset.shareText || "";
      const done = () => { if (status) status.textContent = "已复制，可粘贴到微信群。"; showToast("已复制，可粘贴到微信群"); };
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
        showToast("对比已满三款，先移出一款");
        action.textContent = "已满三款";
        setTimeout(syncComparisonButtons, 1600);
        return;
      }
      $("compare-status").textContent = "已选 " + comparisons.length + " 款对比。";
      showToast(index >= 0 ? "已移出对比，还剩 " + comparisons.length + " 款"
        : "已加入对比，共 " + comparisons.length + " 款");
      renderCompare();
      renderHome();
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

  function updateSpeed(clear = false) {
    if (clear) clearTrial();
    else {
      const system = $("system").value;
      const scale = systems[system];
      const previous = $("tested").value;
      $("tested").innerHTML = scale.scale.map(n => '<option value="' + n + '">' + escape(scale.label(n)) + '</option>').join("");
      $("tested").value = scale.scale.map(String).includes(previous) ? previous
        : String(speedFor(system, byId.get($("speed-model").value)?.ball)?.options[0] ?? scale.min);
    }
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
    updateSpeed(true);
  });
  $("system").addEventListener("change", () => {
    $("speed-model").value = "";
    updateSpeed(true);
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
      $("city-search").value = "";
      renderCityQuick();
      $("city-note").textContent = "已按自填海拔计算。想换城市就在上面搜索。";
    }
    updateSpeed();
  });
  for (const id of ["mode", "pref", "hum"]) $(id).addEventListener("input", updateSpeed);
  for (const id of ["tested", "landing"]) $(id).addEventListener("change", () => {
    renderSpeed();
    renderPurchase();
    persist();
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
  const savedTrial = legacy?.v === 32 ? legacy.trial : saved.trial;
  if (savedTrial && typeof savedTrial === "object") {
    if ([...$("tested").options].some(o => o.value === String(savedTrial.tested)))
      $("tested").value = String(savedTrial.tested);
    if (["", "short", "ok", "long"].includes(savedTrial.landing))
      $("landing").value = savedTrial.landing;
  }
  loadQuoteForm();
  renderReviews();
  renderHome();
  renderSpeed();
  refresh();
  syncChoices();
  syncBudgetUI();
  showRoute(false);
})();
