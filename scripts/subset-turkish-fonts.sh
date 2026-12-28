#!/usr/bin/env bash
# Run at the repository root after Fontsource upgrades (pip install 'fonttools[woff]').
set -eu
mkdir -p web/src/fonts
for font in @fontsource-variable/baloo-2 @fontsource-variable/nunito @fontsource/martian-mono; do
  name=${font##*/}
  weight=wght
  if [ "$name" = martian-mono ]; then weight=500; fi
  pyftsubset "node_modules/$font/files/$name-latin-ext-$weight-normal.woff2" \
    --unicodes=U+011E-011F,U+0130,U+015E-015F --flavor=woff2 \
    --output-file="web/src/fonts/$name-tr.woff2"
  sed 's/[[:blank:]]*$//' "node_modules/$font/LICENSE"
  echo
done >web/public/font-licenses.txt
