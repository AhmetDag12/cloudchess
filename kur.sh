#!/usr/bin/env bash
set -e

echo "========================================"
echo "   CloudChess Otomatik Kurulum Basliyor"
echo "========================================"

if command -v pkg >/dev/null 2>&1; then
  if ! command -v node >/dev/null 2>&1 || ! command -v git >/dev/null 2>&1; then
    echo "[1/5] Node.js ve Git kuruluyor (Termux)..."
    pkg update -y && pkg install -y nodejs-lts git
  else
    echo "[1/5] Node.js ve Git zaten kurulu."
  fi
else
  echo "[1/5] Node.js kontrol ediliyor..."
  node -v
fi

echo "[2/5] Paketler indiriliyor (bu islem 1-2 dakika surebilir)..."
npm install

echo "[3/5] Lichess acilis veritabani (CC0) olusturuluyor..."
npm run build:openings

echo "[4/5] Stockfish WASM dosyalari hazirlaniyor..."
npm run setup:stockfish

echo "[5/5] Uygulama derleme testi yapiliyor..."
npm run build:web

echo ""
echo "========================================"
echo "   KURULUM BASARIYLA TAMAMLANDI!"
echo "========================================"
echo "Telefonunda test etmek icin su komutu yaz:"
echo "  npm run dev:web"
echo "Sonra tarayicidan ac: http://127.0.0.1:5173"
echo ""
