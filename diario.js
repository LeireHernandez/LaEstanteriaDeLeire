/* Diario pajarito: las revistas de Hugo para Leire, clavadas en un corcho.
   Los PDFs están en la carpeta «diarios» de GitHub. En el móvil solo se guardan portadas, estrellas y favoritas. */
(function () {
'use strict';
var $ = function (x) { return document.getElementById(x); };
var MES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
var PINS = ['#d6453d', '#2f7de1', '#2fae66', '#e9a800', '#8b4fd9', '#e6397c'];
var PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
var norm = function (s) { return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); };
function LSg(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
function LSs(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

/* ---------- almacenamiento ---------- */
var DB = null;
function db() {
  return DB || (DB = new Promise(function (res, rej) {
    if (!window.indexedDB) { rej(new Error('Sin IndexedDB')); return; }
    var r = indexedDB.open('pajarito', 1);
    r.onupgradeneeded = function () { r.result.createObjectStore('items', { keyPath: 'id' }); };
    r.onsuccess = function () { res(r.result); };
    r.onerror = function () { rej(r.error); };
  }));
}
function tx(mode, fn) {
  return db().then(function (d) {
    return new Promise(function (res, rej) {
      var t = d.transaction('items', mode), out = fn(t.objectStore('items'));
      t.oncomplete = function () { res(out && out.result); };
      t.onerror = t.onabort = function () { rej(t.error); };
    });
  });
}
var dbAll = function () { return tx('readonly', function (s) { return s.getAll(); }); };
var dbPut = function (it) { return tx('readwrite', function (s) { return s.put(it); }); };
/* que el navegador no borre los PDFs por falta de espacio */
function persist() { try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {} }

/* ---------- estado ---------- */
var items = [], loaded = false, built = false, root = null;
var F = LSg('pj_filtros2', { q: '', fav: false, min: 0, year: '', ord: 'old' });
F = { q: '', fav: !!F.fav, min: +F.min || 0, year: F.year || '', ord: F.ord || 'old' };
var saveF = function () { LSs('pj_filtros2', { fav: F.fav, min: F.min, year: F.year, ord: F.ord }); };

/* ---------- utilidades ---------- */
function hash(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }
function today() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
function fdate(s) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? (+m[3]) + ' de ' + MES[+m[2] - 1] + ' de ' + m[1] : 'Sin fecha'; }
function stars(n) { var s = '', j; for (j = 1; j <= 5; j++) s += j <= n ? '★' : '☆'; return s; }
var tt;
function toast(m) { var t = $('toast'); if (!t) return; t.innerHTML = '<span>' + esc(m) + '</span>'; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(function () { t.classList.remove('on'); }, 3200); }
function thumbUrl(it) { if (!it.thumb) return ''; if (!it._url) it._url = URL.createObjectURL(it.thumb); return it._url; }
function find(id) { return items.filter(function (x) { return x.id === id; })[0]; }

/* ---------- pdf.js (se carga solo cuando hace falta) ---------- */
var pdfP = null;
function lib() {
  if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
  return pdfP || (pdfP = new Promise(function (res, rej) {
    var s = document.createElement('script');
    s.src = PDFJS + 'pdf.min.js';
    s.onload = function () { try { window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.js'; res(window.pdfjsLib); } catch (e) { pdfP = null; rej(e); } };
    s.onerror = function () { pdfP = null; rej(new Error('No se pudo cargar el lector de PDF')); };
    document.head.appendChild(s);
  }));
}
function openDoc(src) { return lib().then(function (L) { return L.getDocument(src).promise; }); }
function makeThumb(doc) {
  return doc.getPage(1).then(function (pg) {
    var v1 = pg.getViewport({ scale: 1 }), sc = Math.min(2, 520 / v1.width), v = pg.getViewport({ scale: sc });
    var c = document.createElement('canvas'); c.width = Math.round(v.width); c.height = Math.round(v.height);
    var cx = c.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, c.width, c.height);
    return pg.render({ canvasContext: cx, viewport: v }).promise.then(function () {
      return new Promise(function (res) { c.toBlob(function (b) { res(b); }, 'image/jpeg', .85); });
    });
  });
}

/* ---------- hoja inferior (reutiliza el estilo .sheet de la app) ---------- */
var sheet, sT, sB;
function ensureSheet() {
  if (sheet) return;
  sheet = document.createElement('div'); sheet.className = 'sheet'; sheet.id = 'pjSheet';
  sheet.innerHTML = '<div class="sh"><div class="shh"><b id="pjT"></b><button id="pjX">Cerrar</button></div><div id="pjB"></div></div>';
  document.body.appendChild(sheet);
  sT = $('pjT'); sB = $('pjB');
  $('pjX').onclick = closeSheet;
  sheet.addEventListener('click', function (e) { if (e.target === sheet) closeSheet(); });
}
function openSheet(t, h, fn) { ensureSheet(); sT.textContent = t; sB.innerHTML = h; sB.onclick = fn || null; sheet.classList.add('on'); }
function closeSheet() { if (sheet) sheet.classList.remove('on'); }

/* ---------- revistas de GitHub ---------- */
var CARPETA = 'diarios';
/* Si la web NO está en github.io, rellena estas dos líneas con tu usuario y tu repositorio */
var GH_USER = 'LeireHernandez', GH_REPO = 'LaEstanteriaDeLeire';
var USER = GH_USER || location.hostname.split('.')[0];
var seg = location.pathname.split('/')[1] || '';
var REPO = GH_REPO || (!seg || /\.html$/.test(seg) || seg === CARPETA ? location.hostname : seg);
var diag = '';

function fechaDe(n) {
  var m = /(\d{4})[-_. ](\d{1,2})[-_. ](\d{1,2})/.exec(n), y, mo, d;
  if (m) { y = m[1]; mo = m[2]; d = m[3]; }
  else {
    m = /(\d{1,2})[-_. ](\d{1,2})[-_. ](\d{4})/.exec(n);
    if (!m) return '';
    d = m[1]; mo = m[2]; y = m[3];
  }
  if (+mo < 1 || +mo > 12 || +d < 1 || +d > 31) return '';
  return y + '-' + ('0' + mo).slice(-2) + '-' + ('0' + d).slice(-2);
}

function listar() {
  var url = 'https://api.github.com/repos/' + USER + '/' + REPO + '/contents/' + CARPETA;
  diag = USER + '/' + REPO + '/' + CARPETA;
  return fetch(url)
    .then(function (r) { if (!r.ok) throw new Error('GitHub ' + r.status); return r.json(); })
    .then(function (l) { return l.map(function (f) { return f.name; }); })
    .catch(function (e1) {
      return fetch(CARPETA + '/lista.json', { cache: 'no-cache' })
        .then(function (r) { if (!r.ok) throw new Error(e1.message + ' y lista.json ' + r.status); return r.json(); });
    })
    .then(function (n) {
      n = n.filter(function (x) { return /\.pdf$/i.test(x); });
      LSs('pj_lista', n); return n;
    })
    .catch(function (e) { var c = LSg('pj_lista', null); if (c && c.length) return c; throw e; });
}

function cargar() {
  var guardado = dbAll().catch(function () { return []; });
  return Promise.all([listar(), guardado]).then(function (r) {
    var prev = {};
    r[1].forEach(function (x) { prev[x.id] = x; });
    var l = r[0].map(function (n) {
      var id = 'gh:' + n, s = prev[id] || {};
      return { id: id, src: CARPETA + '/' + encodeURIComponent(n), name: n, date: fechaDe(n), rate: s.rate || 0, fav: !!s.fav, thumb: s.thumb || null };
    });
    l.sort(function (a, b) { return (a.date || '9999').localeCompare(b.date || '9999') || a.name.localeCompare(b.name, 'es', { numeric: true }); });
    l.forEach(function (it, k) { it.title = 'Diario ' + (k + 1); it.added = k; });
    items = l;
  });
}

function portadas() {
  items.reduce(function (p, it) {
    if (it.thumb) return p;
    return p.then(function () {
      return openDoc(it.src).then(function (doc) {
        return makeThumb(doc).then(function (t) { it.thumb = t; doc.destroy(); paint(); return dbPut(it); });
      }).catch(function () {});
    });
  }, Promise.resolve());
}

/* ---------- vista ---------- */
function build() {
  if (built) return; built = true;
  root = $('vDiario');
  root.innerHTML =
    '<h2 class="gtitle">Diario pajarito</h2>' +
    '<p class="lead pj-lead">Las revistas que Hugo hace para Leire, clavadas en el corcho.</p>' +
    '<div class="tools pj-tools"><label class="search"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg><input id="pjQ" type="search" placeholder="Buscar por título" autocomplete="off" enterkeyhint="search"></label>' +
    '<button class="tl" id="pjF">Filtros</button><button class="tl" id="pjFav">♥ Favoritas</button></div>' +
    '<div class="pj-count" id="pjC"></div>' +
    '<div class="pj-cork"><div class="pj-board" id="pjBoard"></div></div>';
  var qt;
  $('pjQ').oninput = function () { var v = this.value; clearTimeout(qt); qt = setTimeout(function () { F.q = v; paint(); }, 150); };
  $('pjF').onclick = filtersSheet;
  $('pjFav').onclick = function () { F.fav = !F.fav; saveF(); paint(); };
  $('pjBoard').addEventListener('click', function (e) {
    var n = e.target.closest('.pj-note'); if (!n) return;
    var id = n.dataset.id, b = e.target.closest('[data-a]'), a = b ? b.dataset.a : 'open';
    if (a === 'open') openViewer(id);
    if (a === 'fav') { var it = find(id); it.fav = !it.fav; dbPut(it).then(paint, function () { toast('No se ha podido guardar'); }); }
    if (a === 'more') menuSheet(id);
  });
}

function visible() {
  var q = norm(F.q.trim());
  var l = items.filter(function (it) {
    if (q && norm(it.title).indexOf(q) < 0) return false;
    if (F.fav && !it.fav) return false;
    if (F.min && (it.rate || 0) < F.min) return false;
    if (F.year && (it.date || '').slice(0, 4) !== F.year) return false;
    return true;
  });
  l.sort(function (a, b) {
    if (F.ord === 'old') return (a.date || '') < (b.date || '') ? -1 : (a.date || '') > (b.date || '') ? 1 : a.added - b.added;
    if (F.ord === 'rate') return (b.rate || 0) - (a.rate || 0) || ((b.date || '') < (a.date || '') ? -1 : 1);
    if (F.ord === 'az') return a.title.localeCompare(b.title, 'es', { numeric: true });
    return (a.date || '') < (b.date || '') ? 1 : (a.date || '') > (b.date || '') ? -1 : b.added - a.added;
  });
  return l;
}
function nFilters() { return (F.fav ? 1 : 0) + (F.min ? 1 : 0) + (F.year ? 1 : 0) + (F.ord !== 'old' ? 1 : 0); }

function paint() {
  if (!built) return;
  var l = visible(), b = $('pjBoard');
  $('pjFav').classList.toggle('on', F.fav);
  $('pjF').textContent = 'Filtros' + (nFilters() ? ' (' + nFilters() + ')' : '');
  $('pjC').textContent = items.length ? (l.length === items.length ? items.length + (items.length === 1 ? ' revista' : ' revistas') : l.length + ' de ' + items.length) : '';
  if (!items.length) {
    b.innerHTML = '<div class="pj-empty"><b>El corcho está vacío</b><span>No he encontrado ningún PDF en la carpeta «' + CARPETA + '».</span><span style="font-size:12px">Consultado: ' + esc(diag) + '</span></div>'; return;
  }
  if (!l.length) { b.innerHTML = '<div class="pj-empty"><b>Nada con estos filtros</b><span>Prueba a quitar alguno.</span></div>'; return; }
  var soon = '<article class="pj-note pj-soon" style="--r:-1.5deg;--i:' + l.length + '">Próximo<br>diario</article>';
  var sinFiltros = !F.q && !F.fav && !F.min && !F.year;
  var cuerpo = l.map(function (it, k) {
    var h = hash(it.id), rot = ((h % 61) - 30) / 10, pin = PINS[h % PINS.length], u = thumbUrl(it);
    var cover = u ? '<img src="' + u + '" alt="" draggable="false">' : '<span class="pj-ph">PDF</span>';
    return '<article class="pj-note" data-id="' + esc(it.id) + '" style="--r:' + rot + 'deg;--pin:' + pin + ';--i:' + k + '">' +
      '<span class="pj-pin"></span>' +
      '<button class="pj-cover" data-a="open" aria-label="Abrir ' + esc(it.title) + '">' + cover + '</button>' +
      '<div class="pj-cap"><b>' + esc(it.title) + '</b><small>' + esc(fdate(it.date)) + '</small>' +
      '<div class="pj-meta"><span class="pj-st" aria-label="' + (it.rate || 0) + ' de 5">' + stars(it.rate || 0) + '</span>' +
      '<button class="pj-ic' + (it.fav ? ' on' : '') + '" data-a="fav" aria-label="' + (it.fav ? 'Quitar de favoritas' : 'Poner como favorita') + '">' + (it.fav ? '♥' : '♡') + '</button>' +
      '<button class="pj-ic" data-a="more" aria-label="Más opciones">⋯</button></div></div></article>';
  }).join('');
  b.innerHTML = !sinFiltros ? cuerpo : (F.ord === 'new' ? soon + cuerpo : cuerpo + soon);
}

function show() {
  build(); persist();
  if (loaded) { paint(); return; }
  $('pjBoard').innerHTML = '<div class="pj-empty"><b>Cargando…</b></div>';
  cargar().then(function () { loaded = true; paint(); portadas(); }, function (e) {
    $('pjBoard').innerHTML = '<div class="pj-empty"><b>No se han podido cargar</b><span>Revisa la conexión y la carpeta «diarios».</span><span style="font-size:12px">' + esc(String(e && e.message || e)) + '</span></div>';
  });
}

/* ---------- formularios ---------- */
function filtersSheet() {
  var years = items.map(function (x) { return (x.date || '').slice(0, 4); }).filter(function (v, k, a) { return v && a.indexOf(v) === k; }).sort().reverse();
  function row(label, id, list) { return '<div class="set"><label for="' + id + '">' + label + '</label><select class="fsel" id="' + id + '">' + list.map(function (o) { return '<option value="' + o[0] + '">' + o[1] + '</option>'; }).join('') + '</select></div>'; }
  openSheet('Filtros',
    row('Año', 'pjy', [['', 'Todos']].concat(years.map(function (y) { return [y, y]; }))) +
    row('Puntuación', 'pjm', [['0', 'Todas'], ['1', '★ o más'], ['2', '★★ o más'], ['3', '★★★ o más'], ['4', '★★★★ o más'], ['5', '★★★★★']]) +
    row('Favoritas', 'pjf', [['', 'Todas'], ['1', 'Solo favoritas']]) +
    row('Orden', 'pjo', [['old', 'Antiguas → recientes'], ['new', 'Recientes → antiguas'], ['rate', 'Mejor puntuadas'], ['az', 'Título A → Z']]) +
    '<div class="fbtns"><button class="pz" data-f="clear">Borrar filtros</button><button class="pz cfb" data-f="apply">Aplicar</button></div>',
    function (e) {
      var b = e.target.closest('[data-f]'); if (!b) return;
      if (b.dataset.f === 'clear') { F.year = ''; F.min = 0; F.fav = false; F.ord = 'old'; }
      else { F.year = $('pjy').value; F.min = +$('pjm').value; F.fav = !!$('pjf').value; F.ord = $('pjo').value; }
      saveF(); closeSheet(); paint();
    });
  $('pjy').value = F.year; $('pjm').value = String(F.min); $('pjf').value = F.fav ? '1' : ''; $('pjo').value = F.ord;
}

function menuSheet(id) {
  var it = find(id); if (!it) return;
  var st = '', j;
  for (j = 1; j <= 5; j++) st += '<button data-s="' + j + '" aria-label="' + j + ' estrellas">' + (j <= (it.rate || 0) ? '★' : '☆') + '</button>';
  openSheet(it.title,
    '<button class="act" data-a="open">📖 Abrir</button>' +
    '<button class="act" data-a="fav">' + (it.fav ? '♥ Quitar de favoritas' : '♡ Poner como favorita') + '</button>' +
    '<div class="stars"><span>Tu nota</span><div>' + st + '</div></div>' +
    '<button class="act" data-a="ext">↗ Abrir el PDF aparte</button>',
    function (e) {
      var b = e.target.closest('[data-a],[data-s]'); if (!b) return;
      if (b.dataset.s) { var v = +b.dataset.s; it.rate = it.rate === v ? 0 : v; dbPut(it).then(function () { paint(); menuSheet(id); }); return; }
      var a = b.dataset.a;
      if (a === 'open') { closeSheet(); openViewer(id); }
      if (a === 'fav') { it.fav = !it.fav; dbPut(it).then(function () { paint(); menuSheet(id); }); }
      if (a === 'ext') { extPdf(it); }
    });
}
function extPdf(it) { window.open(it.src, '_blank'); }

/* ---------- visor de PDF ---------- */
var viewer = null, vDoc = null, vIO = null, vId = null;
function ensureViewer() {
  if (viewer) return;
  viewer = document.createElement('div'); viewer.className = 'pj-view'; viewer.hidden = true;
  viewer.innerHTML = '<div class="pj-vbar"><button id="pjVx">‹ Corcho</button><span id="pjVt"></span><div><button id="pjVf" aria-label="Favorita">♡</button><button id="pjVe" aria-label="Abrir aparte">↗</button></div></div><div class="pj-vscroll" id="pjVs"></div>';
  document.body.appendChild(viewer);
  $('pjVx').onclick = closeViewer;
  $('pjVf').onclick = function () { var it = find(vId); if (!it) return; it.fav = !it.fav; dbPut(it).then(function () { vFav(it); paint(); }); };
  $('pjVe').onclick = function () { var it = find(vId); if (it) extPdf(it); };
}
function vFav(it) { var b = $('pjVf'); b.textContent = it.fav ? '♥' : '♡'; b.classList.toggle('on', !!it.fav); }
function openViewer(id) {
  var it = find(id); if (!it) return;
  ensureViewer(); vId = id;
  $('pjVt').textContent = it.title; vFav(it);
  var sc = $('pjVs'); sc.innerHTML = '<p class="pj-load">Abriendo…</p>'; sc.scrollTop = 0;
  viewer.hidden = false; document.documentElement.classList.add('pj-lock');
  try { history.pushState({ view: 'diario', pdf: 1 }, ''); } catch (e) {}
  openDoc(it.src).then(function (doc) {
    if (viewer.hidden || vId !== id) { doc.destroy(); return; }
    vDoc = doc; sc.innerHTML = '';
    if (!it.thumb) makeThumb(doc).then(function (t) { it.thumb = t; if (it._url) { URL.revokeObjectURL(it._url); it._url = null; } return dbPut(it); }).then(paint, function () {});
    var ps = [], k;
    for (k = 1; k <= doc.numPages; k++) ps.push(doc.getPage(k));
    return Promise.all(ps).then(function (pages) {
      if (vDoc !== doc) return;
      vIO = new IntersectionObserver(function (es) {
        es.forEach(function (en) {
          var d = en.target; if (!en.isIntersecting || d._done) return; d._done = true;
          var pg = pages[+d.dataset.n], dpr = Math.min(window.devicePixelRatio || 1, 2), cw = Math.min(d.clientWidth || 600, 900);
          var v1 = pg.getViewport({ scale: 1 }), v = pg.getViewport({ scale: (cw / v1.width) * dpr });
          var c = document.createElement('canvas'); c.width = Math.round(v.width); c.height = Math.round(v.height);
          d.appendChild(c); pg.render({ canvasContext: c.getContext('2d'), viewport: v });
        });
      }, { root: sc, rootMargin: '800px 0px' });
      pages.forEach(function (pg, n) {
        var v = pg.getViewport({ scale: 1 }), d = document.createElement('div');
        d.className = 'pj-pg'; d.dataset.n = n; d.style.aspectRatio = v.width + '/' + v.height;
        sc.appendChild(d); vIO.observe(d);
      });
    });
  }).catch(function () {
    /* sin lector (por ejemplo, sin conexión la primera vez): lo abrimos con el visor del móvil */
    sc.innerHTML = '<p class="pj-load">No se ha podido cargar el lector. Pulsa ↗ para abrir el PDF aparte.</p>';
  });
}
function killViewer() {
  if (!viewer || viewer.hidden) return;
  viewer.hidden = true; document.documentElement.classList.remove('pj-lock');
  if (vIO) { vIO.disconnect(); vIO = null; }
  if (vDoc) { vDoc.destroy(); vDoc = null; }
  $('pjVs').innerHTML = ''; vId = null;
}
function closeViewer() {
  var s = history.state;
  if (s && s.pdf) { history.back(); } else killViewer();
}
window.addEventListener('popstate', function (e) { if (!e.state || !e.state.pdf) killViewer(); });
document.addEventListener('keydown', function (e) {
  if (e.key !== 'Escape') return;
  if (sheet && sheet.classList.contains('on')) { closeSheet(); return; }
  if (viewer && !viewer.hidden) closeViewer();
});

window.Diario = { show: show };
})();
