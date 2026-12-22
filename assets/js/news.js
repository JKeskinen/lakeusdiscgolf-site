/* Uutiset & Viikkokisaraportit (/uutiset/) — koko arkisto + suodatus + kuvagalleria */
(function () {
  const L = window.LDG;
  if (!L) return;

  let allArticles = [];
  let activeType = "all";
  let activeYear = "all";
  let searchQuery = "";
  let loadFailed = false;

  const lightbox = document.getElementById("lightbox");
  const lightboxImg = document.getElementById("lightboxImg");
  const lightboxClose = document.getElementById("lightboxClose");

  const lightboxPrev = document.getElementById("lightboxPrev");
  const lightboxNext = document.getElementById("lightboxNext");
  const lightboxCaption = document.getElementById("lightboxCaption");
  let shown = [];
  let shownIdx = 0;
  let openerBtn = null;

  function showImage(idx) {
    shownIdx = (idx + shown.length) % shown.length;
    const pic = shown[shownIdx];
    lightboxImg.src = pic.src;
    lightboxImg.alt = pic.alt;
    if (lightboxCaption) {
      lightboxCaption.textContent =
        shown.length > 1 ? `${pic.alt} (${shownIdx + 1}/${shown.length})` : pic.alt;
    }
  }

  function openLightbox(pics, idx, opener) {
    if (!lightbox || !lightboxImg) return;
    shown = pics;
    openerBtn = opener;
    [lightboxPrev, lightboxNext].forEach((b) => {
      if (b) b.hidden = pics.length < 2;
    });
    showImage(idx);
    lightbox.classList.add("open");
    lightbox.setAttribute("aria-hidden", "false");
    if (lightboxClose) lightboxClose.focus();
  }

  function isOpen() {
    return Boolean(lightbox && lightbox.classList.contains("open"));
  }

  function closeLightbox() {
    if (!isOpen()) return;
    if (openerBtn) openerBtn.focus();
    lightbox.classList.remove("open");
    lightbox.setAttribute("aria-hidden", "true");
    lightboxImg.removeAttribute("src");
  }

  if (lightboxClose) lightboxClose.addEventListener("click", closeLightbox);
  if (lightboxPrev) lightboxPrev.addEventListener("click", () => showImage(shownIdx - 1));
  if (lightboxNext) lightboxNext.addEventListener("click", () => showImage(shownIdx + 1));
  if (lightbox) {
    lightbox.addEventListener("click", (e) => {
      if (e.target === lightbox) closeLightbox();
    });
  }
  document.addEventListener("keydown", (e) => {
    if (!isOpen()) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowLeft") showImage(shownIdx - 1);
    if (e.key === "ArrowRight") showImage(shownIdx + 1);
    if (e.key === "Tab") {
      // Pidä kohdistus avoimen kuvan painikkeissa
      const btns = [lightboxClose, lightboxPrev, lightboxNext].filter((b) => b && !b.hidden);
      const step = e.shiftKey ? -1 : 1;
      const at = btns.indexOf(document.activeElement);
      btns[(at + step + btns.length) % btns.length].focus();
      e.preventDefault();
    }
  });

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

  function renderArticles() {
    const list = document.getElementById("articleList");
    const countEl = document.getElementById("articleCount");
    if (!list) return;
    L.clearNode(list);

    const q = searchQuery.trim().toLowerCase();
    const filtered = allArticles.filter((a) => {
      if (activeType !== "all" && String(a.tyyppi || "uutinen").toLowerCase() !== activeType) {
        return false;
      }
      if (activeYear !== "all" && itemYear(a) !== activeYear) {
        return false;
      }
      if (q) {
        const hay = `${a.otsikko || ""} ${a.tiivistelma || ""} ${a.teksti || ""} ${a.isanta || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (countEl) {
      countEl.textContent = `${filtered.length} julkaisua`;
    }

    if (!filtered.length) {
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

    filtered.forEach((item) => {
      const art = L.el("article", "article-card");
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
            btn.addEventListener("click", () => openLightbox(pics, idx, btn));
            gal.appendChild(btn);
          });
          art.appendChild(gal);
        }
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

      list.appendChild(art);
    });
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

  function setupControls() {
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

  async function init() {
    setupControls();
    const [liveResult, archiveList] = await Promise.allSettled([
      L.fetchSiteData(),
      loadOptionalArchive(),
    ]);

    const mergedMap = new Map();
    if (archiveList.status === "fulfilled" && Array.isArray(archiveList.value)) {
      archiveList.value.forEach((item) => {
        if (item && item.id && String(item.julkaistu).toUpperCase() !== "FALSE") {
          mergedMap.set(String(item.id), item);
        }
      });
    }
    if (
      liveResult.status === "fulfilled" &&
      liveResult.value &&
      Array.isArray(liveResult.value.raportit)
    ) {
      liveResult.value.raportit.forEach((item) => {
        if (item && item.id) {
          mergedMap.set(String(item.id), item); // Live Sheet voittaa saman ID:n
        }
      });
    }

    loadFailed =
      liveResult.status !== "fulfilled" ||
      !liveResult.value ||
      !Array.isArray(liveResult.value.raportit);
    allArticles = sortArticles(Array.from(mergedMap.values()));
    populateYearSelect(allArticles);
    renderArticles();

    // Jos osoitteessa on #id-ankkuri, skrollaa oikeaan uutiseen
    if (window.location.hash) {
      const targetId = decodeURIComponent(window.location.hash.slice(1));
      const targetEl = document.getElementById(targetId);
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: "auto", block: "start" });
      }
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
