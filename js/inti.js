/* inti.js — Mesin aplikasi RuangKeluarga: klien API, cache SWR + batch, sesi, router, komponen UI,
   foto, polling notifikasi, pelacak lokasi, SOS. Pola: gas-scale-turbo2 (tanpa framework, tanpa CDN JS). */
'use strict';
var CFG = window.CONFIG || {};
var APP_VERSI = '1.0.0';

/* ================= utilitas ================= */
function $(s, el) { return (el || document).querySelector(s); }
function $$(s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function ic(n, c) { return '<svg class="ic ' + (c || '') + '" aria-hidden="true"><use href="#i-' + n + '"/></svg>'; }
function debounce(fn, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms); }; }
function jeda(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
function hashData(d) { var s = JSON.stringify(d), h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; }
function simpanLokal(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); } catch (e) { } }
function bacaLokal(k, json) { try { var v = localStorage.getItem(k); return json ? (v ? JSON.parse(v) : null) : v; } catch (e) { return null; } }
var BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
var HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
function tglIso(d) { d = d || new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
function fmtTgl(s, jam) {
  if (!s) return '';
  var d = /^\d{4}-\d{2}-\d{2}$/.test(s) ? new Date(s + 'T00:00:00') : new Date(s); if (isNaN(d)) return s;
  var t = d.getDate() + ' ' + BULAN[d.getMonth()].slice(0, 3) + ' ' + d.getFullYear();
  return jam && /T|:/.test(s) ? t + ' · ' + ('0' + d.getHours()).slice(-2) + '.' + ('0' + d.getMinutes()).slice(-2) : t;
}
function fmtJam(s) { var d = new Date(s); return isNaN(d) ? '' : ('0' + d.getHours()).slice(-2) + '.' + ('0' + d.getMinutes()).slice(-2); }
function relatif(s) {
  var t = Date.parse(s); if (isNaN(t)) return '';
  var d = (Date.now() - t) / 1000;
  if (d < 60) return 'baru saja'; if (d < 3600) return Math.floor(d / 60) + ' mnt lalu'; if (d < 86400) return Math.floor(d / 3600) + ' jam lalu';
  if (d < 7 * 86400) return Math.floor(d / 86400) + ' hari lalu'; return fmtTgl(s);
}
function sisaWaktu(s) {
  var t = Date.parse(s); if (isNaN(t)) return '';
  var d = (t - Date.now()) / 1000, hariIni = tglIso() === tglIso(new Date(t));
  if (d < 0) return 'lewat ' + relatif(s).replace(' lalu', '');
  if (hariIni) return 'Hari ini ' + fmtJam(s);
  if (d < 2 * 86400 && tglIso(new Date(Date.now() + 864e5)) === tglIso(new Date(t))) return 'Besok ' + fmtJam(s);
  return fmtTgl(s, true);
}
function inisial(n) { n = String(n || '?').trim(); var p = n.split(/\s+/); return (p.length > 1 && /\d/.test(p[1]) ? p[0][0] + p[1] : n.slice(0, 2)).toUpperCase(); }
function avatar(a, uk) {
  a = a || {};
  return '<span class="av ' + (uk || '') + '" style="--c:' + esc(a.warna || '#25D366') + '">' + esc(inisial(a.panggilan || a.nama)) +
    (a.foto_id ? '<img alt="" data-foto="' + esc(a.foto_id) + '">' : '') + '</span>';
}
function anggota(id) { var b = Sesi.boot || {}; return (b.anggota || []).filter(function (a) { return a.id === id; })[0] || { panggilan: 'Anggota', warna: '#6B7787' }; }

/* ================= klien API ================= */
var BACA = {};
'auth.anggota auth.boot dash.data tugas.list prestasi.data peta.data verif.list pesan.list acara.list belanja.list album.list foto.ambil komentar.list laporan.data profil.data anggota.list keamanan.log pengaturan.data sos.list notif.inapp notif.list'
  .split(' ').forEach(function (a) { BACA[a] = 1; });
function ApiError(code, message, fields) { this.code = code || 'SERVER'; this.message = message || 'Terjadi kesalahan.'; this.fields = fields || null; }
ApiError.prototype = Object.create(Error.prototype);

var Muat = {
  n: 0, el: null,
  mulai: function () { this.n++; this.el = this.el || $('#muat'); if (this.el) { this.el.classList.add('on'); this.el.style.width = '70%'; } },
  selesai: function () {
    this.n = Math.max(0, this.n - 1); var el = this.el;
    if (!this.n && el) { el.style.width = '100%'; setTimeout(function () { if (!Muat.n) { el.classList.remove('on'); el.style.width = '0'; } }, 250); }
  }
};

var API = {
  token: '', putus: false, lastMs: 0,
  panggil: function (action, payload, o) {
    o = o || {};
    var self = this, req = { action: action, token: this.token, payload: payload || {} };
    if (o.sesudah) req.payload._sesudah = o.sesudah;
    if (!o.diam) Muat.mulai();
    return this._kirim(req, o, 0).then(function (res) {
      if (!o.diam) Muat.selesai();
      if (res.tokenBaru) { self.token = res.tokenBaru; Sesi.simpanToken(res.tokenBaru); }
      if (res.ms != null) self.lastMs = res.ms;
      if (res.dv && !o.ringan) Poll.dv = res.dv;
      if (res.nq > 0) kurasNotif();
      UI.online(true);
      if (!res.ok) {
        var er = res.error || {};
        if (er.code === 'AUTH_REQUIRED' && action !== 'auth.login') Sesi.berakhir(er.message);
        if (er.code === 'GANTI_PIN') Login.pinBaru();
        throw new ApiError(er.code, er.message, er.fields);
      }
      if (!BACA[action] && action !== 'batch' && !o.ringan) Data.setelahTulis(o.sesudah, res.sesudah);
      return o.lengkap ? res : res.data;
    }, function (err) {
      if (!o.diam) Muat.selesai();
      throw err instanceof ApiError ? err : new ApiError('JARINGAN', (err && err.message) || 'Koneksi gagal.');
    });
  },
  _kirim: function (req, o, coba) {
    var self = this, ctrl = window.AbortController ? new AbortController() : null;
    var batas = setTimeout(function () { if (ctrl) ctrl.abort(); }, o.batasMs || 45000);
    var bolehUlang = BACA[req.action] || req.action === 'batch';
    return fetch(CFG.GAS_API_URL, {
      method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(req), redirect: 'follow', signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) { clearTimeout(batas); if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
      .then(function (t) { try { return JSON.parse(t); } catch (e) { throw new Error('Respons bukan JSON. Periksa URL /exec dan akses "Siapa saja".'); } })
      .then(function (res) {
        self.putus = false;
        if (!res.ok && res.error && res.error.code === 'SERVER_BUSY' && coba < 2) return jeda(700 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
        return res;
      }, function (err) {
        clearTimeout(batas);
        if (bolehUlang && coba < 2) return jeda(600 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
        self.putus = true; UI.online(false);
        throw new ApiError('JARINGAN', err && err.name === 'AbortError' ? 'Server tidak merespons. Coba lagi.' : 'Tidak dapat terhubung ke server. Periksa internet.');
      });
  },
  hangatkan: function (lingkup) {
    try {
      var k = 'warm_' + lingkup, t = +sessionStorage.getItem(k) || 0; if (Date.now() - t < 240000) return;
      sessionStorage.setItem(k, Date.now()); fetch(CFG.GAS_API_URL + '?w=' + lingkup, { mode: 'no-cors' }).catch(function () { });
    } catch (e) { }
  }
};
var kurasNotif = debounce(function () { API.panggil('notif.kuras', {}, { diam: true, ringan: true }).catch(function () { }); }, 600);

/* ================= lapisan data: SWR + dedupe + batch + prefetch ================= */
var Data = {
  c: {}, inflight: {}, epoch: 0, dipakai: {}, antre: null, SEGAR: 30000,
  kunci: function (a, p) { return a + '|' + JSON.stringify(p || {}); },
  ambil: function (a, p, o) {
    o = o || {}; var k = this.kunci(a, p), e = this.c[k], segar = o.ttl == null ? this.SEGAR : o.ttl;
    this.dipakai[k] = 1;
    if (e && !o.paksa && !e.tulis) {
      if (e.basi || Date.now() - e.t > segar) this._jaringan(a, p, k, true);
      return Promise.resolve(e.d);
    }
    return this._jaringan(a, p, k, false);
  },
  ada: function (a, p) { return !!this.c[this.kunci(a, p)]; },
  _jaringan: function (a, p, k, latar) {
    var self = this, ep = this.epoch;
    if (this.inflight[k]) return this.inflight[k];
    var pr = this._antre(a, p, latar).then(function (d) {
      delete self.inflight[k];
      if (ep !== self.epoch && latar) return d;
      var lama = self.c[k], h = hashData(d);
      self.c[k] = { d: d, t: Date.now(), h: h };
      self.simpanSesi();
      if (latar && lama && lama.h !== h && self.dipakai[k]) Router.segarkanDiam();
      return d;
    }, function (er) { delete self.inflight[k]; if (latar) return self.c[k] ? self.c[k].d : null; throw er; });
    this.inflight[k] = pr; return pr;
  },
  _antre: function (a, p, diam) {
    var self = this;
    return new Promise(function (ok, gagal) {
      if (!self.antre) { self.antre = []; setTimeout(function () { self._kirimAntre(); }, 0); }
      self.antre.push({ a: a, p: p, ok: ok, gagal: gagal, diam: diam });
    });
  },
  _kirimAntre: function () {
    var q = this.antre; this.antre = null;
    while (q && q.length) {
      var paket = q.splice(0, 10);
      if (paket.length === 1) { var j = paket[0]; API.panggil(j.a, j.p, { diam: j.diam }).then(j.ok, j.gagal); continue; }
      (function (paket) {
        API.panggil('batch', { calls: paket.map(function (j) { return { action: j.a, payload: j.p }; }) }, { diam: paket.every(function (j) { return j.diam; }) })
          .then(function (hasil) {
            paket.forEach(function (j, i) {
              var r = hasil[i] || {};
              if (r.tokenBaru) { API.token = r.tokenBaru; Sesi.simpanToken(r.tokenBaru); }
              if (r.ok) j.ok(r.data);
              else {
                var er = r.error || {};
                if (er.code === 'AUTH_REQUIRED') Sesi.berakhir(er.message);
                if (er.code === 'GANTI_PIN') Login.pinBaru();
                j.gagal(new ApiError(er.code, er.message));
              }
            });
          }, function (er) { paket.forEach(function (j) { j.gagal(er); }); });
      })(paket);
    }
  },
  setelahTulis: function (minta, hasil) {
    this.epoch++; var c = this.c, self = this;
    Object.keys(c).forEach(function (k) { if (k.indexOf('foto.ambil') !== 0) { c[k].basi = true; c[k].tulis = true; } });
    (hasil || []).forEach(function (r, i) { var q = minta && minta[i]; if (r && r.ok && q) self.c[self.kunci(q[0], q[1])] = { d: r.data, t: Date.now(), h: hashData(r.data) }; });
  },
  tandaiBasi: function () { var c = this.c; Object.keys(c).forEach(function (k) { if (k.indexOf('foto.ambil') !== 0) c[k].basi = true; }); },
  hapusSemua: function () { this.c = {}; this.inflight = {}; this.dipakai = {}; this.epoch++; try { sessionStorage.removeItem('swr_' + Sesi.uid); } catch (e) { } },
  prefetch: function (daftar, segera) {
    var self = this, f = function () { daftar.forEach(function (x) { var k = self.kunci(x[0], x[1] || {}); if (!self.c[k] && !self.inflight[k]) self._jaringan(x[0], x[1] || {}, k, true); }); };
    if (segera) f(); else if (window.requestIdleCallback) requestIdleCallback(f, { timeout: 2500 }); else setTimeout(f, 900);
  },
  simpanSesi: debounce(function () {
    try {
      var o = {};
      Object.keys(Data.c).filter(function (k) { return k.indexOf('foto.ambil') !== 0; }).sort(function (a, b) { return Data.c[b].t - Data.c[a].t; }).slice(0, 30)
        .forEach(function (k) { o[k] = Data.c[k]; });
      sessionStorage.setItem('swr_' + Sesi.uid, JSON.stringify(o));
    } catch (e) { }
  }, 1200),
  pulihkanSesi: function () { try { var o = JSON.parse(sessionStorage.getItem('swr_' + Sesi.uid) || '{}'); Object.keys(o).forEach(function (k) { o[k].basi = true; Data.c[k] = o[k]; }); } catch (e) { } }
};
function Q(a, p, o) { return Data.ambil(a, p || {}, o); }
function T(a, p, o) { return API.panggil(a, p, o); }

/* ================= sesi ================= */
var Sesi = {
  uid: '', boot: null,
  simpan: function (token, me) { API.token = token; this.uid = me.id; simpanLokal('rk_token', token); simpanLokal('rk_uid', me.id); simpanLokal('rk_terakhir', me.id); },
  simpanToken: function (t) { simpanLokal('rk_token', t); },
  terapkanBoot: function (b) {
    this.boot = b; this.uid = b.me.id; simpanLokal('rk_boot', b);
    if (window.Shell && Shell.siap) Shell.perbarui();
  },
  bootTersimpan: function () { var b = bacaLokal('rk_boot', true); return b && b.me && b.me.id === bacaLokal('rk_uid') ? b : null; },
  hapus: function () {
    Data.hapusSemua(); Foto.hapusSemua(); Lokasi.henti(); Poll.henti();
    API.token = ''; this.boot = null; ['rk_token', 'rk_boot', 'rk_uid'].forEach(function (k) { simpanLokal(k, null); });
  },
  berakhir: function (pesan) {
    if (!API.token && !Sesi.boot) return;
    Sesi.hapus(); Shell.lepas(); Login.tampil(); UI.toast(pesan || 'Sesi berakhir. Silakan masuk lagi.', 'o');
  },
  keluar: function () { Sesi.hapus(); Shell.lepas(); Login.tampil(); }
};

/* ================= router ================= */
var Halaman = {}, HST = {};
var URUT = ['beranda', 'peta', 'tugas', 'prestasi', 'lainnya', 'album', 'chat', 'kalender', 'belanja', 'laporan', 'notif', 'profil', 'pengaturan'];
var Router = {
  seq: 0, saat: null,
  daftar: function (id, d) { Halaman[id] = d; },
  parse: function () {
    var h = location.hash.replace(/^#\/?/, ''), bag = h.split('?'), id = bag[0].split('/')[0] || 'beranda', q = {};
    if (bag[1]) bag[1].split('&').forEach(function (x) { var kv = x.split('='); q[decodeURIComponent(kv[0])] = decodeURIComponent(kv[1] || ''); });
    return { id: id, q: q };
  },
  ke: function (id, q) { var s = '#/' + id + (q ? '?' + Object.keys(q).map(function (k) { return k + '=' + encodeURIComponent(q[k]); }).join('&') : ''); if (location.hash === s) Router.tampilkan(); else location.hash = s; },
  tampilkan: function (opsi) {
    opsi = opsi || {};
    if (!Sesi.boot) return;
    var r = this.parse(), d = Halaman[r.id];
    if (!d || (d.admin && !Sesi.boot.admin)) { location.replace('#/beranda'); return; }
    var seq = ++this.seq, lama = this.saat, diam = !!opsi.diam && lama === r.id;
    this.saat = r.id;
    var arah = URUT.indexOf(r.id) < URUT.indexOf(lama) ? ' kiri' : '';
    var el = document.createElement('div'); el.className = 'isi-hal' + (diam ? ' diam' : arah);
    var ctx = { el: el, q: r.q, id: r.id, diam: diam, basi: function () { return seq !== Router.seq; }, _nanti: [], nanti: function (fn) { ctx._nanti.push(fn); } };
    Shell.aktif(r.id, d);
    var isi = $('#isi'), y = window.scrollY, tSkel = null;
    if (!diam) tSkel = setTimeout(function () { if (!ctx.basi()) isi.innerHTML = '<div class="isi-hal">' + UI.kerangka(d.kerangka) + '</div>'; }, 90);
    Promise.resolve().then(function () { return d.render(ctx); }).then(function () {
      clearTimeout(tSkel); if (ctx.basi()) return;
      isi.replaceChildren(el);
      if (diam) window.scrollTo(0, y); else window.scrollTo(0, 0);
      ctx._nanti.forEach(function (f) { try { f(); } catch (e) { console.error(e); } });
      Foto.pasang(el);
      $$('[data-w]', el).forEach(function (b) { requestAnimationFrame(function () { b.style.width = b.dataset.w + '%'; }); });
    }, function (er) {
      clearTimeout(tSkel); if (ctx.basi()) return;
      if (diam) return;
      isi.innerHTML = '<div class="isi-hal"><div class="card kosong"><div class="ilu">' + ic(er.code === 'JARINGAN' ? 'wifioff' : 'alert') + '</div><b>' +
        (er.code === 'FORBIDDEN' ? 'Tidak tersedia' : 'Gagal memuat') + '</b><p>' + esc(er.message || er) + '</p><button class="btn g" data-aksi="muatulang">' + ic('refresh') + ' Coba lagi</button></div></div>';
    });
  },
  segarkanDiam: debounce(function () {
    var d = Halaman[Router.saat];
    if (!d || $('.lembarbg.on')) { Router._tunda = true; return; }
    if (d.perbarui) d.perbarui(); else Router.tampilkan({ diam: true });
  }, 150),
  muatUlang: function () { var e = $('#isi .isi-hal'); if (e) e.classList.add('redup'); Router.tampilkan({ diam: true }); }
};

/* ================= komponen UI ================= */
var UI = {
  toast: function (m, jenis) {
    var t = $('#toast'); t.className = 'toast ' + (jenis || ''); t.innerHTML = ic(jenis === 'r' ? 'alert' : jenis === 'g' ? 'tick' : 'info', 's') + '<span>' + esc(m) + '</span>';
    requestAnimationFrame(function () { t.classList.add('on'); });
    clearTimeout(UI._tt); UI._tt = setTimeout(function () { t.classList.remove('on'); }, jenis === 'r' ? 4200 : 2800);
  },
  galat: function (e) { UI.toast((e && e.message) || 'Terjadi kesalahan.', 'r'); },
  lembar: function (html, opsi) {
    opsi = opsi || {};
    var bg = $('#lembar'), l = $('.lembar', bg);
    l.innerHTML = '<div class="grab"></div><button class="tutup" data-aksi="tutup" aria-label="Tutup">' + ic('x') + '</button><div class="isi-lembar">' + html + '</div>';
    bg.classList.add('on'); UI._tutupCb = opsi.tutup || null;
    Foto.pasang(l);
    setTimeout(function () { var f = $('[autofocus]', l); if (f && window.innerWidth > 700) f.focus(); }, 350);
    return l;
  },
  tutup: function () {
    var bg = $('#lembar'); if (!bg.classList.contains('on')) return;
    bg.classList.remove('on'); var cb = UI._tutupCb; UI._tutupCb = null; if (cb) cb();
    if (Router._tunda) { Router._tunda = false; setTimeout(Router.segarkanDiam, 400); }
  },
  konfirm: function (judul, pesan, label, jenis) {
    return new Promise(function (ok) {
      var jawab = false;
      UI.lembar('<h2>' + esc(judul) + '</h2><p class="mut" style="margin-top:6px">' + esc(pesan || '') + '</p><div class="btns"><button class="btn lem" data-aksi="tutup">Batal</button><button class="btn ' + (jenis || 'g') + '" id="kfYa">' + esc(label || 'Ya') + '</button></div>',
        { tutup: function () { ok(jawab); } });
      $('#kfYa').onclick = function () { jawab = true; UI.tutup(); };
    });
  },
  sibuk: function (btn, pr) {
    if (!btn) return pr;
    var isi = btn.innerHTML; btn.disabled = true; btn.innerHTML = '<span class="putar"></span>' + (btn.dataset.sibuk ? esc(btn.dataset.sibuk) : '');
    return pr.then(function (r) { btn.disabled = false; btn.innerHTML = isi; return r; }, function (e) { btn.disabled = false; btn.innerHTML = isi; throw e; });
  },
  kosong: function (ikon, judul, pesan, aksi) { return '<div class="kosong"><div class="ilu">' + ic(ikon) + '</div><b>' + esc(judul) + '</b><p>' + esc(pesan || '') + '</p>' + (aksi || '') + '</div>'; },
  kerangka: function (jenis) {
    var s = function (h, w) { return '<div class="skel" style="height:' + h + 'px;width:' + (w || '100%') + ';margin-bottom:12px"></div>'; };
    if (jenis === 'grid') return s(28, '50%') + '<div class="foto">' + Array(9).join('<div class="skel" style="aspect-ratio:1"></div>') + '</div>';
    return s(30, '55%') + s(110) + s(72) + s(72) + s(72);
  },
  online: function (on) { var el = $('#offline'); if (el) el.hidden = on !== false; },
  cincin: function (persen, label, warna, bg) {
    var r = 28, L = 2 * Math.PI * r, p = Math.max(0, Math.min(100, persen || 0));
    return '<div class="cincin"><svg viewBox="0 0 68 68"><circle cx="34" cy="34" r="' + r + '" fill="none" stroke="' + (bg || 'rgba(255,255,255,.28)') + '" stroke-width="7"/><circle cx="34" cy="34" r="' + r + '" fill="none" stroke="' + (warna || '#fff') + '" stroke-width="7" stroke-linecap="round" stroke-dasharray="' + L + '" stroke-dashoffset="' + L + '"><animate attributeName="stroke-dashoffset" from="' + L + '" to="' + (L * (1 - p / 100)) + '" dur="1s" fill="freeze" calcMode="spline" keyTimes="0;1" keySplines=".2 .8 .2 1"/></circle></svg><b>' + esc(label) + '</b></div>';
  },
  konfeti: function () {
    var w = ['#25D366', '#2D7FF9', '#F59E0B', '#EF4444', '#128C7E'];
    for (var i = 0; i < 50; i++) {
      var e = document.createElement('i'); e.className = 'cf'; e.style.background = w[i % 5]; e.style.left = '50%'; e.style.top = '40%'; document.body.appendChild(e);
      var a = Math.random() * Math.PI * 2, d = 120 + Math.random() * 240;
      e.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: 'translate(' + Math.cos(a) * d + 'px,' + (Math.sin(a) * d + 170) + 'px) rotate(' + Math.random() * 720 + 'deg)', opacity: 0 }],
        { duration: 1300 + Math.random() * 700, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = (function (x) { return function () { x.remove(); }; })(e);
    }
  },
  rayakan: function (list) {
    if (!list || !list.length) return;
    setTimeout(function () {
      UI.lembar('<div style="text-align:center">' + list.map(function (p) {
        return '<div class="medali pop" style="--c:' + esc(p.warna) + ';width:92px;height:92px">' + ic(p.ikon || 'award', 'l') + '</div><h2 style="padding:0">Pencapaian terbuka!</h2><b style="font-size:17px">' + esc(p.nama) + '</b><p class="mut">+' + p.poin + ' poin · ' + esc(p.deskripsi || '') + '</p>';
      }).join('<hr style="border:0;border-top:1px solid var(--line);margin:16px 0">') + '<div class="btns"><button class="btn g" data-aksi="tutup">Hore!</button></div></div>');
      UI.konfeti();
    }, 350);
  }
};

/* Tombol bertanda data-aksi ditangani di sini (event didelegasikan, tidak per baris). */
var AKSI = {
  tutup: function () { UI.tutup(); },
  muatulang: function () { Router.muatUlang(); },
  kembali: function () { if (history.length > 1) history.back(); else Router.ke('beranda'); },
  sos: function () { SOS.tanya(); },
  keluar: function () { UI.konfirm('Keluar dari aplikasi?', 'Kamu perlu memasukkan PIN lagi untuk masuk.', 'Keluar', 'r').then(function (y) { if (y) Sesi.keluar(); }); }
};
document.addEventListener('click', function (e) {
  var b = e.target.closest('[data-aksi]'); if (!b) return;
  var f = AKSI[b.dataset.aksi]; if (!f) return;
  e.preventDefault(); f(b, e);
});
document.addEventListener('keydown', function (e) { if (e.key === 'Escape') UI.tutup(); });

/* ================= foto (Drive privat, dimuat lewat API + disimpan di perangkat) ================= */
var Foto = {
  mem: {}, jalan: {}, io: null, CACHE: 'rk-foto-v1',
  pasang: function (root) {
    var self = this;
    if (!this.io && window.IntersectionObserver) this.io = new IntersectionObserver(function (en) { en.forEach(function (x) { if (x.isIntersecting) { self.io.unobserve(x.target); self.muat(x.target); } }); }, { rootMargin: '200px' });
    $$('img[data-foto]', root).forEach(function (img) { if (img.dataset.ok) return; if (self.mem[img.dataset.foto]) { img.src = self.mem[img.dataset.foto]; img.dataset.ok = 1; } else if (self.io) self.io.observe(img); else self.muat(img); });
  },
  ambil: function (id) {
    var self = this;
    if (this.mem[id]) return Promise.resolve(this.mem[id]);
    if (this.jalan[id]) return this.jalan[id];
    var kunci = 'https://foto.ruangkeluarga.local/' + id;
    var dariCache = window.caches ? caches.open(this.CACHE).then(function (c) { return c.match(kunci); }).then(function (r) { return r ? r.text() : null; }).catch(function () { return null; }) : Promise.resolve(null);
    var pr = dariCache.then(function (t) {
      if (t) return t;
      return Data._antre('foto.ambil', { id: id }, true).then(function (d) {
        if (window.caches) caches.open(self.CACHE).then(function (c) { c.put(kunci, new Response(d.data)); }).catch(function () { });
        return d.data;
      });
    }).then(function (src) { self.mem[id] = src; delete self.jalan[id]; return src; }, function (e) { delete self.jalan[id]; throw e; });
    this.jalan[id] = pr; return pr;
  },
  muat: function (img) {
    var id = img.dataset.foto; if (!id) return;
    this.ambil(id).then(function (src) { img.src = src; img.dataset.ok = 1; }, function () { img.remove(); });
  },
  hapusSemua: function () { this.mem = {}; this.jalan = {}; if (window.caches) caches.delete(this.CACHE).catch(function () { }); }
};

/* ================= gambar: kecilkan + stempel waktu/lokasi ================= */
var Gambar = {
  kompres: function (file, maks, mutu, stempel) {
    return new Promise(function (ok, gagal) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var s = Math.min(1, maks / Math.max(img.naturalWidth, img.naturalHeight)), w = Math.round(img.naturalWidth * s), h = Math.round(img.naturalHeight * s);
        var cv = document.createElement('canvas'); cv.width = w; cv.height = h; var g = cv.getContext('2d');
        g.drawImage(img, 0, 0, w, h); URL.revokeObjectURL(url);
        if (stempel && stempel.length) {
          var fs = Math.max(14, Math.round(w / 38)), tinggi = fs * 1.5 * stempel.length + fs;
          var gr = g.createLinearGradient(0, h - tinggi - fs, 0, h); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.72)');
          g.fillStyle = gr; g.fillRect(0, h - tinggi - fs, w, tinggi + fs);
          g.fillStyle = '#fff'; g.font = '700 ' + fs + 'px "Plus Jakarta Sans",sans-serif'; g.textBaseline = 'bottom';
          stempel.forEach(function (t, i) { g.fillText(t, fs * .8, h - fs * .6 - (stempel.length - 1 - i) * fs * 1.5); });
        }
        ok(cv.toDataURL('image/jpeg', mutu || .82));
      };
      img.onerror = function () { URL.revokeObjectURL(url); gagal(new Error('Foto tidak bisa dibaca. Coba foto lain.')); };
      img.src = url;
    });
  },
  pilih: function (kamera) {
    return new Promise(function (ok) {
      var inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; if (kamera) inp.capture = 'environment';
      inp.onchange = function () { ok(inp.files && inp.files[0]); }; inp.click();
    });
  }
};

/* ================= lokasi ================= */
var Lokasi = {
  watch: null, akhir: null, kirimT: 0,
  sekali: function (opsi) {
    opsi = opsi || {};
    return new Promise(function (ok, gagal) {
      if (!navigator.geolocation) return gagal(new Error('Perangkat ini tidak mendukung lokasi.'));
      var beres = false, salah = null, n = 0;
      var minta = function (maxAge) {
        n++;
        navigator.geolocation.getCurrentPosition(function (p) { if (beres) return; beres = true; ok({ lat: p.coords.latitude, lng: p.coords.longitude, akurasi: Math.round(p.coords.accuracy) }); },
          function (e) { salah = e; if (!beres && (e.code === 1 || --n <= 0)) { beres = true; gagal(new Error(e.code === 1 ? 'Izin lokasi ditolak. Aktifkan lokasi untuk aplikasi ini di pengaturan browser/HP.' : 'Lokasi belum terbaca. Pastikan GPS aktif lalu coba lagi.')); } },
          { enableHighAccuracy: true, timeout: opsi.timeout || 20000, maximumAge: maxAge });
      };
      minta(opsi.maxAge || 0);
      /* sebagian HP "menggantung" bila permintaan pertama bertepatan dengan kamera terbuka: minta ulang */
      setTimeout(function () { if (!beres) minta(30000); }, 5000);
    });
  },
  mulai: function () {
    var me = Sesi.boot && Sesi.boot.me;
    if (!me || me.izin_lokasi !== 'ya' || !navigator.geolocation || this.watch != null || document.hidden) return;
    var self = this;
    this.watch = navigator.geolocation.watchPosition(function (p) {
      var c = { lat: p.coords.latitude, lng: p.coords.longitude, akurasi: Math.round(p.coords.accuracy) }, a = self.akhir;
      var jauh = !a || Math.abs(a.lat - c.lat) + Math.abs(a.lng - c.lng) > 0.0004;
      if (Date.now() - self.kirimT > 60000 || (jauh && Date.now() - self.kirimT > 15000)) {
        self.kirimT = Date.now(); self.akhir = c;
        T('lokasi.lapor', c, { diam: true, ringan: true }).catch(function () { });
      }
    }, function () { }, { enableHighAccuracy: true, maximumAge: 30000, timeout: 30000 });
  },
  henti: function () { if (this.watch != null && navigator.geolocation) navigator.geolocation.clearWatch(this.watch); this.watch = null; }
};

/* ================= polling notifikasi (adaptif) ================= */
var Poll = {
  t: null, dv: '', aktifT: Date.now(), akhirPesan: '', jalan: false,
  mulai: function () { this.jalan = true; this.jadwal(1500); },
  henti: function () { this.jalan = false; clearTimeout(this.t); },
  jadwal: function (ms) {
    clearTimeout(this.t); if (!this.jalan) return;
    var self = this;
    if (ms == null) ms = Router.saat === 'chat' ? 12000 : (Date.now() - this.aktifT > 120000 ? 180000 : 60000);
    this.t = setTimeout(function () { self.cek(); }, ms);
  },
  cek: function () {
    var self = this;
    if (document.hidden || !API.token) return this.jadwal();
    API.panggil('notif.inapp', {}, { diam: true }).then(function (d) {
      Shell.lencana(d.belum, d.pesanBaru);
      var berubah = self.dv && d.dv !== self.dv; self.dv = d.dv;
      if (berubah) { Data.tandaiBasi(); Router.segarkanDiam(); }
      else if (self.akhirPesan && d.pesanAkhir !== self.akhirPesan && Router.saat === 'chat') { Data.tandaiBasi(); Router.segarkanDiam(); }
      self.akhirPesan = d.pesanAkhir;
      if (d.sos && d.sos.length) SOS.alarm(d.sos);
    }).catch(function () { }).then(function () { self.jadwal(); });
  }
};
['pointerdown', 'keydown', 'scroll'].forEach(function (ev) { addEventListener(ev, function () { Poll.aktifT = Date.now(); }, { passive: true }); });
document.addEventListener('visibilitychange', function () {
  if (!API.token || !Sesi.boot) return;
  if (document.hidden) Lokasi.henti();
  else { Lokasi.mulai(); Poll.cek(); }
});

/* ================= SOS ================= */
var SOS = {
  tanya: function () {
    UI.lembar('<div style="text-align:center"><div class="ico l" style="--c:var(--r);margin:4px auto 12px;width:72px;height:72px;border-radius:50%">' + ic('alert', 'l') + '</div><h2 style="padding:0;color:var(--rt)">Kirim SOS?</h2>' +
      '<p class="mut" style="margin:6px 0 4px">Ayah dan Ibu langsung menerima peringatan beserta lokasimu saat ini.</p></div>' +
      '<div class="btns"><button class="btn lem" data-aksi="tutup">Batal</button><button class="btn r" id="sosKirim" data-sibuk="Mengirim…">' + ic('alert') + ' Kirim SOS</button></div>' +
      '<p class="mut kecil" style="text-align:center;margin-top:12px">Dalam bahaya serius, telepon <b>112</b>.</p>');
    $('#sosKirim').onclick = function () {
      var b = this;
      UI.sibuk(b, Lokasi.sekali({ timeout: 8000, maxAge: 60000 }).catch(function () { return {}; }).then(function (pos) { return T('sos.kirim', pos, { ringan: true }); }))
        .then(function () { UI.tutup(); UI.toast('SOS terkirim. Ayah dan Ibu sudah diberi tahu.', 'g'); }, UI.galat);
    };
  },
  bunyi: null,
  alarm: function (list) {
    var lihat = bacaLokal('rk_sos_lihat', true) || [], baru = list.filter(function (s) { return lihat.indexOf(s.id) < 0; });
    if (!baru.length || $('.alarm')) return;
    var s = baru[0], el = document.createElement('div'); el.className = 'alarm';
    el.innerHTML = '<div class="bulat">SOS</div><h2>' + esc(s.nama) + ' butuh bantuan!</h2><p>' + esc(fmtTgl(s.waktu, true)) + '</p>' +
      '<div style="display:grid;gap:10px;width:100%;max-width:340px">' + (s.lat ? '<a class="btn" style="background:#fff;color:#B42318" target="_blank" rel="noopener" href="https://maps.google.com/?q=' + esc(s.lat) + ',' + esc(s.lng) + '">' + ic('map') + ' Lihat lokasi</a>' : '<p>Lokasi tidak terbaca.</p>') +
      '<button class="btn" style="background:rgba(255,255,255,.18)" id="sosAman">' + ic('shieldok') + ' Tandai sudah aman</button><button class="btn" style="background:none;border:1.5px solid rgba(255,255,255,.5)" id="sosTutup">Tutup peringatan</button></div>';
    document.body.appendChild(el);
    var tandai = function () { lihat.push(s.id); simpanLokal('rk_sos_lihat', lihat.slice(-30)); SOS.diam(); el.remove(); };
    $('#sosTutup', el).onclick = tandai;
    $('#sosAman', el).onclick = function () { T('sos.selesai', { id: s.id }).then(function () { UI.toast('SOS ditandai selesai.', 'g'); Router.tampilkan({ diam: true }); }, UI.galat); tandai(); };
    try { if (navigator.vibrate) navigator.vibrate([500, 200, 500, 200, 800]); } catch (e) { }
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext, ac = new Ctx(), on = true;
      SOS.bunyi = { stop: function () { on = false; try { ac.close(); } catch (e) { } } };
      (function beep(i) { if (!on || i > 20) return; var o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = i % 2 ? 880 : 660; o.connect(g); g.connect(ac.destination); g.gain.value = .2; o.start(); o.stop(ac.currentTime + .35); setTimeout(function () { beep(i + 1); }, 500); })(0);
    } catch (e) { }
  },
  diam: function () { if (SOS.bunyi) SOS.bunyi.stop(); SOS.bunyi = null; }
};

/* ================= shell (menu samping, kepala, navigasi bawah) ================= */
var NAVBAWAH = [['beranda', 'Beranda', 'home'], ['peta', 'Peta', 'map'], ['tugas', 'Tugas', 'list'], ['prestasi', 'Prestasi', 'trophy'], ['lainnya', 'Lainnya', 'grid']];
var MENU = [['beranda', 'Beranda', 'home'], ['peta', 'Peta & Verifikasi', 'map'], ['tugas', 'Tugas', 'list'], ['prestasi', 'Prestasi', 'trophy'], ['album', 'Album Foto', 'image'],
  ['chat', 'Chat Keluarga', 'chat'], ['kalender', 'Kalender', 'cal'], ['belanja', 'Daftar Belanja', 'cart'], ['laporan', 'Laporan', 'chart', 1], ['notif', 'Notifikasi', 'bell'], ['profil', 'Profil Saya', 'user'], ['pengaturan', 'Pengaturan', 'gear', 1]];
var Shell = {
  siap: false, nb: 0, pb: 0,
  pasang: function () {
    if (this.siap) return; this.siap = true;
    $('#app').innerHTML = '<div class="app"><aside class="side" id="side"></aside><main><header class="top" id="top"></header><div id="isi"></div></main></div><nav class="nav" id="nav"></nav>' +
      '<div class="offline" id="offline" hidden>' + ic('wifioff', 's') + ' Tidak terhubung. Data terakhir tetap ditampilkan.</div>';
    this.perbarui();
    var top = $('#top'); addEventListener('scroll', function () { top.classList.toggle('gulir', scrollY > 6); }, { passive: true });
  },
  lepas: function () { this.siap = false; $('#app').innerHTML = ''; },
  perbarui: function () {
    if (!this.siap || !Sesi.boot) return;
    var b = Sesi.boot, adm = b.admin;
    $('#side').innerHTML = '<div class="logo"><i>' + ic('family') + '</i>RuangKeluarga</div>' + MENU.filter(function (m) { return !m[3] || adm; }).map(function (m) {
      return '<a href="#/' + m[0] + '" data-m="' + m[0] + '">' + ic(m[2]) + m[1] + (m[0] === 'chat' ? '<span class="badge" data-lp hidden></span>' : m[0] === 'notif' ? '<span class="badge" data-ln hidden></span>' : '') + '</a>';
    }).join('') + '<div class="bawah"><a href="#/profil" style="padding:8px 10px">' + avatar(b.me, 's') + '<span><b style="display:block;color:#fff">' + esc(b.me.panggilan) + '</b><small>' + esc(b.me.peranLabel) + '</small></span></a><a href="#" data-aksi="keluar">' + ic('logout') + 'Keluar</a></div>';
    $('#nav').innerHTML = NAVBAWAH.map(function (m) { return '<a href="#/' + m[0] + '" data-m="' + m[0] + '">' + ic(m[2]) + m[1] + (m[0] === 'lainnya' ? '<span class="badge" data-lp hidden></span>' : '') + '</a>'; }).join('');
    $('#top').innerHTML = '<button class="kembali" data-aksi="kembali" id="btnKembali" hidden aria-label="Kembali">' + ic('chevl') + '</button><div class="brand"><i>' + ic('family', 's') + '</i><b>' + esc(b.keluarga || 'RuangKeluarga') + '</b></div>' +
      '<button class="sosbtn" data-aksi="sos" aria-label="Kirim SOS">' + ic('alert', 's') + 'SOS</button><a class="ibtn" href="#/notif" aria-label="Notifikasi">' + ic('bell') + '<span class="badge" data-ln hidden></span></a>';
    this.lencana(b.notifBelum, this.pb);
    if (Router.saat) this.aktif(Router.saat, Halaman[Router.saat]);
    Foto.pasang(document.body);
  },
  aktif: function (id, d) {
    var bawah = NAVBAWAH.some(function (m) { return m[0] === id; }) ? id : 'lainnya';
    $$('#nav a').forEach(function (a) { a.classList.toggle('on', a.dataset.m === bawah); });
    $$('#side a[data-m]').forEach(function (a) { a.classList.toggle('on', a.dataset.m === id); });
    var k = $('#btnKembali'); if (k) k.hidden = !(d && d.anak);
    document.title = (d && d.judul ? d.judul + ' · ' : '') + 'RuangKeluarga';
  },
  lencana: function (notif, pesan) {
    if (notif != null) this.nb = notif; if (pesan != null) this.pb = pesan;
    var nb = this.nb, pb = this.pb;
    $$('[data-ln]').forEach(function (e) { e.hidden = !nb; e.textContent = nb > 99 ? '99+' : nb; });
    $$('[data-lp]').forEach(function (e) { e.hidden = !pb; e.textContent = pb > 99 ? '99+' : pb; });
    try { if (navigator.setAppBadge) nb ? navigator.setAppBadge(nb) : navigator.clearAppBadge(); } catch (e) { }
  }
};

/* ================= login, PIN, pemulihan ================= */
var Login = {
  pilih: null, pin: '',
  tampil: function () {
    Shell.lepas();
    var tersimpan = bacaLokal('rk_anggota', true);
    var gambar = function (d) {
      Login.data = d;
      var akhir = bacaLokal('rk_terakhir'), a = (d.anggota || []).filter(function (x) { return x.id === akhir; })[0];
      if (a && !Login.ganti) return Login.layarPin(a);
      $('#app').innerHTML = '<div class="awal"><div class="logo">' + ic('family') + '</div><h1>' + esc(d.keluarga || 'RuangKeluarga') + '</h1><p class="sub">Siapa yang masuk?</p>' +
        '<div class="panel"><div class="pilih">' + (d.anggota || []).map(function (x) { return '<button data-id="' + esc(x.id) + '">' + avatar(x, 'l') + '<b>' + esc(x.panggilan) + '</b><small>' + esc(x.peranLabel || '') + '</small></button>'; }).join('') + '</div>' +
        '<p class="mut kecil" style="text-align:center;margin-top:18px">Belum ada namamu? Minta Ayah atau Ibu menambahkanmu di Pengaturan.</p></div></div>';
      $$('.pilih button').forEach(function (b) { b.onclick = function () { Login.ganti = false; Login.layarPin(d.anggota.filter(function (x) { return x.id === b.dataset.id; })[0]); }; });
    };
    if (tersimpan) gambar(tersimpan);
    else $('#app').innerHTML = '<div class="awal"><div class="logo">' + ic('family') + '</div><h1>RuangKeluarga</h1><p class="sub">Menyiapkan…</p></div>';
    API.panggil('auth.anggota', {}, { diam: true }).then(function (d) {
      simpanLokal('rk_anggota', d);
      if (!tersimpan || hashData(d) !== hashData(tersimpan)) { if (!$('.pad')) gambar(d); else Login.data = d; }
    }, function (e) {
      if (!tersimpan) $('#app').innerHTML = '<div class="awal"><div class="logo">' + ic('wifioff') + '</div><h1>Belum terhubung</h1><p class="sub" style="max-width:340px">' + esc(e.message) + '</p><div class="btns"><button class="btn g" onclick="Login.tampil()">' + ic('refresh') + ' Coba lagi</button></div></div>';
    });
  },
  layarPin: function (a, mode) {
    this.pilih = a; this.pin = ''; this.mode = mode || 'masuk'; this.pin1 = '';
    var judul = { masuk: 'Masukkan PIN', baru: 'Buat PIN baru', ulang: 'Ulangi PIN baru' }[this.mode];
    var sub = { masuk: 'PIN 4 angka milikmu', baru: 'Pilih 4 angka yang mudah kamu ingat, tapi sulit ditebak', ulang: 'Ketik sekali lagi untuk memastikan' }[this.mode];
    $('#app').innerHTML = '<div class="awal"><div class="siapa">' + avatar(a, 'l') + '</div><h1 style="margin-top:14px">' + esc(judul) + '</h1><p class="sub">' + esc(a.panggilan) + ' · ' + esc(sub) + '</p>' +
      '<div class="panel"><div class="titik" id="titik"><i></i><i></i><i></i><i></i></div><div class="pinpesan" id="pinPesan"></div><div class="pad" id="pad">' +
      [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (n) { return '<button data-n="' + n + '">' + n + '</button>'; }).join('') +
      (this.mode === 'masuk' ? '<button class="x" data-x="ganti">Ganti<br>orang</button>' : '<button class="x" data-x="batal">Batal</button>') + '<button data-n="0">0</button><button class="x" data-x="hapus" aria-label="Hapus">⌫</button></div>' +
      (this.mode === 'masuk' ? '<div style="text-align:center;margin-top:14px"><button class="linkbtn" id="lupaPin">Lupa PIN?</button></div>' : '') + '</div></div>';
    var self = this;
    $$('#pad button').forEach(function (b) { b.onclick = function () { self.tekan(b.dataset.n, b.dataset.x); }; });
    if ($('#lupaPin')) $('#lupaPin').onclick = function () { Login.lupa(); };
    document.onkeydown = function (e) { if (!$('#pad')) { document.onkeydown = null; return; } if (/^\d$/.test(e.key)) self.tekan(e.key); else if (e.key === 'Backspace') self.tekan(null, 'hapus'); };
  },
  tekan: function (n, x) {
    if (this.kirim) return;
    if (x === 'ganti') { this.ganti = true; simpanLokal('rk_terakhir', null); return this.tampil(); }
    if (x === 'batal') { Sesi.keluar(); return; }
    if (x === 'hapus') this.pin = this.pin.slice(0, -1); else if (n != null && this.pin.length < 4) this.pin += n;
    $$('#titik i').forEach(function (t, i) { t.classList.toggle('isi', i < Login.pin.length); });
    $('#titik').classList.remove('salah');
    if (this.pin.length === 4) setTimeout(function () { Login.selesaiPin(); }, 120);
  },
  salah: function (m) {
    var t = $('#titik'); if (!t) return; t.classList.remove('salah'); void t.offsetWidth; t.classList.add('salah');
    $('#pinPesan').textContent = m; this.pin = ''; setTimeout(function () { $$('#titik i').forEach(function (i) { i.classList.remove('isi'); }); if (t) t.classList.remove('salah'); }, 450);
  },
  selesaiPin: function () {
    var self = this, pin = this.pin;
    if (this.mode === 'baru') { this.pin1 = pin; var a = this.pilih, p1 = pin; this.layarPin(a, 'ulang'); this.pin1 = p1; return; }
    if (this.mode === 'ulang') {
      if (pin !== this.pin1) { var aa = this.pilih; this.layarPin(aa, 'baru'); return this.salah('PIN tidak sama. Ulangi dari awal.'); }
      this.kirim = true; $('#pinPesan').textContent = 'Menyimpan…';
      return T('auth.gantiPin', { pinBaru: pin }, { lengkap: true, sesudah: [['auth.boot', {}]] }).then(function (res) {
        self.kirim = false; API.token = res.data.token; Sesi.simpanToken(res.data.token);
        var b = res.sesudah && res.sesudah[0];
        UI.toast('PIN baru tersimpan.', 'g');
        if (b && b.ok) { Sesi.terapkanBoot(b.data); Aplikasi.mulai(); } else Aplikasi.bootUlang();
      }, function (e) { self.kirim = false; var aa = self.pilih; self.layarPin(aa, 'baru'); self.salah(e.message); });
    }
    this.kirim = true; $('#pinPesan').textContent = ''; $('#pinPesan').innerHTML = '<span class="mut">Memeriksa…</span>';
    Data.hapusSemua();
    var awal = Halaman.beranda && Halaman.beranda.muat ? Halaman.beranda.muat({}) : [];
    T('auth.login', { id: this.pilih.id, pin: pin }, { lengkap: true, sesudah: [['auth.boot', {}]].concat(awal) }).then(function (res) {
      self.kirim = false;
      Sesi.simpan(res.data.token, res.data.me);
      var b = res.sesudah && res.sesudah[0];
      (res.sesudah || []).slice(1).forEach(function (r, i) { var q = awal[i]; if (r && r.ok && q) Data.c[Data.kunci(q[0], q[1])] = { d: r.data, t: Date.now(), h: hashData(r.data) }; });
      if (res.data.wajibGanti) { UI.toast('Buat PIN baru milikmu sendiri.', 'b'); return self.layarPin(res.data.me, 'baru'); }
      if (b && b.ok) { Sesi.terapkanBoot(b.data); Aplikasi.mulai(); } else Aplikasi.bootUlang();
    }, function (e) { self.kirim = false; self.salah(e.message); });
  },
  pinBaru: function () { if (Sesi.boot && Sesi.boot.me) { Shell.lepas(); Poll.henti(); this.layarPin(Sesi.boot.me, 'baru'); } },
  lupa: function () {
    var kepala = this.pilih && this.pilih.peran === 'kepala';
    UI.lembar('<h2>Lupa PIN?</h2><div class="hasil o" style="margin:12px 0">' + ic('info') + '<span>Minta Ayah atau Ibu mereset PIN-mu dari menu Pengaturan. Kamu akan menerima PIN sementara yang berlaku 24 jam.</span></div>' +
      '<p class="mut kecil">Reset mandiri tidak tersedia agar orang lain tidak bisa mengambil alih akunmu.</p>' +
      (kepala ? '<hr style="border:0;border-top:1px solid var(--line);margin:16px 0"><b>Ayah dan Ibu sama-sama lupa PIN?</b><p class="mut kecil" style="margin:4px 0 10px">Pakai kode pemulihan 12 karakter yang dicatat saat aplikasi dipasang.</p><button class="btn lem pnh" id="pakaiKode">' + ic('key') + ' Pakai kode pemulihan</button>' : '') +
      '<div class="btns"><button class="btn g" data-aksi="tutup">Mengerti</button></div>');
    if ($('#pakaiKode')) $('#pakaiKode').onclick = function () { Login.pulih(); };
  },
  pulih: function () {
    UI.lembar('<h2>Kode pemulihan</h2><p class="mut kecil" style="margin-bottom:12px">Mengatur ulang PIN Kepala Keluarga.</p><form id="fPulih">' +
      '<label class="field"><span>Kode pemulihan</span><input class="inp" name="kode" autocomplete="off" autocapitalize="characters" placeholder="XXXX-XXXX-XXXX" required></label>' +
      '<label class="field"><span>PIN baru (4 angka)</span><input class="inp" name="pin" inputmode="numeric" pattern="\\d{4}" maxlength="4" required></label>' +
      '<label class="field"><span>Ulangi PIN baru</span><input class="inp" name="pin2" inputmode="numeric" pattern="\\d{4}" maxlength="4" required></label>' +
      '<button class="btn g pnh" data-sibuk="Memeriksa…">Atur ulang PIN</button></form>');
    $('#fPulih').onsubmit = function (e) {
      e.preventDefault(); var f = this;
      if (f.pin.value !== f.pin2.value) return UI.toast('PIN baru tidak sama.', 'r');
      UI.sibuk($('button', f), T('auth.pulih', { kode: f.kode.value, pinBaru: f.pin.value }, { ringan: true })).then(function (d) {
        UI.lembar('<h2>PIN ' + esc(d.nama) + ' sudah diatur ulang</h2><p class="mut" style="margin:6px 0 12px">Kode lama tidak berlaku. Catat kode pemulihan baru ini sekarang, karena hanya tampil sekali:</p>' +
          '<div class="card" style="text-align:center;font-size:24px;font-weight:800;letter-spacing:.08em;background:var(--soft)">' + esc(d.kodeBaru) + '</div><div class="btns"><button class="btn g" data-aksi="tutup">Sudah saya catat</button></div>');
      }, UI.galat);
    };
  }
};

/* ================= PWA: service worker + pasang ================= */
var PWA = {
  prompt: null,
  daftar: function () {
    if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(function () { });
    addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); PWA.prompt = e; if (Router.saat === 'lainnya' || Router.saat === 'profil') Router.segarkanDiam(); });
  },
  bisa: function () { return !!this.prompt; },
  pasang: function () { if (!this.prompt) return; this.prompt.prompt(); this.prompt.userChoice.then(function () { PWA.prompt = null; Router.segarkanDiam(); }); },
  terpasang: function () { return matchMedia('(display-mode: standalone)').matches || navigator.standalone; }
};

/* ================= tema ================= */
var Tema = {
  terapkan: function () {
    var t = bacaLokal('rk_tema') || 'otomatis', gelap = t === 'gelap' || (t === 'otomatis' && matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.dataset.tema = gelap ? 'gelap' : 'terang';
    var m = $('meta[name=theme-color]'); if (m) m.content = gelap ? '#0E1520' : '#F4F7FB';
  },
  atur: function (t) { simpanLokal('rk_tema', t); this.terapkan(); }
};
Tema.terapkan();
try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () { Tema.terapkan(); }); } catch (e) { }

/* ================= alur aplikasi ================= */
var Aplikasi = {
  jalan: false,
  mulai: function () {
    Shell.pasang();
    if (!location.hash || location.hash === '#' || location.hash === '#/') location.replace('#/beranda');
    Router.tampilkan();
    if (!this.jalan) { this.jalan = true; addEventListener('hashchange', function () { if (Sesi.boot && Shell.siap) Router.tampilkan(); }); }
    Poll.mulai(); Lokasi.mulai();
    var adm = Sesi.boot.admin;
    Data.prefetch(['tugas', 'prestasi', 'peta', 'kalender'].concat(adm ? ['laporan'] : []).reduce(function (a, id) { var d = Halaman[id]; return d && d.muat ? a.concat(d.muat({})) : a; }, []));
  },
  bootUlang: function () {
    $('#app').innerHTML = '<div class="awal"><div class="logo">' + ic('family') + '</div><h1>RuangKeluarga</h1><p class="sub">Memuat…</p></div>';
    API.panggil('auth.boot', {}, { diam: true }).then(function (b) {
      if (b.wajibGanti) return Login.layarPin(b.me, 'baru');
      Sesi.terapkanBoot(b); Aplikasi.mulai();
    }, function (e) {
      if (e.code === 'AUTH_REQUIRED' || e.code === 'GANTI_PIN') return;
      $('#app').innerHTML = '<div class="awal"><div class="logo">' + ic('wifioff') + '</div><h1>Belum terhubung</h1><p class="sub" style="max-width:340px">' + esc(e.message) + '</p><div class="btns"><button class="btn g" onclick="Aplikasi.bootUlang()">' + ic('refresh') + ' Coba lagi</button></div></div>';
    });
  },
  awal: function () {
    PWA.daftar();
    if (!CFG.GAS_API_URL || /PASTE|TEMPEL|xxxx/i.test(CFG.GAS_API_URL)) {
      $('#app').innerHTML = '<div class="awal"><div class="logo">' + ic('gear') + '</div><h1>Konfigurasi belum lengkap</h1><p class="sub" style="max-width:360px">Isi alamat server (URL /exec dari Apps Script) di berkas <b>js/config.js</b>, lalu unggah ulang ke GitHub.</p></div>';
      return;
    }
    API.hangatkan('buka');
    var token = bacaLokal('rk_token'), bootLama = Sesi.bootTersimpan();
    if (token) { API.token = token; Sesi.uid = bacaLokal('rk_uid') || ''; }
    if (token && bootLama && !bootLama.wajibGanti) {
      Sesi.terapkanBoot(bootLama); Data.pulihkanSesi(); Aplikasi.mulai();
      API.panggil('auth.boot', {}, { diam: true }).then(function (b) {
        if (b.wajibGanti) return Login.pinBaru();
        if (hashData(b) !== hashData(Sesi.boot)) { Sesi.terapkanBoot(b); Router.segarkanDiam(); }
        Lokasi.mulai();
      }).catch(function () { });
    } else if (token) this.bootUlang();
    else Login.tampil();
  }
};

/* prefetch saat kursor/jari mendekati tautan menu */
(function () {
  var niat = {};
  ['mouseover', 'touchstart', 'focusin'].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#/"]'); if (!a || !Sesi.boot) return;
      var id = a.getAttribute('href').slice(2).split(/[?\/]/)[0], d = Halaman[id];
      if (!d || !d.muat || Date.now() - (niat[id] || 0) < 30000) return;
      niat[id] = Date.now(); Data.prefetch(d.muat({}), true);
    }, { passive: true });
  });
})();
