#!/bin/zsh
# shots/ の画面写真から、ストアの画像を全部作って assets/store/ に置く。撮り方は docs/STORE.md の「画像」の節
set -e
cd "${0:A:h}"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
out=../store
mkdir -p $out

names=(en-{1..5} ja-{1..5})
{
  echo '['
  for name in $names; do
    echo "{\"url\":\"file://$PWD/images.html#$name\",\"out\":\"$work/$name.png\",\"w\":1280,\"h\":800,\"dpr\":2},"
  done
  echo "{\"url\":\"file://$PWD/images.html#promo\",\"out\":\"$work/promo.png\",\"w\":440,\"h\":280,\"dpr\":2},"
  echo "{\"url\":\"file://$PWD/images.html#marquee\",\"out\":\"$work/marquee.png\",\"w\":1400,\"h\":560,\"dpr\":2}"
  echo ']'
} > "$work/images.json"
node capture.mjs "$work/images.json"

# 2倍で撮ったものを、ストアの指定の大きさに縮める
for name in $names; do sips -z 800 1280 "$work/$name.png" --out "$out/$name.png" >/dev/null; done
sips -z 280 440 "$work/promo.png" --out $out/promo-440x280.png >/dev/null
sips -z 560 1400 "$work/marquee.png" --out $out/marquee-1400x560.png >/dev/null
