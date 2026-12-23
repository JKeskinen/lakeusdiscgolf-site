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
  // Myös myöhemmin rajapinnasta piirretyt lapset ponnahtavat esiin.
  const popGroups = document.querySelectorAll("[data-pop]");
  if (prefersReduced || !("IntersectionObserver" in window)) {
    document.documentElement.classList.remove("js"); // kaikki näkyviin heti
    return;
  }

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

  const io = new IntersectionObserver(
    (entries) => {
      entries
        .filter((entry) => entry.isIntersecting)
        .forEach((entry, i) => {
          const node = entry.target;
          io.unobserve(node);
          node.style.setProperty("--pop-delay", `${Math.min(i, 6) * 80}ms`);
          node.classList.add("visible");
          const group = node.parentElement;
          if (group && group.hasAttribute("data-pop") && !node.classList.contains("empty-note")) {
            group.classList.add("shown");
          }
          if (group && group.hasAttribute("data-count")) {
            node.querySelectorAll(".kpi-num").forEach(countUp);
          }
        });
    },
    { rootMargin: "0px 0px -8% 0px" }
  );
  document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

  const added = new MutationObserver((records) => {
    records.forEach((r) =>
      r.addedNodes.forEach((n) => {
        if (n.nodeType !== 1) return;
        // Jo näkyvissä olleen sisällön päivitys ei vilku eikä ponnahda uudelleen
        if (r.target.classList.contains("shown")) n.classList.add("settled");
        else io.observe(n);
      })
    );
  });
  popGroups.forEach((group) => {
    Array.from(group.children).forEach((el) => io.observe(el));
    added.observe(group, { childList: true });
  });

  // Hakukenttään kirjoitettaessa lista piirtyy joka painalluksella: ei ponnahduksia enää silloin
  document.addEventListener(
    "input",
    () => popGroups.forEach((group) => group.removeAttribute("data-pop")),
    { once: true, capture: true }
  );
})();
