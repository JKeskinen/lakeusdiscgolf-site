/* Caddiebook (/caddiebook/): väylät näkyvät heti tiedostosta data/vaylat.json,
 * ja Google-taulukon Vaylat-välilehti päivittää tiedot, kun se on haettu. */
(function () {
  const L = window.LDG;
  if (!L) return;

  const list = document.getElementById("holeList");
  const cards = new Map(); // väylän numero -> {data, li, facts, host, sign, video}
  if (!list) return;

  const validVideo = (id) => /^[\w-]{11}$/.test(String(id || ""));

  function fillHost(card) {
    const name = String(card.data.isanta || "").trim();
    L.clearNode(card.host);
    if (name) {
      card.host.append("Väyläisäntänä", L.el("strong", "", name));
    } else {
      const a = L.el("a", "", "Ota yhteyttä");
      a.href = `mailto:info@lakeusdiscgolf.com?subject=${encodeURIComponent(`Väyläisännyys, väylä ${card.data.vayla}`)}`;
      card.host.append("Väyläisäntä haussa", a);
    }
  }

  function fillVideo(card) {
    const id = String(card.data.youtube_id || "");
    if (card.playing) return; // älä katkaise katsottavaa videota
    card.video.hidden = !validVideo(id);
    if (card.video.hidden) return;
    const img = document.createElement("img");
    img.loading = "lazy";
    img.alt = "";
    img.addEventListener("error", () => img.remove());
    img.src = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
    card.video.replaceChildren(img, L.el("span", "play"));
  }

  function play(card) {
    const f = document.createElement("iframe");
    f.src = `https://www.youtube-nocookie.com/embed/${card.data.youtube_id}?autoplay=1&rel=0&playsinline=1`;
    f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    f.allowFullscreen = true;
    f.referrerPolicy = "strict-origin-when-cross-origin";
    f.title = `Väylän ${card.data.vayla} esittelyvideo`;
    // iframe ei saa olla painikkeen sisällä, joten painike vaihtuu kehykseen
    const box = L.el("div", "hole-video");
    box.appendChild(f);
    card.video.replaceWith(box);
    card.playing = true;
    f.focus();
  }

  function signPics() {
    return [...cards.values()].map((c) => ({ src: c.signSrc, alt: `Väylän ${c.data.vayla} opaste` }));
  }

  function createCard(data) {
    const n = data.vayla;
    const card = { data, li: L.el("li", "hole"), playing: false };
    card.li.id = `vayla-${n}`;
    card.signSrc = `../assets/img/caddiebook/vayla_${n}.jpg`;

    const head = L.el("div");
    card.facts = L.el("div", "hole-facts");
    head.append(L.el("h2", "", `Väylä ${n}`), card.facts);
    card.host = L.el("div", "hole-host");

    const sign = L.el("button", "hole-sign");
    sign.type = "button";
    sign.setAttribute("aria-label", `Suurenna väylän ${n} opaste`);
    const img = document.createElement("img");
    img.loading = "lazy";
    img.src = card.signSrc;
    img.alt = "";
    sign.appendChild(img);
    sign.addEventListener("click", () => L.openLightbox(signPics(), [...cards.keys()].indexOf(n), sign));

    card.video = L.el("button", "hole-video");
    card.video.type = "button";
    card.video.setAttribute("aria-label", `Toista väylän ${n} esittelyvideo`);
    card.video.addEventListener("click", () => play(card));

    card.li.append(head, card.host, sign, card.video);
    return card;
  }

  function apply(rows) {
    if (!Array.isArray(rows)) return;
    rows
      .filter((r) => r && Number.isInteger(Number(r.vayla)) && Number(r.vayla) >= 1 && Number(r.vayla) <= 18)
      .sort((a, b) => Number(a.vayla) - Number(b.vayla))
      .forEach((raw) => {
        const row = { ...raw, vayla: Number(raw.vayla) };
        let card = cards.get(row.vayla);
        if (!card) {
          if (!cards.size) L.clearNode(list);
          card = createCard(row);
          cards.set(row.vayla, card);
          list.appendChild(card.li);
        }
        card.data = { ...card.data, ...row };
        card.facts.textContent = [
          Number(card.data.par) ? `Par ${Number(card.data.par)}` : "",
          Number(card.data.pituus_m) ? `${Number(card.data.pituus_m)} m` : "",
        ]
          .filter(Boolean)
          .join(" · ");
        fillHost(card);
        const video = String(card.data.youtube_id || "");
        if (card.shownVideo !== video) {
          card.shownVideo = video;
          fillVideo(card);
        }
      });
  }

  function scrollToHash() {
    if (!window.location.hash) return true;
    const target = document.getElementById(window.location.hash.slice(1));
    if (target) target.scrollIntoView({ block: "start" });
    return Boolean(target);
  }

  async function init() {
    const live = L.fetchSiteData().catch(() => null);
    try {
      const r = await fetch("../data/vaylat.json");
      if (r.ok) apply(await r.json());
    } catch (_) {
      // taulukon tiedot voivat silti tulla
    }
    const jumped = scrollToHash();
    const data = await live;
    if (data) apply(data.vaylat);
    if (!jumped) scrollToHash();
    if (!cards.size) list.replaceChildren(L.el("li", "empty-note", "Väyliä ei saatu haettua. Yritä hetken päästä uudelleen."));
  }

  document.addEventListener("DOMContentLoaded", init);
})();
