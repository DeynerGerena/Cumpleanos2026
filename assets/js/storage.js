/* storage.js — progreso y sesión. Funciona aunque el navegador bloquee localStorage (modo privado). */
(function (global) {
  "use strict";
  var PROGRESS_KEY = "kte.progress.v2";
  var AUTH_KEY = "kte.auth.v2";
  var memory = {};

  function read(key) {
    try { return global.localStorage.getItem(key); } catch (e) { return memory[key] || null; }
  }
  function write(key, value) {
    try { global.localStorage.setItem(key, value); } catch (e) { memory[key] = value; }
  }
  function remove(key) {
    try { global.localStorage.removeItem(key); } catch (e) { delete memory[key]; }
  }

  var state = (function load() {
    var fresh = { completed: [], finale: false };
    try {
      var parsed = JSON.parse(read(PROGRESS_KEY));
      if (parsed && Array.isArray(parsed.completed)) {
        return {
          completed: parsed.completed.filter(Number.isInteger),
          finale: !!parsed.finale
        };
      }
    } catch (e) { /* datos corruptos: empezar de cero */ }
    return fresh;
  })();

  function persist() { write(PROGRESS_KEY, JSON.stringify(state)); }

  global.Store = {
    completed: function () { return state.completed.slice(); },
    isCompleted: function (id) { return state.completed.indexOf(id) !== -1; },
    complete: function (id) {
      if (state.completed.indexOf(id) === -1) {
        state.completed.push(id);
        state.completed.sort(function (a, b) { return a - b; });
        persist();
      }
    },
    finaleAccepted: function () { return state.finale; },
    acceptFinale: function () { state.finale = true; persist(); },
    reset: function () { state = { completed: [], finale: false }; persist(); },

    /* Sesión de acceso con caducidad (evita pedir la clave cada vez que el celular recarga la pestaña) */
    login: function (hours) {
      write(AUTH_KEY, String(Date.now() + (hours || 36) * 3600 * 1000));
    },
    isLoggedIn: function () {
      var until = Number(read(AUTH_KEY));
      return Number.isFinite(until) && until > Date.now();
    },
    logout: function () { remove(AUTH_KEY); }
  };
})(window);
