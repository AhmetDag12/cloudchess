#!/usr/bin/env bash
set -e

echo "=== CloudChess Kurulum Başlıyor ==="
npm install
npm run build:all
echo "=== Kurulum Tamamlandı! Test için: npm run dev:web ==="
