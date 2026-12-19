/* peta.js — Peta keluarga (Leaflet, disimpan di folder vendor) + pemilih titik zona.
   Leaflet dimuat hanya saat halaman peta dibuka, agar pembukaan aplikasi tetap ringan. */
'use strict';
var Peta = {
  _muat: null, peta: {}, penanda: {}, lapis: {},
  siapkan: function () {
    if (window.L) return Promise.resolve();
    if (this._muat) return this._muat;
    this._muat = new Promise(function (ok, gagal) {
      var css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'vendor/leaflet/leaflet.css'; document.head.appendChild(css);
      var s = document.createElement('script'); s.src = 'vendor/leaflet/leaflet.js'; s.onload = ok; s.onerror = function () { Peta._muat = null; gagal(new Error('Peta gagal dimuat.')); }; document.head.appendChild(s);
    });
    return this._muat;
  },
  dasar: function (id) {
    var el = document.getElementById(id); if (!el) return null;
    var lama = this.peta[id];
    if (lama && lama.getContainer() === el) return lama;
    if (lama) { try { lama.remove(); } catch (e) { } }
    var m = L.map(el, { zoomControl: true, attributionControl: true }).setView([-5.1477, 119.4327], 14);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap' }).addTo(m);
    this.peta[id] = m; this.lapis[id] = L.layerGroup().addTo(m);
    setTimeout(function () { m.invalidateSize(); }, 250);
    return m;
  },
  ikon: function (a) {
    return L.divIcon({ className: '', iconSize: [34, 34], iconAnchor: [17, 17], html: '<div class="penanda" style="--c:' + esc(a.warna || '#25D366') + '">' + esc(inisial(a.panggilan)) + '</div>' });
  },
  gambar: function (id, d) {
    var self = this;
    this.siapkan().then(function () {
      var m = self.dasar(id); if (!m) return;
      var lp = self.lapis[id]; lp.clearLayers(); self.penanda = {};
      var batas = [];
      (d.zona || []).forEach(function (z) {
        L.circle([z.lat, z.lng], { radius: z.radius, color: z.ikon === 'school' ? '#2D7FF9' : '#25D366', weight: 2, dashArray: '5 4', fillOpacity: .18 }).bindTooltip(z.nama + ' · ' + z.radius + ' m', { permanent: true, direction: 'bottom', className: '' }).addTo(lp);
        batas.push([z.lat, z.lng]);
      });
      (d.anggota || []).forEach(function (a) {
        if (!a.posisi) return;
        var p = a.posisi, mk = L.marker([p.lat, p.lng], { icon: self.ikon(a) }).bindPopup('<b>' + esc(a.panggilan) + '</b><br>' + (p.zona ? 'Di ' + esc(p.zona) : 'Di luar zona') + '<br><small>' + esc(relatif(p.waktu)) + ' · akurasi ' + esc(p.akurasi) + ' m</small>').addTo(lp);
        if (p.akurasi && p.akurasi < 300) L.circle([p.lat, p.lng], { radius: p.akurasi, color: a.warna, weight: 1, fillOpacity: .06 }).addTo(lp);
        self.penanda[a.id] = mk; batas.push([p.lat, p.lng]);
      });
      if (!m._sudahPas) {
        if (batas.length > 1) m.fitBounds(batas, { padding: [40, 40], maxZoom: 17 });
        else if (batas.length) m.setView(batas[0], 17);
        else Lokasi.sekali({ timeout: 8000, maxAge: 300000 }).then(function (p) { m.setView([p.lat, p.lng], 16); }).catch(function () { });
        m._sudahPas = true;
      }
    }).catch(function (e) { var el = document.getElementById(id); if (el) el.innerHTML = '<div class="kosong">' + esc(e.message) + '</div>'; });
  },
  fokus: function (aid) {
    var mk = this.penanda[aid], m = this.peta.petaKeluarga;
    if (!mk || !m) return UI.toast('Lokasi anggota ini belum tersedia.', 'o');
    m.setView(mk.getLatLng(), 17); mk.openPopup(); document.getElementById('petaKeluarga').scrollIntoView({ behavior: 'smooth', block: 'center' });
  },
  pilihTitik: function (id, z, cb, radius) {
    var self = this;
    this.siapkan().then(function () {
      var el = document.getElementById(id); if (!el) return;
      var m = L.map(el).setView(z ? [z.lat, z.lng] : [-5.1477, 119.4327], z ? 18 : 13);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap' }).addTo(m);
      self._pilih = { m: m, cb: cb, radius: radius, mk: null, c: null };
      if (z) self.setTitik(z.lat, z.lng); else Lokasi.sekali({ timeout: 8000, maxAge: 300000 }).then(function (p) { m.setView([p.lat, p.lng], 17); }).catch(function () { });
      m.on('click', function (e) { self.setTitik(e.latlng.lat, e.latlng.lng); cb(e.latlng.lat, e.latlng.lng); });
      setTimeout(function () { m.invalidateSize(); }, 400);
    });
  },
  setTitik: function (lat, lng) {
    var p = this._pilih; if (!p || isNaN(lat) || isNaN(lng)) return;
    if (p.mk) { p.mk.setLatLng([lat, lng]); p.c.setLatLng([lat, lng]).setRadius(p.radius()); }
    else { p.mk = L.marker([lat, lng], { icon: L.divIcon({ className: '', iconSize: [30, 30], iconAnchor: [15, 15], html: '<div class="penanda" style="--c:#25D366;width:30px;height:30px">●</div>' }) }).addTo(p.m); p.c = L.circle([lat, lng], { radius: p.radius(), color: '#25D366', dashArray: '5 4', fillOpacity: .2 }).addTo(p.m); }
    p.m.setView([lat, lng], Math.max(p.m.getZoom(), 17));
  }
};
