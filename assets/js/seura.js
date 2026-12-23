/* Seura ja jäsenyys (/seura/): HTML:n oletukset korvataan taulukon tila-avaimilla, jos ne on täytetty */
(function () {
  const L = window.LDG;
  if (!L) return;

  // Edun nimen alku -> osoite. Tuntematon etu näkyy pelkkänä tekstinä.
  const PERK_LINKS = [
    ["prisma", "https://www.prisma.fi/myymalat/516242633"],
    ["powergrip", "https://powergrip.fi/"],
    ["discraftstore", "https://www.discraftstore.fi/"],
    ["discsport", "https://discsport.se/"],
    ["rocketdiscs", "https://rocketdiscs.com/"],
    ["discgolfmonster", "https://discgolfmonster.fi/"],
    ["palon", "https://palon.fi/"],
    ["elonen", "https://elonen.fi/toimipisteet/artessa-leipomo-ideapark-seinajoki"],
  ];

  const text = (v) => (v === undefined || v === null ? "" : String(v).trim());
  const list = (v) => text(v).split("|").map((s) => s.trim()).filter(Boolean);

  // Seuran osoite nimestä: Ari-Pekka Orava -> ari.pekka.orava@lakeusdiscgolf.com. Pelkkä yksi sana ei ole nimi.
  function clubEmail(name) {
    const parts = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().match(/[a-z]+/g) || [];
    return parts.length > 1 ? `${parts.join(".")}@lakeusdiscgolf.com` : "";
  }

  function mailLink(email) {
    const a = L.el("a", "text-link");
    a.href = `mailto:${email}`;
    a.append(email.split("@")[0], document.createElement("wbr"), `@${email.split("@")[1]}`);
    return a;
  }

  function boardItem(name) {
    const li = L.el("li", "board-person");
    li.appendChild(L.el("span", "", name));
    const email = clubEmail(name);
    if (email) li.appendChild(mailLink(email));
    return li;
  }

  function perkItem(name) {
    const known = PERK_LINKS.find(([key]) => name.toLowerCase().startsWith(key));
    const node = L.el(known ? "a" : "span", "card", known ? `${name} ↗` : name);
    if (known) {
      node.href = known[1];
      node.target = "_blank";
      node.rel = "noopener noreferrer";
    }
    const li = L.el("li");
    li.appendChild(node);
    return li;
  }

  // Piirretään uudelleen vain, jos sisältö muuttuu, jotta lista ei välähdä
  function renderList(id, items, build) {
    const node = document.getElementById(id);
    if (!node || !items.length) return;
    const fresh = items.map(build);
    if (fresh.map((n) => n.textContent).join("|") === [...node.children].map((n) => n.textContent).join("|")) return;
    L.clearNode(node);
    node.append(...fresh);
  }

  function render(tila) {
    if (!tila || typeof tila !== "object") return;
    document.querySelectorAll("[data-tila]").forEach((node) => {
      const value = text(tila[node.dataset.tila]);
      if (value) node.textContent = "euro" in node.dataset ? L.formatEuro(value) : value;
    });
    document.querySelectorAll("[data-tila-href]").forEach((node) => {
      const url = L.safeHttpsUrl(tila[node.dataset.tilaHref]);
      if (url) node.href = url;
    });
    renderList("boardMembers", list(tila.hallitus_jasenet), boardItem);
    // Puheenjohtaja, sihteeri ja rahastonhoitaja: nimi vaihtui jo yllä, vaihdetaan osoite
    document.querySelectorAll("dd.board-person").forEach((dd) => {
      const email = clubEmail(dd.querySelector("span").textContent);
      const old = dd.querySelector("a");
      if (old && old.textContent === email) return;
      if (old) old.remove();
      if (email) dd.appendChild(mailLink(email));
    });
    renderList("perkList", list(tila.jasenedut), perkItem);
  }

  // Maksutavan valinta; osoite #mobilepay avaa suoraan MobilePay-ohjeen
  const tabs = [...document.querySelectorAll("#payTabs .filter-btn")];
  function selectPay(key) {
    tabs.forEach((btn) => {
      const on = btn.dataset.pay === key;
      btn.classList.toggle("active", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
      document.getElementById(btn.dataset.pay).hidden = !on;
    });
  }
  function openFromHash() {
    const key = location.hash.slice(1);
    if (!tabs.some((btn) => btn.dataset.pay === key)) return;
    selectPay(key);
    document.getElementById(key).scrollIntoView();
  }
  tabs.forEach((btn) => btn.addEventListener("click", () => selectPay(btn.dataset.pay)));
  // Sama linkki toiseen kertaan ei muuta osoitetta, joten kuunnellaan myös klikkaus
  document.querySelectorAll('a[href="#tilisiirto"]').forEach((a) => a.addEventListener("click", () => setTimeout(openFromHash)));
  window.addEventListener("hashchange", openFromHash);
  openFromHash();

  L.fetchSiteData()
    .then((data) => render(data && data.tila))
    .catch(() => {}); // HTML:n oletukset jäävät näkyviin
})();
