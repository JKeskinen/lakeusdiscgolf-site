/* Kierroslaskuri (/kierroslaskuri/): Ahonkylän kävijälaskurin luvut Google-taulukosta.
 * Laskuri näkee jokaisen kävijän kahdesti, joten kävijät = ohitukset / 2. */
(function () {
  const L = window.LDG;
  if (!L) return;

  const SHEET = "19upqZz0FnusOHy6hUPuwzENEN0Ii0l8ydlGW5k-FNEI";
  const GID = "87451547"; // COLLECTORHUB-DATA
  const DAY_SHORT = ["su", "ma", "ti", "ke", "to", "pe", "la"];
  const DAY_LONG = ["sunnuntai", "maanantai", "tiistai", "keskiviikko", "torstai", "perjantai", "lauantai"];
  const MONTHS = ["Tammikuu", "Helmikuu", "Maaliskuu", "Huhtikuu", "Toukokuu", "Kesäkuu", "Heinäkuu", "Elokuu", "Syyskuu", "Lokakuu", "Marraskuu", "Joulukuu"];
  const byId = (id) => document.getElementById(id);

  let days = []; // {d: Date, h: [24 lukua], v: summa}
  let first, last, year;
  let range = "kausi";
  let anchor, ownStart, ownEnd;

  // Taulukon julkinen luku. Sarakkeet: B = päivä, I..AF = tunnit 00..23.
  // Google sallii tämän vain skriptinä (JSONP), ei fetch-kutsuna.
  function loadSheet() {
    return new Promise((resolve, reject) => {
      const cb = `ldgVisitors${Date.now()}`;
      const s = document.createElement("script");
      const timer = setTimeout(() => done(new Error("aikakatkaisu")), 15000);
      function done(err, value) {
        clearTimeout(timer);
        window[cb] = () => {}; // myöhässä tuleva vastaus ei saa kaataa sivua
        s.remove();
        if (err) reject(err);
        else resolve(value);
      }
      window[cb] = (resp) => {
        try {
          if (resp.status !== "ok") throw new Error("taulukon luku epäonnistui");
          done(
            null,
            resp.table.rows.map((r) => {
              const [y, m, d] = r.c[0].v.match(/\d+/g).map(Number);
              const h = r.c.slice(1).map((c) => (c && c.v ? Number(c.v) / 2 : 0));
              return { d: new Date(y, m, d), h, v: h.reduce((a, b) => a + b, 0) };
            })
          );
        } catch (e) {
          done(e);
        }
      };
      const query = "select B,I,J,K,L,M,N,O,P,Q,R,S,T,U,V,W,X,Y,Z,AA,AB,AC,AD,AE,AF where B is not null order by B";
      s.src = `https://docs.google.com/spreadsheets/d/${SHEET}/gviz/tq?gid=${GID}&tq=${encodeURIComponent(query)}&tqx=responseHandler:${cb}`;
      s.onerror = () => done(new Error("ei yhteyttä"));
      document.head.appendChild(s);
    });
  }

  const num = (n) => Math.round(n).toLocaleString("fi-FI");
  const dm = (d) => `${d.getDate()}.${d.getMonth() + 1}.`;
  const dmy = (d) => `${dm(d)}${d.getFullYear()}`;
  const add = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const monday = (d) => add(d, -((d.getDay() + 6) % 7));
  const sum = (list) => list.reduce((a, p) => a + p.v, 0);
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const fromIso = (s) => {
    const [y, m, d] = s.split("-").map(Number);
    return new Date(y, m - 1, d);
  };
  function weekNo(d) {
    const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7));
    return Math.ceil(((t - Date.UTC(t.getUTCFullYear(), 0, 1)) / 86400000 + 1) / 7);
  }

  // Jakson päivät. Päivä, jota laskurin tiedoissa ei ole, merkitään puuttuvaksi.
  function daysBetween(a, b) {
    const map = new Map(days.map((p) => [p.d.getTime(), p]));
    const out = [];
    for (let d = a; d <= b; d = add(d, 1)) {
      out.push(map.get(d.getTime()) || { d, h: new Array(24).fill(0), v: 0, missing: true });
    }
    return out;
  }

  function groupSum(list, key) {
    const m = new Map();
    list.forEach((p) => m.set(key(p.d), (m.get(key(p.d)) || 0) + p.v));
    return [...m];
  }

  function kpi(value, label, sub, gold) {
    const card = L.el("div", gold ? "kpi-card record" : "kpi-card");
    card.append(L.el("div", "kpi-num", value), L.el("div", "kpi-label", label));
    if (sub) card.appendChild(L.el("div", "kpi-sub", sub));
    return card;
  }

  function svg(tag, attrs, text) {
    const n = document.createElementNS("http://www.w3.org/2000/svg", tag);
    Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v));
    if (text !== undefined) n.textContent = text;
    return n;
  }

  // bars: [{name, value, tip, gold}]
  function drawBars(target, bars, label, maxValues) {
    const W = Math.max(240, target.clientWidth || 600);
    const H = 260, left = 40, right = 4, top = 24, bottom = 28;
    const max = Math.max(1, ...bars.map((b) => b.value));
    const step = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000].find((s) => max / s <= 4) || 10000;
    const yMax = Math.ceil(max / step) * step;
    const slot = (W - left - right) / bars.length;
    const gap = Math.min(slot * 0.25, 10);
    const y = (v) => top + (H - top - bottom) * (1 - v / yMax);
    const root = svg("svg", { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: "img", "aria-label": label, class: "bar-svg" });
    for (let v = 0; v <= yMax; v += step) {
      root.appendChild(svg("line", { x1: left, x2: W - right, y1: y(v), y2: y(v), class: "grid" }));
      root.appendChild(svg("text", { x: left - 8, y: y(v) + 4, "text-anchor": "end" }, num(v)));
    }
    const every = Math.ceil(Math.max(...bars.map((b) => b.name.length)) * 7.5 / slot);
    const tip = L.el("div", "chart-tip", "Osoita tai napauta pylvästä, niin näet tarkan luvun.");
    const allFit = bars.length <= maxValues && Math.max(...bars.map((b) => num(b.value).length)) * 7 <= slot;
    bars.forEach((b, i) => {
      const x = left + i * slot;
      const h = Math.max(b.value > 0 ? 2 : 0, H - bottom - y(b.value));
      const bar = svg("rect", { x: x + gap / 2, y: H - bottom - h, width: slot - gap, height: h, rx: Math.min(4, slot / 4), class: b.gold ? "bar gold" : "bar" });
      root.appendChild(bar);
      if (b.value > 0 && (allFit || b.gold)) {
        const cx = Math.min(W - right - 16, Math.max(left + 14, x + slot / 2));
        root.appendChild(svg("text", { x: cx, y: H - bottom - h - 6, "text-anchor": "middle", class: "val" }, num(b.value)));
      }
      if (i % every === 0) root.appendChild(svg("text", { x: x + slot / 2, y: H - 8, "text-anchor": "middle" }, b.name));
      const hit = svg("rect", { x, y: top, width: slot, height: H - top - bottom, class: "hit" });
      const show = () => (tip.textContent = `${b.tip}: ${num(b.value)} kävijää`);
      hit.addEventListener("pointerenter", show);
      hit.addEventListener("click", show);
      root.appendChild(hit);
    });
    target.replaceChildren(root, tip);
  }

  function currentRange() {
    if (range === "viikko") {
      const a = monday(anchor);
      return [a, add(a, 6), `Viikko ${weekNo(a)}, ${dm(a)}–${dmy(add(a, 6))}`];
    }
    if (range === "kuukausi") {
      const a = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
      return [a, new Date(a.getFullYear(), a.getMonth() + 1, 0), `${MONTHS[a.getMonth()]} ${a.getFullYear()}`];
    }
    if (range === "oma") return [ownStart, ownEnd, `${dmy(ownStart)}–${dmy(ownEnd)}`];
    return [days.find((p) => p.d.getFullYear() === year).d, last, `Kausi ${year}`];
  }

  function previousRange(a, b) {
    if (range === "viikko") return [add(a, -7), add(b, -7), "Edellinen viikko"];
    if (range === "kuukausi") return [new Date(a.getFullYear(), a.getMonth() - 1, 1), add(a, -1), "Edellinen kuukausi"];
    return null;
  }

  const bestOf = (list) => list.reduce((a, b) => (b.v > a.v ? b : a));

  function render() {
    document.querySelectorAll("#rangeButtons button").forEach((b) => {
      const on = b.dataset.range === range;
      b.classList.toggle("active", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    byId("rangeStep").hidden = range !== "viikko" && range !== "kuukausi";
    byId("rangeOwn").hidden = range !== "oma";

    const [a, b, name] = currentRange();
    byId("rangeName").textContent = name;
    byId("prevRange").disabled = a <= first;
    byId("nextRange").disabled = b >= last;

    const list = daysBetween(a, b);
    const known = list.filter((p) => !p.missing);
    const total = sum(list);
    const prev = previousRange(a, b);
    const hours = new Array(24).fill(0);
    known.forEach((p) => p.h.forEach((v, i) => (hours[i] += v / known.length)));
    const topHour = hours.indexOf(Math.max(...hours));
    const best = known.length && total > 0 ? bestOf(known) : null;

    byId("rangeKpis").replaceChildren(
      kpi(num(total), "Kävijät", prev && prev[1] >= first ? `${prev[2]}: ${num(sum(daysBetween(prev[0], prev[1])))}` : "", true),
      kpi(known.length ? num(total / known.length) : "–", "Keskimäärin päivässä", `${known.length} päivää laskurin tiedoissa`),
      kpi(best ? num(best.v) : "–", "Vilkkain päivä", best ? `${DAY_LONG[best.d.getDay()]} ${dm(best.d)}` : ""),
      kpi(best ? `klo ${topHour}–${topHour + 1}` : "–", "Vilkkain tunti", best ? `keskimäärin ${num(hours[topHour])} kävijää` : "")
    );

    let bars;
    if (list.length > 45) {
      byId("mainChartTitle").textContent = "Kävijät viikoittain";
      bars = groupSum(list, (d) => monday(d).getTime()).map(([t, v]) => {
        const d = new Date(t);
        return { name: String(weekNo(d)), value: v, tip: `Viikko ${weekNo(d)} (${dm(d)}–${dm(add(d, 6))})` };
      });
    } else {
      byId("mainChartTitle").textContent = "Kävijät päivittäin";
      bars = list.map((p) => ({
        name: list.length <= 7 ? DAY_SHORT[p.d.getDay()] : String(p.d.getDate()),
        value: p.v,
        tip: `${DAY_SHORT[p.d.getDay()]} ${dmy(p.d)}`,
      }));
    }
    const highlight = (bs) => {
      const m = Math.max(...bs.map((x) => x.value));
      bs.forEach((x) => (x.gold = m > 0 && x.value === m));
      return bs;
    };
    drawBars(byId("mainChart"), highlight(bars), `${byId("mainChartTitle").textContent}, ${name}`, 31);
    drawBars(
      byId("hourChart"),
      highlight(hours.slice(6).map((v, i) => ({ name: String(i + 6), value: v, tip: `klo ${i + 6}–${i + 7}` }))),
      `Kävijät kellonajan mukaan, ${name}`,
      0
    );
    drawBars(
      byId("weekdayChart"),
      highlight(
        [1, 2, 3, 4, 5, 6, 0].map((n) => {
          const ps = known.filter((p) => p.d.getDay() === n);
          return { name: DAY_SHORT[n], value: ps.length ? sum(ps) / ps.length : 0, tip: DAY_LONG[n] };
        })
      ),
      `Kävijät viikonpäivittäin, ${name}`,
      7
    );
  }

  function renderRecords() {
    const max = (pairs) => pairs.reduce((x, y) => (y[1] > x[1] ? y : x));
    const day = bestOf(days);
    const [week, weekSum] = max(groupSum(days, (d) => monday(d).getTime()));
    const [month, monthSum] = max(groupSum(days, (d) => new Date(d.getFullYear(), d.getMonth(), 1).getTime()));
    const season = days.filter((p) => p.d.getFullYear() === year);
    const w = new Date(week);
    const m = new Date(month);
    byId("recordKpis").replaceChildren(
      kpi(num(day.v), "Ennätyspäivä", `${DAY_SHORT[day.d.getDay()]} ${dmy(day.d)}`, true),
      kpi(num(weekSum), "Ennätysviikko", `vko ${weekNo(w)}/${add(w, 3).getFullYear()}`, true),
      kpi(num(monthSum), "Ennätyskuukausi", `${MONTHS[m.getMonth()].toLowerCase()} ${m.getFullYear()}`, true),
      kpi(num(sum(season)), `Kausi ${year}`, `${dm(season[0].d)}–${dmy(last)}`)
    );
    byId("visitorSource").textContent = `Lähde: Ahonkylän radan kävijälaskuri, ${dmy(first)}–${dmy(last)}.`;
  }

  function move(n) {
    anchor = range === "viikko" ? add(anchor, 7 * n) : new Date(anchor.getFullYear(), anchor.getMonth() + n, 15);
    if (anchor < first) anchor = first;
    if (anchor > last) anchor = last;
    render();
  }

  async function init() {
    try {
      days = await loadSheet();
    } catch (_) {
      days = [];
    }
    if (!days.length) {
      byId("visitorStatus").textContent = "Kävijätietoja ei saatu haettua. Yritä hetken päästä uudelleen.";
      return;
    }
    first = days[0].d;
    last = days[days.length - 1].d;
    year = last.getFullYear();
    anchor = last;
    ownStart = first;
    ownEnd = last;
    byId("visitorStatus").hidden = true;
    byId("visitorView").hidden = false;

    document.querySelectorAll("#rangeButtons button").forEach((b) =>
      b.addEventListener("click", () => {
        range = b.dataset.range;
        render();
      })
    );
    byId("prevRange").addEventListener("click", () => move(-1));
    byId("nextRange").addEventListener("click", () => move(1));
    const start = byId("rangeStart");
    const end = byId("rangeEnd");
    [start, end].forEach((f) => {
      f.min = iso(first);
      f.max = iso(last);
      f.addEventListener("change", () => {
        if (!start.value || !end.value) return;
        const clamp = (d) => (d < first ? first : d > last ? last : d);
        [ownStart, ownEnd] = [clamp(fromIso(start.value)), clamp(fromIso(end.value))].sort((x, y) => x - y);
        render();
      });
    });
    start.value = iso(first);
    end.value = iso(last);
    let timer;
    let width = window.innerWidth;
    window.addEventListener("resize", () => {
      if (window.innerWidth === width) return; // puhelimen osoiterivi muuttaa vain korkeutta
      width = window.innerWidth;
      clearTimeout(timer);
      timer = setTimeout(render, 150);
    });
    renderRecords();
    render();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
