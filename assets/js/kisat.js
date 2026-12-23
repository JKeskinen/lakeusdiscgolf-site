/* Kisakalenteri (/kisat/): Ahonkylän viikkokisat, PDGA-kisat ja muut kisat. Tiedot: LakeusSiteData, välilehti Kisat. */
(function () {
  const L = window.LDG;
  if (!L) return;

  const GROUPS = [
    { key: "viikkarit", name: "Viikkokisat", on: true },
    { key: "pdga", name: "PDGA-kisat", on: true },
    { key: "muut", name: "Muut kisat", on: true },
  ];
  // Botin päivittämä julkinen Google-kalenteri kotiradan kisoista (bottirepo: asetukset.env, GOOGLE_CALENDARS)
  const HOME_CALENDAR = "c_1124750c4323547a81096fd4173861d50010e3fb24b3a38e3333b42c54fa5963@group.calendar.google.com";
  const MONTHS = ["tammikuu", "helmikuu", "maaliskuu", "huhtikuu", "toukokuu", "kesäkuu", "heinäkuu", "elokuu", "syyskuu", "lokakuu", "marraskuu", "joulukuu"];
  const DAY_NAMES = ["maanantai", "tiistai", "keskiviikko", "torstai", "perjantai", "lauantai", "sunnuntai"];
  const DAY_MS = 86400000;
  const $ = (id) => document.getElementById(id);

  let comps = [];
  let undated = [];
  let months = []; // "2027-05"
  let month = "";
  let selectedDay = "";

  // --- Päivät: "2027-05-04" <-> päivän järjestysnumero (UTC, ei kesäaikaongelmia) ---
  const dayNo = (iso) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) / DAY_MS;
  const isoOf = (no) => new Date(no * DAY_MS).toISOString().slice(0, 10);
  const weekday = (no) => (new Date(no * DAY_MS).getUTCDay() + 6) % 7; // 0 = ma
  const monthStart = (m) => dayNo(`${m}-01`);
  const monthEnd = (m) => dayNo(`${addMonth(m, 1)}-01`) - 1;
  const shortDay = (iso) => `${+iso.slice(8, 10)}.${+iso.slice(5, 7)}.`;
  const todayIso = () => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Helsinki" }).format(new Date());
  const groupOf = (key) => GROUPS.find((g) => g.key === key);
  const monthName = (m) => MONTHS[+m.slice(5, 7) - 1];

  function addMonth(m, n) {
    const d = new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7) - 1 + n, 1));
    return d.toISOString().slice(0, 7);
  }

  function weekNo(monday) {
    const thursday = new Date((monday + 3) * DAY_MS);
    return 1 + Math.floor((thursday - Date.UTC(thursday.getUTCFullYear(), 0, 1)) / DAY_MS / 7);
  }

  function isoDate(raw) {
    const text = String(raw || "").trim();
    let m = text.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) return m[0];
    m = text.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/); // käsin lisätty rivi
    return m ? `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}` : "";
  }

  // Ahonkylän kisan ryhmä. Muiden ratojen kisat eivät kuulu tähän kalenteriin ("").
  function homeGroup(k) {
    const category = String(k.kategoria || "").trim().toLowerCase();
    if (category === "koti_viikkarit") return "viikkarit";
    if (category === "koti_pdga") return "pdga";
    if (category !== "koti" && !/ahonkyl/i.test(k.rata || "")) return "";
    return /viikkar|viikkokis|parikis/i.test(k.nimi || "") ? "viikkarit" : "muut";
  }

  function readComps(rows) {
    comps = [];
    undated = [];
    rows.forEach((k) => {
      const group = homeGroup(k);
      if (!group) return;
      const start = isoDate(k.pvm);
      if (!start) {
        undated.push(k);
        return;
      }
      const end = isoDate(k.loppu_pvm);
      comps.push({ row: k, group, start: dayNo(start), end: Math.max(dayNo(start), end ? dayNo(end) : 0), startIso: start });
    });
    // "Toukokuussa" ennen "Elokuussa", täysin avoimet viimeisenä
    const openOrder = (k) => (MONTHS.findIndex((m) => String(k.pvm || "").trim().toLowerCase().startsWith(m)) + 13) % 13;
    undated.sort((a, b) => openOrder(a) - openOrder(b));
    comps.sort((a, b) => a.start - b.start || b.end - a.end || String(a.row.kello).localeCompare(String(b.row.kello)));
    months = [];
    const now = todayIso().slice(0, 7);
    const first = comps.length ? [now, isoOf(comps[0].start).slice(0, 7)].sort()[0] : now;
    const limit = monthEnd(addMonth(first, 23)); // enintään kaksi vuotta, jotta väärin kirjoitettu vuosi ei venytä kalenteria
    comps = comps.filter((c) => c.end <= limit);
    // Kalenteri ulottuu kauden loppuun (lokakuu), vaikka kisoja ei vielä olisi
    const season = `${+now.slice(0, 4) + (+now.slice(5) > 10 ? 1 : 0)}-10`;
    const last = [season, ...comps.map((c) => isoOf(c.end).slice(0, 7))].sort().pop();
    for (let m = first; m <= last; m = addMonth(m, 1)) months.push(m);
  }

  const openComps = () => undated.filter((k) => groupOf(homeGroup(k)).on);
  const shown = () => comps.filter((c) => groupOf(c.group).on);
  const onDay = (list, no) => list.filter((c) => c.start <= no && no <= c.end);

  // --- Osat ---
  function dateText(c) {
    return L.formatDateRangeFi(isoOf(c.start), c.end > c.start ? isoOf(c.end) : "");
  }

  // Kapeaan ruutuun: "Ahonkylän viikkarit #5" -> "Viikkarit #5"
  function barName(name) {
    const short = String(name || "Kilpailu").replace(/^ahonkylän?\s+(?=viikkar|viikkokis|parikis)/i, "");
    return short[0].toUpperCase() + short.slice(1);
  }

  function compLine(c) {
    const line = L.el("div", `cal-line g-${c.group}`);
    const safe = L.isPlannedComp(c.row) ? "" : L.safeHttpsUrl(c.row.metrix_url);
    const name = L.el(safe ? "a" : "strong", "cal-line-name", c.row.nimi || "Kilpailu");
    if (safe) {
      name.href = safe;
      name.target = "_blank";
      name.rel = "noopener noreferrer";
    }
    line.appendChild(name);
    const time = c.end === c.start && c.row.kello ? ` klo ${c.row.kello}` : "";
    line.appendChild(L.el("span", "cal-line-meta", dateText(c) + time));
    return line;
  }

  function renderGroups() {
    const box = $("calGroups");
    L.clearNode(box);
    GROUPS.forEach((g) => {
      const count = comps.filter((c) => c.group === g.key).length;
      const btn = L.el("button", `cal-group g-${g.key}`);
      btn.type = "button";
      btn.setAttribute("aria-pressed", String(g.on));
      btn.appendChild(L.el("span", "cal-swatch"));
      btn.appendChild(L.el("span", "", g.name));
      btn.appendChild(L.el("span", "cal-count", count));
      btn.addEventListener("click", () => {
        g.on = !g.on;
        btn.setAttribute("aria-pressed", String(g.on));
        render();
      });
      box.appendChild(btn);
    });
  }

  function renderSeason(list) {
    const first = monthStart(months[0]);
    const days = monthEnd(months[months.length - 1]) - first + 1;
    const pct = (n) => `${(n / days) * 100}%`;
    const head = $("calMonths");
    const focused = head.contains(document.activeElement);
    L.clearNode(head);
    months.forEach((m) => {
      const name = monthName(m).slice(0, -3);
      const btn = L.el("button", "", name[0]);
      if (months.length <= 12) btn.appendChild(L.el("span", months.length > 6 ? "cal-rest" : "", name.slice(1)));
      btn.type = "button";
      btn.style.width = pct(monthEnd(m) - monthStart(m) + 1);
      btn.setAttribute("aria-label", `${monthName(m)} ${m.slice(0, 4)}`);
      btn.setAttribute("aria-pressed", String(m === month));
      btn.addEventListener("click", () => goTo(m));
      head.appendChild(btn);
      if (focused && m === month) btn.focus({ preventScroll: true });
    });

    const lanes = $("calLanes");
    L.clearNode(lanes);
    const now = L.el("div", "cal-now");
    now.style.left = pct(monthStart(month) - first);
    now.style.width = pct(monthEnd(month) - monthStart(month) + 1);
    lanes.appendChild(now);
    GROUPS.filter((g) => g.on).forEach((g) => {
      const lane = L.el("div", `cal-lane g-${g.key}`);
      list.filter((c) => c.group === g.key).forEach((c) => {
        const mark = L.el("i");
        mark.style.left = pct(c.start - first);
        mark.style.width = pct(c.end - c.start + 1);
        lane.appendChild(mark);
      });
      lanes.appendChild(lane);
    });
  }

  function renderGrid(list) {
    const grid = $("calGrid");
    const focusDay = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.day : "";
    L.clearNode(grid);
    const a = monthStart(month);
    const b = monthEnd(month);
    const maxLanes = 4;
    for (let mon = a - weekday(a); mon <= b; mon += 7) {
      const week = L.el("div", "cal-week");
      week.appendChild(L.el("span", "cal-weekno", weekNo(mon)));
      const more = Array(7).fill(0);
      for (let d = 0; d < 7; d++) {
        const no = mon + d;
        const iso = isoOf(no);
        const out = no < a || no > b;
        const today = onDay(list, no);
        const cell = L.el("button", `cal-day${out ? " out" : ""}`);
        cell.type = "button";
        cell.dataset.day = iso;
        cell.style.gridColumn = d + 2;
        cell.setAttribute("aria-pressed", String(iso === selectedDay));
        cell.setAttribute("aria-label", `${DAY_NAMES[d]} ${shortDay(iso)}, kisoja ${today.length}`);
        cell.appendChild(L.el("span", "cal-num", +iso.slice(8, 10)));
        cell.addEventListener("click", () => {
          selectedDay = selectedDay === iso ? "" : iso;
          render();
        });
        week.appendChild(cell);
      }
      // Palkit päällekkäin riveille: pisin ensin, ensimmäinen vapaa rivi
      const lanes = [];
      list
        .filter((c) => c.start <= mon + 6 && c.end >= mon)
        .sort((x, y) => (y.end - y.start) - (x.end - x.start) || GROUPS.indexOf(groupOf(x.group)) - GROUPS.indexOf(groupOf(y.group)))
        .forEach((c) => {
          const from = Math.max(0, c.start - mon);
          const to = Math.min(6, c.end - mon);
          let lane = lanes.findIndex((used) => !used.some((u) => u.from <= to && from <= u.to));
          if (lane < 0) lane = lanes.push([]) - 1;
          lanes[lane].push({ from, to });
          if (lane >= maxLanes) {
            for (let d = from; d <= to; d++) more[d]++;
            return;
          }
          const bar = L.el("span", `cal-bar g-${c.group}`, barName(c.row.nimi));
          if (c.start < mon) bar.classList.add("from-prev");
          if (c.end > mon + 6) bar.classList.add("to-next");
          bar.style.gridColumn = `${from + 2} / ${to + 3}`;
          bar.style.gridRow = lane + 2;
          bar.setAttribute("aria-hidden", "true");
          week.appendChild(bar);
        });
      week.style.setProperty("--rows", Math.min(maxLanes, Math.max(2, lanes.length)));
      more.forEach((n, d) => {
        if (!n) return;
        const tag = L.el("span", "cal-more", `+${n}`);
        tag.style.gridColumn = d + 2;
        week.appendChild(tag);
      });
      grid.appendChild(week);
    }
    if (focusDay) {
      const again = grid.querySelector(`[data-day="${focusDay}"]`);
      if (again) again.focus({ preventScroll: true });
    }
  }

  function renderSide(list) {
    const side = $("calSide");
    L.clearNode(side);
    if (selectedDay) {
      const no = dayNo(selectedDay);
      const today = onDay(list, no);
      const name = DAY_NAMES[weekday(no)];
      side.appendChild(L.el("h2", "", `${name[0].toUpperCase()}${name.slice(1)} ${shortDay(selectedDay)}`));
      if (!today.length) side.appendChild(L.el("p", "cal-note", GROUPS.every((g) => g.on) ? "Ei kisoja." : "Ei valittujen ryhmien kisoja."));
      today.forEach((c) => side.appendChild(compLine(c)));
      const back = L.el("button", "btn-soft cal-back", "Näytä seuraavat kisat");
      back.type = "button";
      back.addEventListener("click", () => {
        const day = selectedDay;
        selectedDay = "";
        render();
        const cell = $("calGrid").querySelector(`[data-day="${day}"]`);
        if (cell) cell.focus({ preventScroll: true });
      });
      side.appendChild(back);
      return;
    }
    side.appendChild(L.el("h2", "", "Seuraavat kisat"));
    const next = list.filter((c) => c.end >= dayNo(todayIso())).slice(0, 5);
    if (!next.length) side.appendChild(L.el("p", "cal-note", "Ei vielä kisoja, joiden päivä on tiedossa."));
    next.forEach((c) => side.appendChild(compLine(c)));
    const open = next.length ? [] : openComps();
    if (open.length) side.appendChild(L.el("h3", "cal-side-sub", "Suunnitteilla"));
    open.forEach((k) => {
      const line = L.el("div", `cal-line g-${homeGroup(k)}`);
      line.appendChild(L.el("strong", "cal-line-name", k.nimi || "Kilpailu"));
      line.appendChild(L.el("span", "cal-line-meta", String(k.pvm || "Ajankohta avoin")));
      side.appendChild(line);
    });
  }

  // --- Lisää kalenteriin ---
  function calendarTimes(c) {
    const compact = (iso) => iso.replace(/-/g, "");
    const m = String(c.row.kello || "").match(/^(\d{1,2})[:.](\d{2})/);
    if (c.end > c.start || !m) return { from: compact(isoOf(c.start)), to: compact(isoOf(c.end + 1)), allDay: true };
    const mins = +m[1] * 60 + +m[2] + 180; // kesto 3 h, sama oletus kuin botin kalentereissa
    const two = (n) => String(n).padStart(2, "0");
    return {
      from: `${compact(isoOf(c.start))}T${two(m[1])}${m[2]}00`,
      to: `${compact(isoOf(c.start + Math.floor(mins / 1440)))}T${two(Math.floor(mins / 60) % 24)}${two(mins % 60)}00`,
      allDay: false,
    };
  }

  function googleUrl(c) {
    const t = calendarTimes(c);
    const q = new URLSearchParams({ action: "TEMPLATE", text: c.row.nimi || "Kilpailu", dates: `${t.from}/${t.to}`, ctz: "Europe/Helsinki", location: c.row.rata || "", details: L.safeHttpsUrl(c.row.metrix_url) });
    return `https://calendar.google.com/calendar/render?${q}`;
  }

  function icsText(c) {
    const t = calendarTimes(c);
    const esc = (s) => String(s || "").replace(/\\/g, "\\\\").replace(/[,;]/g, "\\$&").replace(/\r?\n/g, "\\n");
    const kind = t.allDay ? ";VALUE=DATE" : ";TZID=Europe/Helsinki";
    const zone = ["BEGIN:VTIMEZONE", "TZID:Europe/Helsinki",
      "BEGIN:STANDARD", "DTSTART:19701025T040000", "RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU", "TZOFFSETFROM:+0300", "TZOFFSETTO:+0200", "END:STANDARD",
      "BEGIN:DAYLIGHT", "DTSTART:19700329T030000", "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU", "TZOFFSETFROM:+0200", "TZOFFSETTO:+0300", "END:DAYLIGHT", "END:VTIMEZONE"];
    const url = L.safeHttpsUrl(c.row.metrix_url);
    return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Lakeus Disc Golf//Kisakalenteri//FI", ...(t.allDay ? [] : zone),
      "BEGIN:VEVENT", `UID:${String(c.row.metrix_id || "").replace(/[^\w-]/g, "") || c.startIso}@lakeusdiscgolf.com`,
      `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, "")}`, `DTSTART${kind}:${t.from}`, `DTEND${kind}:${t.to}`,
      `SUMMARY:${esc(c.row.nimi)}`, `LOCATION:${esc(c.row.rata)}`, ...(url ? [`URL:${url}`] : []), "END:VEVENT", "END:VCALENDAR", ""].join("\r\n");
  }

  function downloadIcs(c) {
    const link = L.el("a");
    link.href = URL.createObjectURL(new Blob([icsText(c)], { type: "text/calendar;charset=utf-8" }));
    link.download = "kisa.ics";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
  }

  function addMenu(c) {
    const menu = L.el("details", "cal-add");
    menu.appendChild(L.el("summary", "btn-soft", "Lisää kalenteriin"));
    const box = L.el("div", "cal-add-menu");
    const g = L.el("a", "", "Google-kalenteri");
    g.href = googleUrl(c);
    g.target = "_blank";
    g.rel = "noopener noreferrer";
    const ics = L.el("button", "", "Puhelimen tai koneen kalenteri");
    ics.type = "button";
    ics.addEventListener("click", () => downloadIcs(c));
    box.append(g, ics);
    menu.appendChild(box);
    return menu;
  }

  // --- Listat ---
  function compRow(k, c) {
    const row = L.el("div", "comp-row");
    const left = L.el("div");
    left.appendChild(L.el("div", "comp-date", c ? dateText(c) : String(k.pvm || "Ajankohta avoin")));
    if (k.kello) left.appendChild(L.el("div", "comp-time", `klo ${k.kello}`));
    row.appendChild(left);

    const mid = L.el("div");
    mid.appendChild(L.el("div", "comp-title", k.nimi || "Kilpailu"));
    const meta = L.el("div", "comp-meta");
    const key = homeGroup(k);
    const tag = L.el("span", `cal-tag g-${key}`);
    tag.append(L.el("span", "cal-swatch"), groupOf(key).name);
    meta.appendChild(tag);
    if (k.rata) meta.appendChild(L.el("span", "", String(k.rata)));
    const planned = L.isPlannedComp(k);
    if (!planned && k.ilmoittautuneet !== "" && k.ilmoittautuneet !== undefined && k.ilmoittautuneet !== null) {
      meta.appendChild(L.el("span", "", `Ilmoittautuneita: ${k.ilmoittautuneet}${k.maksimi ? ` / ${k.maksimi}` : ""}`));
    }
    mid.appendChild(meta);
    row.appendChild(mid);

    const right = L.el("div", "comp-right cal-actions");
    const safe = L.safeHttpsUrl(k.metrix_url);
    if (!c) right.appendChild(L.el("span", "pill pill-sun", "Suunnitteilla"));
    else {
      right.appendChild(addMenu(c));
      if (safe) {
        const a = L.el("a", "btn-soft", planned ? "Lisätiedot ↗" : "Metrix ↗");
        a.href = safe;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        right.appendChild(a);
      }
    }
    row.appendChild(right);
    return row;
  }

  function renderLists(list) {
    const a = monthStart(month);
    const b = monthEnd(month);
    const inMonth = list.filter((c) => c.start <= b && c.end >= a);
    $("calListTitle").textContent = `${monthName(month)[0].toUpperCase()}${monthName(month).slice(1)}n kisat`;
    const box = $("calList");
    L.clearNode(box);
    if (!inMonth.length) box.appendChild(L.el("p", "empty-note", GROUPS.every((g) => g.on) ? "Ei kisoja tässä kuussa." : "Ei valittujen ryhmien kisoja tässä kuussa."));
    inMonth.forEach((c) => box.appendChild(compRow(c.row, c)));
  }

  function renderOpen() {
    const open = openComps();
    $("calOpenWrap").hidden = !open.length;
    L.clearNode($("calOpen"));
    open.forEach((k) => $("calOpen").appendChild(compRow(k, null)));
  }

  function goTo(m, day) {
    month = m;
    selectedDay = day || "";
    render();
  }

  function render() {
    const list = shown();
    const i = months.indexOf(month);
    const active = document.activeElement;
    $("calPrev").disabled = i <= 0;
    $("calNext").disabled = i >= months.length - 1;
    $("calTitle").textContent = `${monthName(month)[0].toUpperCase()}${monthName(month).slice(1)} ${month.slice(0, 4)}`;
    renderSeason(list);
    // Reunakuukaudessa nuoli lukittuu: kohdistus siirtyy kuukauden painikkeeseen
    if (active && active.disabled) $("calMonths").querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
    renderGrid(list);
    renderSide(list);
    renderLists(list);
    renderOpen();
  }

  function show(rows) {
    readComps(rows);
    renderGroups();
    $("calSubscribe").href = `https://calendar.google.com/calendar/embed?src=${encodeURIComponent(HOME_CALENDAR)}&ctz=Europe%2FHelsinki`;
    $("calStatus").hidden = true;
    $("calView").hidden = false;
    month = todayIso().slice(0, 7);
    selectedDay = "";
    render();
  }

  async function init() {
    $("calPrev").addEventListener("click", () => goTo(months[months.indexOf(month) - 1]));
    $("calNext").addEventListener("click", () => goTo(months[months.indexOf(month) + 1]));
    document.addEventListener("click", (e) => {
      document.querySelectorAll(".cal-add[open]").forEach((m) => !m.contains(e.target) && m.removeAttribute("open"));
    });
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      document.querySelectorAll(".cal-add[open]").forEach((m) => {
        m.removeAttribute("open");
        m.querySelector("summary").focus();
      });
    });
    try {
      const data = await L.fetchSiteData();
      show((data.kisat || []).filter((k) => k && !L.isPastComp(k)));
    } catch (_) {
      $("calStatus").textContent = "Kisatietoja ei saatu haettua. Kokeile hetken päästä uudelleen tai katso kisat Disc Golf Metrixistä.";
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
