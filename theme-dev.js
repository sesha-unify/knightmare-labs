(() => {
  "use strict";

  // Dev-only: real visitors on the live domain never see this panel or pay for it.
  // Opt in locally automatically; opt in on a deployed preview with ?theme-dev=1.
  const isLocalHost = ["localhost", "127.0.0.1", "0.0.0.0", ""].includes(location.hostname) || location.protocol === "file:";
  const params = new URLSearchParams(location.search);
  if (!isLocalHost && !params.has("theme-dev")) return;

  const THEMES = [
    { id: "brand", label: "Brand", swatch: "#3f66ed" },
    { id: "signal", label: "Signal", swatch: "#8b5cf6" },
    { id: "ultramarine", label: "Ultramarine", swatch: "#4361ff" },
    { id: "indigo", label: "Indigo", swatch: "#9333ea" },
    { id: "gradient", label: "Gradient Mix", swatch: "#7b5cfa" },
  ];
  const STORE_KEY = "km-theme-dev";

  function applyTheme(id) {
    document.documentElement.setAttribute("data-theme", id);
    try { localStorage.setItem(STORE_KEY, id); } catch (e) { /* ignore (private browsing etc.) */ }
  }

  const saved = (() => { try { return localStorage.getItem(STORE_KEY); } catch (e) { return null; } })();
  if (saved && THEMES.some((t) => t.id === saved)) applyTheme(saved);

  function buildPanel() {
    const panel = document.createElement("div");
    panel.id = "theme-dev-panel";
    panel.innerHTML = `
      <button type="button" id="theme-dev-toggle" aria-expanded="false" aria-controls="theme-dev-swatches">THEME</button>
      <div id="theme-dev-swatches" hidden>
        ${THEMES.map((t) => `<button type="button" class="theme-dev-swatch" data-theme-id="${t.id}" style="--sw:${t.swatch}" title="${t.label}"><span>${t.label}</span></button>`).join("")}
      </div>
    `;
    document.body.appendChild(panel);

    const toggle = panel.querySelector("#theme-dev-toggle");
    const swatches = panel.querySelector("#theme-dev-swatches");
    toggle.addEventListener("click", () => {
      const open = swatches.hasAttribute("hidden");
      swatches.toggleAttribute("hidden", !open);
      toggle.setAttribute("aria-expanded", String(open));
    });
    panel.querySelectorAll(".theme-dev-swatch").forEach((btn) => {
      btn.addEventListener("click", () => {
        applyTheme(btn.dataset.themeId);
        panel.querySelectorAll(".theme-dev-swatch").forEach((b) => b.classList.toggle("active", b === btn));
      });
    });
    const current = document.documentElement.getAttribute("data-theme") || "signal";
    panel.querySelectorAll(".theme-dev-swatch").forEach((b) => b.classList.toggle("active", b.dataset.themeId === current));
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", buildPanel);
  } else {
    buildPanel();
  }
})();
