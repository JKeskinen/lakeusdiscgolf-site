/* Lakeus Disc Golf — Live Data Client (SITE_SPEC.md v2.0)
 * Kaikki ulkoinen data asetetaan VAIN textContent-ominaisuudella (ei innerHTML).
 * Linkeistä hyväksytään vain https://-alkuiset osoitteet (sekä paikalliset assets/-kuvat).
 */
(function () {
  const API_URL =
    "https://script.google.com/macros/s/AKfycbySaM0F55mNX2DASO8n2iaskyhpC3w6dKWfkI6aBaxmXqLA2wKHHLeN3NmrAvR_X-Lh/exec";
  const CACHE_KEY = "ldg_site_data_v2";
  const CACHE_MAX_AGE_MS = 3 * 60 * 1000; // 3 min selainvälimuisti
  const FETCH_TIMEOUT_MS = 9000;

  function safeHttpsUrl(raw) {
    if (!raw || typeof raw !== "string") return "";
    const trimmed = raw.trim();
    if (!trimmed) return "";
    try {
      const u = new URL(trimmed);
      if (u.protocol === "https:") return u.href;
    } catch (_) {
      return "";
    }
    return "";
  }

  function safeImageUrl(raw, rootPrefix) {
    if (!raw || typeof raw !== "string") return "";
    const trimmed = raw.trim();
    if (!trimmed) return "";
    if (trimmed.startsWith("https://")) {
      return safeHttpsUrl(trimmed);
    }
    // Salli vain paikalliset assets/-polut ilman ".."-siirtymiä
    if (
      (trimmed.startsWith("assets/") || trimmed.startsWith("./assets/")) &&
      !trimmed.includes("..")
    ) {
      const clean = trimmed.replace(/^\.\//, "");
      return (rootPrefix || "") + clean;
    }
    return "";
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) {
      node.textContent = String(text);
    }
    return node;
  }

  function clearNode(node) {
    while (node && node.firstChild) {
      node.removeChild(node.firstChild);
    }
  }

  // Lisää tekstin solmuun ja tekee linkit muodosta [teksti](https://… tai mailto:…). Muu jää tekstiksi.
  function appendLinkedText(node, raw) {
    const text = String(raw || "");
    let pos = 0;
    for (const m of text.matchAll(/\[([^\]]+)\]\(([^)\s]+)\)/g)) {
      const isMail = /^mailto:[^\s?]+@[^\s?]+$/i.test(m[2]);
      const href = isMail ? m[2] : safeHttpsUrl(m[2]);
      if (!href) continue;
      node.appendChild(document.createTextNode(text.slice(pos, m.index)));
      const a = el("a", "", m[1]);
      a.href = href;
      if (!isMail) {
        a.target = "_blank";
        a.rel = "noopener noreferrer";
      }
      node.appendChild(a);
      pos = m.index + m[0].length;
    }
    node.appendChild(document.createTextNode(text.slice(pos)));
    return node;
  }

  function formatDateFi(isoStr) {
    if (!isoStr || typeof isoStr !== "string") return "";
    const m = isoStr.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return isoStr.trim();
    return `${Number(m[3])}.${Number(m[2])}.${m[1]}`;
  }

  function formatDateRangeFi(startIso, endIso) {
    const s = (startIso || "").trim();
    const e = (endIso || "").trim();
    if (!s) return "";
    if (!e || e === s) return formatDateFi(s);
    const ms = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    const me = e.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (ms && me && ms[1] === me[1] && ms[2] === me[2]) {
      return `${Number(ms[3])}.–${Number(me[3])}.${Number(me[2])}.${me[1]}`;
    }
    if (ms && me && ms[1] === me[1]) {
      return `${Number(ms[3])}.${Number(ms[2])}.–${Number(me[3])}.${Number(me[2])}.${me[1]}`;
    }
    return `${formatDateFi(s)} – ${formatDateFi(e)}`;
  }

  // "2026-12-23 01:10" -> "23.12. klo 01:10"
  function formatStampFi(raw) {
    const m = String(raw || "").trim().match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}:\d{2})/);
    return m ? `${Number(m[3])}.${Number(m[2])}. klo ${m[4]}` : String(raw || "").trim();
  }

  // Käsin lisätty suunnitelma: metrix_id ei ole Metrixin kisanumero (docs/SIVUSTO.md botin repossa)
  function isPlannedComp(comp) {
    return !/^\d+$/.test(String((comp && comp.metrix_id) || "").trim());
  }

  // Kisan viimeinen päivä on mennyt (Suomen aikaa)
  function isPastComp(comp) {
    const last = String(comp.loppu_pvm || comp.pvm || "").trim()
      .replace(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/, (_, d, m, y) => `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`); // käsin lisätty rivi
    if (!/^\d{4}-\d{2}-\d{2}/.test(last)) return false;
    const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Helsinki" }).format(new Date());
    return last.slice(0, 10) < today;
  }

  function formatEuro(val) {
    if (val === undefined || val === null || val === "") return "";
    const str = String(val).trim();
    if (str.includes("€")) return str;
    return `${str} €`;
  }

  function formatNumberFi(val) {
    const num = Number(val);
    if (Number.isNaN(num)) return String(val || "");
    return num.toLocaleString("fi-FI");
  }

  function parseTulokset(raw) {
    if (!raw) return [];
    if (Array.isArray(raw)) return raw;
    if (typeof raw !== "string") return [];
    const trimmed = raw.trim();
    if (!trimmed) return [];
    try {
      const parsed = JSON.parse(trimmed);
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function buildPodiumBox(tuloksetRaw, maxDivisions) {
    const divs = parseTulokset(tuloksetRaw);
    if (!divs.length) return null;
    const box = el("div", "podium-box");
    const limit = maxDivisions ? Math.min(divs.length, maxDivisions) : divs.length;
    for (let i = 0; i < limit; i++) {
      const d = divs[i];
      if (!d || typeof d !== "object") continue;
      const wrap = el("div");
      wrap.appendChild(el("div", "podium-div-title", d.luokka || "Luokka"));
      const ul = el("ul", "podium-list");
      // Botti lähettää rivit valmiina, esim. "1. Nimi −3 (58)" tai tasatuloksessa "T2. Nimi −1 (60)".
      // Sijaa ei lisätä uudelleen, eikä listaa katkaista kolmeen: tasatuloksissa rivejä voi olla enemmän.
      const top3 = Array.isArray(d.top3) ? d.top3 : [];
      top3.forEach((entry, idx) => {
        const li = el("li");
        if (typeof entry === "string") {
          const text = entry.trim();
          li.textContent = !text || /^T?\d+\.\s/.test(text) ? text : `${idx + 1}. ${text}`;
        } else if (entry && typeof entry === "object") {
          const name = entry.nimi || entry.pelaaja || "";
          const score = entry.tulos !== undefined && entry.tulos !== "" ? ` (${entry.tulos})` : "";
          li.textContent = `${idx + 1}. ${name}${score}`;
        }
        if (li.textContent) ul.appendChild(li);
      });
      if (ul.childNodes.length) {
        wrap.appendChild(ul);
        box.appendChild(wrap);
      }
    }
    return box.childNodes.length ? box : null;
  }

  function typeLabel(tyyppi) {
    const t = String(tyyppi || "").toLowerCase();
    if (t === "viikkari") return { text: "Viikkokisa", cls: "pill pill-sun" };
    if (t === "tapahtuma") return { text: "Tapahtuma", cls: "pill pill-ok" };
    if (t === "lehti") return { text: "Lehtiartikkeli", cls: "pill pill-sand" };
    return { text: "Uutinen", cls: "pill pill-sage" };
  }

  function compGroupLabel(kat) {
    const k = String(kat || "").toLowerCase();
    if (k.startsWith("koti")) return { text: "Ahonkylä", cls: "pill pill-ok" };
    if (k === "isot") return { text: "Iso kisa", cls: "pill pill-sun" };
    if (k === "pdga") return { text: "PDGA", cls: "pill pill-sage" };
    if (k === "viikkarit") return { text: "Viikkarit", cls: "pill pill-sage" };
    return { text: kat || "Kilpailu", cls: "pill pill-sage" };
  }

  async function fetchSiteData() {
    try {
      const cachedRaw = sessionStorage.getItem(CACHE_KEY);
      if (cachedRaw) {
        const cached = JSON.parse(cachedRaw);
        if (cached && cached.ts && Date.now() - cached.ts < CACHE_MAX_AGE_MS && cached.data) {
          return cached.data;
        }
      }
    } catch (_) {
      // sessionStorage estetty tai tyhjä
    }

    const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS) : null;
    try {
      const resp = await fetch(API_URL, {
        method: "GET",
        mode: "cors",
        signal: controller ? controller.signal : undefined,
      });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const data = await resp.json();
      try {
        sessionStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), data }));
      } catch (_) {}
      return data;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  window.LDG = {
    API_URL,
    safeHttpsUrl,
    safeImageUrl,
    el,
    clearNode,
    appendLinkedText,
    formatDateFi,
    formatDateRangeFi,
    formatStampFi,
    isPlannedComp,
    isPastComp,
    formatEuro,
    formatNumberFi,
    parseTulokset,
    buildPodiumBox,
    typeLabel,
    compGroupLabel,
    fetchSiteData,
  };
})();
