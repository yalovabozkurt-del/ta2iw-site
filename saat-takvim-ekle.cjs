// TA2IW — tüm HTML sayfalarına "Saat & Takvim" bölümü + canlı saat paneli ekler.
// Kullanım: "$ABACUSAI_BOT_NODE" saat-takvim-ekle.cjs
const fs = require('fs');
const path = require('path');

const DIR = __dirname;

const CSS = `
  /* ==== Saat & Takvim (eklendi) ==== */
  .st-wrap{display:grid;grid-template-columns:1fr 1.25fr;gap:26px;align-items:start}
  .st-card{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:22px;color:var(--ink)}
  .st-label{font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);margin:0 0 6px}
  .st-clock{font-family:var(--mono);font-size:clamp(34px,5vw,52px);font-weight:700;line-height:1;letter-spacing:.02em;color:var(--accent);margin:0 0 6px;font-variant-numeric:tabular-nums}
  .st-date{font-size:15px;color:var(--ink);margin:0 0 14px}
  .st-meta{display:flex;gap:18px;flex-wrap:wrap;font-size:12.5px;color:var(--muted);font-family:var(--mono)}
  .st-meta b{color:var(--ink);font-weight:700}
  .st-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 0 14px}
  .st-head h3{margin:0;font-size:16px}
  .st-nav{display:flex;gap:6px;align-items:center}
  .st-nav button{background:var(--soft);color:var(--ink);border:1px solid var(--line);border-radius:8px;
    width:30px;height:30px;line-height:1;cursor:pointer;font-size:15px;font-weight:700}
  .st-nav button:hover{background:var(--brand-soft)}
  .st-month{font-size:13.5px;font-weight:700;min-width:118px;text-align:center;color:var(--ink)}
  .st-cal{display:grid;grid-template-columns:repeat(7,1fr);gap:5px}
  .st-cal .dow{font-size:11px;text-align:center;color:var(--muted);font-weight:700;padding-bottom:2px}
  .st-cal .day{position:relative;aspect-ratio:1/1;display:flex;flex-direction:column;align-items:center;justify-content:center;
    border-radius:9px;font-size:13px;font-family:var(--mono);color:var(--ink);background:var(--soft);border:1px solid transparent}
  .st-cal .day.bos{background:transparent;border:0}
  .st-cal .day .nokta{width:5px;height:5px;border-radius:50%;background:var(--accent);margin-top:3px;display:none}
  .st-cal .day.etkin .nokta{display:block}
  .st-cal .day.bugun{border-color:var(--accent);box-shadow:0 0 0 2px var(--accent) inset;font-weight:800}
  .st-cal .day.secili{background:var(--brand);color:var(--card);font-weight:800}
  .st-list{list-style:none;padding:0;margin:14px 0 0;display:grid;gap:8px}
  .st-list li{display:flex;gap:10px;align-items:baseline;font-size:13.5px;color:var(--ink);border-bottom:1px dashed var(--line);padding-bottom:8px}
  .st-list li:last-child{border-bottom:0}
  .st-list .t{font-family:var(--mono);font-size:12.5px;color:var(--accent);font-weight:700;min-width:52px}
  .st-list .g{color:var(--muted);font-size:12px}
  .st-bos{font-size:13px;color:var(--muted);margin:14px 0 0}
  @media(max-width:900px){.st-wrap{grid-template-columns:1fr}}
`;

// Alt bilgi üstüne giren bölüm
const SECTION = `
  <section id="saat-takvim" class="soft">

    <div class="wrap">

      <div class="section-head">

        <h2>Saat &amp; takvim</h2>

        <p>Yerel saat, UTC ve bu ayki amatör telsiz etkinlikleri.</p>

      </div>

      <div class="st-wrap">

        <div class="st-card">

          <p class="st-label">Şu anki zaman</p>

          <div class="st-clock" id="st-clock">--:--:--</div>

          <div class="st-date" id="st-date">—</div>

          <div class="st-meta">

            <span>UTC <b id="st-utc">--:--</b></span>

            <span>Gün <b id="st-gun">—</b></span>

            <span>Saat dilimi <b id="st-tz">—</b></span>

          </div>

          <p class="note" style="margin:16px 0 0">Saat cihazının kendi saat dilimine göre gösterilir. Telsizde saat kullanıyorsan UTC ile karşılaştır.</p>

        </div>

        <div class="st-card">

          <div class="st-head">

            <h3 id="st-baslik">Etkinlik takvimi</h3>

            <div class="st-nav">

              <button type="button" id="st-prev" aria-label="Önceki ay" title="Önceki ay">‹</button>

              <span class="st-month" id="st-month">—</span>

              <button type="button" id="st-next" aria-label="Sonraki ay" title="Sonraki ay">›</button>

            </div>

          </div>

          <div class="st-cal" id="st-cal"></div>

          <ul class="st-list" id="st-list"></ul>

          <p class="st-bos" id="st-bos" hidden>Bu ay kayıtlı etkinlik yok.</p>

          <p class="note" style="margin:16px 0 0">Etkinlik tarihleri <a class="link" href="sinav.html#takvim">Ehliyet &amp; Sınav</a> sayfasındaki takvimden gelir; düzenli çevrimler her ay aynı gün tekrarlanır.</p>

        </div>

      </div>

    </div>

  </section>
`;

// Ana sayfa hero'daki sinyal kartına küçük canlı saat
const HERO_CLOCK = `
        <div class="mini-stats" style="grid-template-columns:1fr;margin-bottom:12px">

          <div class="mini-stat"><b id="hero-saat">--:--:--</b><span id="hero-tarih">—</span></div>

        </div>
`;

const SCRIPT = `
<script id="ta2iw-saat-takvim">
(function () {
  if (window.__ta2iwSaatTakvim) return;
  window.__ta2iwSaatTakvim = true;

  /* ---- 1) Canlı saat ---- */
  var AYLAR = ['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];
  var GUNLER = ['Pazar','Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi'];

  function iki(n) { return n < 10 ? '0' + n : '' + n; }

  var saatEl = document.getElementById('st-clock');
  var tarihEl = document.getElementById('st-date');
  var utcEl = document.getElementById('st-utc');
  var gunEl = document.getElementById('st-gun');
  var tzEl = document.getElementById('st-tz');
  var heroSaat = document.getElementById('hero-saat');
  var heroTarih = document.getElementById('hero-tarih');

  var tzAdi = '—';
  try {
    tzAdi = (Intl.DateTimeFormat().resolvedOptions().timeZone || '—');
  } catch (e) {}

  function tik() {
    var d = new Date();
    var saat = iki(d.getHours()) + ':' + iki(d.getMinutes()) + ':' + iki(d.getSeconds());
    var metin = d.getDate() + ' ' + AYLAR[d.getMonth()] + ' ' + d.getFullYear() + ' · ' + GUNLER[d.getDay()];
    if (saatEl) saatEl.textContent = saat;
    if (tarihEl) tarihEl.textContent = metin;
    if (utcEl) utcEl.textContent = iki(d.getUTCHours()) + ':' + iki(d.getUTCMinutes());
    if (gunEl) gunEl.textContent = GUNLER[d.getDay()];
    if (tzEl) tzEl.textContent = tzAdi;
    if (heroSaat) heroSaat.textContent = saat;
    if (heroTarih) heroTarih.textContent = metin;
  }
  tik();
  setInterval(tik, 1000);

  /* ---- 2) Takvim ---- */
  var calEl = document.getElementById('st-cal');
  if (!calEl) return;

  var listEl = document.getElementById('st-list');
  var bosEl = document.getElementById('st-bos');
  var baslikEl = document.getElementById('st-baslik');
  var monthEl = document.getElementById('st-month');

  // Sabit tarihli etkinlikler (ay: 1-12)
  var SABIT = [
    { ay: 4,  gun: 18, saat: 'Tüm gün', ad: 'WARD — Dünya Amatör Telsiz Günü', not: 'Tanıtım etkinlikleri' },
    { ay: 6,  gun: 27, saat: 'Tüm gün', ad: 'ARRL Field Day', not: 'Saha kurulumu ve acil durum tatbikatı' },
    { ay: 9,  gun: 20, saat: 'Tüm gün', ad: 'Saha günü / tatbikat', not: 'Taşınabilir istasyon denemesi' },
    { ay: 12, gun: 28, saat: '21:00', ad: 'Yıl sonu çevrimi', not: 'Röle üzerinden toplu görüşme' }
  ];

  // Düzenli çevrimler
  function duzenli(y, m) {
    var out = [];
    var ilkCmt = 1;
    var d = new Date(y, m, 1);
    while (d.getDay() !== 6) { d.setDate(d.getDate() + 1); }
    ilkCmt = d.getDate();
    out.push({ ay: m + 1, gun: ilkCmt, saat: '14:00', ad: 'Kulüp buluşması', not: 'Her ay ilk cumartesi' });

    // her ayın ilk çarşambası: sayısal modlar çevrimi
    var c = new Date(y, m, 1);
    while (c.getDay() !== 3) { c.setDate(c.getDate() + 1); }
    out.push({ ay: m + 1, gun: c.getDate(), saat: '20:00', ad: 'Sayısal modlar çevrimi', not: 'DMR / YSF · akşam' });
    return out;
  }

  var bugun = new Date();
  var yil = bugun.getFullYear();
  var ay = bugun.getMonth(); // 0-11
  var secili = null;

  function ayEtkinlikleri(y, m) {
    var hepsi = duzenli(y, m).concat(SABIT);
    return hepsi.filter(function (e) { return e.ay === m + 1; })
      .sort(function (a, b) { return a.gun - b.gun; });
  }

  function ciz() {
    var etkin = ayEtkinlikleri(yil, ay);
    var gunHarita = {};
    etkin.forEach(function (e) { (gunHarita[e.gun] = gunHarita[e.gun] || []).push(e); });

    if (monthEl) monthEl.textContent = AYLAR[ay] + ' ' + yil;
    if (baslikEl) baslikEl.textContent = 'Etkinlik takvimi · ' + AYLAR[ay];

    var html = '';
    ['Pt','Sa','Ça','Pe','Cu','Ct','Pz'].forEach(function (g) { html += '<div class="dow">' + g + '</div>'; });

    var ilk = new Date(yil, ay, 1);
    var bosluk = (ilk.getDay() + 6) % 7; // pazartesi = 0
    for (var b = 0; b < bosluk; b++) html += '<div class="day bos"></div>';

    var gunSayisi = new Date(yil, ay + 1, 0).getDate();
    for (var g = 1; g <= gunSayisi; g++) {
      var sinif = 'day';
      if (gunHarita[g]) sinif += ' etkin';
      if (yil === bugun.getFullYear() && ay === bugun.getMonth() && g === bugun.getDate()) sinif += ' bugun';
      if (secili === g) sinif += ' secili';
      html += '<button type="button" class="' + sinif + '" data-gun="' + g + '" title="' +
        (gunHarita[g] ? gunHarita[g].map(function (e) { return e.ad; }).join(', ') : g + ' ' + AYLAR[ay]) + '">' +
        g + '<span class="nokta"></span></button>';
    }
    calEl.innerHTML = html;

    // liste
    var gosterilecek = etkin;
    if (secili) {
      gosterilecek = etkin.filter(function (e) { return e.gun === secili; });
    }
    listEl.innerHTML = gosterilecek.map(function (e) {
      return '<li><span class="t">' + e.gun + ' ' + AYLAR[ay].slice(0, 3) + ' · ' + e.saat + '</span>' +
        '<span><b>' + e.ad + '</b><br><span class="g">' + e.not + '</span></span></li>';
    }).join('');
    if (bosEl) bosEl.hidden = gosterilecek.length > 0;
  }

  calEl.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-gun]') : null;
    if (!b) return;
    var g = parseInt(b.getAttribute('data-gun'), 10);
    secili = (secili === g) ? null : g;
    ciz();
  });

  var onceki = document.getElementById('st-prev');
  var sonraki = document.getElementById('st-next');
  if (onceki) onceki.addEventListener('click', function () {
    ay--; if (ay < 0) { ay = 11; yil--; } secili = null; ciz();
  });
  if (sonraki) sonraki.addEventListener('click', function () {
    ay++; if (ay > 11) { ay = 0; yil++; } secili = null; ciz();
  });

  ciz();
})();
</script>
`;

const files = ['index.html'];
const rapor = [];

for (const f of files) {
  const p = path.join(DIR, f);
  let s = fs.readFileSync(p, 'utf8');
  const oncekiBoy = s.length;
  const notlar = [];

  if (s.includes('id="ta2iw-saat-takvim"')) {
    rapor.push(`${f}: atlandı (zaten ekli)`);
    continue;
  }

  // 1) CSS
  if (s.includes('</style>')) {
    s = s.replace('</style>', CSS + '\n</style>');
  } else {
    notlar.push('style bloğu yok');
  }

  // 2) Bölüm: <footer> öncesi
  if (s.includes('<footer>')) {
    s = s.replace('<footer>', SECTION + '\n\n<footer>');
  } else {
    notlar.push('footer yok');
  }

  // 3) Ana sayfa hero kartına canlı saat
  if (f === 'index.html' && s.includes('<div class="mini-stats">')) {
    s = s.replace('<div class="mini-stats">', HERO_CLOCK + '<div class="mini-stats">');
  }

  // 4) Script: </body> öncesi
  if (s.includes('</body>')) {
    s = s.replace('</body>', SCRIPT + '\n</body>');
  } else {
    notlar.push('</body> yok');
  }

  fs.writeFileSync(p, s, 'utf8');
  rapor.push(`${f}: eklendi (${oncekiBoy} → ${s.length} bayt)${notlar.length ? ' | ' + notlar.join(', ') : ''}`);
}

console.log(rapor.join('\n'));
