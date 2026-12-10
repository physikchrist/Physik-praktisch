(() => {
  const K = "physikpraktisch:";
  const checks = [...document.querySelectorAll("[data-station-check]")];
  const journals = [...document.querySelectorAll("[data-journal]")];
  const output = document.querySelector("#summary-output");
  const saveState = document.querySelector("#save-state");

  const labelFor = (el) => {
    const field = el.closest(".field");
    return field?.querySelector("label, .field-title")?.textContent.trim() || el.dataset.journal;
  };

  function update() {
    const req = checks.filter(x => x.dataset.type === "required");
    const cho = checks.filter(x => x.dataset.type === "choice");
    const r = req.filter(x => x.checked).length;
    const c = cho.filter(x => x.checked).length;
    document.querySelector(".progress-required")?.style.setProperty("width", (r / Math.max(req.length, 1) * 100) + "%");
    document.querySelector(".progress-choice")?.style.setProperty("width", (c / Math.max(cho.length, 1) * 100) + "%");
    const pt = document.querySelector(".progress-text");
    if (pt) pt.textContent = `Pflicht: ${r} von ${req.length} · Wahl: ${c} markiert`;
    const status = document.querySelector("#required-status");
    if (status) status.textContent = r === req.length ? "Pflichtkern vollständig markiert." : `Noch ${req.length - r} Pflichtstation${req.length-r===1?"":"en"} offen.`;
  }

  checks.forEach(el => {
    const k = K + "station:" + el.value;
    el.checked = localStorage.getItem(k) === "1";
    el.addEventListener("change", () => {
      localStorage.setItem(k, el.checked ? "1" : "0");
      update();
    });
  });

  journals.forEach(el => {
    const k = K + el.dataset.journal;
    if (el.type === "checkbox") {
      let a = [];
      try { a = JSON.parse(localStorage.getItem(k) || "[]"); } catch { a = []; }
      el.checked = Array.isArray(a) && a.includes(el.value);
      el.addEventListener("change", () => {
        let v = [];
        try { v = JSON.parse(localStorage.getItem(k) || "[]"); } catch { v = []; }
        v = el.checked ? [...new Set([...v, el.value])] : v.filter(x => x !== el.value);
        localStorage.setItem(k, JSON.stringify(v));
      });
    } else {
      el.value = localStorage.getItem(k) || "";
      el.addEventListener("input", () => localStorage.setItem(k, el.value));
      el.addEventListener("change", () => localStorage.setItem(k, el.value));
    }
  });

  document.querySelector("#reset")?.addEventListener("click", () => {
    checks.forEach(x => {
      x.checked = false;
      localStorage.removeItem(K + "station:" + x.value);
    });
    update();
  });

  function makeSummary() {
    const stationNames = [...document.querySelectorAll(".checkitem")].filter(item => item.querySelector("[data-station-check]")?.checked).map(item => item.querySelector(".station-code")?.textContent.trim() + " – " + item.querySelector(".station-title")?.textContent.trim());
    const lines = ["Physik praktisch – Mein Praxisprotokoll", ""];
    lines.push("Bearbeitete Stationen:");
    lines.push(stationNames.length ? stationNames.map(x => "• " + x).join("\n") : "• keine Station markiert");
    lines.push("");

    const processed = new Set();
    journals.forEach(el => {
      const key = el.dataset.journal;
      if (processed.has(key)) return;
      processed.add(key);
      const same = journals.filter(x => x.dataset.journal === key);
      let value = "";
      if (same[0]?.type === "checkbox") value = same.filter(x => x.checked).map(x => x.value).join(", ");
      else value = same[0]?.value?.trim() || "";
      if (value) lines.push(`${labelFor(same[0])}: ${value}`);
    });

    const text = lines.join("\n");
    if (output) output.textContent = text;
    if (saveState) saveState.textContent = "Zusammenfassung erstellt. Deine Eingaben bleiben lokal auf diesem Gerät gespeichert.";
    return text;
  }

  document.querySelector("#make-summary")?.addEventListener("click", makeSummary);
  document.querySelector("#copy-summary")?.addEventListener("click", async () => {
    const text = (output?.textContent && output.textContent !== "Hier erscheint auf Wunsch eine kompakte Zusammenfassung deiner Einträge.") ? output.textContent : makeSummary();
    try {
      await navigator.clipboard.writeText(text);
      if (saveState) saveState.textContent = "Zusammenfassung wurde kopiert.";
    } catch {
      if (saveState) saveState.textContent = "Kopieren war nicht möglich. Markiere den Text in der Zusammenfassung und kopiere ihn manuell.";
    }
  });

  update();
})();
