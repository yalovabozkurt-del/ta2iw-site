#!/usr/bin/env python3
"""Tüm HTML dosyalarındaki mobil menü kodunu düzeltir"""

from pathlib import Path

REPO = Path(__file__).parent.parent

OLD_JS = """  // ---- Mobil menü ----

  (function () {

    var b = document.getElementById('menu-toggle');

    var m = document.getElementById('mobile-menu');

    if (!b || !m) return;

    b.addEventListener('click', function (e) {
      e.preventDefault();
      // Önce ani sıçrama: smooth + overflow-x:hidden bazı tarayıcılarda kaydırmıyor
      var root = document.scrollingElement || document.documentElement;
      root.scrollTop = 0;
      window.scrollTo(0, 0);
      document.body.scrollTop = 0;
      b.classList.remove('show');
      var h = document.querySelector('h1');
      if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
    });

  })();"""

NEW_JS = """  // ---- Mobil menü ----

  (function () {

    var b = document.getElementById('menu-toggle');

    var m = document.getElementById('mobile-menu');

    if (!b || !m) return;

    b.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      var open = m.classList.toggle('open');
      b.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) {
        document.body.style.overflow = 'hidden';
      } else {
        document.body.style.overflow = '';
      }
    });

    document.addEventListener('click', function (e) {
      if (!m.classList.contains('open')) return;
      if (m.contains(e.target) || b.contains(e.target)) return;
      m.classList.remove('open');
      b.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && m.classList.contains('open')) {
        m.classList.remove('open');
        b.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
        b.focus();
      }
    });

  })();"""

files = [
    'araclar.html', 'baslangic.html', 'ekipman.html', 'iletisim.html',
    'index.html', 'kayitli-uyeler.html', 'kaynaklar.html',
    'roleler.html', 'sinav.html'
]

for fname in files:
    fpath = REPO / fname
    if not fpath.exists():
        print(f"⚠️  {fname} bulunamadı")
        continue
    
    content = fpath.read_text(encoding='utf-8')
    
    # Eski kodu yeni kodla değiştir
    if OLD_JS in content:
        new_content = content.replace(OLD_JS, NEW_JS)
        fpath.write_text(new_content, encoding='utf-8')
        print(f"✅  {fname} güncellendi")
    else:
        # Belki araclar.html zaten güncellendi
        if fname == 'araclar.html' and NEW_JS in content:
            print(f"✅  {fname} zaten güncel")
        else:
            print(f"⚠️  {fname}: Eski kod bulunamadı")

print("\nBitti!")