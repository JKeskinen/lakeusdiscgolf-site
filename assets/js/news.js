/* Uutiset & Viikkokisaraportit (/uutiset/) — koko arkisto + suodatus + kuvagalleria */
(function () {
  const L = window.LDG;
  if (!L) return;

  let allArticles = [];
  let activeType = "all";
  let activeYear = "all";
  let searchQuery = "";
  let loadFailed = false;
  let built = new WeakMap(); // uutinen -> kortti
  const LIVE_WAIT_MS = 1500;

  // Päiväämättömällä arkistouutisella on vuosi ja lajittelupäivä erikseen
  function itemYear(item) {
    return extractYear(item.pvm) || String(item.vuosi || "");
  }

  function sortKey(item) {
    return String(item.pvm || item.lajittelu || "").trim();
  }

  function extractYear(pvm) {
    if (!pvm || typeof pvm !== "string") return "";
    const m = pvm.trim().match(/^(\d{4})-/);
    return m ? m[1] : "";
  }

  // Viikkareista tai parikisoista kirjoitettu uutinen: kisa mainitaan otsikossa tai ensimmäisessä kappaleessa,
  // ja jutussa on linkki kisaan Metrixissä. Seuranmestaruus ei ole viikkokisa.
  function isWeeklyNews(item) {
    const text = String(item.teksti || item.tiivistelma || "").trim();
    const start = `${item.otsikko || ""} ${text.split(/\n{2,}|\r\n\r\n/)[0]}`;
    return (
      /viikkar|viikkokis|parikis/i.test(start) &&
      !/seuranmestaru|seuranmestariksi/i.test(start) &&
      /discgolfmetrix\.com\/\d/i.test(`${text} ${item.metrix_url || ""}`)
    );
  }

  function matchesType(item, type) {
    const own = String(item.tyyppi || "uutinen").toLowerCase();
    return type === "all" || own === type || (type === "viikkari" && own === "uutinen" && isWeeklyNews(item));
  }

  function populateYearSelect(articles) {
    const sel = document.getElementById("yearSelect");
    if (!sel) return;
    const years = Array.from(
      new Set(articles.map(itemYear).filter(Boolean))
    ).sort((a, b) => b.localeCompare(a));

    L.clearNode(sel);
    const allOpt = L.el("option", "", "Kaikki vuodet");
    allOpt.value = "all";
    sel.appendChild(allOpt);
    years.forEach((y) => {
      const opt = L.el("option", "", y);
      opt.value = y;
      sel.appendChild(opt);
    });
  }

  // Vaihtaa vain muuttuneet kortit, jotta näkyvät kuvat ja videot eivät lataudu uudelleen
  function placeCards(list, cards) {
    const keep = new Set(cards);
    [...list.children].forEach((n) => {
      if (!keep.has(n)) n.remove();
    });
    cards.forEach((card, i) => {
      if (list.children[i] !== card) list.insertBefore(card, list.children[i] || null);
    });
  }

  function renderArticles(keepCards) {
    const list = document.getElementById("articleList");
    const countEl = document.getElementById("articleCount");
    if (!list) return;
    if (!keepCards) {
      L.clearNode(list);
      built = new WeakMap();
    }

    const q = searchQuery.trim().toLowerCase();
    const filtered = allArticles.filter((a) => {
      if (!matchesType(a, activeType)) {
        return false;
      }
      if (activeYear !== "all" && itemYear(a) !== activeYear) {
        return false;
      }
      if (q) {
        const hay = `${a.otsikko || ""} ${a.tiivistelma || ""} ${a.teksti || ""} ${a.isanta || ""} ${a.lehti || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (countEl) {
      countEl.textContent = `${filtered.length} julkaisua`;
    }

    if (!filtered.length) {
      L.clearNode(list);
      list.appendChild(
        L.el(
          "div",
          "empty-note",
          loadFailed && !allArticles.length
            ? "Uutisia ei saatu haettua. Yritä hetken päästä uudelleen."
            : "Valituilla suodattimilla ei löytynyt uutisia tai raportteja."
        )
      );
      return;
    }

    const cards = filtered.map((item) => {
      if (built.has(item)) return built.get(item);
      const art = L.el("article", "article-card");
      built.set(item, art);
      if (item.id) art.id = String(item.id);

      const header = L.el("div", "article-header");
      const badge = L.typeLabel(item.tyyppi);
      header.appendChild(L.el("span", badge.cls, badge.text));
      const dateText = item.pvm ? L.formatDateFi(String(item.pvm)) : itemYear(item) || "Ei päiväystä";
      header.appendChild(L.el("time", "", dateText));
      if (item.isanta && String(item.isanta).trim()) {
        header.appendChild(L.el("span", "pill pill-sage", `Isäntä: ${item.isanta}`));
      }
      art.appendChild(header);

      art.appendChild(L.el("h2", "", item.otsikko || "Uutinen"));

      // Lehtiartikkeli: vain otsikko, lähde ja linkki, ei lehden tekstiä
      if (item.lehti) {
        art.appendChild(
          L.el("p", "article-source", item.tilaajille ? `${item.lehti} · Vain tilaajille` : String(item.lehti))
        );
      }

      // Koko teksti kappaleittain (textContent, ei innerHTML!)
      const bodyWrap = L.el("div", "article-body");
      const fullText = String(item.teksti || item.tiivistelma || "").trim();
      if (fullText) {
        fullText.split(/\n{2,}|\r\n\r\n/).forEach((para) => {
          const clean = para.trim();
          if (clean) bodyWrap.appendChild(L.appendLinkedText(L.el("p"), clean));
        });
      }
      art.appendChild(bodyWrap);

      // Viikkariraportin luokkien top 3 -tulokset
      const podium = L.buildPodiumBox(item.tulokset_json);
      if (podium) {
        podium.style.marginTop = "16px";
        art.appendChild(podium);
      }

      // Kuvagalleria (|-erotellut kuvat)
      if (item.kuvat && String(item.kuvat).trim()) {
        const captions = Array.isArray(item.kuvatekstit) ? item.kuvatekstit : [];
        const pics = String(item.kuvat)
          .split("|")
          .map((u, i) => ({
            src: L.safeImageUrl(u, "../"),
            alt: captions[i] || `${item.otsikko || "Uutinen"}, kuva ${i + 1}`,
          }))
          .filter((p) => p.src);
        if (pics.length) {
          const gal = L.el("div", "article-gallery");
          if (pics.length === 1) gal.classList.add("single");
          if (item.rajaamatta) gal.classList.add("uncropped");
          pics.forEach((pic, idx) => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.setAttribute("aria-label", `Avaa kuva: ${pic.alt}`);
            const img = document.createElement("img");
            img.loading = "lazy";
            img.src = item.pikkukuvat ? pic.src.replace(/\.jpg$/, "-pieni.jpg") : pic.src;
            img.alt = pic.alt;
            // Varaa kuvan tila ennen latausta, jotta #ankkurilinkki osuu oikeaan uutiseen
            const size = pics.length === 1 && /^(\d+)x(\d+)$/.exec(item.kuvakoko || "");
            if (size) {
              const w = Number(size[1]);
              const h = Number(size[2]);
              btn.style.aspectRatio = `${w} / ${h}`;
              btn.style.width = `${Math.round(Math.min(w, (420 * w) / h))}px`;
            }
            btn.appendChild(img);
            btn.addEventListener("click", () => L.openLightbox(pics, idx, btn));
            gal.appendChild(btn);
          });
          art.appendChild(gal);
        }
      }

      // Video lehden tai seuran Vimeo-tililtä. Soitin ladataan vasta, kun se tulee näkyviin.
      const videoId = /^https:\/\/player\.vimeo\.com\/video\/(\d+)$/.exec(String(item.video || "").trim());
      if (videoId) {
        const title = item.video_otsikko || item.otsikko || "Video";
        const fig = L.el("figure", "article-video");
        const frame = document.createElement("iframe");
        frame.loading = "lazy";
        frame.title = title;
        frame.allow = "fullscreen; picture-in-picture";
        frame.allowFullscreen = true;
        frame.referrerPolicy = "strict-origin-when-cross-origin";
        frame.src = `https://player.vimeo.com/video/${videoId[1]}?dnt=1`;
        fig.append(frame, L.el("figcaption", "", title));
        art.appendChild(fig);
      }

      // Linkki lehtijuttuun tai muuhun lähteeseen
      const safeLink = L.safeHttpsUrl(item.linkki);
      if (safeLink) {
        const actions = L.el("div", "article-actions");
        const link = L.el("a", "btn-soft", `${item.linkki_teksti || "Lue lisää"} ↗`);
        link.href = safeLink;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        if (item.lehti) link.setAttribute("aria-label", `Avaa juttu: ${item.otsikko}, ${item.lehti}`);
        actions.appendChild(link);
        art.appendChild(actions);
      }

      // Linkki Metrixiin jos olemassa
      const safeMetrix = L.safeHttpsUrl(item.metrix_url);
      if (safeMetrix) {
        const actions = L.el("div", "article-actions");
        const mBtn = L.el(
          "a",
          "btn-soft",
          item.tulokset_json ? "Avaa tulokset Metrixissä ↗" : "Avaa Metrixissä ↗"
        );
        mBtn.href = safeMetrix;
        mBtn.target = "_blank";
        mBtn.rel = "noopener noreferrer";
        actions.appendChild(mBtn);
        art.appendChild(actions);
      }

      return art;
    });
    placeCards(list, cards);
  }

  function sortArticles(arr) {
    return arr.slice().sort((a, b) => {
      const da = sortKey(a);
      const db = sortKey(b);
      if (!da && !db) return 0;
      if (!da) return 1; // päiväämättömät loppuun
      if (!db) return -1;
      return db.localeCompare(da);
    });
  }

  async function loadOptionalArchive() {
    try {
      const r = await fetch("../data/uutiset-arkisto.json");
      if (!r.ok) return [];
      const arr = await r.json();
      return Array.isArray(arr) ? arr : [];
    } catch (_) {
      return [];
    }
  }

  // Osoite /uutiset/#lehtiartikkelit avaa kokoelman suoraan
  function openPressFromHash() {
    if (window.location.hash !== "#lehtiartikkelit") return;
    const btn = document.querySelector('#newsTypeFilters [data-type="lehti"]');
    if (!btn) return;
    activeYear = "all";
    searchQuery = "";
    const sel = document.getElementById("yearSelect");
    const search = document.getElementById("newsSearch");
    if (sel) sel.value = "all";
    if (search) search.value = "";
    btn.click();
  }

  function setupControls() {
    window.addEventListener("hashchange", openPressFromHash);
    const bar = document.getElementById("newsTypeFilters");
    if (bar) {
      bar.querySelectorAll(".filter-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          activeType = btn.getAttribute("data-type") || "all";
          bar.querySelectorAll(".filter-btn").forEach((b) => {
            const act = b === btn;
            b.classList.toggle("active", act);
            b.setAttribute("aria-pressed", act ? "true" : "false");
          });
          renderArticles();
        });
      });
    }

    const sel = document.getElementById("yearSelect");
    if (sel) {
      sel.addEventListener("change", () => {
        activeYear = sel.value || "all";
        renderArticles();
      });
    }

    const search = document.getElementById("newsSearch");
    if (search) {
      search.addEventListener("input", () => {
        searchQuery = search.value || "";
        renderArticles();
      });
    }
  }

  // Arkisto ja taulukon uutiset yhteen. Taulukko voittaa saman ID:n.
  function mergeArticles(archive, live) {
    const merged = new Map();
    archive.forEach((item) => {
      if (item && item.id && String(item.julkaistu).toUpperCase() !== "FALSE") merged.set(String(item.id), item);
    });
    (live || []).forEach((item) => {
      if (item && item.id) merged.set(String(item.id), item);
    });
    allArticles = sortArticles([...merged.values()]);
    populateYearSelect(allArticles);
    const sel = document.getElementById("yearSelect");
    if (sel) sel.value = activeYear;
  }

  function hashId() {
    try {
      return decodeURIComponent(window.location.hash.slice(1));
    } catch (_) {
      return ""; // virheellinen osoite, esim. #%E4
    }
  }

  // Jos osoitteessa on #id-ankkuri, skrollaa oikeaan uutiseen
  function scrollToHash() {
    const target = document.getElementById(hashId());
    if (target) target.scrollIntoView({ behavior: "instant", block: "start" });
  }

  // Lisää myöhässä tulleet uutiset niin, että luettava kohta pysyy paikallaan
  function renderLate() {
    const list = document.getElementById("articleList");
    const header = document.querySelector("header");
    // Linkistä avattu kortti jää vähän ylätunnisteen alapuolelle (scroll-margin-top)
    const edge = (header ? header.getBoundingClientRect().bottom : 0) + 40;
    const reading =
      list && list.getBoundingClientRect().top < edge
        ? [...list.children].find((n) => n.getBoundingClientRect().bottom > edge)
        : null;
    const before = reading ? reading.getBoundingClientRect().top : 0;
    const root = document.documentElement;
    root.style.overflowAnchor = "none"; // selain ei saa korjata samaa siirtymää toiseen kertaan
    renderArticles(true);
    // Taulukon versio samasta uutisesta on uusi kortti samalla id:llä
    const now = reading && (reading.isConnected ? reading : document.getElementById(reading.id));
    if (now) window.scrollBy({ top: now.getBoundingClientRect().top - before, behavior: "instant" });
    requestAnimationFrame(() => root.style.removeProperty("overflow-anchor"));
  }

  async function init() {
    setupControls();
    const livePromise = L.fetchSiteData()
      .then((data) => (data && Array.isArray(data.raportit) ? data.raportit : null))
      .catch(() => null);
    const slow = new Promise((resolve) => setTimeout(resolve, LIVE_WAIT_MS, "slow"));
    const archive = await loadOptionalArchive();
    let live = await Promise.race([livePromise, slow]);

    // Taulukko vastaa yleensä ajoissa, jolloin kaikki piirretään kerralla. Muuten arkisto näytetään ensin.
    const archiveFirst = live === "slow" && archive.length > 0;
    let scrolledTo = 0;
    if (archiveFirst) {
      mergeArticles(archive, null);
      renderArticles();
      openPressFromHash();
      scrollToHash();
      scrolledTo = window.scrollY;
    }
    live = await livePromise;
    loadFailed = !live;
    mergeArticles(archive, live);
    if (!archiveFirst) {
      renderArticles();
      openPressFromHash();
      scrollToHash();
      return;
    }
    const hashMissing = hashId() && !document.getElementById(hashId());
    const stayed = Math.abs(window.scrollY - scrolledTo) < 5;
    renderLate();
    if (hashMissing && stayed) scrollToHash(); // linkki uutiseen, joka on vain taulukossa
  }

  document.addEventListener("DOMContentLoaded", init);
})();
