/* Kuvan suurennus kaikille sivuille: LDG.openLightbox([{src, alt}], aloituskuva, avannutPainike)
 * Kuvan tilalla voi olla video: {video: upotusosoite, alt} */
(function () {
  const L = window.LDG;
  if (!L) return;

  function navButton(cls, label, text) {
    const b = L.el("button", cls, text);
    b.type = "button";
    b.setAttribute("aria-label", label);
    return b;
  }

  const lightbox = L.el("div", "lightbox");
  lightbox.setAttribute("role", "dialog");
  lightbox.setAttribute("aria-modal", "true");
  lightbox.setAttribute("aria-hidden", "true");
  lightbox.setAttribute("aria-label", "Suurennettu näkymä");
  const lightboxClose = navButton("lightbox-close", "Sulje", "×");
  const lightboxPrev = navButton("lightbox-nav prev", "Edellinen kuva", "‹");
  const lightboxNext = navButton("lightbox-nav next", "Seuraava kuva", "›");
  const figure = document.createElement("figure");
  const lightboxImg = document.createElement("img");
  const lightboxCaption = document.createElement("figcaption");
  lightboxCaption.setAttribute("aria-live", "polite");
  figure.append(lightboxImg, lightboxCaption);
  lightbox.append(lightboxClose, lightboxPrev, figure, lightboxNext);
  document.body.appendChild(lightbox);

  let shown = [];
  let shownIdx = 0;
  let openerBtn = null;

  function videoFrame(src, title) {
    const f = document.createElement("iframe");
    f.src = src;
    f.title = title;
    f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    f.allowFullscreen = true;
    f.referrerPolicy = "strict-origin-when-cross-origin";
    return f;
  }

  function showImage(idx) {
    shownIdx = (idx + shown.length) % shown.length;
    const pic = shown[shownIdx];
    if (pic.video) {
      figure.firstChild.replaceWith(videoFrame(pic.video, pic.alt));
    } else {
      lightboxImg.src = pic.src;
      lightboxImg.alt = pic.alt;
      figure.firstChild.replaceWith(lightboxImg);
    }
    lightboxCaption.textContent =
      shown.length > 1 ? `${pic.alt} (${shownIdx + 1}/${shown.length})` : pic.alt;
  }

  function openLightbox(pics, idx, opener) {
    shown = pics;
    openerBtn = opener;
    [lightboxPrev, lightboxNext].forEach((b) => {
      b.hidden = pics.length < 2;
    });
    lightbox.classList.toggle("has-nav", pics.length > 1);
    showImage(idx);
    lightbox.classList.add("open");
    lightbox.setAttribute("aria-hidden", "false");
    lightboxClose.focus();
  }

  function isOpen() {
    return lightbox.classList.contains("open");
  }

  function closeLightbox() {
    if (!isOpen()) return;
    // Avannut painike on voitu rakentaa uudelleen sillä välin
    const part = openerBtn && !openerBtn.isConnected && openerBtn.dataset.part;
    const target = part ? document.querySelector(`[data-part="${part}"]`) : openerBtn;
    if (target) target.focus();
    lightbox.classList.remove("open");
    lightbox.setAttribute("aria-hidden", "true");
    lightboxImg.removeAttribute("src");
    figure.firstChild.replaceWith(lightboxImg); // poistaa videon, jolloin toisto loppuu
  }

  lightboxClose.addEventListener("click", closeLightbox);
  lightboxPrev.addEventListener("click", () => showImage(shownIdx - 1));
  lightboxNext.addEventListener("click", () => showImage(shownIdx + 1));
  lightbox.addEventListener("click", (e) => {
    if (e.target === lightbox) closeLightbox();
  });
  document.addEventListener("keydown", (e) => {
    if (!isOpen()) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowLeft") showImage(shownIdx - 1);
    if (e.key === "ArrowRight") showImage(shownIdx + 1);
    if (e.key === "Tab") {
      // Pidä kohdistus avoimen kuvan painikkeissa
      const btns = [lightboxClose, lightboxPrev, lightboxNext, figure.querySelector("iframe")].filter((b) => b && !b.hidden);
      const step = e.shiftKey ? -1 : 1;
      const at = btns.indexOf(document.activeElement);
      btns[(at + step + btns.length) % btns.length].focus();
      e.preventDefault();
    }
  });

  L.openLightbox = openLightbox;
  L.videoFrame = videoFrame;
})();
