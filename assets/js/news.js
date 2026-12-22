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

  function openLightbox(src, alt) {
    if (!lightbox || !lightboxImg) return;
    lightboxImg.src = src;
    lightboxImg.alt = alt || "Uutiskuva";
    lightbox.classList.add("open");
    lightbox.setAttribute("aria-hidden", "false");
  }

  function closeLightbox() {
    if (!lightbox || !lightboxImg) return;
    lightbox.classList.remove("open");
    lightbox.setAttribute("aria-hidden", "true");
    lightboxImg.src = "";
  }

  if (lightboxClose) lightboxClose.addEventListener("click", closeLightbox);
  if (lightbox) {
    lightbox.addEventListener("click", (e) => {
      if (e.target === lightbox) closeLightbox();
    });
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeLightbox();
  });

  function extractYear(pvm) {
    if (!pvm || typeof pvm !== "string") return "";
    const m = pvm.trim().match(/^(\d{4})-/);
    return m ? m[1] : "";
  }

  function populateYearSelect(articles) {
    const sel = document.getElementById("yearSelect");
    if (!sel) return;
    const years = Array.from(
      new Set(articles.map((a) => extractYear(a.pvm)).filter(Boolean))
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
      if (activeYear !== "all" && extractYear(a.pvm) !== activeYear) {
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
      const dateText = item.pvm ? L.formatDateFi(String(item.pvm)) : "Arkisto (ei päiväystä)";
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
          if (clean) bodyWrap.appendChild(L.el("p", "", clean));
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
        const urls = String(item.kuvat)
          .split("|")
          .map((u) => L.safeImageUrl(u, "../"))
          .filter(Boolean);
        if (urls.length) {
          const gal = L.el("div", "article-gallery");
          urls.forEach((src, idx) => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.setAttribute("aria-label", `Avaa kuva ${idx + 1}`);
            const img = document.createElement("img");
            img.src = src;
            img.alt = `${item.otsikko || "Uutinen"} — kuva ${idx + 1}`;
            img.loading = "lazy";
            btn.appendChild(img);
            btn.addEventListener("click", () => openLightbox(src, img.alt));
            gal.appendChild(btn);
          });
          art.appendChild(gal);
        }
      }

      // Linkki Metrixiin jos olemassa
      const safeMetrix = L.safeHttpsUrl(item.metrix_url);
      if (safeMetrix) {
        const actions = L.el("div", "article-actions");
        const mBtn = L.el("a", "btn-soft", "Avaa tulokset Metrixissä ↗");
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
      const da = String(a.pvm || "").trim();
      const db = String(b.pvm || "").trim();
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
