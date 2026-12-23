/* Väyläisännät ja kumppanit (/kumppanit/): HTML:n isännät päivitetään taulukon vaylat-tiedoista.
 * Sama isäntä -> logokortti jää. Uusi tai vaihtunut nimi -> kortti pelkällä nimellä, jotta väärä logo ei jää näkyviin.
 * Uuden logon lisäys: kortti kumppanit/index.html-tiedostoon (data-vayla ja data-isanta kuten taulukossa). */
(function () {
  const L = window.LDG;
  const hosts = document.getElementById("hostGrid");
  const free = document.getElementById("freeHoles");
  if (!L || !hosts || !free) return;

  // Esitteen sivut avautuvat suurennukseen
  const pages = [...document.querySelectorAll("#brochure a")];
  const pics = pages.map((a) => ({ src: a.href, alt: "Väyläisännyys-esite" }));
  pages.forEach((a, i) => a.addEventListener("click", (e) => {
    if (!L.openLightbox || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    L.openLightbox(pics, i, a);
  }));

  const key = (name) => String(name || "").trim().normalize("NFC").toLowerCase();
  const url = (n) => `../caddiebook/#vayla-${n}`;

  function hostCard(n, name) {
    const card = L.el("a", "card host-card");
    card.href = url(n);
    card.dataset.vayla = n;
    card.dataset.isanta = name;
    card.append(L.el("span", "host-logo host-name-only", name), L.el("span", "host-hole", `Väylä ${n}`), L.el("strong", "", name));
    return card;
  }

  function freeLink(n) {
    const link = L.el("a", "free-hole", n);
    link.href = url(n);
    link.dataset.vayla = n;
    link.setAttribute("aria-label", `Väylä ${n}, vapaa`);
    return link;
  }

  // Vaihtaa solmut vain, jos jokin muuttui, jotta sivu ei välähdä
  function replaceIfChanged(node, next) {
    if (next.length === node.children.length && next.every((n, i) => n === node.children[i])) return;
    node.replaceChildren(...next);
  }

  function render(vaylat) {
    if (!Array.isArray(vaylat)) return;
    const names = new Map();
    vaylat.forEach((v) => {
      const n = Number(v && v.vayla);
      if (Number.isInteger(n) && n >= 1 && n <= 18) names.set(n, String(v.isanta || "").trim());
    });
    if (names.size !== 18) return; // vajaa vastaus: pidetään HTML:n tiedot

    const cards = new Map([...hosts.children].map((c) => [Number(c.dataset.vayla), c]));
    const links = new Map([...free.children].map((c) => [Number(c.dataset.vayla), c]));
    const nextHosts = [];
    const nextFree = [];
    [...names.keys()].sort((a, b) => a - b).forEach((n) => {
      const name = names.get(n);
      if (!name) {
        nextFree.push(links.get(n) || freeLink(n));
        return;
      }
      const card = cards.get(n);
      nextHosts.push(card && key(card.dataset.isanta) === key(name) ? card : hostCard(n, name));
    });
    replaceIfChanged(hosts, nextHosts);
    replaceIfChanged(free, nextFree);
    document.getElementById("vapaat").hidden = !nextFree.length;
  }

  L.fetchSiteData()
    .then((data) => render(data && data.vaylat))
    .catch(() => {}); // HTML:n tiedot jäävät näkyviin
})();
