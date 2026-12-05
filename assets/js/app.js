/* app.js — arranque: textos, acceso, recuerdos (fotos y canciones), efectos y registro offline. */
(function (global) {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var C = global.CONFIG;
  var failedLogins = 0, loginLockedUntil = 0;

  function esc(v) {
    return String(v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  /* ---------- Efecto de pétalos (única animación "protagonista") ---------- */
  var Effects = {
    burst: function (count) {
      if (Nav.reduceMotion) return;
      var host = $("#petal-burst");
      for (var i = 0; i < count; i++) {
        var p = document.createElement("span");
        p.className = "petal petal--burst";
        p.style.setProperty("--x", (Math.random() * 100).toFixed(1) + "vw");
        p.style.setProperty("--drift", (Math.random() * 40 - 20).toFixed(1) + "vw");
        p.style.setProperty("--size", (10 + Math.random() * 14).toFixed(0) + "px");
        p.style.setProperty("--spin", (Math.random() * 720 - 360).toFixed(0) + "deg");
        p.style.setProperty("--dur", (2.6 + Math.random() * 2.4).toFixed(2) + "s");
        p.style.setProperty("--delay", (Math.random() * 0.7).toFixed(2) + "s");
        host.appendChild(p);
        p.addEventListener("animationend", function (e) { e.target.remove(); });
      }
    },
    ambient: function () {
      if (Nav.reduceMotion) return;
      var host = $(".petals");
      for (var i = 0; i < 14; i++) {
        var p = document.createElement("span");
        p.className = "petal";
        p.style.setProperty("--x", (Math.random() * 100).toFixed(1) + "vw");
        p.style.setProperty("--drift", (Math.random() * 30 - 10).toFixed(1) + "vw");
        p.style.setProperty("--size", (9 + Math.random() * 12).toFixed(0) + "px");
        p.style.setProperty("--spin", (Math.random() * 540 - 200).toFixed(0) + "deg");
        p.style.setProperty("--dur", (9 + Math.random() * 8).toFixed(1) + "s");
        p.style.setProperty("--delay", (-Math.random() * 14).toFixed(1) + "s");
        host.appendChild(p);
      }
    }
  };
  global.Effects = Effects;

  /* ---------- Validación de la configuración (avisos en consola) ---------- */
  function validateConfig() {
    var warn = [];
    if (!/^[0-9a-f]{64}$/.test(C.accessHash || "")) warn.push("accessHash no es un hash SHA-256 válido.");
    C.missions.forEach(function (m, i) {
      if (m.id !== i + 1) warn.push("La etapa en la posición " + (i + 1) + " debería tener id " + (i + 1) + ".");
      if (!/^[0-9a-f]{64}$/.test(m.codeHash || "")) warn.push("Etapa " + m.id + ": codeHash inválido.");
      if (m.latitude == null && !m.sameLocationAs) warn.push("Etapa " + m.id + " (" + m.locationName + "): sin coordenadas, no aparecerá en el mapa.");
      if (m.latitude != null && (isNaN(Number(m.latitude)) || isNaN(Number(m.longitude)))) warn.push("Etapa " + m.id + ": latitud/longitud no son números.");
    });
    if (warn.length) console.warn("[Configuración]\n- " + warn.join("\n- "));
  }

  /* ---------- Textos ---------- */
  function fillText() {
    var s = C.site;
    document.title = s.title;
    $("#login-kanji").textContent = s.japanese;
    $("#login-title").textContent = s.title;
    $("#login-text").textContent = s.loginText;
    $("#brand-kanji").textContent = s.japanese;
    $("#brand-title").textContent = s.title;
    $("#hero-title").textContent = s.homeTitle || s.title;
    $("#hero-intro").textContent = s.homeIntro;
    $("#hero-kanji").textContent = s.japanese;
    $("#footer-tagline").textContent = s.tagline;
  }

  /* ---------- Acceso ---------- */
  async function handleLogin(e) {
    e.preventDefault();
    var input = $("#access-code"), err = $("#login-error");
    var wait = loginLockedUntil - Date.now();
    if (wait > 0) { err.textContent = "Espera " + Math.ceil(wait / 1000) + " segundos antes de intentarlo otra vez."; return; }
    if (!input.value.trim()) { err.textContent = "Escribe la contraseña."; return; }
    if (await Codes.verify(input.value, C.accessHash)) {
      err.textContent = "";
      failedLogins = 0;
      Store.login(C.sessionHours);
      enter(true);
    } else {
      failedLogins += 1;
      err.textContent = "Esa no es la contraseña. Inténtalo otra vez.";
      var card = $(".login__form .bubble");
      card.classList.remove("is-shaking"); void card.offsetWidth; card.classList.add("is-shaking");
      if (failedLogins >= 5) { loginLockedUntil = Date.now() + 8000; failedLogins = 0; }
      input.select();
    }
  }

  /* ---------- Recuerdos: canciones y fotos ---------- */
  function renderSongs() {
    var n = Missions.doneCount();
    $("#songs").innerHTML = C.songs.map(function (song) {
      var open = n >= song.unlockAt;
      var body = open
        ? '<audio controls preload="none" src="' + esc(song.file) + '">Tu navegador no admite audio.</audio>'
        : '<p class="song__locked">Se abre al completar ' + song.unlockAt + ' capítulos' +
          (song.unlockAt - n > 0 ? " (te faltan " + (song.unlockAt - n) + ")" : "") + ".</p>";
      return '<li class="song' + (open ? "" : " is-locked") + '">' +
        '<span class="song__icon" aria-hidden="true">' + (open ? "♪" : "?") + '</span>' +
        '<div class="song__body"><strong>' + (open ? esc(song.title) : "Canción por descubrir") + '</strong>' +
        '<span>' + (open ? esc(song.subtitle) : "") + '</span>' + body + '</div></li>';
    }).join("");

    Array.prototype.forEach.call(document.querySelectorAll("#songs audio"), function (a) {
      a.addEventListener("play", function () {
        Array.prototype.forEach.call(document.querySelectorAll("#songs audio"), function (o) { if (o !== a) o.pause(); });
      });
      a.addEventListener("error", function () {
        var p = document.createElement("p");
        p.className = "song__locked";
        p.textContent = "La canción todavía no está disponible.";
        a.replaceWith(p);
      });
    });
  }

  function renderPhotos() {
    var n = Missions.doneCount();
    var photos = (C.photos || []).filter(function (p) { return n >= (p.unlockAt || 0); });
    var block = $("#photos-block"), ul = $("#photos");
    ul.className = "photos photos--" + (C.photoStyle === "color" ? "color" : "manga");
    block.hidden = !photos.length;
    ul.innerHTML = photos.map(function (p, i) {
      return '<li class="photo" style="--tilt:' + ((i % 3) - 1) * 0.9 + 'deg">' +
        '<button type="button" class="photo__btn" data-src="' + esc(p.src) + '" data-alt="' + esc(p.caption || "Foto") + '">' +
        '<img src="' + esc(p.src) + '" alt="' + esc(p.caption || "Foto de nuestros recuerdos") + '" loading="lazy">' +
        (p.caption ? '<span class="photo__cap">' + esc(p.caption) + '</span>' : "") +
        '</button></li>';
    }).join("");
    Array.prototype.forEach.call(ul.querySelectorAll("img"), function (img) {
      img.addEventListener("error", function () {
        var li = img.closest("li"); if (li) li.remove();
        if (!ul.children.length) block.hidden = true;
      });
    });
  }

  function onProgress() {
    Missions.render();
    renderSongs();
    renderPhotos();
    var rev = Missions.revealed();
    GameMap.render(rev, Missions.current());
  }

  /* ---------- Entrada a la app ---------- */
  function enter(fresh) {
    Nav.showApp();
    onProgress();
    GameMap.refresh();
    if (fresh) Effects.burst(18);
  }

  function init() {
    if (!C) { console.error("No se encontró config/destinations.js"); return; }
    validateConfig();
    fillText();
    Effects.ambient();
    Nav.init();
    Missions.init();
    Missions.onChange = onProgress;

    $("#login-form").addEventListener("submit", handleLogin);
    $("#logout").addEventListener("click", function () { Store.logout(); Nav.showLogin(); });

    $("#map-locate").addEventListener("click", GameMap.locate);
    $("#photos").addEventListener("click", function (e) {
      var b = e.target.closest(".photo__btn");
      if (!b) return;
      $("#lightbox-img").src = b.dataset.src;
      $("#lightbox-img").alt = b.dataset.alt;
      Nav.openLayer($("#lightbox-layer"));
    });

    /* Modo prueba: abre el sitio con ?admin=1 para ver el botón de reinicio */
    if (/[?&]admin=1/.test(location.search)) {
      var reset = $("#admin-reset");
      reset.hidden = false;
      reset.addEventListener("click", function () {
        if (global.confirm("¿Borrar todo el progreso de este dispositivo?")) { Store.reset(); onProgress(); Nav.scrollTo("pista"); }
      });
    }

    if (Store.isLoggedIn()) enter(false);
    else Nav.showLogin();

    if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
      navigator.serviceWorker.register("sw.js").catch(function () { /* sin modo offline, no pasa nada */ });
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})(window);
