/* ChodLabs: motiv a přístupná mobilní navigace. Jazyk určuje statická stránka. */

(function () {
  "use strict";

  // --- 0. SAFE STORAGE HELPERS ---
  function safeGetStorage(key) {
    try {
      if (typeof window !== "undefined" && window.localStorage) {
        return window.localStorage.getItem(key);
      }
    } catch (e) {
      // Storage restricted or disabled (e.g. strict private mode)
    }
    return null;
  }

  function safeSetStorage(key, value) {
    try {
      if (typeof window !== "undefined" && window.localStorage) {
        window.localStorage.setItem(key, value);
      }
    } catch (e) {
      // Storage restricted or quota exceeded
    }
  }

  // --- 1. LOCALIZED STRINGS FOR CONTROLS ---
  const I18N_LABELS = {
    themeLight: {
      cs: "Přepnout na světlý režim",
      en: "Switch to light mode",
      de: "Auf hellen Modus umschalten"
    },
    themeDark: {
      cs: "Přepnout na tmavý režim",
      en: "Switch to dark mode",
      de: "Auf dunklen Modus umschalten"
    },
    menuOpen: {
      cs: "Otevřít nabídku",
      en: "Open navigation menu",
      de: "Menü öffnen"
    },
    menuClose: {
      cs: "Zavřít nabídku",
      en: "Close navigation menu",
      de: "Menü schließen"
    }
  };

  // --- 2. THEME MANAGEMENT ---
  const THEME_STORAGE_KEY = "chodlabs-theme";

  function getPreferredTheme() {
    // 1. URL Query parameter override (?theme=light|dark)
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const qTheme = urlParams.get("theme");
      if (qTheme === "light" || qTheme === "dark") {
        return qTheme;
      }
    } catch (e) {}

    // 2. localStorage
    const savedTheme = safeGetStorage(THEME_STORAGE_KEY);
    if (savedTheme === "light" || savedTheme === "dark") {
      return savedTheme;
    }

    // 3. System preferences
    if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
      return "dark";
    }
    return "light";
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    const themeBtn = document.getElementById("theme-toggle");
    if (themeBtn) {
      const currentLang = document.documentElement.lang;
      const labelText = theme === "dark"
        ? (I18N_LABELS.themeLight[currentLang] || I18N_LABELS.themeLight.en)
        : (I18N_LABELS.themeDark[currentLang] || I18N_LABELS.themeDark.en);
      themeBtn.setAttribute("aria-label", labelText);
      themeBtn.innerHTML = theme === "dark" ? getSunIcon() : getMoonIcon();
    }
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute("data-theme") || getPreferredTheme();
    const next = current === "dark" ? "light" : "dark";
    safeSetStorage(THEME_STORAGE_KEY, next);
    applyTheme(next);
  }

  function getSunIcon() {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>`;
  }

  function getMoonIcon() {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`;
  }

  function setupMobileMenu() {
    const trigger = document.getElementById("mobile-menu-toggle");
    const nav = document.getElementById("mobile-nav");
    if (!trigger || !nav) return;

    const language = document.documentElement.lang;
    const mobile = window.matchMedia("(max-width: 860px)");

    function setOpen(open) {
      nav.classList.toggle("open", open);
      trigger.setAttribute("aria-expanded", String(open));
      const labels = open ? I18N_LABELS.menuClose : I18N_LABELS.menuOpen;
      trigger.setAttribute("aria-label", labels[language] || labels.en);
    }

    trigger.addEventListener("click", () => {
      setOpen(!nav.classList.contains("open"));
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && nav.classList.contains("open")) {
        setOpen(false);
        trigger.focus();
      }
    });

    document.addEventListener("click", (event) => {
      if (!nav.contains(event.target) && !trigger.contains(event.target)) setOpen(false);
    });

    nav.addEventListener("focusout", ({ relatedTarget }) => {
      if (relatedTarget && relatedTarget !== trigger && !nav.contains(relatedTarget)) setOpen(false);
    });

    mobile.addEventListener("change", ({ matches }) => {
      if (!matches) setOpen(false);
    });
  }

  function setupScrollableTables() {
    if (!window.ResizeObserver) return;
    for (const region of document.querySelectorAll(".table-wrap[aria-describedby]")) {
      const hint = document.getElementById(region.getAttribute("aria-describedby"));
      const table = region.querySelector("table");
      if (!hint || !table) continue;

      function update() {
        const scrollable = region.scrollWidth > region.clientWidth + 1;
        hint.hidden = !scrollable;
        if (scrollable) {
          region.tabIndex = 0;
          region.setAttribute("aria-describedby", hint.id);
        } else {
          region.removeAttribute("tabindex");
          region.removeAttribute("aria-describedby");
        }
      }

      const resize = new ResizeObserver(update);
      resize.observe(region);
      resize.observe(table);
      update();

      region.addEventListener("keydown", (event) => {
        if (event.target !== region || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
        if (region.scrollWidth <= region.clientWidth + 1) return;
        event.preventDefault();
        const distance = Math.max(40, region.clientWidth / 3);
        region.scrollLeft += event.key === "ArrowRight" ? distance : -distance;
      });
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    applyTheme(getPreferredTheme());
    document.getElementById("theme-toggle")?.addEventListener("click", toggleTheme);
    setupMobileMenu();
    setupScrollableTables();

    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
      applyTheme(getPreferredTheme());
    });
  });
})();

/*
 * Feather icons: sun and moon (https://github.com/feathericons/feather).
The MIT License (MIT)

Copyright (c) 2013-2023 Cole Bemis

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
