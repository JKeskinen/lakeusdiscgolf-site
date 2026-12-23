/* Shared UI behaviors: scroll progress, sticky nav shadow, mobile drawer, scroll reveal */
(function () {
  const prefersReduced =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const progress = document.getElementById("scrollProgress");
  const navWrap = document.getElementById("navWrap");

  function onScroll() {
    const y = window.scrollY || window.pageYOffset || 0;
    if (navWrap) {
      navWrap.classList.toggle("scrolled", y > 10);
    }
    if (progress) {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      const pct = h > 0 ? Math.min(100, Math.max(0, (y / h) * 100)) : 0;
      progress.style.width = `${pct}%`;
    }
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // Mobile nav toggle
  const toggleBtn = document.getElementById("navToggle");
  const navLinks = document.getElementById("navLinks");
  if (toggleBtn && navLinks) {
    toggleBtn.addEventListener("click", () => {
      const open = navLinks.classList.toggle("open");
      toggleBtn.setAttribute("aria-expanded", open ? "true" : "false");
    });
    navLinks.querySelectorAll("a").forEach((a) => {
      a.addEventListener("click", () => {
        navLinks.classList.remove("open");
        toggleBtn.setAttribute("aria-expanded", "false");
      });
    });
  }

  // Esiintulo vierittäessä: .reveal = yksi lohko, [data-pop] = säiliön lapset vuorotellen.
  // Sivun avautuessa mikään ei liiku: vain näkymän alapuolella olevat osat odottavat piilossa.
  if (prefersReduced || !("IntersectionObserver" in window)) return;

  // Luku juoksee nollasta arvoonsa. Pysähtyy, jos muu koodi vaihtaa tekstin kesken.
  function countUp(node) {
    const finalText = node.textContent;
    const digits = finalText.replace(/\s/g, "");
    if (!/^\d+$/.test(digits)) return;
    const target = Number(digits);
    const start = performance.now();
    let last = finalText;
    function tick(now) {
      if (node.textContent !== last) return;
      const t = Math.min(1, Math.max(0, (now - start) / 1000));
      last = t < 1 ? Math.round(target * (1 - Math.pow(1 - t, 3))).toLocaleString("fi-FI") : finalText;
      node.textContent = last;
      if (t < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  // Ankkurilinkki tai selaimen palauttama vierityskohta ei käynnistä liikettä, vain käyttäjä
  let inputSeen = false;
  let userMoved = false;
  ["wheel", "touchmove", "keydown", "pointerdown"].forEach((type) =>
    window.addEventListener(type, () => (inputSeen = true), { once: true, passive: true, capture: true })
  );
  window.addEventListener("scroll", () => (userMoved = userMoved || inputSeen), { passive: true });

  const io = new IntersectionObserver(
    (entries) => {
      entries
        .filter((entry) => entry.isIntersecting)
        .forEach((entry, i) => {
          const node = entry.target;
          io.unobserve(node);
          node.classList.remove("pop-wait");
          if (!userMoved) return;
          node.style.setProperty("--pop-delay", `${Math.min(i, 5) * 60}ms`);
          node.classList.add("pop-in");
          if (node.parentElement && node.parentElement.hasAttribute("data-count")) {
            node.querySelectorAll(".kpi-num").forEach(countUp);
          }
        });
    },
    { rootMargin: "0px 0px -8% 0px" }
  );

  function waitIfBelow(node) {
    const hidden = !node.getClientRects().length; // esim. kaavio, joka avataan datan tultua
    if (hidden || node.getBoundingClientRect().top >= window.innerHeight) {
      node.classList.add("pop-wait");
      io.observe(node);
    }
  }

  document.querySelectorAll(".reveal, [data-pop] > *").forEach(waitIfBelow);

  // Rajapinnasta myöhemmin piirretyt lapset samalla säännöllä
  const added = new MutationObserver((records) => {
    records.forEach((r) => r.addedNodes.forEach((n) => n.nodeType === 1 && waitIfBelow(n)));
  });
  document.querySelectorAll("[data-pop]").forEach((group) => added.observe(group, { childList: true }));
})();
