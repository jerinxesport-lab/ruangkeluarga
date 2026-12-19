/* halaman.js — Semua halaman RuangKeluarga. Tiap halaman menyatakan datanya di muat(q) (kunci sama dengan render),
   sehingga bisa diambil lebih dulu dan tergabung dalam satu batch. */
'use strict';

function judulHal(h, p, kanan) { return '<div class="judul-hal st"><div><h1>' + esc(h) + '</h1>' + (p ? '<p>' + esc(p) + '</p>' : '') + '</div>' + (kanan || '') + '</div>'; }
function pilStatus(st) {
  return { belum: '<span class="pill o">Menunggu</span>', terlambat: '<span class="pill r">Terlambat</span>', selesai: '<span class="pill g">Selesai</span>', tidak: '<span class="pill r">Tidak selesai</span>' }[st] || '';
}
function ikonStatus(st) { return { belum: ['clock', '#F59E0B'], terlambat: ['alert', '#EF4444'], selesai: ['tick', '#25D366'], tidak: ['x', '#EF4444'] }[st] || ['clock', '#F59E0B']; }
var WARNA = ['#25D366', '#2D7FF9', '#F59E0B', '#128C7E', '#8B5CF6', '#EF4444', '#EC4899', '#1E2A38'];
function pilihWarna(nama, nilai) { return '<div class="warna">' + WARNA.map(function (w) { return '<label><input type="radio" name="' + nama + '" value="' + w + '"' + (w === nilai ? ' checked' : '') + '><span style="--c:' + w + '"></span></label>'; }).join('') + '</div>'; }
function formData(f) { var o = {}; new FormData(f).forEach(function (v, k) { if (o[k] !== undefined) o[k] = [].concat(o[k], v); else o[k] = v; }); return o; }
function tandaiSalah(f, e) {
  $$('.field', f).forEach(function (x) { x.classList.remove('salah'); });
  if (e && e.fields) Object.keys(e.fields).forEach(function (k) { var i = f.elements[k]; var fl = i && (i.closest ? i.closest('.field') : null); if (fl) { fl.classList.add('salah'); var er = $('.err', fl); if (er) er.textContent = e.fields[k]; } });
  UI.galat(e);
}
function bar(persen) { return '<div class="bar"><i data-w="' + Math.max(0, Math.min(100, persen)) + '"></i></div>'; }

/* ======================= BERANDA ======================= */
Router.daftar('beranda', {
  judul: 'Beranda',
  muat: function () { return [['dash.data', {}]]; },
  render: function (ctx) {
    return Q('dash.data').then(function (d) {
      if (ctx.basi()) return;
      var b = Sesi.boot, me = b.me, adm = b.admin, lv = d.level;
      var sub = adm ? (d.menungguKonfirmasi ? d.menungguKonfirmasi + ' tugas keluarga masih berjalan' : 'Semua tugas keluarga beres. Hebat!') : (d.tugasAktif ? 'Kamu punya ' + d.tugasAktif + ' tugas. Semangat!' : 'Tidak ada tugas menunggu. Mantap!');
      var h = '<div class="halo st"><div style="flex:1;position:relative;z-index:1"><h2>Halo, ' + esc(me.panggilan) + '!</h2><p>' + esc(sub) + '</p><span class="lv">' + ic('trophy', 's') + 'Level ' + esc(lv.nama) + ' · ' + d.poin + ' poin</span></div>' + UI.cincin(lv.persen, lv.persen + '%') + '</div>';
      if (d.sosAktif) h += '<a class="tip r st" href="#/pengaturan?tab=keamanan">' + ic('alert', 's') + '<span>Ada ' + d.sosAktif + ' SOS aktif. Ketuk untuk melihat.</span></a>';
      if (d.menungguFoto) h += '<a class="tip o st" href="#/album">' + ic('image', 's') + '<span>' + d.menungguFoto + ' foto menunggu persetujuanmu.</span></a>';
      h += '<div class="dua"><div>';
      h += '<div class="card st" style="--i:1"><div class="kepala">Hub Keluarga <span class="pill g">' + ic('checks', 's') + 'Terhubung</span></div><div class="hub">' +
        '<svg viewBox="0 0 330 250" preserveAspectRatio="none"><g fill="none" stroke-width="3" stroke-linecap="round"><path class="alir" stroke="#25D366" d="M165 125C140 100 100 70 60 45"/><path class="alir" stroke="#2D7FF9" d="M165 125C190 100 230 70 270 45"/><path class="alir" stroke="#2D7FF9" d="M165 125C140 150 100 180 60 205"/><path class="alir" stroke="#25D366" d="M165 125C190 150 230 180 270 205"/></g></svg>' +
        hubNode('16%', '18%', 'tugas', 'list', '#25D366', 'Tugas', d.tugasAktif + ' aktif') + hubNode('84%', '18%', 'peta', 'map', '#2D7FF9', 'Lokasi', d.punyaLokasi ? d.diZona + ' aman' : 'lihat peta') +
        hubNode('16%', '82%', 'album', 'image', '#2D7FF9', 'Album', d.fotoBulanIni + ' foto') + hubNode('84%', '82%', 'chat', 'chat', '#25D366', 'Pesan', d.pesanBaru ? d.pesanBaru + ' baru' : 'buka chat') +
        '<div class="hubc">' + ic('home') + '</div></div></div>';
      h += '<div class="grid3 st" style="--i:2;margin-bottom:14px"><a class="card stat" href="#/tugas"><b>' + d.tugasAktif + '</b><span>Tugas Aktif</span></a><a class="card stat" href="#/peta" style="--c:#2D7FF9"><b>' + d.diZona + '</b><span>Di Zona Aman</span></a><a class="card stat" href="#/prestasi" style="--c:#F59E0B"><b>' + d.lencana + '</b><span>Lencana</span></a></div>';
      h += '</div><div>';
      h += '<div class="card st" style="--i:3"><div class="kepala">' + (adm ? 'Tugas berjalan' : 'Tugasku') + '<a class="pill b" href="#/tugas">Semua</a></div>' +
        (d.tugasList.length ? d.tugasList.map(function (t) { var s = ikonStatus(t.status); return '<a class="row" href="#/tugas"><span class="ico s" style="--c:' + s[1] + '">' + ic(s[0], 's') + '</span><span class="grow"><b>' + esc(t.judul) + '</b><span class="mut">' + esc(anggota(t.untuk).panggilan) + (t.batas ? ' · ' + esc(sisaWaktu(t.batas)) : '') + '</span></span>' + pilStatus(t.status) + '</a>'; }).join('')
          : UI.kosong('checks', 'Semua tugas beres!', adm ? 'Beri tugas baru untuk anggota keluarga.' : 'Tidak ada tugas yang menunggu.', adm ? '<a class="btn g" href="#/tugas?buat=1">' + ic('plus') + ' Buat tugas</a>' : '')) + '</div>';
      h += '<div class="card st" style="--i:4"><div class="kepala">Jadwal Terdekat<a class="pill b" href="#/kalender">Kalender</a></div>' +
        (d.acara.length ? d.acara.map(function (a) { return '<a class="row" href="#/kalender?bulan=' + a.tanggal.slice(0, 7) + '"><span class="ico s" style="--c:' + (a.kategori === 'ultah' ? '#EC4899' : a.kategori === 'sekolah' ? '#2D7FF9' : '#F59E0B') + '">' + ic(a.kategori === 'ultah' ? 'cake' : a.kategori === 'sekolah' ? 'school' : 'cal', 's') + '</span><span class="grow"><b>' + esc(a.judul) + '</b><span class="mut">' + esc(fmtTgl(a.tanggal)) + (a.jam ? ' · ' + esc(a.jam) : '') + '</span></span><span class="pill o">' + esc(hariLagi(a.tanggal)) + '</span></a>'; }).join('')
          : UI.kosong('cal', 'Belum ada acara', 'Tambahkan jadwal keluarga agar tidak terlewat.', '<a class="btn g" href="#/kalender">' + ic('plus') + ' Tambah acara</a>')) + '</div>';
      h += '<div class="card st" style="--i:5"><div class="kepala">Keluarga<small>' + b.anggota.length + ' anggota</small></div><div style="display:flex;gap:14px;overflow-x:auto;padding-bottom:4px">' +
        b.anggota.map(function (a) { return '<a href="#/peta" style="text-align:center;flex:none;width:62px">' + avatar(a, 'l') + '<div class="kecil tebal" style="margin-top:6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(a.panggilan) + '</div></a>'; }).join('') + '</div></div>';
      h += '</div></div>';
      ctx.el.innerHTML = h;
    });
  }
});
function hubNode(x, y, ke, ikon, warna, judul, sub) { return '<a class="hubn" href="#/' + ke + '" style="left:' + x + ';top:' + y + '"><span class="ico s" style="--c:' + warna + '">' + ic(ikon, 's') + '</span><span><b>' + judul + '</b><small>' + esc(sub) + '</small></span></a>'; }
function hariLagi(t) { var n = Math.round((Date.parse(t + 'T00:00:00') - Date.parse(tglIso() + 'T00:00:00')) / 864e5); return n <= 0 ? 'Hari ini' : n === 1 ? 'Besok' : n + ' hari'; }

/* ======================= PETA & VERIFIKASI ======================= */
function htmlAnggotaPeta(d) {
  return d.anggota.map(function (a) {
    var p = a.posisi, pil;
    if (a.izin_lokasi !== 'ya') pil = '<span class="pill a">Tidak dibagikan</span>';
    else if (!p) pil = '<span class="pill a">Belum ada lokasi</span>';
    else if (p.zona) pil = '<span class="pill g">Di ' + esc(p.zona) + '</span>';
    else pil = '<span class="pill o">Di luar zona</span>';
    return '<button class="row" data-aksi="fokusPeta" data-id="' + esc(a.id) + '">' + avatar(a) + '<span class="grow"><b>' + esc(a.panggilan) + '</b><span class="mut">' + esc(a.peranLabel) + (p ? ' · ' + esc(relatif(p.waktu)) : '') + '</span></span>' + pil + '</button>';
  }).join('');
}
Router.daftar('peta', {
  judul: 'Peta & Verifikasi',
  muat: function () { return [['peta.data', {}]]; },
  render: function (ctx) {
    return Q('peta.data').then(function (d) {
      if (ctx.basi()) return;
      var b = Sesi.boot, me = b.me, h = judulHal('Peta & Verifikasi', 'Pantau lokasi keluarga dan buktikan kehadiran dengan foto.');
      if (me.izin_lokasi !== 'ya') h += '<div class="tip o st">' + ic('map', 's') + '<span style="flex:1">Berbagi lokasimu belum aktif. Ayah dan Ibu hanya bisa melihat lokasimu setelah kamu setuju.</span><button class="btn s g" data-aksi="izinLokasi">Aktifkan</button></div>';
      if (!b.admin) h += '<div class="tip st">' + ic('info', 's') + '<span>Kamu hanya melihat lokasimu sendiri. Ayah dan Ibu bisa melihat anggota yang membagikan lokasi.</span></div>';
      if (!d.zona.length) h += '<div class="tip st">' + ic('shield', 's') + '<span>Belum ada zona aman.' + (b.admin ? ' Buat zona Rumah/Sekolah di <a href="#/pengaturan?tab=zona" style="text-decoration:underline">Pengaturan → Zona</a>.' : ' Minta Ayah/Ibu membuatnya.') + '</span></div>';
      h += '<div class="dua"><div class="card st" style="--i:1;padding:10px"><div class="peta" id="petaKeluarga"></div><div class="btns" style="margin-top:10px"><button class="btn g" data-aksi="verifikasi">' + ic('camera') + ' Verifikasi kamera</button><button class="btn lem" data-aksi="aturanZona">' + ic('shield') + ' Aturan zona</button></div></div>';
      h += '<div><div class="card st" style="--i:2"><div class="kepala">Anggota Keluarga<small>diperbarui ±1 menit</small></div><div id="daftarPeta">' + htmlAnggotaPeta(d) + '</div></div>' +
        '<div class="card st" style="--i:3"><div class="kepala">Riwayat Verifikasi<button class="pill b" data-aksi="riwayatVerif">Lihat</button></div><p class="mut kecil">Foto verifikasi yang diterima tersimpan di Google Drive keluarga.</p></div></div></div>';
      ctx.el.innerHTML = h;
      ctx.nanti(function () { Peta.gambar('petaKeluarga', d); });
    });
  },
  perbarui: function () { Q('peta.data').then(function (d) { var el = $('#daftarPeta'); if (el) { el.innerHTML = htmlAnggotaPeta(d); Foto.pasang(el); } Peta.gambar('petaKeluarga', d); }); }
});
AKSI.izinLokasi = function (b) {
  UI.konfirm('Bagikan lokasimu?', 'Lokasimu dikirim sekitar tiap menit saat aplikasi terbuka, dan hanya bisa dilihat Ayah dan Ibu. Kamu bisa menghentikannya kapan saja di Profil.', 'Ya, bagikan').then(function (y) {
    if (!y) return;
    Lokasi.sekali({ timeout: 15000 }).catch(function (e) { UI.toast(e.message, 'o'); return null; }).then(function (pos) {
      return T('profil.izinLokasi', { izin: true }, { sesudah: [['auth.boot', {}]], lengkap: true }).then(function (res) {
        if (res.sesudah && res.sesudah[0].ok) Sesi.terapkanBoot(res.sesudah[0].data);
        Sesi.boot.me.izin_lokasi = 'ya'; Lokasi.mulai();
        if (pos) T('lokasi.lapor', pos, { diam: true, ringan: true }).then(function () { Data.tandaiBasi(); Router.segarkanDiam(); }).catch(function () { });
        UI.toast('Berbagi lokasi aktif.', 'g'); Router.muatUlang();
      });
    }).catch(UI.galat);
  });
};
AKSI.fokusPeta = function (b) { Peta.fokus(b.dataset.id); };
AKSI.aturanZona = function () {
  var s = Sesi.boot.setelan;
  UI.lembar('<h2>Aturan verifikasi</h2><p class="mut kecil" style="margin-bottom:8px">Foto diambil langsung dari aplikasi. Waktu dan lokasi dicatat otomatis.</p>' +
    '<div class="row"><span class="ico" style="--c:#25D366">' + ic('tick') + '</span><span class="grow"><b>Di dalam radius zona (' + s.radius + ' m)</b><span class="mut">Diterima</span></span></div>' +
    '<div class="row"><span class="ico" style="--c:#EF4444">' + ic('x') + '</span><span class="grow"><b>Di luar radius, GPS akurat (≤ ' + s.akurasiMaks + ' m)</b><span class="mut">Ditolak otomatis</span></span></div>' +
    '<div class="row"><span class="ico" style="--c:#F59E0B">' + ic('clock') + '</span><span class="grow"><b>GPS lemah (di atas ' + s.akurasiMaks + ' m)</b><span class="mut">Diminta mengulang di tempat lebih terbuka</span></span></div>' +
    '<p class="tip o" style="margin-top:12px">' + ic('info', 's') + '<span>Lokasi HP bisa dipalsukan, jadi hasil verifikasi adalah bukti pendukung, bukan kepastian mutlak.</span></p>');
};
AKSI.riwayatVerif = function () {
  UI.lembar('<h2>Riwayat Verifikasi</h2><div id="rv">' + UI.kerangka() + '</div>');
  Q('verif.list').then(function (d) {
    var el = $('#rv'); if (!el) return;
    el.innerHTML = d.verifikasi.length ? d.verifikasi.map(function (v) {
      var w = { diterima: ['g', 'tick', '#25D366'], ditolak: ['r', 'x', '#EF4444'] }[v.hasil] || ['o', 'clock', '#F59E0B'];
      return '<div class="row">' + (v.foto_id ? '<span class="av" style="border-radius:12px;--c:' + w[2] + '"><img alt="" data-foto="' + esc(v.foto_id) + '"></span>' : '<span class="ico s" style="--c:' + w[2] + '">' + ic(w[1], 's') + '</span>') +
        '<span class="grow"><b>' + esc(v.nama) + ' · ' + esc(v.zona) + '</b><span class="mut">' + esc(fmtTgl(v.waktu, true)) + ' · ' + esc(v.jarak) + ' m · akurasi ' + esc(v.akurasi) + ' m</span></span><span class="pill ' + w[0] + '">' + esc(v.hasil) + '</span></div>';
    }).join('') : UI.kosong('camera', 'Belum ada verifikasi', 'Hasil verifikasi kamera muncul di sini.');
    Foto.pasang(el);
  }, UI.galat);
};
AKSI.verifikasi = function (b) { Verif.buka(b && b.dataset.tugas); };

var Verif = {
  buka: function (tugasId) {
    Q('peta.data').then(function (d) {
      if (!d.zona.length) return UI.toast('Belum ada zona aman. Minta Ayah/Ibu membuatnya di Pengaturan.', 'o');
      Verif.d = d; Verif.tugas = tugasId || ''; Verif.foto = null; Verif.pos = null;
      UI.lembar('<h2>Verifikasi kamera</h2><p class="mut kecil">Ambil foto di lokasi. Waktu & lokasi ditempel otomatis.</p>' +
        '<label class="field" style="margin-top:12px"><span>Zona tujuan</span><select class="inp" id="vZona"><option value="">Otomatis (terdekat)</option>' + d.zona.map(function (z) { return '<option value="' + esc(z.id) + '">' + esc(z.nama) + ' · radius ' + z.radius + ' m</option>'; }).join('') + '</select></label>' +
        '<div class="kamera" id="vKamera">' + ic('camera', 'l') + '<div class="kilat"></div></div><div id="vInfo" class="mut kecil" style="margin-bottom:10px">Lokasi akan dibaca saat kamu mengambil foto.</div><div id="vHasil"></div>' +
        '<div class="btns"><button class="btn lem" id="vAmbil">' + ic('camera') + ' Ambil foto</button><button class="btn g" id="vKirim" disabled data-sibuk="Memeriksa…">' + ic('send') + ' Kirim verifikasi</button></div>');
      $('#vAmbil').onclick = Verif.ambil; $('#vKirim').onclick = Verif.kirim;
      Lokasi.sekali({ timeout: 20000 }).then(function (p) { var i = $('#vInfo'); if (i && !Verif.foto) i.textContent = 'GPS siap · akurasi ' + p.akurasi + ' m. Silakan ambil foto.'; }, function (e) { var i = $('#vInfo'); if (i) i.textContent = e.message; });
    }, UI.galat);
  },
  ambil: function () {
    Gambar.pilih(true).then(function (file) {
      if (!file) return;
      var lokasi = Lokasi.sekali({ timeout: 20000, maxAge: 10000 });
      $('#vInfo').innerHTML = '<span class="putar" style="display:inline-block;width:12px;height:12px;border:2px solid var(--line);border-top-color:var(--g);border-radius:50%;animation:putar .7s linear infinite"></span> Membaca lokasi GPS…';
      lokasi.then(function (pos) {
        Verif.pos = pos;
        var zid = $('#vZona').value, z = Verif.d.zona.filter(function (x) { return !zid || x.id === zid; }), best = null;
        z.forEach(function (x) { var j = jarak(pos.lat, pos.lng, x.lat, x.lng); if (!best || j < best.j) best = { z: x, j: j }; });
        var w = new Date(), stempel = ['📍 ' + (best ? best.z.nama + ' · ' + Math.round(best.j) + ' m' : '') + ' · akurasi ' + pos.akurasi + ' m', w.getDate() + ' ' + BULAN[w.getMonth()] + ' ' + w.getFullYear() + ' ' + fmtJam(w.toISOString()) + ' · ' + pos.lat.toFixed(5) + ', ' + pos.lng.toFixed(5) + ' · ' + Sesi.boot.me.panggilan];
        return Gambar.kompres(file, 1280, .8, stempel).then(function (url) {
          Verif.foto = url; var k = $('#vKamera'); k.innerHTML = '<img alt="Foto verifikasi" src="' + url + '"><div class="kilat"></div>'; k.classList.remove('jepret'); void k.offsetWidth; k.classList.add('jepret');
          $('#vInfo').textContent = 'Akurasi GPS ' + pos.akurasi + ' m' + (best ? ' · perkiraan ' + Math.round(best.j) + ' m dari ' + best.z.nama : '');
          $('#vKirim').disabled = false; $('#vHasil').innerHTML = '';
        });
      }).catch(function (e) { $('#vInfo').textContent = e.message; UI.toast(e.message, 'r'); });
    });
  },
  kirim: function () {
    if (!Verif.foto || !Verif.pos) return;
    var b = this, p = Object.assign({ zona_id: $('#vZona').value, tugas_id: Verif.tugas, foto: Verif.foto }, Verif.pos);
    UI.sibuk(b, T('verif.kirim', p)).then(function (r) {
      var w = { diterima: ['g', 'tick'], ditolak: ['r', 'x'], ulang: ['o', 'clock'] }[r.hasil];
      $('#vHasil').innerHTML = '<div class="hasil ' + w[0] + '">' + ic(w[1]) + '<span>' + esc(r.pesan) + '</span></div>';
      if (r.hasil === 'diterima') { $('#vKirim').disabled = true; UI.toast('Verifikasi diterima. Ayah & Ibu diberi tahu.', 'g'); UI.rayakan(r.pencapaianBaru); }
      else { Verif.foto = null; $('#vKirim').disabled = true; }
    }, UI.galat);
  }
};
function jarak(a, b, c, d) { var R = 6371000, r = Math.PI / 180, x = (c - a) * r, y = (d - b) * r, h = Math.sin(x / 2) * Math.sin(x / 2) + Math.cos(a * r) * Math.cos(c * r) * Math.sin(y / 2) * Math.sin(y / 2); return 2 * R * Math.asin(Math.sqrt(h)); }

/* ======================= TUGAS ======================= */
Router.daftar('tugas', {
  judul: 'Tugas',
  muat: function () { return [['tugas.list', {}]]; },
  render: function (ctx) {
    var st = HST.tugas = HST.tugas || { f: 'aktif', a: '' };
    return Q('tugas.list').then(function (d) {
      if (ctx.basi()) return;
      var b = Sesi.boot, adm = b.admin, uid = b.me.id;
      var list = d.tugas.filter(function (t) {
        if (st.a && t.untuk !== st.a) return false;
        if (st.f === 'aktif') return t.status === 'belum' || t.status === 'terlambat';
        if (st.f === 'semua') return true; return t.status === st.f;
      });
      var h = judulHal('Tugas Keluarga', adm ? 'Beri tugas, pantau, dan terima laporannya.' : 'Konfirmasi tugasmu. Ayah dan Ibu langsung diberi tahu.', adm ? '<button class="btn" data-aksi="buatTugas">' + ic('plus') + ' Buat tugas</button>' : '');
      h += '<div class="tip st">' + ic('info', 's') + '<span>' + (adm ? 'Setiap laporan selesai atau tidak selesai (beserta alasannya) masuk ke notifikasi dan Laporan.' : 'Tekan Selesai bila tugas beres, atau Tidak selesai dan pilih alasannya. Setiap tugas selesai menambah poin.') + '</span></div>';
      var n = function (f) { return d.tugas.filter(function (t) { return (!st.a || t.untuk === st.a) && (f === 'aktif' ? t.status === 'belum' || t.status === 'terlambat' : f === 'semua' ? 1 : t.status === f); }).length; };
      h += '<div class="chips st">' + [['aktif', 'Aktif'], ['selesai', 'Selesai'], ['tidak', 'Tidak selesai'], ['semua', 'Semua']].map(function (c) { return '<button class="chip' + (st.f === c[0] ? ' on' : '') + '" data-aksi="filterTugas" data-f="' + c[0] + '">' + c[1] + ' · ' + n(c[0]) + '</button>'; }).join('') + '</div>';
      if (adm) h += '<div class="chips st">' + [{ id: '', panggilan: 'Semua anggota' }].concat(b.anggota).map(function (a) { return '<button class="chip' + (st.a === a.id ? ' on' : '') + '" data-aksi="filterTugas" data-a="' + esc(a.id) + '">' + esc(a.panggilan) + '</button>'; }).join('') + '</div>';
      h += list.length ? '<div class="dua" style="grid-template-columns:1fr 1fr">' + [0, 1].map(function (k) { return '<div>' + list.filter(function (x, i) { return window.innerWidth >= 920 ? i % 2 === k : k === 0; }).map(function (t, i) { return kartuTugas(t, i, uid, adm); }).join('') + '</div>'; }).join('') + '</div>'
        : '<div class="card st">' + UI.kosong('checks', st.f === 'aktif' ? 'Semua tugas beres! Hebat.' : 'Belum ada tugas di sini', adm ? 'Buat tugas baru untuk anggota keluarga.' : 'Tugas dari Ayah/Ibu akan muncul di sini.', adm ? '<button class="btn g" data-aksi="buatTugas">' + ic('plus') + ' Buat tugas</button>' : '') + '</div>';
      ctx.el.innerHTML = h;
      if (ctx.q.buat && adm) { ctx.nanti(function () { history.replaceState(null, '', '#/tugas'); AKSI.buatTugas(); }); }
    });
  }
});
function kartuTugas(t, i, uid, adm) {
  var s = ikonStatus(t.status), a = anggota(t.untuk), bisa = (t.untuk === uid || (adm && a.peran === 'anak_kecil')) && (t.status === 'belum' || t.status === 'terlambat');
  return '<div class="card tugas st" style="--i:' + Math.min(i + 3, 10) + '">' + (adm ? '<button class="menu3" data-aksi="menuTugas" data-id="' + esc(t.id) + '" aria-label="Pilihan">' + ic('more') + '</button>' : '') +
    '<div class="row" style="padding:0;border:0;padding-right:' + (adm ? '30px' : '0') + '"><span class="ico" style="--c:' + s[1] + '">' + ic(s[0]) + '</span><span class="grow"><b>' + esc(t.judul) + '</b><span class="mut">' + esc(a.panggilan) + (t.batas ? ' · ' + esc(sisaWaktu(t.batas)) : '') + '</span></span></div>' +
    (t.deskripsi ? '<p class="mut kecil" style="margin-top:8px">' + esc(t.deskripsi) + '</p>' : '') +
    '<div class="meta">' + pilStatus(t.status) + '<span class="pill b">+' + esc(t.poin || 10) + ' poin</span>' + (t.perlu_bukti === 'ya' ? '<span class="pill t">' + ic('camera', 's') + 'perlu foto</span>' : '') + (t.bukti_id ? '<button class="pill g" data-aksi="lihatBukti" data-id="' + esc(t.bukti_id) + '">' + ic('image', 's') + 'bukti</button>' : '') + '</div>' +
    (t.alasan ? '<div class="alasan"><b>Alasan:</b> ' + esc(t.alasan) + '</div>' : '') +
    (bisa ? '<div class="btns"><button class="btn g" data-aksi="tugasSelesai" data-id="' + esc(t.id) + '" data-sibuk="Menyimpan…">' + ic('tick') + ' Selesai</button><button class="btn lem" data-aksi="tugasTidak" data-id="' + esc(t.id) + '">Tidak selesai</button></div>' : '') + '</div>';
}
function cariTugas(id) { var d = Data.c[Data.kunci('tugas.list', {})]; return d && d.d.tugas.filter(function (t) { return t.id === id; })[0]; }
var SESUDAH_TUGAS = [['tugas.list', {}], ['dash.data', {}]];
AKSI.filterTugas = function (b) { var st = HST.tugas; if (b.dataset.f) st.f = b.dataset.f; if (b.dataset.a !== undefined) st.a = b.dataset.a; Router.tampilkan({ diam: true }); };
AKSI.tugasSelesai = function (b) {
  var t = cariTugas(b.dataset.id); if (!t) return;
  var lapor = function (bukti, tombol) {
    return UI.sibuk(tombol, T('tugas.lapor', { id: t.id, status: 'selesai', bukti: bukti || '' }, { sesudah: SESUDAH_TUGAS })).then(function (r) {
      UI.tutup(); UI.toast('Selesai! Ayah & Ibu diberi tahu. +' + r.poin + ' poin', 'g'); Router.tampilkan({ diam: true }); UI.rayakan(r.pencapaianBaru);
    }, UI.galat);
  };
  if (t.perlu_bukti !== 'ya' || t.bukti_id) return lapor('', b);
  UI.lembar('<h2>Foto bukti</h2><p class="mut kecil">"' + esc(t.judul) + '" perlu foto bukti.</p><div class="kamera" id="bKamera">' + ic('camera', 'l') + '<div class="kilat"></div></div>' +
    '<div class="btns"><button class="btn lem" id="bAmbil">' + ic('camera') + ' Ambil foto</button><button class="btn g" id="bKirim" disabled data-sibuk="Mengirim…">' + ic('tick') + ' Kirim & selesai</button></div>');
  var url = null;
  $('#bAmbil').onclick = function () { Gambar.pilih(true).then(function (f) { if (!f) return; return Gambar.kompres(f, 1280, .8, [fmtTgl(new Date().toISOString(), true) + ' · ' + Sesi.boot.me.panggilan + ' · ' + t.judul]); }).then(function (u) { if (!u) return; url = u; $('#bKamera').innerHTML = '<img alt="" src="' + u + '">'; $('#bKirim').disabled = false; }, UI.galat); };
  $('#bKirim').onclick = function () { lapor(url, this); };
};
AKSI.tugasTidak = function (b) {
  var t = cariTugas(b.dataset.id); if (!t) return;
  UI.lembar('<h2>Kenapa belum selesai?</h2><p class="mut kecil">' + esc(t.judul) + '</p><form id="fTidak" style="margin-top:12px"><div class="pilihan" style="margin-bottom:12px">' +
    ['Ada kegiatan sekolah', 'Lupa', 'Butuh bantuan', 'Waktunya kurang', 'Sedang sakit'].map(function (r) { return '<label><input type="radio" name="pilih" value="' + r + '"><span>' + r + '</span></label>'; }).join('') + '</div>' +
    '<label class="field"><span>Atau tulis alasanmu</span><textarea class="inp" name="alasan" maxlength="300" placeholder="Contoh: menunggu sapu baru dibeli"></textarea><span class="err"></span></label>' +
    '<button class="btn g pnh" data-sibuk="Mengirim…">' + ic('send') + ' Kirim alasan</button></form>');
  $('#fTidak').onsubmit = function (e) {
    e.preventDefault(); var f = this, d = formData(f), alasan = (d.alasan || '').trim() || d.pilih || '';
    if (!alasan) return UI.toast('Pilih atau tulis alasannya dulu.', 'o');
    UI.sibuk($('button', f), T('tugas.lapor', { id: t.id, status: 'tidak', alasan: alasan }, { sesudah: SESUDAH_TUGAS })).then(function (r) {
      UI.tutup(); UI.toast('Alasan terkirim ke Ayah & Ibu.', 'g'); Router.tampilkan({ diam: true }); UI.rayakan(r.pencapaianBaru);
    }, function (er) { tandaiSalah(f, er); });
  };
};
AKSI.lihatBukti = function (b) { UI.lembar('<h2>Foto bukti</h2><div class="lihatfoto" style="margin-top:10px"><img alt="Foto bukti" data-foto="' + esc(b.dataset.id) + '"></div>'); };
function formTugas(t) {
  var ag = Sesi.boot.anggota, ini = new Date(Date.now() + 864e5); ini.setHours(17, 0, 0, 0);
  var batas = t && t.batas ? new Date(t.batas) : ini, lok = new Date(batas.getTime() - batas.getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
  return '<form id="fTugas" style="margin-top:12px"><label class="field"><span>Judul tugas</span><input class="inp" name="judul" maxlength="120" required autofocus value="' + esc(t ? t.judul : '') + '" placeholder="Contoh: Rapikan kamar"><span class="err"></span></label>' +
    (t ? '' : '<div class="field"><span>Untuk siapa</span><div class="pilihan">' + ag.map(function (a) { return '<label><input type="checkbox" name="untuk" value="' + esc(a.id) + '"><span>' + esc(a.panggilan) + '</span></label>'; }).join('') + '</div><span class="err"></span></div>') +
    '<label class="field"><span>Keterangan (opsional)</span><textarea class="inp" name="deskripsi" maxlength="500">' + esc(t ? t.deskripsi : '') + '</textarea></label>' +
    '<div class="grid2"><label class="field"><span>Batas waktu</span><input class="inp" type="datetime-local" name="batas" value="' + lok + '"></label><label class="field"><span>Poin</span><input class="inp" type="number" name="poin" min="0" max="100" value="' + esc(t ? t.poin : 10) + '"></label></div>' +
    '<label class="row" style="border:0;cursor:pointer"><span class="grow"><b>Wajib foto bukti</b><span class="mut">Penerima harus mengunggah foto saat menandai selesai</span></span><span class="saklar"><input type="checkbox" name="perlu_bukti"' + (t && t.perlu_bukti === 'ya' ? ' checked' : '') + '><i></i></span></label>' +
    '<button class="btn g pnh" style="margin-top:8px" data-sibuk="Menyimpan…">' + ic(t ? 'tick' : 'send') + (t ? ' Simpan perubahan' : ' Kirim tugas') + '</button></form>';
}
function isoDariLokal(v) { var d = new Date(v); return isNaN(d) ? '' : d.toISOString(); }
AKSI.buatTugas = function () {
  UI.lembar('<h2>Tugas baru</h2>' + formTugas(null));
  $('#fTugas').onsubmit = function (e) {
    e.preventDefault(); var f = this, d = formData(f); d.untuk = [].concat(d.untuk || []); d.perlu_bukti = !!d.perlu_bukti; d.batas = isoDariLokal(d.batas);
    if (!d.untuk.length) return tandaiSalah(f, { message: 'Pilih minimal satu anggota.', fields: { untuk: 'Pilih anggota' } });
    UI.sibuk($('button.btn', f), T('tugas.buat', d, { sesudah: SESUDAH_TUGAS })).then(function (r) { UI.tutup(); UI.toast('Tugas terkirim. Penerima diberi notifikasi.', 'g'); HST.tugas = { f: 'aktif', a: '' }; if (Router.saat === 'tugas') Router.tampilkan({ diam: true }); else Router.ke('tugas'); }, function (er) { tandaiSalah(f, er); });
  };
};
AKSI.menuTugas = function (b) {
  var t = cariTugas(b.dataset.id); if (!t) return;
  UI.lembar('<h2>' + esc(t.judul) + '</h2><p class="mut kecil">' + esc(anggota(t.untuk).panggilan) + ' · ' + esc(t.status) + '</p><div style="margin-top:10px">' +
    '<button class="row" id="mtUbah"><span class="ico s" style="--c:#2D7FF9">' + ic('edit', 's') + '</span><span class="grow"><b>Ubah tugas</b></span>' + ic('chev') + '</button>' +
    (t.status === 'selesai' || t.status === 'tidak' ? '<button class="row" id="mtBuka"><span class="ico s" style="--c:#F59E0B">' + ic('refresh', 's') + '</span><span class="grow"><b>Buka lagi</b><span class="mut">Status kembali menunggu</span></span></button>' : '') +
    '<button class="row" id="mtHapus"><span class="ico s" style="--c:#EF4444">' + ic('trash', 's') + '</span><span class="grow"><b>Hapus tugas</b></span></button></div>');
  $('#mtUbah').onclick = function () {
    UI.lembar('<h2>Ubah tugas</h2>' + formTugas(t));
    $('#fTugas').onsubmit = function (e) { e.preventDefault(); var f = this, d = formData(f); d.id = t.id; d.perlu_bukti = !!d.perlu_bukti; d.batas = isoDariLokal(d.batas); UI.sibuk($('button.btn', f), T('tugas.ubah', d, { sesudah: SESUDAH_TUGAS })).then(function () { UI.tutup(); UI.toast('Tugas diperbarui.', 'g'); Router.tampilkan({ diam: true }); }, function (er) { tandaiSalah(f, er); }); };
  };
  if ($('#mtBuka')) $('#mtBuka').onclick = function () { T('tugas.ubah', { id: t.id, bukaLagi: true }, { sesudah: SESUDAH_TUGAS }).then(function () { UI.tutup(); UI.toast('Tugas dibuka lagi.', 'g'); Router.tampilkan({ diam: true }); }, UI.galat); };
  $('#mtHapus').onclick = function () { UI.konfirm('Hapus tugas ini?', '"' + t.judul + '" akan dihapus permanen.', 'Hapus', 'r').then(function (y) { if (y) T('tugas.hapus', { id: t.id }, { sesudah: SESUDAH_TUGAS }).then(function () { UI.toast('Tugas dihapus.'); Router.tampilkan({ diam: true }); }, UI.galat); }); };
};

/* ======================= PRESTASI ======================= */
Router.daftar('prestasi', {
  judul: 'Prestasi',
  muat: function (q) { return [['prestasi.data', q && q.a ? { anggota_id: q.a } : {}]]; },
  render: function (ctx) {
    var p = this.muat(ctx.q)[0];
    return Q(p[0], p[1]).then(function (d) {
      if (ctx.basi()) return;
      var b = Sesi.boot, adm = b.admin, lv = d.level, aku = d.anggota_id === b.me.id;
      var h = judulHal('Prestasi Keluarga', aku ? 'Kumpulkan poin dan lencana dari tugas yang kamu selesaikan.' : 'Pencapaian ' + d.nama);
      if (adm) h += '<div class="chips st">' + [{ id: '', panggilan: 'Saya' }].concat(b.anggota.filter(function (a) { return a.id !== b.me.id; })).map(function (a) { var on = a.id ? d.anggota_id === a.id : aku; return '<a class="chip' + (on ? ' on' : '') + '" href="#/prestasi' + (a.id ? '?a=' + esc(a.id) : '') + '">' + esc(a.panggilan) + '</a>'; }).join('') + '</div>';
      h += '<div class="level st"><div style="display:flex;align-items:center;gap:12px;position:relative;z-index:1"><span class="ico l" style="--c:rgba(255,255,255,.22)">' + ic('trophy', 'l') + '</span><div style="flex:1"><small style="opacity:.85;font-weight:600">Status saat ini</small><h2>Level ' + esc(lv.nama) + '</h2></div><b style="font-size:18px">' + d.poin + (lv.ke ? ' / ' + lv.ke : '') + ' poin</b></div>' +
        '<div class="bar" style="position:relative;z-index:1"><i data-w="' + lv.persen + '"></i></div><small style="opacity:.9;position:relative;z-index:1">' + (lv.ke ? (lv.ke - d.poin) + ' poin lagi menuju Level ' + esc(lv.berikut) : 'Level tertinggi tercapai!') + (d.beruntun ? ' · 🔥 ' + d.beruntun + ' hari beruntun' : '') + '</small></div>';
      h += '<div class="kepala st" style="margin:6px 2px 10px">Lencana<small>' + d.lencana.filter(function (x) { return x.raih; }).length + ' dari ' + d.lencana.length + '</small></div><div class="lencana">' +
        d.lencana.map(function (x, i) {
          return '<div class="card st' + (x.raih ? '' : ' terkunci') + '" style="--i:' + (i + 2) + '"><div class="medali" style="--c:' + esc(x.warna) + '">' + ic(x.raih ? x.ikon : 'lock') + '</div><b>' + esc(x.nama) + '</b><small>' + esc(x.deskripsi) + '</small>' +
            (x.raih ? '<span class="pill g">+' + x.poin + ' poin</span>' : x.jenis === 'manual' ? '<span class="pill a">diberikan Ayah/Ibu</span>' : bar(x.progres / x.target * 100) + '<span class="mut kecil">' + x.progres + '/' + x.target + '</span>') + '</div>';
        }).join('') + '</div>';
      if (adm) {
        h += '<div class="card st" style="margin-top:14px"><div class="kepala">Ringkasan poin anak<small>hanya terlihat Ayah & Ibu</small></div>' + (d.ringkasan.length ? d.ringkasan.map(function (r) { return '<a class="row" href="#/prestasi?a=' + esc(r.id) + '">' + avatar(anggota(r.id), 's') + '<span class="grow"><b>' + esc(r.nama) + '</b><span class="mut">Level ' + esc(r.level) + '</span></span><span class="pill b">' + r.poin + ' poin</span></a>'; }).join('') : '<p class="mut kecil">Belum ada anak terdaftar.</p>') +
          '<p class="mut kecil" style="margin-top:8px">Peringkat tidak ditampilkan ke anak-anak agar tidak saling dibandingkan.</p><div class="btns"><button class="btn lem" data-aksi="buatLencana">' + ic('plus') + ' Buat lencana</button><button class="btn lem" data-aksi="beriLencana" data-a="' + esc(aku ? '' : d.anggota_id) + '">' + ic('award') + ' Beri lencana</button></div></div>';
      }
      ctx.el.innerHTML = h;
    });
  }
});
var JENIS_LENCANA = { tugas_selesai: 'Jumlah tugas selesai', tepat_waktu: 'Tugas selesai tepat waktu', beruntun: 'Hari beruntun menyelesaikan tugas', alasan: 'Memberi alasan saat tidak selesai', foto: 'Jumlah foto diunggah', verifikasi: 'Verifikasi kamera diterima', manual: 'Diberikan manual oleh Ayah/Ibu' };
AKSI.buatLencana = function () {
  UI.lembar('<h2>Buat lencana</h2><form id="fLencana" style="margin-top:12px"><label class="field"><span>Nama lencana</span><input class="inp" name="nama" required maxlength="60" placeholder="Contoh: Juara Membaca" autofocus><span class="err"></span></label>' +
    '<label class="field"><span>Keterangan</span><input class="inp" name="deskripsi" maxlength="160" placeholder="Contoh: Membaca 10 buku"></label>' +
    '<label class="field"><span>Syarat</span><select class="inp" name="jenis">' + Object.keys(JENIS_LENCANA).map(function (k) { return '<option value="' + k + '">' + JENIS_LENCANA[k] + '</option>'; }).join('') + '</select></label>' +
    '<div class="grid2"><label class="field"><span>Target</span><input class="inp" type="number" name="target" min="1" value="5"></label><label class="field"><span>Poin</span><input class="inp" type="number" name="poin" min="0" max="500" value="30"></label></div>' +
    '<div class="field"><span>Ikon</span><div class="pilihan">' + ['award', 'star', 'trophy', 'heart', 'flag', 'school'].map(function (k, i) { return '<label><input type="radio" name="ikon" value="' + k + '"' + (i ? '' : ' checked') + '><span>' + ic(k, 's') + '</span></label>'; }).join('') + '</div></div>' +
    '<div class="field"><span>Warna</span>' + pilihWarna('warna', '#2D7FF9') + '</div><button class="btn g pnh" data-sibuk="Menyimpan…">Simpan lencana</button></form>');
  $('#fLencana').onsubmit = function (e) { e.preventDefault(); var f = this; UI.sibuk($('button.btn', f), T('prestasi.simpan', formData(f))).then(function () { UI.tutup(); UI.toast('Lencana dibuat.', 'g'); Router.tampilkan({ diam: true }); }, function (er) { tandaiSalah(f, er); }); };
};
AKSI.beriLencana = function (b) {
  var p = Data.c[Data.kunci('prestasi.data', b.dataset.a ? { anggota_id: b.dataset.a } : {})], lencana = p ? p.d.lencana : [];
  UI.lembar('<h2>Beri lencana</h2><form id="fBeri" style="margin-top:12px"><label class="field"><span>Untuk</span><select class="inp" name="anggota_id">' + Sesi.boot.anggota.map(function (a) { return '<option value="' + esc(a.id) + '"' + (a.id === b.dataset.a ? ' selected' : '') + '>' + esc(a.panggilan) + '</option>'; }).join('') + '</select></label>' +
    '<label class="field"><span>Lencana</span><select class="inp" name="pencapaian_id">' + lencana.filter(function (x) { return x.jenis === 'manual'; }).concat(lencana.filter(function (x) { return x.jenis !== 'manual'; })).map(function (x) { return '<option value="' + esc(x.id) + '">' + esc(x.nama) + (x.jenis === 'manual' ? '' : ' (otomatis)') + '</option>'; }).join('') + '</select></label>' +
    '<label class="field"><span>Pesan (opsional)</span><input class="inp" name="ket" maxlength="120" placeholder="Contoh: Hebat sudah membantu adik"></label><button class="btn g pnh" data-sibuk="Mengirim…">' + ic('award') + ' Beri lencana</button></form>');
  $('#fBeri').onsubmit = function (e) { e.preventDefault(); var f = this; UI.sibuk($('button.btn', f), T('prestasi.beri', formData(f))).then(function () { UI.tutup(); UI.toast('Lencana diberikan.', 'g'); Router.tampilkan({ diam: true }); }, UI.galat); };
};

/* ======================= LAINNYA ======================= */
Router.daftar('lainnya', {
  judul: 'Semua Fitur',
  render: function (ctx) {
    var b = Sesi.boot, adm = b.admin;
    var f = [['album', 'Album Foto', 'image', '#2D7FF9', 'Kenangan keluarga'], ['chat', 'Chat Keluarga', 'chat', '#25D366', 'Ngobrol & telepon'], ['kalender', 'Kalender', 'cal', '#F59E0B', 'Jadwal & pengingat'],
      ['belanja', 'Daftar Belanja', 'cart', '#128C7E', 'Catatan bersama']].concat(adm ? [['laporan', 'Laporan', 'chart', '#1E2A38', 'Ringkasan mingguan']] : [])
      .concat([['notif', 'Notifikasi', 'bell', '#8B5CF6', 'Kabar terbaru'], ['profil', 'Profil Saya', 'user', '#2D7FF9', 'Data diri & PIN']]).concat(adm ? [['pengaturan', 'Pengaturan', 'gear', '#6B7787', 'Anggota, zona, keamanan']] : []);
    var h = judulHal('Semua Fitur', 'Semua kebutuhan keluarga dalam satu tempat.') + '<div class="grid2">' + f.map(function (m, i) {
      return '<a class="card tap st" style="--i:' + i + ';margin:0" href="#/' + m[0] + '"><span class="ico l" style="--c:' + m[3] + ';margin-bottom:10px">' + ic(m[2]) + '</span><b>' + m[1] + '</b><div class="mut kecil">' + m[4] + '</div>' +
        (m[0] === 'chat' ? '<span class="badge" data-lp hidden style="top:12px;right:12px"></span>' : m[0] === 'notif' ? '<span class="badge" data-ln hidden style="top:12px;right:12px"></span>' : '') + '</a>';
    }).join('') + '</div>';
    if (PWA.bisa() && !PWA.terpasang()) h += '<div class="card st" style="margin-top:14px"><div class="row" style="padding:0;border:0"><span class="ico" style="--c:#25D366">' + ic('install') + '</span><span class="grow"><b>Pasang di layar utama</b><span class="mut">Buka lebih cepat seperti aplikasi biasa</span></span><button class="btn g s" onclick="PWA.pasang()">Pasang</button></div></div>';
    ctx.el.innerHTML = h;
    ctx.nanti(function () { Shell.lencana(); });
  }
});

/* ======================= ALBUM ======================= */
Router.daftar('album', {
  judul: 'Album Foto', anak: true, kerangka: 'grid',
  muat: function () { return [['album.list', {}]]; },
  render: function (ctx) {
    var st = HST.album = HST.album || { b: '' };
    return Q('album.list').then(function (d) {
      if (ctx.basi()) return;
      var b = Sesi.boot, list = d.foto.filter(function (f) { return !st.b || f.bulan === st.b; });
      var h = judulHal('Album Foto Keluarga', 'Foto disimpan di Google Drive keluarga.', '<button class="btn g" data-aksi="unggahFoto" data-sibuk="Mengunggah…">' + ic('plus') + ' Tambah foto</button>');
      if (b.me.peran === 'anak_kecil') h += '<div class="tip o st">' + ic('info', 's') + '<span>Fotomu tampil setelah disetujui Ayah atau Ibu.</span></div>';
      if (d.bulan.length > 1) h += '<div class="chips st"><button class="chip' + (!st.b ? ' on' : '') + '" data-aksi="filterAlbum" data-b="">Semua</button>' + d.bulan.map(function (m) { return '<button class="chip' + (st.b === m.bulan ? ' on' : '') + '" data-aksi="filterAlbum" data-b="' + m.bulan + '">' + BULAN[+m.bulan.slice(5) - 1] + ' ' + m.bulan.slice(0, 4) + ' · ' + m.jumlah + '</button>'; }).join('') + '</div>';
      if (!list.length) h += '<div class="card st">' + UI.kosong('image', 'Belum ada foto', 'Unggah momen pertama keluarga.', '<button class="btn g" data-aksi="unggahFoto">' + ic('upload') + ' Unggah foto</button>') + '</div>';
      else {
        var grup = {}; list.forEach(function (f) { (grup[f.bulan] = grup[f.bulan] || []).push(f); });
        Object.keys(grup).sort().reverse().forEach(function (m, gi) {
          h += '<div class="card st" style="--i:' + (gi + 1) + '"><div class="kepala">' + BULAN[+m.slice(5) - 1] + ' ' + m.slice(0, 4) + '<small>' + grup[m].length + ' foto</small></div><div class="foto">' +
            grup[m].map(function (f) { return '<button data-aksi="lihatFoto" data-id="' + esc(f.id) + '"><img alt="' + esc(f.keterangan || 'Foto keluarga') + '" data-foto="' + esc(f.thumb_id) + '" class="foto-ph">' + (f.status === 'menunggu' ? '<span class="pill o tanda">Menunggu</span>' : '') + (f.komentar ? '<span class="pill n tanda" style="left:auto;right:6px">' + ic('chat', 's') + f.komentar + '</span>' : '') + '</button>'; }).join('') + '</div></div>';
        });
      }
      if (d.komentarTerakhir.length) h += '<div class="card st"><div class="kepala">Komentar Terbaru</div>' + d.komentarTerakhir.map(function (k) { return '<button class="row" data-aksi="lihatFoto" data-id="' + esc(k.foto_id) + '">' + avatar(anggota(k.anggota_id), 's') + '<span class="grow"><b>' + esc(k.nama) + '</b><span class="mut">' + esc(k.isi) + '</span></span><span class="mut kecil">' + esc(relatif(k.dibuat)) + '</span></button>'; }).join('') + '</div>';
      ctx.el.innerHTML = h;
    });
  }
});
AKSI.filterAlbum = function (b) { HST.album.b = b.dataset.b; Router.tampilkan({ diam: true }); };
AKSI.unggahFoto = function (b) {
  var inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.multiple = true;
  inp.onchange = function () {
    var files = Array.prototype.slice.call(inp.files || []).slice(0, 10); if (!files.length) return;
    var ket = files.length === 1 ? '' : '';
    var jalan = Promise.resolve(), n = 0, baru = [];
    UI.toast('Mengunggah ' + files.length + ' foto…', 'b');
    files.forEach(function (f, i) {
      jalan = jalan.then(function () {
        return Promise.all([Gambar.kompres(f, 1600, .82), Gambar.kompres(f, 420, .72)]).then(function (x) {
          return API.panggil('album.unggah', { foto: x[0], thumb: x[1], keterangan: ket }, { ringan: i < files.length - 1 }).then(function (r) { n++; baru = baru.concat(r.pencapaianBaru || []); });
        });
      });
    });
    UI.sibuk(b, jalan).then(function () { UI.toast(n + ' foto ditambahkan ke album.', 'g'); Data.setelahTulis(); Router.tampilkan({ diam: true }); UI.rayakan(baru); }, function (e) { UI.galat(e); Data.setelahTulis(); Router.tampilkan({ diam: true }); });
  };
  inp.click();
};
AKSI.lihatFoto = function (b) {
  var a = Data.c[Data.kunci('album.list', {})], f = a && a.d.foto.filter(function (x) { return x.id === b.dataset.id; })[0]; if (!f) return;
  var adm = Sesi.boot.admin, milik = f.pengunggah === Sesi.boot.me.id;
  UI.lembar('<div class="lihatfoto" style="margin-top:4px"><img alt="" data-foto="' + esc(f.file_id) + '"></div><div class="row" style="border:0">' + avatar(anggota(f.pengunggah), 's') + '<span class="grow"><b>' + esc(f.pengunggahNama) + '</b><span class="mut">' + esc(fmtTgl(f.dibuat, true)) + '</span></span>' +
    (adm || milik ? '<button class="ibtn" id="fHapus" aria-label="Hapus foto">' + ic('trash') + '</button>' : '') + '</div>' +
    (f.status === 'menunggu' && adm ? '<div class="btns" style="margin-top:0"><button class="btn g" id="fSetuju">' + ic('tick') + ' Setujui</button><button class="btn lem" id="fTolak">Tolak</button></div>' : '') +
    '<div class="kepala" style="margin-top:10px">Komentar</div><div id="fKom">' + UI.kerangka() + '</div>' +
    '<form id="fKomForm" style="display:flex;gap:8px;margin-top:10px"><input class="inp" name="isi" maxlength="300" placeholder="Tulis komentar…" required><button class="btn g" style="width:48px;padding:0" aria-label="Kirim">' + ic('send') + '</button></form>');
  var muatKom = function () { Q('komentar.list', { foto_id: f.id }).then(function (d) { var el = $('#fKom'); if (!el) return; el.innerHTML = d.komentar.length ? d.komentar.map(function (k) { return '<div class="row">' + avatar(anggota(k.anggota_id), 's') + '<span class="grow"><b>' + esc(k.nama) + '</b><span class="mut" style="color:var(--ink)">' + esc(k.isi) + '</span></span><span class="mut kecil">' + esc(relatif(k.dibuat)) + '</span></div>'; }).join('') : '<p class="mut kecil">Belum ada komentar.</p>'; Foto.pasang(el); }); };
  muatKom();
  $('#fKomForm').onsubmit = function (e) { e.preventDefault(); var fm = this; UI.sibuk($('button', fm), T('komentar.kirim', { foto_id: f.id, isi: fm.isi.value })).then(function () { fm.reset(); muatKom(); }, UI.galat); };
  if ($('#fHapus')) $('#fHapus').onclick = function () { UI.konfirm('Hapus foto ini?', 'Foto dipindahkan ke sampah Google Drive.', 'Hapus', 'r').then(function (y) { if (y) T('album.hapus', { id: f.id }).then(function () { UI.toast('Foto dihapus.'); Router.tampilkan({ diam: true }); }, UI.galat); }); };
  if ($('#fSetuju')) { $('#fSetuju').onclick = function () { T('album.setujui', { id: f.id, setuju: true }).then(function () { UI.tutup(); UI.toast('Foto disetujui.', 'g'); Router.tampilkan({ diam: true }); }, UI.galat); }; $('#fTolak').onclick = function () { T('album.setujui', { id: f.id, setuju: false }).then(function () { UI.tutup(); UI.toast('Foto ditolak.'); Router.tampilkan({ diam: true }); }, UI.galat); }; }
};

/* ======================= CHAT ======================= */
function htmlObrolan(d) {
  var uid = Sesi.boot.me.id, hariAkhir = '', h = '';
  if (!d.pesan.length) return UI.kosong('chat', 'Mulai obrolan keluarga', 'Pesan di sini hanya terlihat oleh anggota keluarga.');
  d.pesan.forEach(function (m) {
    var hari = tglIso(new Date(m.waktu)); if (hari !== hariAkhir) { hariAkhir = hari; h += '<div class="hari">' + (hari === tglIso() ? 'Hari ini' : fmtTgl(hari)) + '</div>'; }
    var a = anggota(m.pengirim), saya = m.pengirim === uid;
    h += '<div class="gel' + (saya ? ' saya' : '') + '" style="--c:' + esc(a.warna) + '">' + (saya ? '' : '<div class="nm">' + esc(a.panggilan) + '</div>') + esc(m.isi) + '<div class="w">' + esc(fmtJam(m.waktu)) + (saya ? ic(m.dibacaN ? 'checks' : 'tick', 's') : '') + '</div></div>';
  });
  return h;
}
Router.daftar('chat', {
  judul: 'Chat Keluarga', anak: true,
  muat: function () { return [['pesan.list', {}]]; },
  render: function (ctx) {
    return Q('pesan.list', {}, { ttl: 8000 }).then(function (d) {
      if (ctx.basi()) return;
      var b = Sesi.boot;
      var h = judulHal('Chat Keluarga', b.anggota.length + ' anggota') + '<div class="card st" style="padding:12px"><div class="kepala" style="margin-bottom:8px">Anggota<small>ketuk untuk menelepon</small></div><div style="display:flex;gap:14px;overflow-x:auto">' +
        b.anggota.filter(function (a) { return a.id !== b.me.id; }).map(function (a) { return '<a style="text-align:center;flex:none;width:60px" ' + (a.hp ? 'href="tel:' + esc(a.hp) + '"' : 'href="#/chat" onclick="UI.toast(\'Nomor HP ' + esc(a.panggilan) + ' belum diisi.\',\'o\');return false"') + '>' + avatar(a, 'l') + '<div class="kecil tebal" style="margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(a.panggilan) + '</div>' + (a.hp ? '<span class="pill g" style="padding:2px 6px">' + ic('phone', 's') + '</span>' : '') + '</a>'; }).join('') + '</div></div>' +
        '<div class="obrolan" id="obrolan">' + htmlObrolan(d) + '</div>' +
        (b.akses.kirimPesan ? '<form class="tulis" id="fChat"><input class="inp" id="tulisPesan" name="isi" maxlength="1000" placeholder="Tulis pesan untuk keluarga…" autocomplete="off"><button class="btn g" aria-label="Kirim">' + ic('send') + '</button></form>' : '<div class="tip" style="position:fixed;left:16px;right:16px;bottom:calc(var(--nav) + 12px)">' + ic('info', 's') + '<span>Kamu bisa membaca pesan keluarga. Mengirim pesan tersedia untuk anak besar dan orang tua.</span></div>');
      ctx.el.innerHTML = h;
      ctx.nanti(function () { Chat.pasang(d); });
    });
  },
  perbarui: function () {
    Q('pesan.list', {}, { ttl: 8000 }).then(function (d) {
      var el = $('#obrolan'); if (!el) return;
      var bawah = window.innerHeight + window.scrollY >= document.body.scrollHeight - 120;
      el.innerHTML = htmlObrolan(d); if (bawah) window.scrollTo(0, document.body.scrollHeight);
      Chat.baca(d);
    });
  }
});
var Chat = {
  pasang: function (d) {
    var turun = function () { window.scrollTo(0, document.body.scrollHeight); }; turun(); setTimeout(turun, 400); Chat.baca(d);
    var f = $('#fChat'); if (!f) return;
    f.onsubmit = function (e) {
      e.preventDefault(); var isi = f.isi.value.trim(); if (!isi) return;
      var uid = Sesi.boot.me.id, el = $('#obrolan'), tmp = document.createElement('div');
      tmp.className = 'gel saya'; tmp.style.opacity = '.6'; tmp.innerHTML = esc(isi) + '<div class="w">' + ic('clock', 's') + '</div>'; if ($('.kosong', el)) el.innerHTML = ''; el.appendChild(tmp);
      f.isi.value = ''; window.scrollTo(0, document.body.scrollHeight);
      T('pesan.kirim', { isi: isi }, { sesudah: [['pesan.list', {}]], diam: true }).then(function () { Router.segarkanDiam(); }, function (er) { tmp.remove(); f.isi.value = isi; UI.galat(er); });
    };
  },
  baca: function (d) { if (d.pesan.some(function (m) { return !m.dibacaSaya; })) T('pesan.baca', {}, { diam: true, ringan: true }).then(function () { Shell.lencana(null, 0); }).catch(function () { }); }
};

/* ======================= KALENDER ======================= */
var KAT = { keluarga: ['#25D366', 'Keluarga'], sekolah: ['#2D7FF9', 'Sekolah'], kesehatan: ['#EF4444', 'Kesehatan'], pengingat: ['#F59E0B', 'Pengingat'], ultah: ['#EC4899', 'Ulang tahun'] };
Router.daftar('kalender', {
  judul: 'Kalender', anak: true,
  muat: function (q) { return [['acara.list', { bulan: (q && q.bulan) || tglIso().slice(0, 7) }]]; },
  render: function (ctx) {
    var bulan = (ctx.q.bulan || tglIso().slice(0, 7)), st = HST.kal = HST.kal || {};
    return Q('acara.list', { bulan: bulan }).then(function (d) {
      if (ctx.basi()) return;
      var b = Sesi.boot, th = +bulan.slice(0, 4), bl = +bulan.slice(5) - 1, awal = new Date(th, bl, 1), mulai = (awal.getDay() + 6) % 7, jml = new Date(th, bl + 1, 0).getDate();
      var per = {}; d.acara.forEach(function (a) { (per[a.tanggal] = per[a.tanggal] || []).push(a); });
      var pilih = st.tgl && st.tgl.slice(0, 7) === bulan ? st.tgl : '';
      var sebelum = tglIso(new Date(th, bl - 1, 1)).slice(0, 7), sesudah = tglIso(new Date(th, bl + 1, 1)).slice(0, 7);
      var h = judulHal('Kalender Keluarga', 'Acara, jadwal sekolah, dan ulang tahun.', b.akses.ubahKalender ? '<button class="btn g" data-aksi="tambahAcara" data-t="' + (pilih || '') + '">' + ic('plus') + ' Tambah</button>' : '');
      h += '<div class="dua"><div class="card st"><div class="kepala"><span style="display:flex;gap:8px;align-items:center"><span class="ico s" style="--c:#2D7FF9">' + ic('cal', 's') + '</span>' + BULAN[bl] + ' ' + th + '</span><span style="display:flex;gap:6px"><a class="ibtn" style="width:34px;height:34px" href="#/kalender?bulan=' + sebelum + '" aria-label="Bulan sebelumnya">' + ic('chevl', 's') + '</a><a class="ibtn" style="width:34px;height:34px" href="#/kalender?bulan=' + sesudah + '" aria-label="Bulan berikutnya">' + ic('chev', 's') + '</a></span></div>' +
        '<div class="kal">' + ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map(function (x) { return '<div class="h">' + x + '</div>'; }).join('');
      for (var i = 0; i < mulai; i++) h += '<span></span>';
      for (var t = 1; t <= jml; t++) {
        var tg = bulan + '-' + ('0' + t).slice(-2), ev = per[tg] || [];
        h += '<button class="' + (tg === tglIso() ? 'ini' : '') + (tg === pilih ? ' pilih' : '') + '" data-aksi="pilihTgl" data-t="' + tg + '">' + t + (ev.length ? '<span class="dot">' + ev.slice(0, 3).map(function (a) { return '<i style="--c:' + (KAT[a.kategori] || KAT.keluarga)[0] + '"></i>'; }).join('') + '</span>' : '') + '</button>';
      }
      h += '</div><div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:10px">' + Object.keys(KAT).map(function (k) { return '<span class="mut kecil" style="display:flex;align-items:center;gap:4px"><i style="width:8px;height:8px;border-radius:50%;background:' + KAT[k][0] + '"></i>' + KAT[k][1] + '</span>'; }).join('') + '</div></div>';
      var tampil = pilih ? (per[pilih] || []) : d.acara;
      h += '<div class="card st" style="--i:1"><div class="kepala">' + (pilih ? fmtTgl(pilih) : 'Acara bulan ini') + (pilih ? '<button class="pill a" data-aksi="pilihTgl" data-t="">Semua</button>' : '<small>' + d.acara.length + ' acara</small>') + '</div>' +
        (tampil.length ? tampil.map(function (a) { var k = KAT[a.kategori] || KAT.keluarga; return '<button class="row" data-aksi="lihatAcara" data-id="' + esc(a.id) + '"><span class="ico s" style="--c:' + k[0] + '">' + ic(a.kategori === 'ultah' ? 'cake' : a.kategori === 'sekolah' ? 'school' : 'cal', 's') + '</span><span class="grow"><b>' + esc(a.judul) + '</b><span class="mut">' + esc(fmtTgl(a.tanggal)) + (a.jam ? ' · ' + esc(a.jam) : '') + (a.pembuatNama ? ' · dibuat ' + esc(a.pembuatNama) : '') + '</span></span><span class="pill" style="background:' + k[0] + '22;color:' + k[0] + '">' + k[1] + '</span></button>'; }).join('')
          : UI.kosong('cal', 'Tidak ada acara', pilih ? 'Belum ada acara di tanggal ini.' : 'Tambahkan jadwal keluarga.', b.akses.ubahKalender ? '<button class="btn g" data-aksi="tambahAcara" data-t="' + pilih + '">' + ic('plus') + ' Tambah acara</button>' : '')) + '</div></div>';
      ctx.el.innerHTML = h;
    });
  }
});
AKSI.pilihTgl = function (b) { HST.kal = HST.kal || {}; HST.kal.tgl = HST.kal.tgl === b.dataset.t ? '' : b.dataset.t; Router.tampilkan({ diam: true }); };
function formAcara(a, tgl) {
  return '<form id="fAcara" style="margin-top:12px"><label class="field"><span>Judul acara</span><input class="inp" name="judul" required maxlength="100" autofocus value="' + esc(a ? a.judul : '') + '" placeholder="Contoh: Imunisasi adik"><span class="err"></span></label>' +
    '<div class="grid2"><label class="field"><span>Tanggal</span><input class="inp" type="date" name="tanggal" required value="' + esc(a ? a.tanggal : (tgl || tglIso())) + '"><span class="err"></span></label><label class="field"><span>Jam (opsional)</span><input class="inp" type="time" name="jam" value="' + esc(a ? a.jam : '') + '"></label></div>' +
    '<div class="field"><span>Kategori</span><div class="pilihan">' + Object.keys(KAT).filter(function (k) { return k !== 'ultah'; }).map(function (k, i) { return '<label><input type="radio" name="kategori" value="' + k + '"' + ((a ? a.kategori === k : !i) ? ' checked' : '') + '><span>' + KAT[k][1] + '</span></label>'; }).join('') + '</div></div>' +
    '<label class="field"><span>Ingatkan berapa hari sebelumnya</span><select class="inp" name="pengingat_hari">' + [0, 1, 2, 3, 7].map(function (n) { return '<option value="' + n + '"' + (String(a ? a.pengingat_hari : 1) === String(n) ? ' selected' : '') + '>' + (n ? n + ' hari sebelumnya' : 'Hanya di hari H') + '</option>'; }).join('') + '</select></label>' +
    '<label class="field"><span>Catatan</span><textarea class="inp" name="catatan" maxlength="300">' + esc(a ? a.catatan : '') + '</textarea></label><button class="btn g pnh" data-sibuk="Menyimpan…">Simpan acara</button></form>';
}
function simpanAcara(f, id) {
  var d = formData(f); if (id) d.id = id;
  return UI.sibuk($('button.btn', f), T('acara.simpan', d)).then(function () { UI.tutup(); UI.toast('Acara tersimpan. Semua anggota diberi tahu.', 'g'); var bl = d.tanggal.slice(0, 7); if (Router.saat === 'kalender' && (Router.parse().q.bulan || tglIso().slice(0, 7)) === bl) Router.tampilkan({ diam: true }); else Router.ke('kalender', { bulan: bl }); }, function (er) { tandaiSalah(f, er); });
}
AKSI.tambahAcara = function (b) { UI.lembar('<h2>Acara baru</h2>' + formAcara(null, b.dataset.t)); $('#fAcara').onsubmit = function (e) { e.preventDefault(); simpanAcara(this); }; };
AKSI.lihatAcara = function (b) {
  var r = Router.parse(), c = Data.c[Data.kunci('acara.list', { bulan: r.q.bulan || tglIso().slice(0, 7) })], a = c && c.d.acara.filter(function (x) { return x.id === b.dataset.id; })[0]; if (!a) return;
  var bs = Sesi.boot, bisa = !a.otomatis && bs.akses.ubahKalender && (bs.admin || a.pembuat === bs.me.id);
  UI.lembar('<h2>' + esc(a.judul) + '</h2><p class="mut">' + esc(HARI[new Date(a.tanggal + 'T00:00:00').getDay()]) + ', ' + esc(fmtTgl(a.tanggal)) + (a.jam ? ' · pukul ' + esc(a.jam) : '') + '</p>' + (a.catatan ? '<p style="margin-top:10px">' + esc(a.catatan) + '</p>' : '') +
    (a.otomatis ? '<p class="tip" style="margin-top:12px">' + ic('cake', 's') + '<span>Ulang tahun diambil otomatis dari tanggal lahir di profil.</span></p>' : '<p class="mut kecil" style="margin-top:10px">Dibuat oleh ' + esc(a.pembuatNama || '') + '</p>') +
    (bisa ? '<div class="btns"><button class="btn lem" id="aHapus">' + ic('trash') + ' Hapus</button><button class="btn g" id="aUbah">' + ic('edit') + ' Ubah</button></div>' : ''));
  if (bisa) {
    $('#aUbah').onclick = function () { UI.lembar('<h2>Ubah acara</h2>' + formAcara(a)); $('#fAcara').onsubmit = function (e) { e.preventDefault(); simpanAcara(this, a.id); }; };
    $('#aHapus').onclick = function () { UI.konfirm('Hapus acara ini?', a.judul, 'Hapus', 'r').then(function (y) { if (y) T('acara.hapus', { id: a.id }).then(function () { UI.toast('Acara dihapus.'); Router.tampilkan({ diam: true }); }, UI.galat); }); };
  }
};

/* ======================= BELANJA ======================= */
Router.daftar('belanja', {
  judul: 'Daftar Belanja', anak: true,
  muat: function () { return [['belanja.list', {}]]; },
  render: function (ctx) {
    return Q('belanja.list').then(function (d) {
      if (ctx.basi()) return;
      var n = d.barang.length, beli = d.barang.filter(function (x) { return x.status === 'dibeli'; }).length, pct = n ? Math.round(beli / n * 100) : 0;
      var h = judulHal('Daftar Belanja', n + ' barang · ' + beli + ' sudah dibeli');
      h += '<div class="dua"><div><form class="card st" id="fBelanja"><div style="display:flex;gap:8px;margin-bottom:8px"><input class="inp" name="barang" maxlength="80" placeholder="+ Tambah barang…" required style="flex:2"><input class="inp" name="jumlah" maxlength="30" placeholder="Jumlah" style="flex:1"></div>' +
        '<div style="display:flex;gap:8px"><select class="inp" name="kategori" style="flex:1">' + ['Bahan Pokok', 'Sayur & Buah', 'Kebersihan', 'Kebutuhan Anak', 'Kebutuhan Rumah', 'Lainnya'].map(function (k) { return '<option>' + k + '</option>'; }).join('') + '</select><button class="btn g" data-sibuk="…">' + ic('plus') + ' Tambah</button></div></form>' +
        '<div class="card st" style="--i:1"><div class="kepala">Progres belanja<span class="pill g">' + pct + '%</span></div>' + bar(pct) + (beli ? '<div class="btns"><button class="btn lem s" data-aksi="bersihBelanja">' + ic('trash', 's') + ' Hapus yang sudah dibeli</button></div>' : '') + '</div></div><div>';
      if (!n) h += '<div class="card st">' + UI.kosong('basket', 'Daftar belanja kosong', 'Tambahkan kebutuhan rumah tangga di atas.') + '</div>';
      var grup = {}; d.barang.forEach(function (x) { (grup[x.kategori] = grup[x.kategori] || []).push(x); });
      Object.keys(grup).sort().forEach(function (k, i) {
        h += '<div class="card st" style="--i:' + (i + 2) + '"><div class="kepala">' + esc(k) + '<small>' + grup[k].length + '</small></div>' + grup[k].sort(function (a, b) { return (a.status === 'dibeli') - (b.status === 'dibeli'); }).map(function (x) {
          var on = x.status === 'dibeli';
          return '<button class="row' + (on ? ' coret' : '') + '" data-aksi="centangBelanja" data-id="' + esc(x.id) + '"><span class="cek' + (on ? ' on' : '') + '">' + (on ? ic('tick', 's') : '') + '</span><span class="grow"><b>' + esc(x.barang) + (x.jumlah ? ' · ' + esc(x.jumlah) : '') + '</b><span class="mut">' + (on ? 'Dibeli ' + esc(x.dibeliNama) : 'Dicatat ' + esc(x.pencatatNama)) + '</span></span><span class="pill ' + (on ? 'g' : 'o') + '">' + (on ? 'Sudah dibeli' : 'Belum dibeli') + '</span></button>';
        }).join('') + '</div>';
      });
      ctx.el.innerHTML = h + '</div></div>';
      ctx.nanti(function () {
        $('#fBelanja').onsubmit = function (e) { e.preventDefault(); var f = this, dd = formData(f); UI.sibuk($('button', f), T('belanja.simpan', dd, { sesudah: [['belanja.list', {}]] })).then(function () { Router.tampilkan({ diam: true }); setTimeout(function () { var i = $('#fBelanja [name=barang]'); if (i) i.focus(); }, 50); }, UI.galat); };
      });
    });
  }
});
AKSI.centangBelanja = function (b) {
  var cek = $('.cek', b), on = !cek.classList.contains('on'); cek.classList.toggle('on', on); cek.innerHTML = on ? ic('tick', 's') : ''; b.classList.toggle('coret', on);
  T('belanja.centang', { id: b.dataset.id }, { sesudah: [['belanja.list', {}]], diam: true }).then(function () { Router.segarkanDiam(); }, function (e) { UI.galat(e); Router.tampilkan({ diam: true }); });
};
AKSI.bersihBelanja = function () {
  var c = Data.c[Data.kunci('belanja.list', {})], ids = c ? c.d.barang.filter(function (x) { return x.status === 'dibeli'; }).map(function (x) { return x.id; }) : [];
  UI.konfirm('Hapus ' + ids.length + ' barang yang sudah dibeli?', '', 'Hapus', 'r').then(function (y) { if (y) T('belanja.hapus', { id: ids }, { sesudah: [['belanja.list', {}]] }).then(function () { Router.tampilkan({ diam: true }); }, UI.galat); });
};

/* ======================= LAPORAN ======================= */
Router.daftar('laporan', {
  judul: 'Laporan', anak: true, admin: true,
  muat: function () { return [['laporan.data', {}]]; },
  render: function (ctx) {
    var st = HST.lap = HST.lap || { f: 'semua' };
    return Q('laporan.data').then(function (d) {
      if (ctx.basi()) return;
      Laporan.d = d;
      var mx = Math.max.apply(null, d.minggu.map(function (w) { return Math.max(w.selesai, w.tidak + w.terlambat); }).concat([4]));
      var h = judulHal('Laporan Keluarga', 'Ringkasan tugas 8 minggu terakhir, otomatis untuk Ayah dan Ibu.', '<button class="btn lem noprint" onclick="window.print()">' + ic('printer') + ' PDF</button>');
      h += '<div class="grid3 st" style="margin-bottom:14px"><div class="card stat"><b>' + d.total.selesai + '</b><span>Tugas selesai</span></div><div class="card stat" style="--c:#EF4444"><b>' + d.total.tidak + '</b><span>Tidak selesai</span></div><div class="card stat" style="--c:#F59E0B"><b>' + d.total.terlambat + '</b><span>Terlambat</span></div></div>';
      h += '<div class="dua"><div class="card st" style="--i:1"><div class="kepala">Performa Mingguan<span class="pill g">' + d.total.persen + '% selesai</span></div><svg viewBox="0 0 320 170" style="width:100%">' +
        [0, .5, 1].map(function (g) { return '<line x1="0" x2="320" y1="' + (140 - g * 120) + '" y2="' + (140 - g * 120) + '" stroke="var(--line)" stroke-dasharray="3 4"/>'; }).join('') +
        d.minggu.map(function (w, i) {
          var x = 10 + i * (300 / d.minggu.length), bw = Math.min(14, 300 / d.minggu.length / 2.6), h1 = w.selesai / mx * 120, h2 = (w.tidak + w.terlambat) / mx * 120;
          return '<rect x="' + x + '" y="' + (140 - h1) + '" width="' + bw + '" height="' + h1 + '" rx="4" fill="#25D366"><animate attributeName="height" from="0" to="' + h1 + '" dur=".8s" begin="' + i * .06 + 's" fill="freeze"/><animate attributeName="y" from="140" to="' + (140 - h1) + '" dur=".8s" begin="' + i * .06 + 's" fill="freeze"/></rect>' +
            '<rect x="' + (x + bw + 3) + '" y="' + (140 - h2) + '" width="' + bw + '" height="' + h2 + '" rx="4" fill="#EF4444"><animate attributeName="height" from="0" to="' + h2 + '" dur=".8s" begin="' + (i * .06 + .1) + 's" fill="freeze"/><animate attributeName="y" from="140" to="' + (140 - h2) + '" dur=".8s" begin="' + (i * .06 + .1) + 's" fill="freeze"/></rect>' +
            '<text x="' + (x + bw) + '" y="160" text-anchor="middle" font-size="10" font-weight="700" fill="var(--mut)">' + w.label + '</text>';
        }).join('') + '</svg><div class="mut kecil" style="display:flex;gap:14px;justify-content:center"><span>● <span style="color:#25D366">Selesai</span></span><span>● <span style="color:#EF4444">Tidak selesai / terlambat</span></span></div></div>';
      h += '<div class="card st" style="--i:2"><div class="kepala">Per anggota</div>' + d.perAnggota.filter(function (a) { return a.selesai + a.tidak + a.terlambat + a.belum; }).map(function (a) {
        return '<div class="row">' + avatar(anggota(a.id), 's') + '<span class="grow"><b>' + esc(a.nama) + '</b><span class="mut">' + a.selesai + ' selesai · ' + a.tidak + ' tidak · ' + a.terlambat + ' terlambat · ' + a.belum + ' menunggu</span>' + bar(a.persen) + '</span><b>' + a.persen + '%</b></div>';
      }).join('') + '</div></div>';
      if (d.alasan.length) h += '<div class="card st" style="--i:3"><div class="kepala">Alasan tidak selesai<small>terbaru</small></div>' + d.alasan.map(function (a) { return '<div class="row"><span class="ico s" style="--c:#EF4444">' + ic('x', 's') + '</span><span class="grow"><b>' + esc(a.nama) + ' · ' + esc(a.judul) + '</b><span class="mut">' + esc(a.alasan) + ' · ' + esc(relatif(a.waktu)) + '</span></span></div>'; }).join('') + '</div>';
      var rows = d.tugas.filter(function (t) { return st.f === 'semua' || t.status === st.f; });
      h += '<div class="card st" style="--i:4"><div class="kepala">Daftar tugas<small>' + rows.length + ' baris</small></div><div class="chips">' + [['semua', 'Semua'], ['selesai', 'Selesai'], ['belum', 'Menunggu'], ['terlambat', 'Terlambat'], ['tidak', 'Tidak selesai']].map(function (c) { return '<button class="chip' + (st.f === c[0] ? ' on' : '') + '" data-aksi="filterLap" data-f="' + c[0] + '">' + c[1] + '</button>'; }).join('') + '</div>' +
        '<div class="tabelwrap"><table><thead><tr><th>Tugas</th><th>Siapa</th><th>Status</th><th>Waktu</th></tr></thead><tbody>' + (rows.length ? rows.map(function (t) { return '<tr><td>' + esc(t.judul) + (t.alasan ? '<div class="mut kecil">' + esc(t.alasan) + '</div>' : '') + '</td><td>' + esc(t.nama) + '</td><td>' + pilStatus(t.status) + '</td><td class="mut">' + esc(fmtTgl(t.selesai_pada || t.batas)) + '</td></tr>'; }).join('') : '<tr><td colspan="4" class="mut">Tidak ada data.</td></tr>') + '</tbody></table></div>' +
        '<div class="btns noprint"><button class="btn lem" data-aksi="unduhCsv">' + ic('download') + ' Unduh Excel (CSV)</button><button class="btn lem" onclick="window.print()">' + ic('printer') + ' Simpan PDF</button></div></div>';
      ctx.el.innerHTML = h;
    });
  }
});
var Laporan = {};
AKSI.filterLap = function (b) { HST.lap.f = b.dataset.f; Router.tampilkan({ diam: true }); };
AKSI.unduhCsv = function () {
  var d = Laporan.d; if (!d) return;
  var q = function (v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; };
  var csv = [['Tugas', 'Anggota', 'Status', 'Batas', 'Dilaporkan', 'Alasan'].map(q).join(';')].concat(d.tugas.map(function (t) { return [t.judul, t.nama, t.status, t.batas, t.selesai_pada, t.alasan].map(q).join(';'); })).join('\r\n');
  var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' })); a.download = 'laporan-tugas-' + tglIso() + '.csv'; document.body.appendChild(a); a.click(); a.remove();
};

/* ======================= NOTIFIKASI ======================= */
var IKON_NOTIF = { tugas: ['list', '#2D7FF9'], tugas_selesai: ['tick', '#25D366'], tugas_tidak: ['x', '#EF4444'], prestasi: ['award', '#F59E0B'], zona: ['map', '#128C7E'], verif_ok: ['camera', '#25D366'], verif_tolak: ['camera', '#EF4444'], sos: ['alert', '#EF4444'], keamanan: ['shield', '#1E2A38'], acara: ['cal', '#F59E0B'], album: ['image', '#2D7FF9'], laporan: ['chart', '#1E2A38'] };
Router.daftar('notif', {
  judul: 'Notifikasi', anak: true,
  muat: function () { return [['notif.list', {}]]; },
  render: function (ctx) {
    return Q('notif.list', {}, { ttl: 5000 }).then(function (d) {
      if (ctx.basi()) return;
      var belum = d.notif.filter(function (n) { return !n.dibaca; }).length;
      var h = judulHal('Notifikasi', belum ? belum + ' belum dibaca' : 'Semua sudah dibaca', belum ? '<button class="btn lem" data-aksi="bacaSemua">' + ic('checks') + ' Tandai dibaca</button>' : '');
      h += '<div class="card st">' + (d.notif.length ? d.notif.map(function (n) { var k = IKON_NOTIF[n.jenis] || ['bell', '#2D7FF9']; return '<a class="row" href="#/' + esc(n.link || 'beranda') + '" style="' + (n.dibaca ? 'opacity:.62' : '') + '"><span class="ico s" style="--c:' + k[1] + '">' + ic(k[0], 's') + '</span><span class="grow"><b>' + esc(n.judul) + '</b>' + (n.pesan ? '<span class="mut">' + esc(n.pesan) + '</span>' : '') + '<span class="mut kecil" style="display:block">' + esc(relatif(n.dibuat)) + '</span></span>' + (n.dibaca ? '' : '<span class="pill g">baru</span>') + '</a>'; }).join('')
        : UI.kosong('bell', 'Belum ada notifikasi', 'Kabar tugas, lokasi, dan pencapaian muncul di sini.')) + '</div>';
      ctx.el.innerHTML = h;
      if (belum) ctx.nanti(function () { setTimeout(function () { T('notif.baca', {}, { diam: true, ringan: true }).then(function () { Shell.lencana(0); var c = Data.c[Data.kunci('notif.list', {})]; if (c) c.basi = true; }).catch(function () { }); }, 1500); });
    });
  }
});
AKSI.bacaSemua = function () { T('notif.baca', {}, { sesudah: [['notif.list', {}]] }).then(function () { Shell.lencana(0); Router.tampilkan({ diam: true }); }, UI.galat); };

/* ======================= PROFIL ======================= */
var BARIS_PROFIL = [['panggilan', 'Nama panggilan', 'user', 'text'], ['nama', 'Nama lengkap', 'user', 'text'], ['hp', 'Nomor HP', 'phone', 'tel'], ['email', 'Email', 'chat', 'email'], ['tgl_lahir', 'Tanggal lahir', 'cake', 'date'], ['alamat', 'Alamat', 'home', 'text'], ['kontak_darurat', 'Kontak darurat', 'alert', 'text']];
Router.daftar('profil', {
  judul: 'Profil Saya', anak: true,
  muat: function () { return [['profil.data', {}]]; },
  render: function (ctx) {
    return Q('profil.data').then(function (d) {
      if (ctx.basi()) return;
      var p = d.profil, tema = bacaLokal('rk_tema') || 'otomatis';
      var h = '<div class="card st" style="text-align:center;margin-top:10px"><button data-aksi="fotoProfil" style="position:relative;display:inline-block" aria-label="Ganti foto">' + avatar(p, 'xl') + '<span class="ico s" style="--c:#2D7FF9;position:absolute;right:-4px;bottom:-4px;border:3px solid var(--card);border-radius:50%">' + ic('camera', 's') + '</span></button>' +
        '<h2 style="font-size:22px;margin-top:12px">' + esc(p.panggilan) + (p.nama && p.nama !== p.panggilan ? ' <span class="mut" style="font-size:15px">(' + esc(p.nama) + ')</span>' : '') + '</h2><p class="mut">' + esc(p.peranLabel) + ' · Level ' + esc(d.level.nama) + '</p>' +
        '<div style="display:flex;gap:6px;justify-content:center;flex-wrap:wrap;margin-top:10px">' + d.lencana.map(function (l) { return '<span class="pill b">' + ic(l.ikon || 'award', 's') + esc(l.nama) + '</span>'; }).join('') + '<span class="pill g">' + ic('trophy', 's') + d.poin + ' poin</span></div></div>';
      h += '<div class="dua"><div class="card st" style="--i:1"><div class="kepala">Informasi Pribadi</div>' + BARIS_PROFIL.map(function (r) { return '<button class="row" data-aksi="ubahProfil" data-k="' + r[0] + '"><span class="ico s lem">' + ic(r[2], 's') + '</span><span class="grow"><b>' + r[1] + '</b><span class="mut">' + esc(r[0] === 'tgl_lahir' && p[r[0]] ? fmtTgl(p[r[0]]) : p[r[0]] || 'Belum diisi') + '</span></span>' + ic('chev') + '</button>'; }).join('') +
        '<button class="row" data-aksi="ubahWarna"><span class="ico s" style="--c:' + esc(p.warna) + '">' + ic('heart', 's') + '</span><span class="grow"><b>Warna avatar</b></span>' + ic('chev') + '</button></div>';
      h += '<div><div class="card st" style="--i:2"><div class="kepala">Keamanan & Privasi</div>' +
        '<label class="row" style="cursor:pointer"><span class="ico s" style="--c:#128C7E">' + ic('map', 's') + '</span><span class="grow"><b>Bagikan lokasi</b><span class="mut">Hanya terlihat Ayah & Ibu, saat aplikasi terbuka</span></span><span class="saklar"><input type="checkbox" id="izinLok"' + (p.izin_lokasi === 'ya' ? ' checked' : '') + '><i></i></span></label>' +
        '<button class="row" data-aksi="gantiPin"><span class="ico s" style="--c:#1E2A38">' + ic('key', 's') + '</span><span class="grow"><b>Ganti PIN</b><span class="mut">PIN 4 angka untuk masuk</span></span>' + ic('chev') + '</button></div>' +
        '<div class="card st" style="--i:3"><div class="kepala">Tampilan</div><div class="pilihan">' + [['otomatis', 'Otomatis'], ['terang', 'Terang'], ['gelap', 'Gelap']].map(function (t) { return '<label><input type="radio" name="tema" value="' + t[0] + '"' + (tema === t[0] ? ' checked' : '') + '><span>' + ic(t[0] === 'gelap' ? 'moon' : 'sun', 's') + t[1] + '</span></label>'; }).join('') + '</div>' +
        (PWA.bisa() && !PWA.terpasang() ? '<button class="row" style="margin-top:8px" onclick="PWA.pasang()"><span class="ico s" style="--c:#25D366">' + ic('install', 's') + '</span><span class="grow"><b>Pasang di layar utama</b></span>' + ic('chev') + '</button>' : '') + '</div>' +
        '<button class="btn r pnh st" data-aksi="keluar" style="--i:4">' + ic('logout') + ' Keluar</button><p class="mut kecil" style="text-align:center;margin-top:10px">RuangKeluarga v' + APP_VERSI + '</p></div></div>';
      ctx.el.innerHTML = h;
      ctx.nanti(function () {
        $('#izinLok').onchange = function () {
          var on = this.checked, el = this;
          if (on) { el.checked = false; return AKSI.izinLokasi(); }
          T('profil.izinLokasi', { izin: false }, { sesudah: [['auth.boot', {}]], lengkap: true }).then(function (r) { if (r.sesudah && r.sesudah[0].ok) Sesi.terapkanBoot(r.sesudah[0].data); Lokasi.henti(); UI.toast('Berbagi lokasi dihentikan.'); }, function (e) { el.checked = true; UI.galat(e); });
        };
        $$('[name=tema]').forEach(function (r) { r.onchange = function () { Tema.atur(r.value); }; });
      });
    });
  }
});
function setelahProfil() { return { sesudah: [['profil.data', {}], ['auth.boot', {}]], lengkap: true }; }
function terapkanProfil(res) { if (res.sesudah && res.sesudah[1] && res.sesudah[1].ok) Sesi.terapkanBoot(res.sesudah[1].data); }
AKSI.ubahProfil = function (b) {
  var r = BARIS_PROFIL.filter(function (x) { return x[0] === b.dataset.k; })[0], c = Data.c[Data.kunci('profil.data', {})], p = c ? c.d.profil : {};
  UI.lembar('<h2>Ubah ' + r[1].toLowerCase() + '</h2><form id="fProfil" style="margin-top:12px"><label class="field"><span>' + r[1] + '</span>' + (r[0] === 'alamat' ? '<textarea class="inp" name="' + r[0] + '" maxlength="200">' + esc(p[r[0]]) + '</textarea>' : '<input class="inp" type="' + r[3] + '" name="' + r[0] + '" value="' + esc(p[r[0]]) + '" autofocus' + (r[0] === 'hp' ? ' inputmode="tel" placeholder="08xxxxxxxxxx"' : '') + (r[0] === 'panggilan' ? ' required maxlength="30"' : '') + '>') + '<span class="err"></span></label><button class="btn g pnh" data-sibuk="Menyimpan…">Simpan</button></form>');
  $('#fProfil').onsubmit = function (e) { e.preventDefault(); var f = this; UI.sibuk($('button', f), T('profil.simpan', formData(f), setelahProfil())).then(function (res) { terapkanProfil(res); UI.tutup(); UI.toast('Profil tersimpan.', 'g'); Router.tampilkan({ diam: true }); }, function (er) { tandaiSalah(f, er); }); };
};
AKSI.ubahWarna = function () {
  UI.lembar('<h2>Warna avatar</h2><form id="fWarna" style="margin-top:12px">' + pilihWarna('warna', Sesi.boot.me.warna) + '<button class="btn g pnh" style="margin-top:16px" data-sibuk="Menyimpan…">Simpan</button></form>');
  $('#fWarna').onsubmit = function (e) { e.preventDefault(); var f = this; UI.sibuk($('button', f), T('profil.simpan', formData(f), setelahProfil())).then(function (res) { terapkanProfil(res); UI.tutup(); Router.tampilkan({ diam: true }); }, UI.galat); };
};
AKSI.fotoProfil = function () {
  Gambar.pilih(false).then(function (f) { if (!f) return; UI.toast('Mengunggah foto…', 'b'); return Gambar.kompres(f, 480, .82).then(function (u) { return T('profil.foto', { foto: u }, setelahProfil()); }).then(function (res) { terapkanProfil(res); UI.toast('Foto profil diperbarui.', 'g'); Router.tampilkan({ diam: true }); }); }).catch(UI.galat);
};
AKSI.gantiPin = function () {
  UI.lembar('<h2>Ganti PIN</h2><form id="fPin" style="margin-top:12px"><label class="field"><span>PIN lama</span><input class="inp" type="password" name="pinLama" inputmode="numeric" maxlength="4" pattern="\\d{4}" required autocomplete="current-password"><span class="err"></span></label>' +
    '<label class="field"><span>PIN baru</span><input class="inp" type="password" name="pinBaru" inputmode="numeric" maxlength="4" pattern="\\d{4}" required autocomplete="new-password"></label><label class="field"><span>Ulangi PIN baru</span><input class="inp" type="password" name="pin2" inputmode="numeric" maxlength="4" pattern="\\d{4}" required autocomplete="new-password"></label>' +
    '<p class="mut kecil" style="margin-bottom:12px">Setelah diganti, HP lain yang masih masuk dengan akunmu akan keluar otomatis.</p><button class="btn g pnh" data-sibuk="Menyimpan…">Simpan PIN baru</button></form>');
  $('#fPin').onsubmit = function (e) {
    e.preventDefault(); var f = this; if (f.pinBaru.value !== f.pin2.value) return UI.toast('PIN baru tidak sama.', 'r');
    UI.sibuk($('button', f), T('auth.gantiPin', { pinLama: f.pinLama.value, pinBaru: f.pinBaru.value }, { ringan: true })).then(function (d) { API.token = d.token; Sesi.simpanToken(d.token); UI.tutup(); UI.toast('PIN berhasil diganti.', 'g'); }, function (er) { tandaiSalah(f, er); });
  };
};

/* ======================= PENGATURAN (admin) ======================= */
var TAB_ATUR = [['anggota', 'Anggota & PIN', 'users'], ['zona', 'Zona Aman', 'shield'], ['notif', 'Notifikasi', 'bell'], ['keamanan', 'Keamanan & SOS', 'lock'], ['umum', 'Umum', 'gear']];
Router.daftar('pengaturan', {
  judul: 'Pengaturan', anak: true, admin: true,
  muat: function (q) {
    var t = (q && q.tab) || 'anggota';
    return { anggota: [['anggota.list', {}]], zona: [['peta.data', {}]], notif: [['pengaturan.data', {}]], keamanan: [['keamanan.log', {}], ['sos.list', {}]], umum: [['pengaturan.data', {}]] }[t] || [];
  },
  render: function (ctx) {
    var tab = ctx.q.tab || 'anggota', m = this.muat(ctx.q);
    return Promise.all(m.map(function (x) { return Q(x[0], x[1]); })).then(function (h) {
      if (ctx.basi()) return;
      var out = judulHal('Pengaturan & SOS', 'Kelola anggota, zona aman, notifikasi, dan keamanan.') + '<div class="chips st">' + TAB_ATUR.map(function (t) { return '<a class="chip' + (tab === t[0] ? ' on' : '') + '" href="#/pengaturan?tab=' + t[0] + '">' + t[1] + '</a>'; }).join('') + '</div>';
      out += ATUR[tab](h, ctx);
      ctx.el.innerHTML = out;
      if (ATUR[tab + 'Pasang']) ctx.nanti(function () { ATUR[tab + 'Pasang'](h); });
    });
  }
});
var LABEL_PERAN = { kepala: ['Kepala Keluarga', 'n'], istri: ['Istri', 't'], anak_besar: ['Anak Besar', 'b'], anak_kecil: ['Anak Kecil', 'b'] };
var ATUR = {
  anggota: function (h) {
    var me = Sesi.boot.me.id;
    return '<div class="tip st">' + ic('info', 's') + '<span>Reset PIN membuat PIN sementara 4 angka yang tampil sekali dan berlaku 24 jam. Anggota wajib membuat PIN baru saat masuk. Kamu tidak bisa mereset PIN-mu sendiri.</span></div>' +
      '<div class="card st"><div class="kepala">Anggota & Peran<small>' + h[0].anggota.filter(function (a) { return a.aktif; }).length + ' aktif</small></div>' + h[0].anggota.map(function (a) {
        var lp = LABEL_PERAN[a.peran] || ['-', 'a'];
        return '<div class="row" style="flex-wrap:wrap;' + (a.aktif ? '' : 'opacity:.55') + '">' + avatar(a) + '<span class="grow"><b>' + esc(a.panggilan) + (a.id === me ? ' (kamu)' : '') + '</b><span class="mut">' + esc(a.nama) + (a.hp ? ' · ' + esc(a.hp) : '') + '</span>' +
          '<span style="display:flex;gap:4px;flex-wrap:wrap;margin-top:4px"><span class="pill ' + lp[1] + '">' + lp[0] + '</span>' + (a.terkunci ? '<span class="pill r">' + ic('lock', 's') + 'Terkunci</span>' : '') + (a.pinSementaraAktif ? '<span class="pill o">PIN sementara aktif</span>' : a.wajibGanti ? '<span class="pill o">Wajib ganti PIN</span>' : '') + (a.izin_lokasi === 'ya' ? '<span class="pill g">' + ic('map', 's') + 'Lokasi</span>' : '') + (a.aktif ? '' : '<span class="pill a">Nonaktif</span>') + '</span></span>' +
          '<span style="display:flex;gap:6px">' + (a.terkunci ? '<button class="btn s b" data-aksi="bukaKunci" data-id="' + esc(a.id) + '">' + ic('unlock', 's') + '</button>' : '') + (a.id === me ? '' : '<button class="btn s" data-aksi="resetPin" data-id="' + esc(a.id) + '" data-sibuk="…">Reset PIN</button>') + '<button class="btn s lem" data-aksi="ubahAnggota" data-id="' + esc(a.id) + '" aria-label="Ubah">' + ic('edit', 's') + '</button></span></div>';
      }).join('') + '<button class="btn lem pnh" style="margin-top:10px" data-aksi="ubahAnggota">' + ic('plus') + ' Tambah anggota</button></div>';
  },
  zona: function (h) {
    var d = h[0];
    return '<div class="card st"><div class="kepala">Zona Aman<small>notifikasi otomatis saat tiba/keluar</small></div><div class="peta" id="petaZona" style="height:260px;margin-bottom:10px"></div>' +
      (d.zona.length ? d.zona.map(function (z) { return '<div class="row"><span class="ico s" style="--c:#25D366">' + ic(z.ikon === 'school' ? 'school' : 'home', 's') + '</span><span class="grow"><b>' + esc(z.nama) + '</b><span class="mut">Radius ' + z.radius + ' m · ' + z.lat.toFixed(5) + ', ' + z.lng.toFixed(5) + '</span></span><button class="btn s lem" data-aksi="ubahZona" data-id="' + esc(z.id) + '">Atur</button></div>'; }).join('') : UI.kosong('shield', 'Belum ada zona aman', 'Tambahkan Rumah, Sekolah, atau tempat les.')) +
      '<button class="btn g pnh" style="margin-top:10px" data-aksi="ubahZona">' + ic('plus') + ' Tambah zona</button><p class="tip" style="margin-top:12px">' + ic('info', 's') + '<span>Akurasi GPS terbaik aktif untuk zona radius 10 m. Paling tepat bila titik diambil saat berdiri di lokasi itu.</span></p></div>';
  },
  zonaPasang: function (h) { Peta.gambar('petaZona', { zona: h[0].zona, anggota: [] }); },
  notif: function (h) {
    var d = h[0];
    return '<div class="card st"><div class="kepala">Notifikasi dalam aplikasi<span class="pill g">Aktif</span></div><p class="mut kecil">Semua kabar (tugas, lokasi, pencapaian, SOS, laporan mingguan) selalu tampil di ikon lonceng.</p></div>' +
      '<form class="card st" id="fNotif" style="--i:1"><div class="kepala">WhatsApp (Fonnte)<small>opsional</small></div>' +
      '<label class="row" style="cursor:pointer;border:0"><span class="grow"><b>Kirim juga lewat WhatsApp</b><span class="mut">Butuh akun & token Fonnte. Nomor HP anggota diisi di profil.</span></span><span class="saklar"><input type="checkbox" name="notif_wa_aktif"' + (d.notif_wa_aktif ? ' checked' : '') + '><i></i></span></label>' +
      '<label class="field"><span>Token Fonnte ' + (d.fonnte.ada ? '<span class="pill g">tersimpan: ' + esc(d.fonnte.samaran) + '</span>' : '<span class="pill a">belum diisi</span>') + '</span><input class="inp" type="password" name="fonnte_token" autocomplete="off" placeholder="' + (d.fonnte.ada ? 'Kosongkan bila tidak diubah' : 'Tempel token dari fonnte.com') + '"></label>' +
      '<div class="field"><span>Kejadian yang dikirim ke WhatsApp</span>' + Object.keys(d.event).map(function (k) { return '<label class="row" style="cursor:pointer;padding:8px 0"><span class="grow">' + esc(d.event[k]) + '</span><span class="saklar"><input type="checkbox" name="m_' + k + '"' + (d.matriks[k] ? ' checked' : '') + '><i></i></span></label>'; }).join('') + '</div>' +
      '<label class="row" style="cursor:pointer"><span class="grow"><b>Email saat SOS</b><span class="mut">Ke email Ayah/Ibu yang diisi di profil</span></span><span class="saklar"><input type="checkbox" name="email_sos_aktif"' + (d.email_sos_aktif ? ' checked' : '') + '><i></i></span></label>' +
      '<div class="btns"><button type="button" class="btn lem" data-aksi="tesWa">' + ic('send') + ' Kirim tes WA</button><button class="btn g" data-sibuk="Menyimpan…">Simpan</button></div>' + (d.fonnte.ada ? '<button type="button" class="linkbtn" data-aksi="hapusToken" style="color:var(--rt)">Hapus token Fonnte</button>' : '') + '</form>';
  },
  notifPasang: function (h) {
    $('#fNotif').onsubmit = function (e) {
      e.preventDefault(); var f = this, d = formData(f), m = {};
      Object.keys(h[0].event).forEach(function (k) { m[k] = !!d['m_' + k]; });
      UI.sibuk($('button.g', f), T('pengaturan.simpan', { notif_wa_aktif: !!d.notif_wa_aktif, email_sos_aktif: !!d.email_sos_aktif, fonnte_token: d.fonnte_token || '', matriks: m }, { sesudah: [['pengaturan.data', {}]] })).then(function () { UI.toast('Pengaturan notifikasi tersimpan.', 'g'); Router.tampilkan({ diam: true }); }, UI.galat);
    };
  },
  keamanan: function (h) {
    var log = h[0].log, sos = h[1].sos, aktif = sos.filter(function (s) { return s.status === 'aktif'; });
    var LJ = { reset_pin: 'Reset PIN', akun_terkunci: 'Akun terkunci', ganti_pin: 'Ganti PIN', buka_kunci: 'Buka kunci', pemulihan: 'Kode pemulihan dipakai', tambah_anggota: 'Anggota ditambah', ubah_peran: 'Peran diubah', izin_lokasi: 'Izin lokasi', setup: 'Pemasangan', reset_pin_darurat: 'Reset PIN darurat', kode_pemulihan_baru: 'Kode pemulihan baru', ubah_pengaturan: 'Pengaturan diubah', nonaktifkan: 'Dinonaktifkan', aktifkan: 'Diaktifkan' };
    return '<div class="card st"><div class="kepala">SOS<small>' + aktif.length + ' aktif</small></div>' + (sos.length ? sos.slice(0, 8).map(function (s) {
      return '<div class="row"><span class="ico s" style="--c:' + (s.status === 'aktif' ? '#EF4444' : '#6B7787') + '">' + ic('alert', 's') + '</span><span class="grow"><b>' + esc(s.nama) + '</b><span class="mut">' + esc(fmtTgl(s.waktu, true)) + (s.lat ? ' · <a style="text-decoration:underline" target="_blank" rel="noopener" href="https://maps.google.com/?q=' + esc(s.lat) + ',' + esc(s.lng) + '">lihat lokasi</a>' : '') + '</span></span>' + (s.status === 'aktif' ? '<button class="btn s g" data-aksi="sosSelesai" data-id="' + esc(s.id) + '">Aman</button>' : '<span class="pill a">selesai</span>') + '</div>';
    }).join('') : '<p class="mut kecil">Belum pernah ada SOS.</p>') + '</div>' +
      (Sesi.boot.me.peran === 'kepala' ? '<div class="card st" style="--i:1"><div class="kepala">Kode pemulihan</div><p class="mut kecil">Dipakai bila Ayah dan Ibu sama-sama lupa PIN. Membuat kode baru membatalkan kode lama.</p><div class="btns"><button class="btn lem" data-aksi="kodeBaru">' + ic('key') + ' Buat kode pemulihan baru</button></div></div>' : '') +
      '<div class="card st" style="--i:2"><div class="kepala">Log keamanan<small>terbaru</small></div>' + (log.length ? log.map(function (l) { return '<div class="row"><span class="ico s lem">' + ic(/pin|kode|pulih/.test(l.jenis) ? 'key' : /kunci/.test(l.jenis) ? 'lock' : 'shield', 's') + '</span><span class="grow"><b>' + esc(LJ[l.jenis] || l.jenis) + (l.nama ? ' · ' + esc(l.nama) : '') + '</b><span class="mut">' + esc(l.ket || '') + (l.pelakuNama && l.pelakuNama !== l.nama ? ' · oleh ' + esc(l.pelakuNama) : '') + ' · ' + esc(relatif(l.waktu)) + '</span></span></div>'; }).join('') : '<p class="mut kecil">Belum ada catatan.</p>') + '</div>';
  },
  umum: function (h) {
    var d = h[0];
    return '<form class="card st" id="fUmum"><label class="field"><span>Nama keluarga (tampil di layar masuk)</span><input class="inp" name="nama_keluarga" maxlength="60" required value="' + esc(d.nama_keluarga) + '"></label>' +
      '<div class="grid2"><label class="field"><span>Batas akurasi GPS (m)</span><input class="inp" type="number" name="akurasi_maks" min="5" max="100" value="' + d.akurasi_maks + '"></label><label class="field"><span>Radius zona bawaan (m)</span><input class="inp" type="number" name="radius_default" min="5" max="500" value="' + d.radius_default + '"></label></div>' +
      '<label class="field"><span>Alamat aplikasi (untuk tautan di WhatsApp)</span><input class="inp" type="url" name="app_url" value="' + esc(d.app_url || location.origin + location.pathname) + '"></label><button class="btn g pnh" data-sibuk="Menyimpan…">Simpan</button></form>' +
      '<div class="card st" style="--i:1"><div class="kepala">Tentang</div><p class="mut kecil">Server versi ' + esc(d.versi) + ' · Aplikasi versi ' + APP_VERSI + '. Data tersimpan di Google Sheets dan Google Drive milik keluarga.</p><div class="btns"><button class="btn lem" data-aksi="segarkanData">' + ic('refresh') + ' Muat ulang semua data</button></div></div>';
  },
  umumPasang: function () {
    $('#fUmum').onsubmit = function (e) { e.preventDefault(); var f = this; UI.sibuk($('button', f), T('pengaturan.simpan', formData(f), { sesudah: [['pengaturan.data', {}], ['auth.boot', {}]], lengkap: true })).then(function (r) { if (r.sesudah[1].ok) Sesi.terapkanBoot(r.sesudah[1].data); UI.toast('Tersimpan.', 'g'); Router.tampilkan({ diam: true }); }, UI.galat); };
  }
};
function cariAnggota(id) { var c = Data.c[Data.kunci('anggota.list', {})]; return c && c.d.anggota.filter(function (a) { return a.id === id; })[0]; }
function tampilPinSementara(d, judul) {
  UI.lembar('<h2>' + esc(judul) + '</h2><p class="mut kecil">Sampaikan langsung ke ' + esc(d.nama) + '. PIN ini hanya tampil sekali.</p>' +
    '<div style="display:flex;gap:10px;justify-content:center;margin:20px 0">' + String(d.pin).split('').map(function (n) { return '<div style="width:58px;height:66px;border-radius:16px;background:var(--soft);display:grid;place-items:center;font-size:30px;font-weight:800">' + n + '</div>'; }).join('') + '</div>' +
    '<div class="tip o">' + ic('clock', 's') + '<span>Berlaku sampai ' + esc(fmtTgl(new Date(d.sampai).toISOString(), true)) + '. ' + esc(d.nama) + ' wajib membuat PIN baru saat masuk. Ayah dan Ibu menerima notifikasi.</span></div>' +
    '<div class="btns"><button class="btn g" data-aksi="tutup">Sudah saya sampaikan</button></div>');
}
AKSI.resetPin = function (b) {
  var a = cariAnggota(b.dataset.id); if (!a) return;
  UI.konfirm('Reset PIN ' + a.panggilan + '?', 'PIN lama tidak berlaku dan ' + a.panggilan + ' keluar dari semua HP. PIN sementara berlaku 24 jam.', 'Reset PIN').then(function (y) {
    if (y) UI.sibuk(b, T('anggota.resetPin', { id: a.id }, { sesudah: [['anggota.list', {}]] })).then(function (d) { Router.tampilkan({ diam: true }); tampilPinSementara(d, 'PIN sementara untuk ' + d.nama); }, UI.galat);
  });
};
AKSI.bukaKunci = function (b) { T('anggota.bukaKunci', { id: b.dataset.id }, { sesudah: [['anggota.list', {}]] }).then(function () { UI.toast('Kunci akun dibuka.', 'g'); Router.tampilkan({ diam: true }); }, UI.galat); };
AKSI.ubahAnggota = function (b) {
  var a = b.dataset.id ? cariAnggota(b.dataset.id) : null, me = Sesi.boot.me;
  UI.lembar('<h2>' + (a ? 'Ubah ' + esc(a.panggilan) : 'Tambah anggota') + '</h2><form id="fAnggota" style="margin-top:12px">' +
    '<div class="grid2"><label class="field"><span>Nama panggilan</span><input class="inp" name="panggilan" required maxlength="30" value="' + esc(a ? a.panggilan : '') + '" placeholder="Contoh: Kakak" autofocus><span class="err"></span></label><label class="field"><span>Nama lengkap</span><input class="inp" name="nama" required maxlength="60" value="' + esc(a ? a.nama : '') + '"><span class="err"></span></label></div>' +
    '<div class="field"><span>Peran</span><div class="pilihan">' + Object.keys(LABEL_PERAN).map(function (k) { return '<label><input type="radio" name="peran" value="' + k + '"' + ((a ? a.peran === k : k === 'anak_besar') ? ' checked' : '') + (a && a.id === me.id ? ' disabled' : '') + '><span>' + LABEL_PERAN[k][0] + '</span></label>'; }).join('') + '</div></div>' +
    '<div class="grid2"><label class="field"><span>Nomor HP (opsional)</span><input class="inp" name="hp" inputmode="tel" value="' + esc(a ? a.hp : '') + '" placeholder="08xxxxxxxxxx"><span class="err"></span></label><label class="field"><span>Tanggal lahir</span><input class="inp" type="date" name="tgl_lahir" value="' + esc(a ? a.tgl_lahir : '') + '"></label></div>' +
    '<div class="field"><span>Warna</span>' + pilihWarna('warna', a ? a.warna : WARNA[1]) + '</div>' +
    '<button class="btn g pnh" data-sibuk="Menyimpan…">' + (a ? 'Simpan' : 'Tambah & buat PIN sementara') + '</button>' +
    (a && a.id !== me.id ? '<button type="button" class="btn ' + (a.aktif ? 'lem' : 'g') + ' pnh" style="margin-top:8px" id="aStatus">' + (a.aktif ? 'Nonaktifkan anggota' : 'Aktifkan lagi') + '</button>' : '') + '</form>');
  $('#fAnggota').onsubmit = function (e) {
    e.preventDefault(); var f = this, d = formData(f); if (a) { d.id = a.id; if (!d.peran) d.peran = a.peran; }
    UI.sibuk($('button.g', f), T('anggota.simpan', d, { sesudah: [['anggota.list', {}], ['auth.boot', {}]], lengkap: true })).then(function (res) {
      if (res.sesudah[1].ok) Sesi.terapkanBoot(res.sesudah[1].data);
      Router.tampilkan({ diam: true });
      if (res.data.pinSementara) tampilPinSementara({ pin: res.data.pinSementara, sampai: res.data.sampai, nama: res.data.nama }, res.data.nama + ' ditambahkan'); else { UI.tutup(); UI.toast('Tersimpan.', 'g'); }
    }, function (er) { tandaiSalah(f, er); });
  };
  if ($('#aStatus')) $('#aStatus').onclick = function () {
    UI.konfirm(a.aktif ? 'Nonaktifkan ' + a.panggilan + '?' : 'Aktifkan ' + a.panggilan + '?', a.aktif ? 'Tidak bisa masuk lagi sampai diaktifkan. Data tetap tersimpan.' : '', a.aktif ? 'Nonaktifkan' : 'Aktifkan', a.aktif ? 'r' : 'g').then(function (y) {
      if (y) T('anggota.status', { id: a.id, aktif: !a.aktif }, { sesudah: [['anggota.list', {}], ['auth.boot', {}]], lengkap: true }).then(function (res) { if (res.sesudah[1].ok) Sesi.terapkanBoot(res.sesudah[1].data); Router.tampilkan({ diam: true }); }, UI.galat);
    });
  };
};
AKSI.ubahZona = function (b) {
  var c = Data.c[Data.kunci('peta.data', {})], z = b.dataset.id && c ? c.d.zona.filter(function (x) { return x.id === b.dataset.id; })[0] : null;
  UI.lembar('<h2>' + (z ? 'Atur ' + esc(z.nama) : 'Zona baru') + '</h2><form id="fZona" style="margin-top:12px"><label class="field"><span>Nama tempat</span><input class="inp" name="nama" required maxlength="40" value="' + esc(z ? z.nama : '') + '" placeholder="Rumah, Sekolah, Tempat Les"><span class="err"></span></label>' +
    '<div class="field"><span>Ikon</span><div class="pilihan">' + [['home', 'Rumah'], ['school', 'Sekolah'], ['shield', 'Lainnya']].map(function (k, i) { return '<label><input type="radio" name="ikon" value="' + k[0] + '"' + ((z ? z.ikon === k[0] : !i) ? ' checked' : '') + '><span>' + ic(k[0], 's') + k[1] + '</span></label>'; }).join('') + '</div></div>' +
    '<div class="field"><span>Titik lokasi <small class="mut">(ketuk peta atau pakai lokasimu)</small></span><div class="peta" id="petaPilih" style="height:230px"></div></div>' +
    '<div class="grid2"><label class="field"><span>Latitude</span><input class="inp" name="lat" required value="' + (z ? z.lat : '') + '"></label><label class="field"><span>Longitude</span><input class="inp" name="lng" required value="' + (z ? z.lng : '') + '"></label></div>' +
    '<label class="field"><span>Radius (meter)</span><input class="inp" type="number" name="radius" min="5" max="500" value="' + (z ? z.radius : Sesi.boot.setelan.radius) + '"></label>' +
    '<div class="btns" style="margin-top:0"><button type="button" class="btn lem" id="zSaya" data-sibuk="Membaca GPS…">' + ic('nav') + ' Pakai lokasi saya</button><button class="btn g" data-sibuk="Menyimpan…">Simpan zona</button></div>' +
    (z ? '<button type="button" class="linkbtn" id="zHapus" style="color:var(--rt);margin-top:6px">Hapus zona</button>' : '') + '</form>');
  var f = $('#fZona');
  Peta.pilihTitik('petaPilih', z, function (lat, lng) { f.lat.value = lat.toFixed(6); f.lng.value = lng.toFixed(6); }, function () { return +f.radius.value || 10; });
  $('#zSaya').onclick = function () { UI.sibuk(this, Lokasi.sekali()).then(function (p) { f.lat.value = p.lat.toFixed(6); f.lng.value = p.lng.toFixed(6); Peta.setTitik(p.lat, p.lng); UI.toast('Lokasi terbaca (akurasi ' + p.akurasi + ' m).', p.akurasi > 20 ? 'o' : 'g'); }, UI.galat); };
  f.radius.oninput = function () { Peta.setTitik(+f.lat.value, +f.lng.value); };
  f.onsubmit = function (e) { e.preventDefault(); var d = formData(f); if (z) d.id = z.id; UI.sibuk($('button.g', f), T('zona.simpan', d, { sesudah: [['peta.data', {}]] })).then(function () { UI.tutup(); UI.toast('Zona tersimpan.', 'g'); Router.tampilkan({ diam: true }); }, function (er) { tandaiSalah(f, er); }); };
  if ($('#zHapus')) $('#zHapus').onclick = function () { UI.konfirm('Hapus zona ' + z.nama + '?', '', 'Hapus', 'r').then(function (y) { if (y) T('zona.hapus', { id: z.id }, { sesudah: [['peta.data', {}]] }).then(function () { Router.tampilkan({ diam: true }); }, UI.galat); }); };
};
AKSI.tesWa = function (b) { UI.sibuk(b, T('notif.tesWa', {}, { ringan: true })).then(function () { UI.toast('Pesan tes masuk antrean. Cek WhatsApp di nomor HP profilmu.', 'g'); }, UI.galat); };
AKSI.hapusToken = function () { UI.konfirm('Hapus token Fonnte?', 'Notifikasi WhatsApp berhenti.', 'Hapus', 'r').then(function (y) { if (y) T('pengaturan.simpan', { fonnte_token: '__HAPUS__', notif_wa_aktif: false }).then(function () { Router.tampilkan({ diam: true }); }, UI.galat); }); };
AKSI.sosSelesai = function (b) { T('sos.selesai', { id: b.dataset.id }, { sesudah: [['sos.list', {}]] }).then(function () { UI.toast('SOS ditandai selesai.', 'g'); Router.tampilkan({ diam: true }); }, UI.galat); };
AKSI.kodeBaru = function () {
  UI.konfirm('Buat kode pemulihan baru?', 'Kode lama langsung tidak berlaku.', 'Buat kode baru').then(function (y) {
    if (y) T('keamanan.kodeBaru', {}).then(function (d) { UI.lembar('<h2>Kode pemulihan baru</h2><p class="mut" style="margin:6px 0 12px">Catat di kertas dan simpan di tempat aman di luar HP. Kode ini hanya tampil sekali.</p><div class="card" style="text-align:center;font-size:24px;font-weight:800;letter-spacing:.08em;background:var(--soft)">' + esc(d.kode) + '</div><div class="btns"><button class="btn g" data-aksi="tutup">Sudah saya catat</button></div>'); }, UI.galat);
  });
};
AKSI.segarkanData = function () { Data.hapusSemua(); Foto.mem = {}; T('notif.inapp', { _fresh: true }, { ringan: true }).catch(function () { }); UI.toast('Data dimuat ulang.', 'g'); Router.tampilkan(); };
