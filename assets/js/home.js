/* Etusivun (/) dynaaminen täydennys LakeusSiteData v2.0 -rajapinnasta */
(function () {
  const L = window.LDG;
  if (!L) return;

  let allKisat = [];
  let activeCompFilter = "all";

  function renderStatus(tila) {
    if (!tila || typeof tila !== "object") return;

    // 1. Radan tila (auki / kiinni + syy; lähde frisbeegolfradat.fi aina HTML:ssä)
    const pill = document.getElementById("courseStatusPill");
    const val = document.getElementById("courseStatusValue");
    const sub = document.getElementById("courseStatusReason");
    const rawState = String(tila.rata_tila || "").trim().toLowerCase();
    const isOpen = rawState === "auki";
    const isKnown = isOpen || rawState === "kiinni"; // muuten jää HTML:n neutraali teksti

    if (pill && isKnown) {
      L.clearNode(pill);
      pill.className = isOpen ? "pill pill-ok" : "pill pill-closed";
      pill.appendChild(L.el("span", "dot"));
      pill.appendChild(document.createTextNode(isOpen ? "Auki" : "Kiinni"));
    }
    if (val && isKnown) {
      val.textContent = isOpen ? "Rata pelattavissa" : "Rata suljettu";
    }
    if (sub && isKnown) {
      sub.textContent = tila.rata_tila_syy
        ? String(tila.rata_tila_syy)
        : isOpen
          ? "18 väylää · Par 61 · 2 250 m"
          : "Tarkista ajankohtainen tilanne";
    }

    // 2. Sää ("Tänään" + päivitysaika; piiloon kun arvoa ei ole)
    const weatherCard = document.getElementById("weatherCard");
    const weatherVal = document.getElementById("weatherValue");
    const weatherSub = document.getElementById("weatherSub");
    const weatherUpdated = document.getElementById("weatherUpdated");
    const hasWeather = Boolean(
      (tila.saa_lampotila && String(tila.saa_lampotila).trim()) ||
        (tila.saa_teksti && String(tila.saa_teksti).trim())
    );
    if (weatherCard) {
      weatherCard.hidden = !hasWeather;
      if (hasWeather) {
        if (weatherVal) {
          weatherVal.textContent = tila.saa_lampotila
            ? String(tila.saa_lampotila)
            : String(tila.saa_teksti);
        }
        if (weatherSub) {
          weatherSub.textContent = tila.saa_teksti ? String(tila.saa_teksti) : "";
        }
        if (weatherUpdated) {
          weatherUpdated.textContent = tila.saa_paivitetty
            ? `Päivitetty: ${tila.saa_paivitetty}`
            : "Päivän ennuste";
        }
      }
    }

    // 3. Rataennätys (vain botilta, ei kovakoodata)
    const recVal = document.getElementById("recordValue");
    const recSub = document.getElementById("recordSub");
    if (tila.rataennatys_tulos && String(tila.rataennatys_tulos).trim()) {
      if (recVal) recVal.textContent = String(tila.rataennatys_tulos);
      const parts = [];
      if (tila.rataennatys_pelaaja) parts.push(String(tila.rataennatys_pelaaja));
      if (tila.rataennatys_pvm) parts.push(L.formatDateFi(String(tila.rataennatys_pvm)));
      if (recSub) recSub.textContent = parts.join(" · ") || "Ahonkylä Disc Golf (Par 61)";
    }

    // 4. Jäsenmaksut & Suomisport-linkit
    const feeAdult = document.getElementById("feeAdult");
    const feeJunior = document.getElementById("feeJunior");
    const feeSupport = document.getElementById("feeSupport");
    if (feeAdult && tila.jasenmaksu_aikuinen) feeAdult.textContent = L.formatEuro(tila.jasenmaksu_aikuinen);
    if (feeJunior && tila.jasenmaksu_juniori) feeJunior.textContent = L.formatEuro(tila.jasenmaksu_juniori);
    if (feeSupport && tila.jasenmaksu_kannatus) feeSupport.textContent = L.formatEuro(tila.jasenmaksu_kannatus);

    const linkAdult = document.getElementById("joinAdultLink");
    const linkJunior = document.getElementById("joinJuniorLink");
    const safeAdult = L.safeHttpsUrl(tila.suomisport_aikuinen);
    const safeJunior = L.safeHttpsUrl(tila.suomisport_juniori);
    if (linkAdult && safeAdult) linkAdult.href = safeAdult;
    if (linkJunior && safeJunior) linkJunior.href = safeJunior;
  }

  function renderLatestNews(raportit) {
    const grid = document.getElementById("homeNewsGrid");
    if (!grid) return;
    if (!Array.isArray(raportit) || !raportit.length) return;

    L.clearNode(grid);
    const items = raportit
      .slice()
      .sort((a, b) => String(b.pvm || "").localeCompare(String(a.pvm || "")))
      .slice(0, 4);
    items.forEach((item) => {
      const card = L.el("article", "card news-card");

      const meta = L.el("div", "news-card-meta");
      const badge = L.typeLabel(item.tyyppi);
      meta.appendChild(L.el("span", badge.cls, badge.text));
      const dateStr = item.pvm ? L.formatDateFi(String(item.pvm)) : "Arkisto";
      meta.appendChild(L.el("time", "", dateStr));
      card.appendChild(meta);

      card.appendChild(L.el("h3", "", item.otsikko || "Uutinen"));

      const summaryText = item.tiivistelma || item.teksti || "";
      if (summaryText) {
        card.appendChild(L.el("p", "news-card-summary", summaryText));
      }

      const podium = L.buildPodiumBox(item.tulokset_json, 2);
      if (podium) {
        card.appendChild(podium);
      }

      const foot = L.el("div", "news-card-footer");
      const readLink = L.el("a", "", "Lue lisää →");
      const idSlug = encodeURIComponent(String(item.id || ""));
      readLink.href = idSlug ? `./uutiset/#${idSlug}` : "./uutiset/";
      foot.appendChild(readLink);

      const safeMetrix = L.safeHttpsUrl(item.metrix_url);
      if (safeMetrix) {
        const mLink = L.el("a", "", "Metrix ↗");
        mLink.href = safeMetrix;
        mLink.target = "_blank";
        mLink.rel = "noopener noreferrer";
        foot.appendChild(mLink);
      }

      card.appendChild(foot);
      grid.appendChild(card);
    });
  }

  // Päivätyt kisat ensin (valmiiksi järjestyksessä), sitten "Toukokuussa", "Elokuussa" ja lopuksi avoimet
  const MONTHS = ["tammi", "helmi", "maalis", "huhti", "touko", "kesä", "heinä", "elo", "syys", "loka", "marras", "joulu"];
  function compOrder(k) {
    const pvm = String(k.pvm || "").trim().normalize("NFC").toLowerCase();
    if (/^\d/.test(pvm)) return 0;
    const month = MONTHS.findIndex((m) => pvm.startsWith(`${m}ku`));
    return month < 0 ? 13 : month + 1;
  }

  function renderCompetitions() {
    const container = document.getElementById("compList");
    if (!container) return;
    L.clearNode(container);

    const filtered =
      activeCompFilter === "all"
        ? allKisat
        : allKisat.filter((k) => String(k.kategoria || "").toLowerCase().split("_")[0] === activeCompFilter);

    if (!filtered.length) {
      container.appendChild(
        L.el("div", "empty-note", "Ei tulevia kilpailuja tässä kategoriassa juuri nyt.")
      );
      return;
    }

    filtered.slice(0, 10).forEach((k) => {
      const row = L.el("div", "comp-row");

      // Vasen sarake: päivä + kello
      const left = L.el("div");
      left.appendChild(L.el("div", "comp-date", L.formatDateRangeFi(k.pvm, k.loppu_pvm)));
      if (k.kello && String(k.kello).trim()) {
        left.appendChild(L.el("div", "comp-time", `klo ${String(k.kello).trim()}`));
      }
      row.appendChild(left);

      // Keski: nimi + metadata
      const mid = L.el("div");
      mid.appendChild(L.el("div", "comp-title", k.nimi || "Kilpailu"));
      const meta = L.el("div", "comp-meta");
      const grp = L.compGroupLabel(k.kategoria);
      meta.appendChild(L.el("span", grp.cls, grp.text));
      if (k.rata) meta.appendChild(L.el("span", "", String(k.rata)));
      const planned = L.isPlannedComp(k);
      if (!planned && k.ilmoittautuneet !== "" && k.ilmoittautuneet !== undefined) {
        const max = k.maksimi ? ` / ${k.maksimi}` : "";
        meta.appendChild(L.el("span", "", `Ilmoittautuneita: ${k.ilmoittautuneet}${max}`));
      }
      mid.appendChild(meta);
      row.appendChild(mid);

      // Oikea: Metrix-nappi + paivitetty
      const right = L.el("div", "comp-right");
      const safeUrl = L.safeHttpsUrl(k.metrix_url);
      if (planned) {
        // Kisaa ei ole vielä Metrixissä: ei ilmoittautumislinkkiä eikä osallistujamäärää
        right.appendChild(L.el("span", "pill pill-sun", "Suunnitteilla"));
        right.appendChild(L.el("span", "comp-updated", "Ilmoittautuminen avataan Metrixissä"));
      } else if (safeUrl) {
        const btn = L.el("a", "btn-soft", "Ilmoittaudu ↗");
        btn.href = safeUrl;
        btn.target = "_blank";
        btn.rel = "noopener noreferrer";
        right.appendChild(btn);
      }
      if (!planned && k.paivitetty && String(k.paivitetty).trim()) {
        right.appendChild(L.el("span", "comp-updated", `Päivitetty: ${L.formatStampFi(k.paivitetty)}`));
      }
      row.appendChild(right);

      container.appendChild(row);
    });
  }

  function setupCompFilters() {
    const bar = document.getElementById("compFilters");
    if (!bar) return;
    bar.querySelectorAll(".filter-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeCompFilter = btn.getAttribute("data-filter") || "all";
        bar.querySelectorAll(".filter-btn").forEach((b) => {
          const isAct = b === btn;
          b.classList.toggle("active", isAct);
          b.setAttribute("aria-pressed", isAct ? "true" : "false");
        });
        renderCompetitions();
      });
    });
  }

  function renderVisitors(kavijat) {
    if (!Array.isArray(kavijat) || !kavijat.length) return;
    const kpis = kavijat.filter((r) => String(r.jakso || "").toLowerCase() === "kpi");
    const weeks = kavijat.filter((r) => String(r.jakso || "").toLowerCase() === "viikko");

    // Yläkortti: uusin kausi ja ennätysviikko samoista luvuista kuin kävijäosio
    const yearRow = kpis.find((r) => /^Vuosi \d{4}$/.test(String(r.label || "").trim()));
    const weekRow = kpis.find((r) => /^Viikko \d/.test(String(r.label || "").trim()));
    const setText = (id, text) => {
      const node = document.getElementById(id);
      if (node) node.textContent = text;
    };
    if (yearRow) {
      setText("seasonLabel", `Kausi ${String(yearRow.label).trim().slice(6)}`);
      setText("seasonValue", `${L.formatNumberFi(yearRow.kavijat)} kävijää`);
      setText(
        "seasonSub",
        weekRow
          ? `Ennätysviikko ${String(weekRow.label).trim().slice(7)}: ${L.formatNumberFi(weekRow.kavijat)} kävijää`
          : ""
      );
    }

    const kpiGrid = document.getElementById("visitorKpis");
    if (kpiGrid && kpis.length) {
      L.clearNode(kpiGrid);
      kpis.forEach((item) => {
        const isRec = String(item.ennatys).toUpperCase() === "TRUE";
        const card = L.el("div", isRec ? "kpi-card record" : "kpi-card");
        card.appendChild(L.el("div", "kpi-num", L.formatNumberFi(item.kavijat)));
        card.appendChild(L.el("div", "kpi-label", String(item.label || "")));
        kpiGrid.appendChild(card);
      });
    }

    const barWrap = document.getElementById("visitorBars");
    if (barWrap && weeks.length) {
      L.clearNode(barWrap);
      barWrap.classList.toggle("many", weeks.length > 20);
      const chart = document.getElementById("visitorChart");
      if (chart) chart.hidden = false;
      // Pylvään alle mahtuu vain viikon numero, "vko" on otsikossa
      const weekNo = (w) => String(w.label || "").replace(/^\s*(vko|vk|v)\.?\s*/i, "");
      setText("visitorWeeks", `(vko ${weekNo(weeks[0])}–${weekNo(weeks[weeks.length - 1])})`);
      const maxVal = Math.max(...weeks.map((w) => Number(w.kavijat) || 0), 1);
      weeks.forEach((w, i) => {
        const val = Number(w.kavijat) || 0;
        const pct = Math.max(4, Math.round((val / maxVal) * 100));
        const isRec = String(w.ennatys).toUpperCase() === "TRUE";

        const col = L.el("div", isRec ? "bar-col record" : "bar-col");
        col.appendChild(L.el("span", "bar-val", L.formatNumberFi(val)));
        const fill = L.el("div", isRec ? "bar-fill record" : "bar-fill");
        fill.style.height = `calc((100% - 48px) * ${pct / 100})`; // 48 px = luku ja viikon numero
        fill.style.setProperty("--i", i); // pylväät kasvavat vuorotellen
        fill.setAttribute("title", `${w.label}: ${L.formatNumberFi(val)} kävijää`);
        col.appendChild(fill);
        col.appendChild(L.el("span", "bar-lbl", weekNo(w)));
        barWrap.appendChild(col);
      });
    }
  }

  // Pääkuva vaihtuu rauhallisesti häivyttäen. Tauko-painike pysäyttää vaihdon.
  function setupHeroSlides() {
    const hero = document.querySelector(".hero-visual");
    const button = document.getElementById("heroPause");
    if (!hero || !button) return;
    const slides = [hero.querySelector(":scope > img.active")];
    const extras = Array.from(hero.querySelectorAll(":scope > img[data-src]"));
    let current = 0;
    let timer = 0;
    let playing = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function showButton() {
      button.textContent = playing ? "❚❚" : "▶\uFE0E";
      button.setAttribute("aria-label", playing ? "Pysäytä kuvien vaihto" : "Käynnistä kuvien vaihto");
    }
    function show(index) {
      current = index;
      slides.forEach((img, i) => {
        img.classList.toggle("active", i === index);
        img.setAttribute("aria-hidden", i === index ? "false" : "true");
      });
    }
    function restart() {
      window.clearInterval(timer);
      timer = window.setInterval(() => {
        if (playing && !document.hidden && slides.length > 1) show((current + 1) % slides.length);
      }, 8000);
    }
    button.addEventListener("click", () => {
      playing = !playing;
      showButton();
      if (playing) show((current + 1) % slides.length);
      restart();
    });

    // Lisäkuvat haetaan vasta, kun muu sivu on valmis. Puuttuva kuva jää pois kierrosta.
    function load() {
      extras.forEach((img) => {
        img.setAttribute("aria-hidden", "true");
        img.addEventListener("load", () => {
          slides.push(img);
          slides.sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
          button.hidden = false;
        });
        img.src = img.dataset.src;
      });
      showButton();
      restart();
    }
    if (document.readyState === "complete") load();
    else window.addEventListener("load", load, { once: true });
  }

  async function init() {
    setupHeroSlides();
    setupCompFilters();
    try {
      const data = await L.fetchSiteData();
      if (!data || typeof data !== "object") return;
      renderStatus(data.tila);
      renderLatestNews(data.raportit);
      if (Array.isArray(data.kisat)) {
        allKisat = data.kisat.filter((k) => k && !L.isPastComp(k)).sort((a, b) => compOrder(a) - compOrder(b));
        renderCompetitions();
      }
      renderVisitors(data.kavijat);
    } catch (_) {
      // Perussisältö pysyy näkyvissä ilman virhettä; näytetään vain hillitty ilmoitus kilpailulistassa jos tyhjä
      const comp = document.getElementById("compList");
      if (comp && !comp.children.length) {
        comp.appendChild(
          L.el(
            "div",
            "empty-note",
            "Ajantasaiset kilpailutiedot haetaan Metrixistä — katso kaikki kisat Disc Golf Metrixissä."
          )
        );
      }
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
