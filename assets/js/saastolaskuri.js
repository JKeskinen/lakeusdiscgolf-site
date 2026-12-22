/* Säästölaskuri (/saastolaskuri/): jäsenalennusten säästö. Lista tallentuu vain selaimeen. */
(function () {
  const L = window.LDG;
  if (!L) return;
  const KEY = "ldg_saastolaskuri";
  const byId = (id) => document.getElementById(id);
  const euro = (n) => n.toLocaleString("fi-FI", { style: "currency", currency: "EUR" });
  let items = [];

  function valid(it) {
    return (
      it && typeof it.name === "string" && it.name.trim() &&
      Number.isInteger(it.count) && it.count > 0 &&
      Number.isFinite(it.price) && it.price > 0 &&
      Number.isFinite(it.pct) && it.pct >= 0 && it.pct <= 100
    );
  }

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || "[]");
      items = Array.isArray(saved) ? saved.filter(valid) : [];
    } catch (_) {
      items = [];
    }
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(items));
    } catch (_) {
      // selain ei salli tallennusta, laskuri toimii silti
    }
  }

  function render() {
    byId("itemList").replaceChildren(
      ...items.map((it, i) => {
        const total = it.count * it.price;
        const li = L.el("li", "card");
        const text = L.el("div");
        text.append(
          L.el("strong", "", it.name),
          L.el("div", "disc-fact", `${it.count} kpl × ${euro(it.price)} = ${euro(total)}, säästö ${euro((total * it.pct) / 100)} (${it.pct} %)`)
        );
        const del = L.el("button", "filter-btn", "Poista");
        del.type = "button";
        del.setAttribute("aria-label", `Poista ${it.name}`);
        del.addEventListener("click", () => {
          items.splice(i, 1);
          save();
          render();
        });
        li.append(text, del);
        return li;
      })
    );
    const total = items.reduce((s, it) => s + it.count * it.price, 0);
    const saved = items.reduce((s, it) => s + (it.count * it.price * it.pct) / 100, 0);
    byId("savingKpis").replaceChildren(
      ...[
        ["Säästät", saved, true],
        ["Ilman alennusta", total, false],
        ["Maksat", total - saved, false],
      ].map(([label, value, gold]) => {
        const card = L.el("div", gold ? "kpi-card record" : "kpi-card");
        card.append(L.el("div", "kpi-num", euro(value)), L.el("div", "kpi-label", label));
        return card;
      })
    );
    byId("clearItems").hidden = !items.length;
  }

  document.addEventListener("DOMContentLoaded", () => {
    load();
    render();
    byId("itemForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const it = {
        name: byId("itemName").value.trim(),
        count: Number(byId("itemCount").value),
        price: Number(byId("itemPrice").value.trim().replace(",", ".")),
        pct: Number(byId("itemPct").value),
      };
      const ok = valid(it);
      byId("itemPrice").setCustomValidity(ok ? "" : "Anna hinta numeroina, esimerkiksi 12,50.");
      if (!ok) {
        byId("itemPrice").reportValidity();
        return;
      }
      items.push(it);
      save();
      render();
      byId("itemName").value = "";
      byId("itemPrice").value = "";
      byId("itemName").focus();
    });
    byId("itemPrice").addEventListener("input", () => byId("itemPrice").setCustomValidity(""));
    byId("clearItems").addEventListener("click", () => {
      items = [];
      save();
      render();
    });
  });
})();
