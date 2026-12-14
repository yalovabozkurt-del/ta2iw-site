/**
 * TA2IW — Supabase Storage'dan video yedek alıp GitHub'a push eder
 * Kullanım: npm run backup:videos
 *          npm run backup:videos:force  (mevcut dosyaları da üzerine yazar)
 */

const fetch = require('node-fetch');
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const { URLSearchParams } = require('url');

// ---- AYARLAR (kaynaklar.html ile aynı) ----
const SB_URL = 'https://yqhvlmdkeosojsnxwcur.supabase.co';
const SB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlxaHZsbWRrZW9zb2pzbnh3Y3VyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY3NDk5NzUsImV4cCI6MjExMjMyNTk3NX0.8ePn30VBg8M-DDP9XAFBKl-ur1kOc1gGY8DDEir_jaE';
const BUCKET = 'programlar';
const PREFIX = 'videolar/';
const DEST_DIR = path.join(__dirname, '..', 'indir', 'videolar');

const FORCE = process.argv.includes('--force');

function hdr(extra) {
  const h = { 'apikey': SB_KEY, 'Authorization': 'Bearer ' + SB_KEY };
  if (extra) Object.assign(h, extra);
  return h;
}

function encPath(p) {
  return p.split('/').map(encodeURIComponent).join('/');
}

async function listFiles() {
  const url = `${SB_URL}/storage/v1/object/list/${BUCKET}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: hdr({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ prefix: PREFIX, limit: 1000 })
  });
  if (!res.ok) throw new Error(`Listeleme başarısız: ${res.status} ${await res.text()}`);
  const data = await res.json();
  return (data || []).filter(f => f.name !== PREFIX && !f.name.endsWith('/'));
}

async function downloadFile(storagePath, localPath) {
  const url = `${SB_URL}/storage/v1/object/${BUCKET}/${encPath(storagePath)}`;
  const res = await fetch(url, { headers: hdr() });
  if (!res.ok) throw new Error(`İndirme başarısız (${storagePath}): ${res.status}`);
  const buf = await res.buffer();
  fs.writeFileSync(localPath, buf);
  return buf.length;
}

function runGit(args) {
  try {
    execSync(`git ${args}`, { stdio: 'inherit', cwd: path.join(__dirname, '..') });
    return true;
  } catch (e) {
    console.error('Git hatası:', e.message);
    return false;
  }
}

async function main() {
  console.log('🔄 Supabase Storage\'dan video listesi alınıyor...');
  const files = await listFiles();
  console.log(`📦 ${files.length} dosya bulundu (prefix: ${PREFIX})`);

  if (!files.length) {
    console.log('✅ Yedeklenecek yeni dosya yok.');
    return;
  }

  // hedef klasörü oluştur
  if (!fs.existsSync(DEST_DIR)) fs.mkdirSync(DEST_DIR, { recursive: true });

  let yeni = 0, guncellenen = 0, atlanan = 0;

  for (const f of files) {
    const localName = path.basename(f.name);
    const localPath = path.join(DEST_DIR, localName);
    const exists = fs.existsSync(localPath);

    if (exists && !FORCE) {
      const localStat = fs.statSync(localPath);
      // boyut ve tarih karşılaştır (basit)
      if (localStat.size === f.metadata?.size) {
        console.log(`  ⏭  ${localName} (zaten mevcut, aynı boyut)`);
        atlanan++;
        continue;
      }
    }

    try {
      console.log(`  ⬇  ${localName} (${(f.metadata?.size || 0) / 1024 / 1024} MB)...`);
      const size = await downloadFile(f.name, localPath);
      if (exists) { guncellenen++; console.log(`     ✅ Güncellendi (${size} bytes)`); }
      else { yeni++; console.log(`     ✅ Yeni (${size} bytes)`); }
    } catch (e) {
      console.error(`     ❌ ${e.message}`);
    }
  }

  console.log(`\n📊 Özet: ${yeni} yeni, ${guncellenen} güncellendi, ${atlanan} atlandı`);

  if (yeni === 0 && guncellenen === 0) {
    console.log('✅ Değişiklik yok, commit gerekmiyor.');
    return;
  }

  // git add, commit, push
  console.log('\n📤 GitHub\'a gönderiliyor...');
  runGit(`add ${DEST_DIR.replace(/\\/g, '/')}`);
  
  const msg = `chore: video yedek güncellemesi — ${yeni} yeni, ${guncellenen} güncellendi [${new Date().toISOString().slice(0,19).replace('T',' ')}]`;
  runGit(`commit -m "${msg}"`);
  runGit('push origin HEAD');
  
  console.log('\n✅ Tamamlandı!');
}

main().catch(e => {
  console.error('❌ Hata:', e.message);
  process.exit(1);
});