/* Diario pajarito: las revistas de Hugo para Leire, clavadas en un corcho.
   Los PDFs se guardan en el propio dispositivo (IndexedDB), no hace falta servidor. */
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
var dbDel = function (id) { return tx('readwrite', function (s) { return s.delete(id); }); };
/* que el navegador no borre los PDFs por falta de espacio */
function persist() { try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {} }

/* ---------- estado ---------- */
var items = [], loaded = false, built = false, root = null;
var F = LSg('pj_filtros', { q: '', fav: false, min: 0, year: '', ord: 'new' });
F = { q: '', fav: !!F.fav, min: +F.min || 0, year: F.year || '', ord: F.ord || 'new' };
var saveF = function () { LSs('pj_filtros', { fav: F.fav, min: F.min, year: F.year, ord: F.ord }); };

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
function openDoc(blob) { return Promise.all([lib(), blob.arrayBuffer()]).then(function (r) { return r[0].getDocument({ data: r[1] }).promise; }); }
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
    '<div class="pj-cork"><div class="pj-board" id="pjBoard"></div></div>' +
    '<div class="pj-add"><button class="pz cfb" id="pjAdd">＋ Añadir revista</button></div>' +
    '<input type="file" id="pjFile" accept="application/pdf,.pdf" hidden>';
  var qt;
  $('pjQ').oninput = function () { var v = this.value; clearTimeout(qt); qt = setTimeout(function () { F.q = v; paint(); }, 150); };
  $('pjF').onclick = filtersSheet;
  $('pjFav').onclick = function () { F.fav = !F.fav; saveF(); paint(); };
  $('pjAdd').onclick = function () { formSheet(null); };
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
    if (F.ord === 'az') return norm(a.title) < norm(b.title) ? -1 : 1;
    return (a.date || '') < (b.date || '') ? 1 : (a.date || '') > (b.date || '') ? -1 : b.added - a.added;
  });
  return l;
}
function nFilters() { return (F.fav ? 1 : 0) + (F.min ? 1 : 0) + (F.year ? 1 : 0) + (F.ord !== 'new' ? 1 : 0); }

function paint() {
  if (!built) return;
  var l = visible(), b = $('pjBoard');
  $('pjFav').classList.toggle('on', F.fav);
  $('pjF').textContent = 'Filtros' + (nFilters() ? ' (' + nFilters() + ')' : '');
  $('pjC').textContent = items.length ? (l.length === items.length ? items.length + (items.length === 1 ? ' revista' : ' revistas') : l.length + ' de ' + items.length) : '';
  if (!items.length) {
    b.innerHTML = '<div class="pj-empty"><b>El corcho está vacío</b><span>Pulsa «Añadir revista» para clavar el primer PDF.</span></div>'; return;
  }
  if (!l.length) { b.innerHTML = '<div class="pj-empty"><b>Nada con estos filtros</b><span>Prueba a quitar alguno.</span></div>'; return; }
  b.innerHTML = l.map(function (it, k) {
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
}

function show() {
  build(); persist();
  if (loaded) { paint(); return; }
  paint();
  dbAll().then(function (r) { items = r || []; loaded = true; paint(); }, function () {
    $('pjBoard').innerHTML = '<div class="pj-empty"><b>No se puede guardar aquí</b><span>Este navegador no permite almacenar archivos (¿navegación privada?).</span></div>';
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
    row('Orden', 'pjo', [['new', 'Recientes → antiguas'], ['old', 'Antiguas → recientes'], ['rate', 'Mejor puntuadas'], ['az', 'Título A → Z']]) +
    '<div class="fbtns"><button class="pz" data-f="clear">Borrar filtros</button><button class="pz cfb" data-f="apply">Aplicar</button></div>',
    function (e) {
      var b = e.target.closest('[data-f]'); if (!b) return;
      if (b.dataset.f === 'clear') { F.year = ''; F.min = 0; F.fav = false; F.ord = 'new'; }
      else { F.year = $('pjy').value; F.min = +$('pjm').value; F.fav = !!$('pjf').value; F.ord = $('pjo').value; }
      saveF(); closeSheet(); paint();
    });
  $('pjy').value = F.year; $('pjm').value = String(F.min); $('pjf').value = F.fav ? '1' : ''; $('pjo').value = F.ord;
}

function formSheet(it) {
  var edit = !!it, file = null;
  openSheet(edit ? 'Editar revista' : 'Nueva revista',
    (edit ? '' : '<div class="pj-field"><span>Archivo PDF</span><button class="pz" id="pjPick">Elegir PDF…</button><small id="pjFn">Ningún archivo elegido</small></div>') +
    '<div class="pj-field"><label for="pjTi">Título</label><input id="pjTi" type="text" maxlength="90" placeholder="Ej. El diario de enero" value="' + esc(edit ? it.title : '') + '"></div>' +
    '<div class="pj-field"><label for="pjDa">Fecha</label><input id="pjDa" type="date" value="' + esc(edit ? (it.date || today()) : today()) + '"></div>' +
    '<div class="fbtns"><button class="pz cfb" id="pjSave"' + (edit ? '' : ' disabled') + '>' + (edit ? 'Guardar cambios' : 'Clavar en el corcho') + '</button></div>',
    null);
  if (!edit) {
    var inp = $('pjFile'); inp.value = '';
    $('pjPick').onclick = function () { inp.click(); };
    inp.onchange = function () {
      var f = inp.files && inp.files[0]; if (!f) return;
      if (!/pdf$/i.test(f.name) && f.type !== 'application/pdf') { toast('Ese archivo no es un PDF'); return; }
      file = f; $('pjFn').textContent = f.name; $('pjSave').disabled = false;
      if (!$('pjTi').value.trim()) $('pjTi').value = f.name.replace(/\.pdf$/i, '').replace(/[_]+/g, ' ');
    };
  }
  $('pjSave').onclick = function () {
    var title = $('pjTi').value.trim(), date = $('pjDa').value;
    if (!title) { toast('Ponle un título'); $('pjTi').focus(); return; }
    var btn = this; btn.disabled = true;
    if (edit) {
      it.title = title; it.date = date;
      dbPut(it).then(function () { closeSheet(); paint(); toast('Cambios guardados'); }, function () { btn.disabled = false; toast('No se ha podido guardar'); });
      return;
    }
    if (!file) return;
    btn.textContent = 'Guardando…';
    var rec = { id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), title: title, date: date, added: Date.now(), rate: 0, fav: false, pdf: file, thumb: null, pages: 0 };
    openDoc(file).then(function (doc) { rec.pages = doc.numPages; return makeThumb(doc).then(function (t) { rec.thumb = t; doc.destroy(); }); })
      .catch(function () { /* sin portada: se intentará de nuevo al abrirla */ })
      .then(function () { return dbPut(rec); })
      .then(function () { items.push(rec); closeSheet(); paint(); toast('Revista clavada en el corcho'); },
        function () { btn.disabled = false; btn.textContent = 'Clavar en el corcho'; toast('No se ha podido guardar (¿poco espacio?)'); });
  };
}

function menuSheet(id) {
  var it = find(id); if (!it) return;
  var st = '', j;
  for (j = 1; j <= 5; j++) st += '<button data-s="' + j + '" aria-label="' + j + ' estrellas">' + (j <= (it.rate || 0) ? '★' : '☆') + '</button>';
  var armed = false;
  openSheet(it.title,
    '<button class="act" data-a="open">📖 Abrir</button>' +
    '<button class="act" data-a="fav">' + (it.fav ? '♥ Quitar de favoritas' : '♡ Poner como favorita') + '</button>' +
    '<div class="stars"><span>Tu nota</span><div>' + st + '</div></div>' +
    '<button class="act" data-a="edit">✎ Cambiar título o fecha</button>' +
    '<button class="act" data-a="ext">↗ Abrir el PDF aparte</button>' +
    '<button class="act pj-del" data-a="del">🗑 Quitar del corcho</button>',
    function (e) {
      var b = e.target.closest('[data-a],[data-s]'); if (!b) return;
      if (b.dataset.s) { var v = +b.dataset.s; it.rate = it.rate === v ? 0 : v; dbPut(it).then(function () { paint(); menuSheet(id); }); return; }
      var a = b.dataset.a;
      if (a === 'open') { closeSheet(); openViewer(id); }
      if (a === 'fav') { it.fav = !it.fav; dbPut(it).then(function () { paint(); menuSheet(id); }); }
      if (a === 'edit') formSheet(it);
      if (a === 'ext') { extPdf(it); }
      if (a === 'del') {
        if (!armed) { armed = true; b.textContent = '¿Seguro? Pulsa otra vez para borrarla'; return; }
        dbDel(it.id).then(function () { if (it._url) URL.revokeObjectURL(it._url); items = items.filter(function (x) { return x !== it; }); closeSheet(); paint(); toast('Revista quitada'); });
      }
    });
}
function extPdf(it) { var u = URL.createObjectURL(it.pdf); window.open(u, '_blank'); setTimeout(function () { URL.revokeObjectURL(u); }, 60000); }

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
  openDoc(it.pdf).then(function (doc) {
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
