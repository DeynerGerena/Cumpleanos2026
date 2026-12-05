/* missions.js — lógica de la búsqueda del tesoro: etapas, pista actual, códigos, capítulos y visor. */
(function (global) {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var MAX_TRIES = 5, COOLDOWN_MS = 8000;

  var activeId = null, tries = 0, lockedUntil = 0;
  var api = { onChange: function () {} };

  function list() { return global.CONFIG.missions; }
  function byId(id) { return list().filter(function (m) { return m.id === id; })[0]; }
  function esc(v) {
    return String(v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  /* La etapa actual es la primera sin completar. Si no queda ninguna, la aventura terminó. */
  function current() {
    return list().filter(function (m) { return !Store.isCompleted(m.id); })[0] || null;
  }
  function status(id) {
    if (Store.isCompleted(id)) return "done";
    var cur = current();
    return cur && cur.id === id ? "current" : "locked";
  }
  function doneCount() { return Store.completed().length; }
  function isFinished() { return doneCount() >= list().length; }

  /* Etapas visibles en el mapa */
  function revealed() {
    var cfg = global.CONFIG.map || {};
    var out = [];
    list().forEach(function (m) {
      var st = status(m.id);
      if (st === "done") out.push({ mission: m, status: "done" });
      else if (st === "current") {
        var withClue = m.revealWithClue != null ? m.revealWithClue : cfg.revealWithClue !== false;
        if (withClue) out.push({ mission: m, status: "current" });
      }
    });
    return out;
  }

  /* ---------- Render: progreso ---------- */
  function renderProgress() {
    var total = list().length, n = doneCount();
    $("#progress-label").textContent = n === total
      ? "Aventura completa: " + total + " de " + total + " capítulos"
      : n + " de " + total + " capítulos descubiertos";
    var strip = $("#progress-strip");
    strip.innerHTML = list().map(function (m) {
      return '<li class="progress__seg is-' + status(m.id) + '"></li>';
    }).join("");
  }

  /* ---------- Render: tarjeta de pista / final ---------- */
  function renderClue() {
    var box = $("#clue-card"), m = current();
    if (!m) { renderFinale(box); return; }
    var coordsKnown = global.GameMap.coords(m, list()) &&
      revealed().some(function (r) { return r.mission.id === m.id; });
    box.className = "clue";
    box.innerHTML =
      '<p class="tag" lang="ja">' + esc(m.kanji) + '</p>' +
      '<h3 class="clue__title">' + esc(m.title) + '</h3>' +
      '<p class="bubble bubble--clue">' + esc(m.clue) + '</p>' +
      '<div class="clue__actions">' +
        '<button class="btn btn--heart" type="button" id="open-code">Tengo el código</button>' +
        (coordsKnown ? '<button class="btn btn--ghost" type="button" id="see-map">Ver en el mapa</button>' : "") +
      '</div>';
    $("#open-code").addEventListener("click", function () { openCode(m.id); });
    var see = $("#see-map");
    if (see) see.addEventListener("click", function () { Nav.scrollTo("mapa"); });
  }

  function renderFinale(box) {
    var f = global.CONFIG.finale;
    box.className = "clue clue--finale";
    if (Store.finaleAccepted()) {
      box.innerHTML =
        '<p class="tag" lang="ja">完</p>' +
        '<h3 class="clue__title">Nuestra historia continúa</h3>' +
        '<p class="bubble bubble--clue bubble--love">' + esc(f.yesMessage) + '</p>' +
        '<div class="clue__actions"><button class="btn btn--ghost" type="button" id="reread">Volver a leer el último capítulo</button></div>';
      $("#reread").addEventListener("click", function () { openViewer(list()[list().length - 1].id); });
      return;
    }
    box.innerHTML =
      '<p class="tag" lang="ja">完</p>' +
      '<h3 class="clue__title">Llegaste al último capítulo</h3>' +
      '<p class="bubble bubble--clue bubble--love">' + esc(f.question) + '</p>' +
      '<div class="clue__actions">' +
        '<button class="btn btn--heart" type="button" id="accept">' + esc(f.yesLabel) + '</button>' +
        '<button class="btn btn--ghost" type="button" id="reread">Volver a leer</button>' +
      '</div>';
    $("#accept").addEventListener("click", function () {
      Store.acceptFinale();
      if (global.Effects) global.Effects.burst(70);
      renderClue();
      api.onChange();
    });
    $("#reread").addEventListener("click", function () { openViewer(list()[list().length - 1].id); });
  }

  /* ---------- Render: lista de capítulos ---------- */
  function renderChapters() {
    $("#chapters").innerHTML = list().map(function (m) {
      var st = status(m.id);
      if (st === "done") {
        return '<li class="chapter is-done"><button type="button" class="chapter__btn" data-open="' + m.id + '">' +
          '<img src="' + esc(m.manga) + '" alt="" loading="lazy" width="300" height="400">' +
          '<span class="chapter__meta"><span class="tag" lang="ja">' + esc(m.kanji) + '</span>' +
          '<strong>' + esc(m.title) + '</strong><span class="chapter__state">Leer de nuevo</span></span></button></li>';
      }
      if (st === "current") {
        return '<li class="chapter is-current"><button type="button" class="chapter__btn" data-clue="1">' +
          '<span class="chapter__ph" aria-hidden="true">♥</span>' +
          '<span class="chapter__meta"><span class="tag" lang="ja">' + esc(m.kanji) + '</span>' +
          '<strong>' + esc(m.title) + '</strong><span class="chapter__state">Pista disponible</span></span></button></li>';
      }
      return '<li class="chapter is-locked" aria-label="Capítulo bloqueado">' +
        '<span class="chapter__ph" aria-hidden="true">?</span>' +
        '<span class="chapter__meta"><span class="tag" lang="ja">' + esc(m.kanji) + '</span>' +
        '<strong>Por descubrir</strong><span class="chapter__state">Bloqueado</span></span></li>';
    }).join("");
  }

  /* ---------- Hoja del código ---------- */
  function openCode(id) {
    var m = byId(id);
    if (!m || status(id) !== "current") return;
    activeId = id;
    tries = 0;
    $("#code-tag").textContent = m.kanji;
    $("#code-title").textContent = "Escribe el código de «" + m.title + "»";
    $("#code-help").textContent = "Lo encontrarás en el lugar de esta etapa.";
    $("#mission-code").value = "";
    $("#code-error").textContent = "";
    var hint = $("#code-hint");
    hint.hidden = true; hint.textContent = "";
    $("#code-form").classList.remove("is-shaking");
    Nav.openLayer($("#code-layer"), { focus: "#mission-code" });
  }

  async function submitCode(e) {
    e.preventDefault();
    var m = byId(activeId), input = $("#mission-code"), err = $("#code-error"), form = $("#code-form");
    if (!m) return;
    var wait = lockedUntil - Date.now();
    if (wait > 0) { err.textContent = "Respira un momento. Inténtalo de nuevo en " + Math.ceil(wait / 1000) + " segundos."; return; }
    if (!input.value.trim()) { err.textContent = "Escribe el código que encontraste."; input.focus(); return; }

    var ok = await Codes.verify(input.value, m.codeHash);
    if (!ok) {
      tries += 1;
      err.textContent = "Ese código no coincide. Revisa cómo está escrito e inténtalo otra vez.";
      form.classList.remove("is-shaking");
      void form.offsetWidth;                       // reinicia la animación
      form.classList.add("is-shaking");
      if (tries >= 3 && m.codeHint) {
        var hint = $("#code-hint");
        hint.hidden = false; hint.textContent = "Pista: " + m.codeHint;
      }
      if (tries >= MAX_TRIES) { lockedUntil = Date.now() + COOLDOWN_MS; tries = 0; }
      input.select();
      return;
    }
    Store.complete(m.id);
    Nav.closeLayer($("#code-layer"));
    api.onChange();
    openViewer(m.id, { fresh: true });
  }

  /* ---------- Visor del capítulo ---------- */
  function buildVideo(m) {
    var wrap = $("#viewer-video");
    wrap.hidden = true;
    wrap.innerHTML = "";
    if (!m.video) return;
    var v = document.createElement("video");
    v.controls = true; v.playsInline = true; v.preload = "metadata";
    v.setAttribute("playsinline", "");
    v.setAttribute("aria-label", "Video del capítulo: " + m.title);
    if (m.poster) v.poster = m.poster;
    var src = document.createElement("source");
    src.src = m.video; src.type = "video/mp4";
    src.addEventListener("error", function () { wrap.hidden = true; wrap.innerHTML = ""; });
    v.addEventListener("loadedmetadata", function () { wrap.hidden = false; });
    v.appendChild(src);
    wrap.appendChild(v);
  }

  function openViewer(id, opts) {
    var m = byId(id);
    if (!m || !Store.isCompleted(id)) return;
    opts = opts || {};
    $("#viewer-tag").textContent = m.kanji;
    $("#viewer-title").textContent = m.title;
    var img = $("#viewer-img");
    img.src = m.manga;
    img.alt = m.mangaAlt || m.title;
    $("#viewer-message").textContent = m.arrival;
    buildVideo(m);

    var next = byId(id + 1);
    var btn = $("#viewer-next");
    btn.textContent = next ? "Ver la siguiente pista" : "Ir al final";
    btn.onclick = function () {
      Nav.closeLayer($("#viewer-layer"));
      setTimeout(function () { Nav.scrollTo("pista"); }, 60);
    };

    var page = $("#viewer-page");
    page.classList.toggle("is-revealing", !!opts.fresh && !Nav.reduceMotion);
    page.onclick = function () {
      $("#lightbox-img").src = m.manga;
      $("#lightbox-img").alt = m.mangaAlt || m.title;
      Nav.openLayer($("#lightbox-layer"));
    };
    var layer = $("#viewer-layer");
    layer.scrollTop = 0;
    Nav.openLayer(layer, { focus: ".layer__close" });
    if (opts.fresh && global.Effects) global.Effects.burst(36);
  }

  /* ---------- Público ---------- */
  function renderAll() { renderProgress(); renderClue(); renderChapters(); }

  function init() {
    $("#code-form").addEventListener("submit", submitCode);
    $("#chapters").addEventListener("click", function (e) {
      var open = e.target.closest("[data-open]");
      if (open) { openViewer(Number(open.dataset.open)); return; }
      if (e.target.closest("[data-clue]")) Nav.scrollTo("pista");
    });
  }

  api.init = init;
  api.render = renderAll;
  api.revealed = revealed;
  api.current = current;
  api.doneCount = doneCount;
  api.isFinished = isFinished;
  global.Missions = api;
})(window);
