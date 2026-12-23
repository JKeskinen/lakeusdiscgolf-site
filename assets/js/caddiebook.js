/* Caddiebook (/caddiebook/): väylävalitsin ja yksi väylä kerrallaan, opaste ja video vierekkäin.
 * Tiedot tulevat heti tiedostosta data/vaylat.json, ja Google-taulukon Vaylat-välilehti
 * päivittää ne, kun se on haettu. */
(function () {
  const L = window.LDG;
  if (!L) return;

  const holeCard = document.getElementById("holeCard");
  const strip = document.getElementById("holeStrip");
  const stage = document.getElementById("holeStage");
  if (!holeCard || !strip || !stage) return;

  const IMG = "../assets/img/";
  const holes = new Map(); // väylän numero -> tiedot
  const pills = new Map(); // väylän numero -> valitsimen painike
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const narrow = window.matchMedia("(max-width: 640px)");
  let stats = null;
  let current = 0;
  let playing = false;
  let fadeTimer = 0;

  /* Isännät, joiden logo on valmiina opasteen "mainos tähän" -ruudussa (vayla_N_isanta.jpg).
   * Jos isäntä vaihtuu taulukossa, näytetään tyhjä opaste, kunnes uusi kuva on tehty. */
  const HOST_ART = {
    1: { isanta: "Ilmajoen kunta", logot: ["s_1_ilmajoki_rajattu.png"] },
    2: { isanta: "Grillisepät", logot: ["s_2_grillisepat.png"] },
    3: { isanta: "POP Pankki Lakeus", logot: ["s_3_pop.png"] },
    4: { isanta: "Hautala Service", logot: ["s_4_hautala.png"] },
    5: { isanta: "Ideapark Seinäjoki", logot: ["s_5_ideapark.png"] },
    6: { isanta: "Stark Seinäjoki", logot: ["s_6_stark.png"] },
    10: { isanta: "Kaivinkoneurakointi Juha Ylinen", logot: ["s_10_ylinen.png"] },
    12: { isanta: "Lännen Autokatsastus ja Palon Katsastus", logot: ["s_12_lannen.png", "s_12_palon.png"] },
    18: { isanta: "Lakka", logot: ["s_18_lakka.png"] },
  };

  const hostName = (h) => String(h.isanta || "").trim();
  const sameName = (a, b) => a.normalize("NFC").toLowerCase() === b.normalize("NFC").toLowerCase();

  function hostArt(h) {
    const art = HOST_ART[h.vayla];
    return art && sameName(art.isanta, hostName(h)) ? art : null;
  }

  function signPic(h) {
    return {
      src: `${IMG}caddiebook/vayla_${h.vayla}${hostArt(h) ? "_isanta" : ""}.jpg`,
      alt: `Väylän ${h.vayla} opaste${hostName(h) ? `, väyläisäntä ${hostName(h)}` : ""}`,
    };
  }

  const videoId = (h) => (/^[\w-]{11}$/.test(String(h.youtube_id || "")) ? h.youtube_id : "");

  function picture(src, alt) {
    const img = document.createElement("img");
    img.src = src;
    img.alt = alt;
    return img;
  }

  function button(cls, label, text) {
    const b = L.el("button", cls, text);
    b.type = "button";
    if (label) b.setAttribute("aria-label", label);
    return b;
  }

  function fact(label, value) {
    const box = L.el("div");
    box.append(L.el("span", "", label), L.el("strong", "", value));
    return box;
  }

  function buildHead(h) {
    const head = L.el("div", "hole-head");
    const facts = L.el("div", "hole-facts");
    if (Number(h.par)) facts.append(fact("Par", String(Number(h.par))));
    if (Number(h.pituus_m)) facts.append(fact("Pituus", `${Number(h.pituus_m)} m`));

    const host = L.el("div", "hole-host");
    const text = L.el("div");
    const name = hostName(h);
    if (name) {
      text.append(L.el("span", "", "Väyläisäntänä"), L.el("strong", "", name));
    } else {
      const a = L.el("a", "", "Ota yhteyttä");
      a.href = `mailto:info@lakeusdiscgolf.com?subject=${encodeURIComponent(`Väyläisännyys, väylä ${h.vayla}`)}`;
      text.append(L.el("span", "", "Väyläisäntä haussa"), a);
    }
    host.append(text);
    const art = hostArt(h);
    if (art) {
      const logos = L.el("div", "hole-logos");
      art.logot.forEach((file) => logos.append(picture(`${IMG}sponsors/${file}`, "")));
      host.append(logos);
    }

    const title = L.el("h2", "", `Väylä ${h.vayla}`);
    title.id = "holeTitle";
    head.append(title, facts, host);
    return head;
  }

  function buildVideo(h) {
    const id = videoId(h);
    if (!id) return null;
    const video = button("hole-video", `Toista väylän ${h.vayla} esittelyvideo`);
    video.dataset.part = "video";
    const small = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
    const poster = picture(`https://i.ytimg.com/vi/${id}/maxresdefault.jpg`, "");
    poster.addEventListener("error", () => {
      if (poster.src === small) poster.remove();
      else poster.src = small;
    });
    video.append(poster, L.el("span", "play"));
    video.addEventListener("click", () => {
      const src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1`;
      const title = `Väylän ${h.vayla} esittelyvideo`;
      if (narrow.matches) {
        // Puhelimessa opasteen viereinen ruutu on liian kapea katseluun
        L.openLightbox([{ video: src, alt: title }], 0, video);
        return;
      }
      // iframe ei saa olla painikkeen sisällä, joten painike vaihtuu kehykseen
      const box = L.el("div", "hole-video");
      const frame = L.videoFrame(src, title);
      box.append(frame);
      video.replaceWith(box);
      playing = true;
      frame.focus();
    });
    return video;
  }

  function buildSign(h) {
    const sign = button("hole-sign", `Suurenna väylän ${h.vayla} opaste`);
    sign.dataset.part = "sign";
    sign.append(picture(signPic(h).src, ""));
    sign.addEventListener("click", () => {
      const all = [...holes.values()];
      L.openLightbox(all.map(signPic), all.indexOf(holes.get(current)), sign);
    });
    return sign;
  }

  /* Väylätilastot Metrixin kisakierroksista. Botti päivittää ne taulukkoon (tila.vaylatilastot),
   * ja data/vaylatilastot.json näkyy heti ja silloin, kun taulukko ei vastaa. */
  const RESULTS = [
    ["birdie", "Birdie tai parempi"],
    ["par", "Par"],
    ["bogi", "Bogi"],
    ["tupla", "Tuplabogi tai enemmän"],
  ];
  const dec = (n) => Number(n).toLocaleString("fi-FI", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const rounds = (s) => RESULTS.reduce((sum, [key]) => sum + s[key], 0);
  const share = (s, key) => `${Math.round((100 * s[key]) / rounds(s))}\u00a0%`;

  function resultBar(s) {
    const bar = L.el("div", "stat-bar");
    bar.setAttribute("role", "img");
    bar.setAttribute("aria-label", RESULTS.map(([key, label]) => `${label} ${share(s, key)}`).join(", "));
    RESULTS.forEach(([key, label]) => {
      const part = L.el("span", `stat-${key}`);
      part.style.flexGrow = String(s[key]);
      part.title = `${label}: ${share(s, key)}`;
      bar.append(part);
    });
    return bar;
  }

  function setStats(raw) {
    let next = raw;
    try {
      if (typeof raw === "string") next = JSON.parse(raw);
    } catch (_) {
      return;
    }
    const number = (o, keys) => keys.every((k) => Number.isFinite(o[k]));
    const valid =
      next &&
      /^\d{4}-\d{2}-\d{2}$/.test(next.paivitetty) &&
      number(next, ["kierroksia", "par", "keskitulos", "par_rating", "heiton_arvo"]) &&
      Array.isArray(next.vaylat) &&
      next.vaylat.length === 18 &&
      next.vaylat.every((v) => v && number(v, ["vayla", "keskitulos", "vaikeus", "birdie", "par", "bogi", "tupla"]) && rounds(v));
    if (!valid || (stats && next.paivitetty < stats.paivitetty)) return;
    stats = next;
    showStats();
    // Vaihda vain tilastot, jotta katsottava video ei katkea
    const old = stage.querySelector(".hole-stats");
    const foot = stage.querySelector(".hole-foot");
    if (!foot || fadeTimer) return; // väylä piirretään pian uudelleen
    old?.remove();
    foot.before(buildStats(holes.get(current)));
  }

  const SHORT = { birdie: "Birdie", par: "Par", bogi: "Bogi", tupla: "Tupla+" };
  function legend(s) {
    return RESULTS.map(([key, label]) => {
      const li = L.el("li", `stat-${key}`, s ? SHORT[key] : label);
      if (s) li.append(" ", L.el("strong", "", share(s, key)));
      return li;
    });
  }

  function buildStats(h) {
    const s = stats && stats.vaylat.find((v) => v.vayla === h.vayla);
    if (!s) return null;
    const box = L.el("div", "hole-stats");
    const facts = L.el("div", "hole-facts");
    facts.append(fact("Keskitulos", dec(s.keskitulos)), fact("Birdiet", share(s, "birdie")), fact("Vaikeus (1 = vaikein)", `${s.vaikeus}.`));
    const list = L.el("ul", "stat-legend");
    list.append(...legend(s));
    box.append(facts, resultBar(s), list);
    return box;
  }

  function showStats() {
    const section = document.getElementById("vaylatilastot");
    if (!section) return;
    const tile = (value, label) => {
      const card = L.el("div", "kpi-card");
      card.append(L.el("div", "kpi-num", value), L.el("div", "kpi-label", label));
      return card;
    };
    document.getElementById("statTiles").replaceChildren(
      tile(dec(stats.heiton_arvo), "Metrix-ratingpistettä on yhden heiton arvo"),
      tile(String(stats.par_rating), `on par-kierroksen (${stats.par}) rating`),
      tile(dec(stats.keskitulos), "on kisakierroksen keskitulos")
    );
    document.getElementById("statLegend").replaceChildren(...legend());
    const list = document.getElementById("statList");
    const focused = list.contains(document.activeElement) ? document.activeElement.getAttribute("href") : "";
    list.replaceChildren(
      ...[...stats.vaylat]
        .sort((a, b) => a.vaikeus - b.vaikeus)
        .map((s) => {
          const li = L.el("li");
          const row = L.el("a", "stat-row");
          row.href = `#vayla-${s.vayla}`;
          const name = L.el("span", "stat-hole");
          const h = holes.get(s.vayla) || {};
          name.append(L.el("strong", "", String(s.vayla)), L.el("small", "", `par ${Number(h.par) || "–"}`));
          row.setAttribute("aria-label", `Väylä ${s.vayla}: keskitulos ${dec(s.keskitulos)}, birdiet ${share(s, "birdie")}`);
          row.append(name, resultBar(s), L.el("span", "stat-num", dec(s.keskitulos)), L.el("span", "stat-num", share(s, "birdie")));
          li.append(row);
          return li;
        })
    );
    if (focused) list.querySelector(`[href="${focused}"]`)?.focus({ preventScroll: true });
    const [y, m, d] = stats.paivitetty.split("-").map(Number);
    document.getElementById("statNote").textContent =
      `Lähde: Disc Golf Metrix, uudistetun radan ${stats.kierroksia} kisakierrosta ilman parikisoja. Vaikeus on keskitulos verrattuna väylän pariin. Päivitetty ${d}.${m}.${y}.`;
    section.hidden = false;
  }

  function step(delta) {
    const numbers = [...holes.keys()];
    return numbers[(numbers.indexOf(current) + delta + numbers.length) % numbers.length];
  }

  function buildFoot() {
    const foot = L.el("div", "hole-foot");
    [-1, 1].forEach((delta) => {
      const n = step(delta);
      const b = button("", "", delta < 0 ? `← Väylä ${n}` : `Väylä ${n} →`);
      b.dataset.part = delta < 0 ? "prev" : "next";
      b.addEventListener("click", () => select(step(delta)));
      foot.append(b);
      if (delta < 0) foot.append(L.el("span", "", "Napauta opastetta, niin se suurenee."));
    });
    return foot;
  }

  function render() {
    const h = holes.get(current);
    // Sisältö rakennetaan uudelleen, joten kohdistus palautetaan vastaavaan painikkeeseen
    const part = stage.contains(document.activeElement) ? document.activeElement.dataset.part : "";
    playing = false;
    const media = L.el("div", "hole-media");
    media.append(buildSign(h));
    const video = buildVideo(h);
    if (video) media.append(video);
    stage.replaceChildren(...[buildHead(h), media, buildStats(h), buildFoot()].filter(Boolean));
    if (part) stage.querySelector(`[data-part="${part}"]`)?.focus({ preventScroll: true });
    // Viereiset opasteet valmiiksi, jotta vaihto on välitön
    [step(-1), step(1)].forEach((n) => {
      new Image().src = signPic(holes.get(n)).src;
    });
  }

  function select(n, { updateUrl = true, animate = true } = {}) {
    if (!holes.has(n) || n === current) return;
    current = n;
    pills.forEach((pill, key) => pill.setAttribute("aria-pressed", String(key === n)));
    if (updateUrl) window.history.replaceState(null, "", `#vayla-${n}`);
    clearTimeout(fadeTimer);
    fadeTimer = 0;
    if (!animate || reducedMotion.matches) {
      render();
      return;
    }
    stage.classList.add("fading");
    fadeTimer = setTimeout(() => {
      fadeTimer = 0;
      render();
      stage.classList.remove("fading");
    }, 160);
  }

  function apply(rows) {
    if (!Array.isArray(rows)) return;
    const before = JSON.stringify(holes.get(current) || null);
    rows
      .filter((r) => r && Number.isInteger(Number(r.vayla)) && Number(r.vayla) >= 1 && Number(r.vayla) <= 18)
      .sort((a, b) => Number(a.vayla) - Number(b.vayla))
      .forEach((raw) => {
        const n = Number(raw.vayla);
        const { par, pituus_m, isanta, youtube_id } = { ...holes.get(n), ...raw };
        holes.set(n, { vayla: n, par, pituus_m, isanta, youtube_id });
        if (!pills.has(n)) {
          const pill = button("hole-pill", `Väylä ${n}`, String(n));
          pill.setAttribute("aria-pressed", "false");
          pill.addEventListener("click", () => select(n));
          pills.set(n, pill);
          strip.append(pill);
        }
        pills.get(n).classList.toggle("has-host", Boolean(hostName(holes.get(n))));
      });
    // Älä katkaise katsottavaa videota taulukon päivityksellä
    if (current && !playing && !fadeTimer && JSON.stringify(holes.get(current)) !== before) render();
  }

  function selectFromHash() {
    const m = /^#vayla-(\d+)$/.exec(window.location.hash);
    if (!m || !holes.has(Number(m[1]))) return false;
    select(Number(m[1]), { updateUrl: false, animate: current !== 0 });
    holeCard.scrollIntoView({ block: "start" });
    return true;
  }

  strip.addEventListener("keydown", (e) => {
    const delta = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!delta || !current) return;
    e.preventDefault();
    select(step(delta));
    pills.get(current).focus();
  });
  window.addEventListener("hashchange", selectFromHash);

  function showFirst() {
    if (current || !holes.size || selectFromHash()) return;
    select([...holes.keys()][0], { updateUrl: false, animate: false });
    // Väylänäkymä kasvatti sivua: vieritä uudelleen osioon, johon osoite (#hanke) viittaa
    const target = /^#[a-z]+$/.test(window.location.hash) && document.querySelector(window.location.hash);
    const nav = performance.getEntriesByType("navigation")[0]; // paluu ja päivitys: selain palauttaa kohdan itse
    if (!target || (nav && nav.type !== "navigate")) return;
    const show = () => target.scrollIntoView({ behavior: "instant" });
    show();
    document.fonts?.ready.then(show); // fontit muuttavat vielä rivien korkeutta
  }

  async function init() {
    const map = document.getElementById("courseMap");
    if (map) {
      const img = map.querySelector("img");
      map.addEventListener("click", () => L.openLightbox([{ src: img.src, alt: "Ahonkylän ratakartta" }], 0, map));
    }
    const live = L.fetchSiteData().catch(() => null);
    try {
      const r = await fetch("../data/vaylat.json");
      if (r.ok) apply(await r.json());
    } catch (_) {
      // taulukon tiedot voivat silti tulla
    }
    try {
      const r = await fetch("../data/vaylatilastot.json");
      if (r.ok) setStats(await r.json());
    } catch (_) {
      // sivu toimii ilman tilastoja
    }
    showFirst();
    const data = await live;
    if (data) {
      apply(data.vaylat);
      if (data.tila) setStats(data.tila.vaylatilastot);
    }
    showFirst();
    if (!holes.size) {
      stage.replaceChildren(L.el("p", "empty-note", "Väyliä ei saatu haettua. Yritä hetken päästä uudelleen."));
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
