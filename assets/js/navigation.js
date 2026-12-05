/* navigation.js — pantallas, barra inferior con seguimiento de sección y manejo de capas (modales). */
(function (global) {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduceMotion = global.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---- Pantallas ---- */
  function showApp() {
    $("#login").hidden = true;
    $("#app").hidden = false;
    document.body.classList.remove("is-locked");
    global.scrollTo(0, 0);
  }
  function showLogin() {
    $("#app").hidden = true;
    $("#login").hidden = false;
    document.body.classList.add("is-locked");
  }

  /* ---- Barra inferior ---- */
  function scrollToSection(id) {
    var el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    history.replaceState(null, "", "#" + id);
  }
  function setActive(id) {
    $$(".tabbar a").forEach(function (a) {
      if (a.dataset.target === id) a.setAttribute("aria-current", "true");
      else a.removeAttribute("aria-current");
    });
  }
  function initTabs() {
    $$(".tabbar a").forEach(function (a) {
      a.addEventListener("click", function (e) {
        e.preventDefault();
        scrollToSection(a.dataset.target);
      });
    });
    if (!("IntersectionObserver" in global)) return;
    var sections = $$("[data-nav]");
    var visible = {};
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { visible[en.target.id] = en.isIntersecting ? en.intersectionRatio : 0; });
      var best = null, bestRatio = 0;
      sections.forEach(function (s) {
        if ((visible[s.id] || 0) > bestRatio) { best = s.id; bestRatio = visible[s.id]; }
      });
      if (best) setActive(best);
    }, { rootMargin: "-20% 0px -45% 0px", threshold: [0, 0.1, 0.3, 0.6] });
    sections.forEach(function (s) { io.observe(s); });
  }

  /* ---- Capas (modales): Escape, foco atrapado, scroll bloqueado, foco devuelto ---- */
  var stack = [];
  var FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),video[controls],[tabindex]:not([tabindex="-1"])';

  function openLayer(layer, opts) {
    opts = opts || {};
    var entry = { layer: layer, opener: document.activeElement, onClose: opts.onClose };
    stack.push(entry);
    layer.hidden = false;
    document.body.classList.add("has-layer");
    var target = opts.focus ? $(opts.focus, layer) : null;
    setTimeout(function () {
      (target || $(FOCUSABLE, layer) || layer).focus({ preventScroll: true });
    }, 30);
  }
  function closeLayer(layer) {
    var idx = -1;
    stack.forEach(function (e, i) { if (e.layer === layer) idx = i; });
    if (idx === -1) return;
    var entry = stack.splice(idx, 1)[0];
    layer.hidden = true;
    $$("video, audio", layer).forEach(function (m) { m.pause(); });
    if (!stack.length) document.body.classList.remove("has-layer");
    if (entry.opener && document.contains(entry.opener)) entry.opener.focus({ preventScroll: true });
    if (entry.onClose) entry.onClose();
  }
  function initLayers() {
    $$(".layer").forEach(function (layer) {
      layer.addEventListener("click", function (e) {
        if (e.target.closest("[data-close]")) closeLayer(layer);
      });
    });
    document.addEventListener("keydown", function (e) {
      var top = stack[stack.length - 1];
      if (!top) return;
      if (e.key === "Escape") { closeLayer(top.layer); return; }
      if (e.key !== "Tab") return;
      var items = $$(FOCUSABLE, top.layer).filter(function (n) { return n.offsetParent !== null; });
      if (!items.length) return;
      var first = items[0], last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
  }

  global.Nav = {
    showApp: showApp, showLogin: showLogin, scrollTo: scrollToSection,
    openLayer: openLayer, closeLayer: closeLayer,
    init: function () { initTabs(); initLayers(); },
    reduceMotion: reduceMotion
  };
})(window);
