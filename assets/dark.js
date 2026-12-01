/*
 * Agentic Gateway – Dark Mode (Schalter + Theme-Wahl).
 * Läuft synchron im <head>, damit beim Laden nichts aufblitzt.
 * Vorrang: gespeicherte Wahl (localStorage "ag-theme") > Systemeinstellung.
 * Es werden keine Daten übertragen; gespeichert wird nur "dark" oder "light".
 */
(function () {
  "use strict";
  var KEY = "ag-theme";
  var root = document.documentElement;
  var mq = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;

  function stored() {
    try { var v = localStorage.getItem(KEY); return v === "dark" || v === "light" ? v : null; }
    catch (e) { return null; }
  }
  function current() { return stored() || (mq && mq.matches ? "dark" : "light"); }
  function apply(theme) {
    root.setAttribute("data-theme", theme);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme === "dark" ? "#14110e" : "#faf7f2");
    var btn = document.getElementById("ag-theme-toggle");
    if (btn) {
      btn.setAttribute("aria-pressed", theme === "dark" ? "true" : "false");
      btn.setAttribute("aria-label", theme === "dark" ? "Zum hellen Design wechseln" : "Zum dunklen Design wechseln");
    }
  }

  apply(current());

  if (mq && mq.addEventListener) {
    mq.addEventListener("change", function () { if (!stored()) apply(current()); });
  }

  var SUN = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  var MOON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';

  function mount() {
    if (document.getElementById("ag-theme-toggle")) return;
    var nav = document.querySelector("nav .nav-inner, .nav .nav-inner, nav.nav");
    var btn = document.createElement("button");
    btn.type = "button";
    btn.id = "ag-theme-toggle";
    btn.className = "ag-theme-toggle";
    btn.innerHTML = '<span class="ag-ico-moon">' + MOON + '</span><span class="ag-ico-sun">' + SUN + "</span>";
    btn.addEventListener("click", function () {
      var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      try { localStorage.setItem(KEY, next); } catch (e) {}
      apply(next);
    });
    if (nav) {
      var cta = nav.querySelector(".nav-cta");
      var host = cta && cta.parentNode !== nav ? cta.parentNode : nav;
      host.insertBefore(btn, host === nav ? null : host.firstChild);
    } else {
      btn.classList.add("ag-theme-floating");
      document.body.appendChild(btn);
    }
    apply(current());
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount);
  else mount();
})();
