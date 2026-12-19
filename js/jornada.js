/* Página de jornada: puntos de una semana por grupo + clasificación general. */
(function () {
  "use strict";

  var cfg = window.LIGA_CONFIG, esc = Layout.esc, L = window.Liga;
  var $ = function (id) { return document.getElementById(id); };
  var ctx = null, semana = null, abiertos = {};

  // Semanas con botón: la de prueba (si hay), las de la fase regular y las de playoffs.
  function semanasBoton() {
    var l = cfg.semanaPrueba ? [cfg.semanaPrueba] : [];
    for (var s = cfg.semanaInicio; s <= cfg.semanaFin; s++) l.push(s);
    cfg.playoffs.rondas.forEach(function (r) { if (l.indexOf(r.semana) < 0) l.push(r.semana); });
    return l;
  }
  function nombreRonda(s) { var r = L.rondaDeSemana(cfg, s); return r ? r.nombre : ""; }
  function etiquetaCorta(s) {
    var n = nombreRonda(s).toLowerCase();
    return n.indexOf("cuartos") >= 0 ? "cuartos" : n.indexOf("semi") >= 0 ? "semis" : n;
  }
  function conPuntos(s) { return !!ctx.puntos[s]; }

  function pintarSemanas() {
    var html = semanasBoton().map(function (s) {
      return '<button type="button" data-s="' + s + '" aria-pressed="' + (s === semana) + '"' + (conPuntos(s) ? "" : " disabled") + ">J" + s +
        (s === cfg.semanaPrueba ? " · prueba" : "") + (L.rondaDeSemana(cfg, s) ? " · " + esc(etiquetaCorta(s)) : "") + "</button>";
    }).join("");
    $("j-semanas").innerHTML = html;
  }

  function detalle(r) {
    return r.detalle.titulares.map(function (t) {
      return '<span style="white-space:nowrap"><b class="num">' + t.slot + "</b> " +
        (t.jugador ? esc(t.jugador.nombre) + ' <span class="num">' + L.fmt(t.pts) + "</span>" : '<i class="muted">vacío</i>') + "</span>";
    }).join(" · ") + (r.detalle.banquillo.length ? '<div class="muted" style="margin-top:4px">Banquillo: ' +
      r.detalle.banquillo.map(function (b) { return esc(b.jugador.nombre) + " " + L.fmt(b.pts); }).join(", ") + "</div>" : "");
  }

  function pintarJornada() {
    var ronda = semana ? L.rondaDeSemana(cfg, semana) : null;
    $("j-num").textContent = semana ? semana + (semana === cfg.semanaPrueba ? " (prueba, no cuenta para la general)" : "") +
      (ronda ? " · " + ronda.nombre : "") : "–";
    if (!semana) {
      $("j-grupos").innerHTML = '<div class="panel muted">Aún no hay puntos. La primera jornada que cuenta es la ' + cfg.semanaInicio + ".</div>";
      return;
    }
    $("j-grupos").innerHTML = cfg.grupos.map(function (g) {
      var rk = L.rankingSemana(ctx, g, semana);
      var nota = "";
      if (ronda) {
        // En playoffs solo se muestran los equipos que juegan un cruce esa semana.
        var vivos = L.equiposEnRonda(ctx, g, semana);
        rk = rk.filter(function (r) { return vivos.indexOf(r.equipo) >= 0; });
        nota = '<p class="muted" style="margin:0;font-size:13px">' + esc(ronda.nombre) +
          ': solo cuentan los cruces, mira quién pasa en <a href="playoffs.html">Playoffs</a>.</p>';
        if (!rk.length) nota = '<p class="muted" style="margin:0">Los cruces de esta ronda aún no están decididos.</p>';
      }
      return '<div class="panel stack" style="padding:16px"><h3>' + (ronda ? "Playoffs" : esc(g)) + "</h3>" + nota + '<div class="table-scroll"><table class="tabla">' +
        '<thead><tr><th>#</th><th>Equipo</th><th>MVP</th><th class="n">Puntos</th></tr></thead><tbody>' +
        rk.map(function (r, i) {
          var k = g + "|" + r.equipo.equipo;
          return '<tr class="' + (i === 0 ? "top" : "") + '"><td class="rk">' + (i + 1) + '</td><td class="eq"><button type="button" class="ver" data-k="' +
            esc(k) + '" aria-expanded="' + !!abiertos[k] + '">' + esc(r.equipo.equipo) + "</button><small>" + esc(r.equipo.telegram) + "</small></td><td>" +
            (r.mvp ? esc(r.mvp.jugador.nombre) + ' <span class="muted num">' + L.fmt(r.mvp.pts) + "</span>" : "") +
            '</td><td class="n"><b>' + L.fmt(r.total) + "</b></td></tr>" +
            (abiertos[k] ? '<tr class="detalle"><td></td><td colspan="3">' + detalle(r) + "</td></tr>" : "");
        }).join("") + "</tbody></table></div></div>";
    }).join("");
  }

  function pintarClasificacion(jugadas) {
    $("c-rango").textContent = cfg.semanaInicio + " a " + cfg.semanaFin + (jugadas.length ? " (jugadas: " + jugadas.length + ")" : "");
    var cols = [];
    for (var s = cfg.semanaInicio; s <= cfg.semanaFin; s++) cols.push(s);
    $("c-grupos").innerHTML = cfg.grupos.map(function (g) {
      var clas = L.clasificacion(ctx, g);
      if (!clas.length) return '<div class="panel muted">Todavía no hay equipos inscritos.</div>';
      var ganadores = {};
      L.playoffs(ctx, g).plazas.forEach(function (p) { if (p.fila) ganadores[p.fila.equipo.equipo] = p.tipo === "jornada" ? "J" + p.semana : "general"; });
      return '<div class="panel stack"><h3>' + esc(g) + '</h3><div class="table-scroll"><table class="tabla" style="min-width:720px">' +
        "<thead><tr><th>#</th><th>Equipo</th>" + cols.map(function (s) { return '<th class="n">J' + s + "</th>"; }).join("") +
        '<th class="n">Total</th></tr></thead><tbody>' +
        clas.map(function (c, i) {
          var dentro = ganadores[c.equipo.equipo];
          return '<tr class="' + (dentro ? "zona" : "") + '"><td class="rk">' + (i + 1) + '</td><td class="eq"><b>' + esc(c.equipo.equipo) + "</b><small>" +
            esc(c.equipo.telegram) + (dentro ? " · en playoffs (" + dentro + ")" : "") + "</small></td>" +
            cols.map(function (s) { return '<td class="n">' + (c.porSemana[s] != null ? L.fmt(c.porSemana[s]) : '<span class="muted">–</span>') + "</td>"; }).join("") +
            '<td class="n"><b>' + L.fmt(c.total) + "</b></td></tr>";
        }).join("") + "</tbody></table></div></div>";
    }).join("");
  }

  $("j-semanas").addEventListener("click", function (e) {
    var b = e.target.closest("button[data-s]");
    if (!b) return;
    semana = Number(b.dataset.s); abiertos = {};
    pintarSemanas(); pintarJornada();
  });
  $("j-grupos").addEventListener("click", function (e) {
    var b = e.target.closest("button.ver");
    if (!b) return;
    abiertos[b.dataset.k] = !abiertos[b.dataset.k];
    pintarJornada();
  });

  L.cargarTodo(cfg).then(function (c) {
    ctx = c;
    Layout.avisoEjemplo();
    var jugadas = L.semanasJugadas(ctx);
    // Por defecto, la última semana con puntos (playoffs incluidos); ?s=15 abre una concreta.
    var pedida = Number(new URLSearchParams(location.search).get("s"));
    var conPts = semanasBoton().filter(conPuntos);
    semana = semanasBoton().indexOf(pedida) >= 0 && conPuntos(pedida) ? pedida : conPts[conPts.length - 1] || null;
    pintarSemanas(); pintarJornada(); pintarClasificacion(jugadas);
  }).catch(Layout.errorCarga);
})();
