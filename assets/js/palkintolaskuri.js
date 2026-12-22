/* Palkintolaskuri (/palkintolaskuri/): luokat Metrixin avoimesta rajapinnasta tai käsin */
(function () {
  const L = window.LDG;
  if (!L) return;
  const byId = (id) => document.getElementById(id);

  // Palkintojen jako sijoituksittain. Rivin pituus = palkittavien määrä (1–25 ja 28–40).
  const SHARES = [
    [1],
    [0.5617, 0.4383],
    [0.4073, 0.3178, 0.2749],
    [0.3263, 0.2547, 0.2203, 0.1987],
    [0.2757, 0.2152, 0.1861, 0.1679, 0.155],
    [0.2408, 0.1879, 0.1625, 0.1466, 0.1354, 0.1268],
    [0.215, 0.1678, 0.1451, 0.1309, 0.1209, 0.1132, 0.1072],
    [0.195, 0.1522, 0.1317, 0.1188, 0.1097, 0.1027, 0.0972, 0.0927],
    [0.1791, 0.1398, 0.1209, 0.1091, 0.1007, 0.0944, 0.0893, 0.0851, 0.0816],
    [0.1661, 0.1296, 0.1121, 0.1011, 0.0934, 0.0875, 0.0828, 0.0789, 0.0757, 0.0729],
    [0.1551, 0.1211, 0.1047, 0.0945, 0.0872, 0.0817, 0.0773, 0.0737, 0.0707, 0.0681, 0.0658],
    [0.1458, 0.1138, 0.0984, 0.0888, 0.082, 0.0768, 0.0727, 0.0693, 0.0665, 0.064, 0.0618, 0.06],
    [0.1378, 0.1075, 0.093, 0.0839, 0.0735, 0.0701, 0.0687, 0.0655, 0.0628, 0.0605, 0.0584, 0.0567, 0.0551],
    [0.1308, 0.1021, 0.0883, 0.0797, 0.067, 0.0627, 0.0614, 0.0596, 0.0574, 0.0555, 0.0538, 0.0523, 0.0509, 0.0473],
    [0.1246, 0.0972, 0.0841, 0.0759, 0.0642, 0.0601, 0.0594, 0.0582, 0.0569, 0.0553, 0.0538, 0.0523, 0.0509, 0.0485, 0.0473],
    [0.1191, 0.0929, 0.0804, 0.0725, 0.0594, 0.0578, 0.0573, 0.0562, 0.0547, 0.0533, 0.0519, 0.0508, 0.0492, 0.0485, 0.0473, 0.0442],
    [0.1142, 0.0891, 0.0771, 0.0695, 0.0573, 0.0557, 0.0554, 0.0546, 0.0537, 0.0521, 0.0519, 0.0508, 0.0492, 0.0485, 0.0473, 0.0442, 0.0414],
    [0.1097, 0.0856, 0.0741, 0.0668, 0.0554, 0.0537, 0.0537, 0.0531, 0.0527, 0.0513, 0.0503, 0.0492, 0.0485, 0.0476, 0.0462, 0.0448, 0.0436, 0.0414],
    [0.1057, 0.0825, 0.0713, 0.0644, 0.0537, 0.0519, 0.0519, 0.0515, 0.0511, 0.0499, 0.0494, 0.0485, 0.0476, 0.0476, 0.0462, 0.0448, 0.0436, 0.0414, 0.039],
    [0.102, 0.0796, 0.0688, 0.0621, 0.0506, 0.0488, 0.0488, 0.0486, 0.0485, 0.0475, 0.0474, 0.0469, 0.0462, 0.0454, 0.044, 0.0427, 0.0416, 0.0398, 0.039, 0.0369],
    [0.0986, 0.0769, 0.0666, 0.06, 0.0488, 0.0474, 0.0474, 0.0473, 0.0473, 0.0465, 0.0461, 0.0454, 0.044, 0.0435, 0.0422, 0.041, 0.0398, 0.0381, 0.0371, 0.0369, 0.0349],
    [0.0955, 0.0745, 0.0645, 0.0581, 0.0461, 0.045, 0.045, 0.045, 0.045, 0.0443, 0.0441, 0.0435, 0.0422, 0.0416, 0.0407, 0.0398, 0.0388, 0.0371, 0.036, 0.0349, 0.0332, 0.0316],
    [0.0926, 0.0723, 0.0625, 0.0564, 0.0433, 0.0422, 0.0422, 0.0422, 0.0422, 0.0416, 0.0414, 0.041, 0.0407, 0.0401, 0.0394, 0.0388, 0.0381, 0.0371, 0.036, 0.0349, 0.0332, 0.0316, 0.0302],
    [0.0899, 0.0702, 0.0607, 0.0548, 0.0406, 0.0395, 0.0395, 0.0395, 0.0395, 0.0391, 0.039, 0.0384, 0.0381, 0.0376, 0.0371, 0.0366, 0.036, 0.0359, 0.035, 0.034, 0.0332, 0.0316, 0.0302, 0.0289],
    [0.0874, 0.0682, 0.059, 0.0533, 0.0384, 0.037, 0.037, 0.037, 0.037, 0.0367, 0.0366, 0.0359, 0.0359, 0.0356, 0.0354, 0.0351, 0.0349, 0.0349, 0.034, 0.0332, 0.0324, 0.0316, 0.0302, 0.0289, 0.0276],
    [0.0852, 0.0664, 0.0574, 0.0519, 0.037, 0.036, 0.036, 0.0359, 0.0357, 0.0354, 0.035, 0.0347, 0.0344, 0.0342, 0.034, 0.0338, 0.0336, 0.0334, 0.0332, 0.033, 0.0328, 0.0326, 0.0324, 0.0322, 0.032, 0.0318, 0.0316, 0.0309],
    [0.0832, 0.0647, 0.056, 0.0506, 0.0359, 0.0349, 0.0349, 0.0348, 0.0346, 0.0343, 0.034, 0.0338, 0.0336, 0.0334, 0.0332, 0.033, 0.0328, 0.0326, 0.0324, 0.0322, 0.032, 0.0318, 0.0316, 0.0314, 0.0312, 0.031, 0.0308, 0.0306, 0.0304],
    [0.0813, 0.0632, 0.0547, 0.0494, 0.0349, 0.034, 0.034, 0.0339, 0.0337, 0.0334, 0.0332, 0.033, 0.0328, 0.0326, 0.0324, 0.0322, 0.032, 0.0318, 0.0316, 0.0314, 0.0312, 0.031, 0.0308, 0.0306, 0.0304, 0.0302, 0.03, 0.0298, 0.0296, 0.0294],
    [0.0796, 0.0618, 0.0535, 0.0483, 0.034, 0.0331, 0.0331, 0.033, 0.0328, 0.0326, 0.0324, 0.0322, 0.032, 0.0318, 0.0316, 0.0314, 0.0312, 0.031, 0.0308, 0.0306, 0.0304, 0.0302, 0.03, 0.0298, 0.0296, 0.0294, 0.0292, 0.029, 0.0288, 0.0286, 0.0284],
    [0.078, 0.0605, 0.0523, 0.0473, 0.0331, 0.0323, 0.0323, 0.0322, 0.032, 0.0318, 0.0316, 0.0314, 0.0312, 0.031, 0.0308, 0.0306, 0.0304, 0.0302, 0.03, 0.0298, 0.0296, 0.0294, 0.0292, 0.029, 0.0288, 0.0286, 0.0284, 0.0282, 0.028, 0.0278, 0.0276, 0.0274],
    [0.0765, 0.0593, 0.0513, 0.0464, 0.0323, 0.0315, 0.0315, 0.0314, 0.0312, 0.031, 0.0308, 0.0306, 0.0304, 0.0302, 0.03, 0.0298, 0.0296, 0.0294, 0.0292, 0.029, 0.0288, 0.0286, 0.0284, 0.0282, 0.028, 0.0278, 0.0276, 0.0274, 0.0272, 0.027, 0.0268, 0.0266, 0.0264],
    [0.075, 0.0581, 0.0502, 0.0455, 0.0315, 0.0308, 0.0308, 0.0307, 0.0305, 0.0303, 0.0301, 0.0299, 0.0297, 0.0295, 0.0293, 0.0291, 0.0289, 0.0287, 0.0285, 0.0283, 0.0281, 0.0279, 0.0277, 0.0275, 0.0273, 0.0271, 0.0269, 0.0267, 0.0265, 0.0263, 0.0261, 0.0259, 0.0257, 0.0255],
    [0.0736, 0.057, 0.0492, 0.0446, 0.0307, 0.03, 0.03, 0.0299, 0.0297, 0.0295, 0.0293, 0.0291, 0.0289, 0.0287, 0.0285, 0.0283, 0.0281, 0.0279, 0.0277, 0.0275, 0.0273, 0.0271, 0.0269, 0.0267, 0.0265, 0.0263, 0.0261, 0.0259, 0.0257, 0.0255, 0.0253, 0.0251, 0.0249, 0.0247, 0.0245],
    [0.0723, 0.0559, 0.0483, 0.0438, 0.0299, 0.0292, 0.0292, 0.0291, 0.0289, 0.0287, 0.0285, 0.0283, 0.0281, 0.0279, 0.0277, 0.0275, 0.0273, 0.0271, 0.0269, 0.0267, 0.0265, 0.0263, 0.0261, 0.0259, 0.0257, 0.0255, 0.0253, 0.0251, 0.0249, 0.0247, 0.0245, 0.0243, 0.0241, 0.0239, 0.0237, 0.0235],
    [0.071, 0.0549, 0.0474, 0.043, 0.0292, 0.0285, 0.0285, 0.0284, 0.0282, 0.028, 0.0278, 0.0276, 0.0274, 0.0272, 0.027, 0.0268, 0.0266, 0.0264, 0.0262, 0.026, 0.0258, 0.0256, 0.0254, 0.0252, 0.025, 0.0248, 0.0246, 0.0244, 0.0242, 0.024, 0.0238, 0.0236, 0.0234, 0.0232, 0.023, 0.0228, 0.0226],
    [0.0699, 0.0539, 0.0466, 0.0423, 0.0285, 0.0279, 0.0279, 0.0278, 0.0276, 0.0274, 0.0272, 0.027, 0.0268, 0.0266, 0.0264, 0.0262, 0.026, 0.0258, 0.0256, 0.0254, 0.0252, 0.025, 0.0248, 0.0246, 0.0244, 0.0242, 0.024, 0.0238, 0.0236, 0.0234, 0.0232, 0.023, 0.0228, 0.0226, 0.0224, 0.0222, 0.022, 0.0218],
    [0.0688, 0.053, 0.0458, 0.0416, 0.0278, 0.0272, 0.0272, 0.0271, 0.0269, 0.0267, 0.0265, 0.0263, 0.0261, 0.0259, 0.0257, 0.0255, 0.0253, 0.0251, 0.0249, 0.0247, 0.0245, 0.0243, 0.0241, 0.0239, 0.0237, 0.0235, 0.0233, 0.0231, 0.0229, 0.0227, 0.0225, 0.0223, 0.0221, 0.0219, 0.0217, 0.0215, 0.0213, 0.0211, 0.0209],
    [0.0678, 0.0522, 0.0451, 0.041, 0.0271, 0.0265, 0.0265, 0.0264, 0.0262, 0.026, 0.0258, 0.0256, 0.0254, 0.0252, 0.025, 0.0248, 0.0246, 0.0244, 0.0242, 0.024, 0.0238, 0.0236, 0.0234, 0.0232, 0.023, 0.0228, 0.0226, 0.0224, 0.0222, 0.022, 0.0218, 0.0216, 0.0214, 0.0212, 0.021, 0.0208, 0.0206, 0.0204, 0.0202, 0.02],
  ];

  // Jako n palkittavalle. Osuudet skaalataan niin, että niiden summa on aina tasan 100 %.
  function sharesFor(n) {
    const row = SHARES.find((r) => r.length >= n);
    const part = row ? row.slice(0, n) : new Array(n).fill(1);
    const sum = part.reduce((a, b) => a + b, 0);
    return part.map((p) => p / sum);
  }

  function prizes({ players, fee, payout, field, round, amLimit }) {
    const pot = Math.floor((players * fee * payout) / 100);
    const winners = Math.max(1, Math.floor((players * field) / 100));
    const list = sharesFor(winners).map((s) => {
      const p = amLimit ? Math.min(pot * s, fee * 4) : pot * s;
      if (!round) return Math.round(p * 10) / 10;
      const up = Math.ceil(p / 5) * 5;
      // Pyöristys ylös ei saa rikkoa amatöörien enimmäispalkintoa
      return up - p > 2 || (amLimit && up > fee * 4) ? up - 5 : up;
    });
    return { pot, list };
  }

  const isAmateur = (name) => /amat|\bam\b|^[MF][AJ]\d/i.test(name);

  let classes = [];
  let compName = "";
  const euro = (n) => `${n.toLocaleString("fi-FI")} €`;

  function settings() {
    const num = (id, min, max, def) => {
      const v = parseFloat(byId(id).value.replace(",", "."));
      return Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : def;
    };
    return { fee: num("fee", 0, 1000, 0), payout: num("payout", 1, 100, 70), field: num("field", 1, 100, 25), round: byId("round").checked };
  }

  function render() {
    const s = settings();
    const out = byId("payoutList");
    L.clearNode(out);
    if (!classes.length) return;
    if (compName) out.appendChild(L.el("h2", "section-title", compName));
    classes.forEach((c, i) => {
      const { pot, list } = prizes({ ...s, players: c.players, amLimit: c.am });
      const card = L.el("div", "card");
      card.appendChild(L.el("h3", "", `${c.name}: ${c.players} ${c.players === 1 ? "pelaaja" : "pelaajaa"}`));

      const table = L.el("table", "payout-table");
      const head = document.createElement("tr");
      head.append(L.el("th", "", "Sija"), L.el("th", "", "Palkinto"));
      const thead = document.createElement("thead");
      thead.appendChild(head);
      const body = document.createElement("tbody");
      list.forEach((p, k) => {
        const tr = document.createElement("tr");
        tr.append(L.el("td", "", `${k + 1}.`), L.el("td", "", euro(p)));
        body.appendChild(tr);
      });
      table.append(thead, body);

      const paid = list.reduce((a, b) => a + b, 0);
      const income = c.players * s.fee;
      const info = L.el(
        "p",
        "chart-note",
        `Kisamaksut ${euro(income)}, palkintoihin varattu ${euro(pot)}, jaetaan ${euro(Math.round(paid * 10) / 10)}${income ? ` (${Math.round((100 * paid) / income)} %)` : ""}.`
      );

      const label = L.el("label", "check");
      const box = document.createElement("input");
      box.type = "checkbox";
      box.checked = c.am;
      box.addEventListener("change", () => {
        c.am = box.checked;
        render();
        byId("payoutList").querySelectorAll('input[type="checkbox"]')[i].focus();
      });
      label.append(box, " Amatööriluokka (palkinto enintään 4 × kisamaksu)");
      const del = L.el("button", "filter-btn", "Poista luokka");
      del.type = "button";
      del.setAttribute("aria-label", `Poista luokka ${c.name}`);
      del.addEventListener("click", () => {
        classes.splice(i, 1);
        if (!classes.length) compName = "";
        render();
      });
      card.append(table, info, label, del);
      out.appendChild(card);
    });
  }

  function parseId(raw) {
    const m = String(raw).trim().match(/^(?:https?:\/\/)?(?:www\.)?discgolfmetrix\.com\/(?:.*[?&]id=)?(\d+)|^(\d+)$/i);
    return m ? m[1] || m[2] : "";
  }

  // Metrix palauttaa nimissä HTML-merkkejä (&rarr;). Muunnos tekstiksi, sivulle vain textContentilla.
  function decode(text) {
    return new DOMParser().parseFromString(String(text || ""), "text/html").documentElement.textContent.trim();
  }

  async function fetchClasses(id) {
    const r = await fetch(`https://discgolfmetrix.com/api.php?content=result&id=${id}`);
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const comp = (await r.json()).Competition;
    if (!comp) return null;
    // Monen kierroksen kisassa pelaajat ovat kierroksilla: sama pelaaja lasketaan kerran
    const rounds = (comp.SubCompetitions || []).filter((s) => Array.isArray(s.Results) && s.Results.length);
    const sources = Array.isArray(comp.Results) && comp.Results.length ? [comp] : rounds;
    const byClass = new Map();
    sources.forEach((src) =>
      src.Results.forEach((p) => {
        const name = decode(p.ClassName) || "Ei luokkaa";
        if (!byClass.has(name)) byClass.set(name, new Set());
        byClass.get(name).add(p.UserID ? `id${p.UserID}` : `n${p.Name}`);
      })
    );
    return { name: decode(comp.Name), classes: [...byClass].map(([name, set]) => ({ name, players: set.size, am: isAmateur(name) })) };
  }

  document.addEventListener("DOMContentLoaded", () => {
    const status = (t) => (byId("calcStatus").textContent = t);

    byId("metrixForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const id = parseId(byId("metrixUrl").value);
      if (!id) {
        status("Anna Metrix-kisan osoite, esimerkiksi https://discgolfmetrix.com/3796390.");
        return;
      }
      status("Haetaan luokkia…");
      try {
        const res = await fetchClasses(id);
        if (!res) {
          status("Metrix ei anna tämän kisan tietoja. Yli vuoden vanhoja kisoja ei voi hakea. Voit lisätä luokat itse.");
          return;
        }
        if (!res.classes.length) {
          status(`Kisassa "${res.name}" ei ole vielä osallistujia. Voit lisätä luokat itse.`);
          return;
        }
        classes = res.classes;
        compName = res.name;
        status("");
        render();
      } catch (_) {
        status("Metrix ei vastannut. Yritä uudelleen tai lisää luokat itse.");
      }
    });

    byId("classForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const players = Math.floor(Number(byId("classCount").value));
      if (!(players >= 1 && players <= 500)) return;
      const name = byId("className").value.trim() || `Luokka ${classes.length + 1}`;
      classes.push({ name, players, am: isAmateur(name) });
      byId("className").value = "";
      byId("classCount").value = "";
      byId("className").focus();
      status("");
      render();
    });

    byId("payoutSettings").addEventListener("input", render);
  });
})();
