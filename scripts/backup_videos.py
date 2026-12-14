#!/usr/bin/env python3
"""
TA2IW — Supabase Storage'dan video yedek alıp GitHub'a push eder
Kullanım: python scripts/backup_videos.py
         python scripts/backup_videos.py --force
"""

import os
import sys
import json
import subprocess
import argparse
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.error import HTTPError, URLError

# ---- AYARLAR (kaynaklar.html ile aynı) ----
SB_URL = 'https://yqhvlmdkeosojsnxwcur.supabase.co'
SB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlxaHZsbWRrZW9zb2pzbnh3Y3VyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY3NDk5NzUsImV4cCI6MjExMjMyNTk3NX0.8ePn30VBg8M-DDP9XAFBKl-ur1kOc1gGY8DDEir_jaE'
BUCKET = 'programlar'
PREFIX = 'videolar/'

SCRIPT_DIR = Path(__file__).parent
REPO_ROOT = SCRIPT_DIR.parent
DEST_DIR = REPO_ROOT / 'indir' / 'videolar'


def hdr(extra=None):
    h = {'apikey': SB_KEY, 'Authorization': f'Bearer {SB_KEY}'}
    if extra:
        h.update(extra)
    return h


def enc_path(p):
    return '/'.join([__import__('urllib.parse').quote(seg) for seg in p.split('/')])


def http_request(url, method='GET', headers=None, data=None):
    headers = headers or {}
    req = Request(url, data=data, headers=headers, method=method)
    try:
        with urlopen(req, timeout=60) as resp:
            return resp.status, resp.read()
    except HTTPError as e:
        return e.code, e.read()
    except URLError as e:
        raise RuntimeError(f'Ağ hatası: {e.reason}')


def list_files():
    url = f'{SB_URL}/storage/v1/object/list/{BUCKET}'
    body = json.dumps({'prefix': PREFIX, 'limit': 1000}).encode()
    status, resp = http_request(url, 'POST', hdr({'Content-Type': 'application/json'}), body)
    if status != 200:
        raise RuntimeError(f'Listeleme başarısız: {status} {resp.decode()}')
    data = json.loads(resp)
    return [f for f in (data or []) if f['name'] != PREFIX and not f['name'].endswith('/')]


def download_file(storage_path, local_path):
    url = f'{SB_URL}/storage/v1/object/{BUCKET}/{enc_path(storage_path)}'
    status, resp = http_request(url, 'GET', hdr())
    if status != 200:
        raise RuntimeError(f'İndirme başarısız ({storage_path}): {status} {resp.decode()}')
    local_path.parent.mkdir(parents=True, exist_ok=True)
    local_path.write_bytes(resp)
    return len(resp)


def run_git(args):
    try:
        subprocess.run(['git'] + args, check=True, cwd=REPO_ROOT)
        return True
    except subprocess.CalledProcessError as e:
        print(f'Git hatası: {e}', file=sys.stderr)
        return False


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--force', action='store_true', help='Mevcut dosyaları da üzerine yaz')
    args = parser.parse_args()

    print('🔄 Supabase Storage\'dan video listesi alınıyor...')
    files = list_files()
    print(f'📦 {len(files)} dosya bulundu (prefix: {PREFIX})')

    if not files:
        print('✅ Yedeklenecek dosya yok.')
        return

    DEST_DIR.mkdir(parents=True, exist_ok=True)

    yeni = 0
    guncellenen = 0
    atlanan = 0

    for f in files:
        local_name = Path(f['name']).name
        local_path = DEST_DIR / local_name
        exists = local_path.exists()

        if exists and not args.force:
            local_size = local_path.stat().st_size
            remote_size = f.get('metadata', {}).get('size', 0)
            if local_size == remote_size:
                print(f'  ⏭  {local_name} (zaten mevcut, aynı boyut)')
                atlanan += 1
                continue

        try:
            print(f'  ⬇  {local_name} ({f.get("metadata", {}).get("size", 0) / 1024 / 1024:.2f} MB)...')
            size = download_file(f['name'], local_path)
            if exists:
                guncellenen += 1
                print(f'     ✅ Güncellendi ({size} bytes)')
            else:
                yeni += 1
                print(f'     ✅ Yeni ({size} bytes)')
        except Exception as e:
            print(f'     ❌ {e}')

    print(f'\n📊 Özet: {yeni} yeni, {guncellenen} güncellendi, {atlanan} atlandı')

    if yeni == 0 and guncellenen == 0:
        print('✅ Değişiklik yok, commit gerekmiyor.')
        return

    print('\n📤 GitHub\'a gönderiliyor...')
    run_git(['add', str(DEST_DIR).replace('\\', '/')])

    from datetime import datetime
    msg = f'chore: video yedek güncellemesi — {yeni} yeni, {guncellenen} güncellendi [{datetime.now().isoformat(timespec="seconds").replace("T", " ")}]'
    run_git(['commit', '-m', msg])
    run_git(['push', 'origin', 'HEAD'])

    print('\n✅ Tamamlandı!')


if __name__ == '__main__':
    main()