/* map.js — mapa Leaflet con los lugares descubiertos. Si Leaflet no carga, la app sigue funcionando. */
(function (global) {
  "use strict";
  var map = null, layerGroup = null, userLayer = null;
  var $ = function (s) { return document.querySelector(s); };

  function esc(v) {
    return String(v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  /* Coordenadas de una etapa (resuelve sameLocationAs). Devuelve null si no hay datos válidos. */
  function coords(mission, all) {
    var m = mission;
    if (m.sameLocationAs) {
      var parent = all.filter(function (x) { return x.id === m.sameLocationAs; })[0];
      if (parent) m = parent;
    }
    var lat = Number(m.latitude), lng = Number(m.longitude);
    if (m.latitude == null || m.longitude == null || !isFinite(lat) || !isFinite(lng)) return null;
    if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
    return [lat, lng];
  }

  function distanceM(a, b) {
    var R = 6371000, rad = Math.PI / 180;
    var dLat = (b[0] - a[0]) * rad, dLng = (b[1] - a[1]) * rad;
    var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  function formatDistance(m) {
    return m < 950 ? Math.round(m / 10) * 10 + " m" : (m / 1000).toFixed(1).replace(".", ",") + " km";
  }

  function pinIcon(kind, label) {
    return global.L.divIcon({
      className: "pin-wrap",
      html: '<span class="pin pin--' + kind + '"><b>' + esc(label) + "</b></span>",
      iconSize: [34, 42], iconAnchor: [17, 40], popupAnchor: [0, -38]
    });
  }

  function init() {
    if (map) return map;
    if (!global.L) {
      $("#map").hidden = true;
      var empty = $("#map-empty");
      empty.hidden = false;
      empty.textContent = "No se pudo cargar el mapa. Revisa tu conexión y vuelve a abrir esta pantalla.";
      $("#map-locate").hidden = true;
      return null;
    }
    var cfg = global.CONFIG.map;
    map = global.L.map("map", { scrollWheelZoom: false, zoomControl: true, attributionControl: true })
      .setView(cfg.center, cfg.zoom);
    global.L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    }).addTo(map);
    layerGroup = global.L.layerGroup().addTo(map);
    return map;
  }

  /* revealed: lista de {mission, status: "done"|"current"} */
  function render(revealed, currentMission) {
    var m = init();
    if (!m) return;
    layerGroup.clearLayers();
    var points = [], path = [];
    revealed.forEach(function (r) {
      var c = coords(r.mission, global.CONFIG.missions);
      if (!c) return;
      var done = r.status === "done";
      global.L.marker(c, { icon: pinIcon(done ? "done" : "current", done ? r.mission.id : "♥"), keyboard: true, title: r.mission.title })
        .bindPopup("<strong>" + esc(r.mission.title) + "</strong><br>" + esc(r.mission.locationName))
        .addTo(layerGroup);
      points.push(c);
      path.push(c);
    });
    if (path.length > 1) {
      global.L.polyline(path, { color: "#1b1613", weight: 2.5, dashArray: "2 8", lineCap: "round", opacity: 0.8 }).addTo(layerGroup);
    }
    var note = $("#map-note"), emptyBox = $("#map-empty");
    if (points.length) {
      emptyBox.hidden = true;
      if (points.length === 1) m.setView(points[0], 15);
      else m.fitBounds(points, { padding: [40, 40], maxZoom: 16 });
      note.textContent = "Los lugares se marcan a medida que avanzas.";
    } else {
      emptyBox.hidden = false;
      emptyBox.textContent = "Todavía no hay lugares marcados. Aparecerán aquí a medida que avances.";
      note.textContent = "";
    }

    var link = $("#map-directions");
    var target = currentMission && revealed.some(function (r) { return r.status === "current"; })
      ? coords(currentMission, global.CONFIG.missions) : null;
    if (target) {
      link.href = "https://www.google.com/maps/dir/?api=1&destination=" + target[0] + "," + target[1];
      link.hidden = false;
    } else link.hidden = true;
    link.dataset.target = target ? target.join(",") : "";
  }

  function locate() {
    var status = $("#map-status");
    if (!map) return;
    if (!navigator.geolocation) { status.textContent = "Tu navegador no permite usar la ubicación."; return; }
    status.textContent = "Buscando tu ubicación…";
    navigator.geolocation.getCurrentPosition(function (pos) {
      var me = [pos.coords.latitude, pos.coords.longitude];
      if (userLayer) userLayer.remove();
      userLayer = global.L.circleMarker(me, { radius: 8, color: "#1b1613", weight: 3, fillColor: "#f6c6d2", fillOpacity: 1 })
        .addTo(map).bindPopup("Estás aquí");
      var t = $("#map-directions").dataset.target;
      if (t) {
        var target = t.split(",").map(Number);
        status.textContent = "Estás a " + formatDistance(distanceM(me, target)) + " del siguiente lugar.";
        map.fitBounds([me, target], { padding: [40, 40], maxZoom: 16 });
      } else {
        status.textContent = "Ubicación actualizada.";
        map.setView(me, 15);
      }
    }, function (err) {
      status.textContent = err.code === 1
        ? "Para ver dónde estás, permite el acceso a la ubicación en tu navegador."
        : "No pudimos obtener tu ubicación. Inténtalo otra vez.";
    }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 });
  }

  global.GameMap = {
    init: init, render: render, locate: locate, coords: coords,
    refresh: function () { if (map) setTimeout(function () { map.invalidateSize(); }, 120); }
  };
})(window);
