/* Löytökiekot (/loytokiekot/): palauttamattomat kiekot Google-taulukon Loytokiekot-välilehdeltä */
(function () {
  const L = window.LDG;
  const list = document.getElementById("discList");
  if (!L || !list) return;

  const note = (text) => list.replaceChildren(L.el("li", "empty-note", text));

  async function init() {
    let rows;
    try {
      rows = (await L.fetchSiteData()).loytokiekot;
    } catch (_) {
      rows = null;
    }
    if (!Array.isArray(rows)) {
      note("Löytökiekkoja ei saatu haettua. Yritä hetken päästä uudelleen.");
      return;
    }
    if (!rows.length) {
      note("Listalla ei ole juuri nyt löytökiekkoja. Kysy silti sähköpostilla, jos kiekkosi katosi radalle.");
      return;
    }
    list.replaceChildren(
      ...rows
        .slice()
        .sort((a, b) => String(b.pvm || "").localeCompare(String(a.pvm || "")))
        .map((disc) => {
          const li = L.el("li", "card");
          li.appendChild(L.el("h2", "", disc.valmistaja_malli || "Kiekko"));
          const facts = [
            disc.vari ? `Väri: ${disc.vari}` : "",
            disc.vayla ? `Löytyi väylältä ${disc.vayla}` : "",
            disc.pvm ? `Löytöpäivä ${L.formatDateFi(String(disc.pvm))}` : "",
          ].filter(Boolean);
          facts.forEach((f) => li.appendChild(L.el("div", "disc-fact", f)));
          return li;
        })
    );
  }

  document.addEventListener("DOMContentLoaded", init);
})();
