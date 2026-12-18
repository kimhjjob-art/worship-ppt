#!/bin/sh
# 웹 앱 다시 올리기: sh tools/deploy.sh
# main 브랜치를 올리고, src/ 폴더만 gh-pages 브랜치로 보내면 1~2분 뒤 https://kimhjjob-art.github.io/worship-ppt/ 에 반영돼요.
# 그림·음원을 바꿨다면 먼저 src/sw.js 의 VER 숫자를 올리세요.
set -e
cd "$(dirname "$0")/.."
git push origin main
git subtree split --prefix src -b gh-pages -q
git push -f origin gh-pages
echo "올렸어요. 1~2분 뒤 https://kimhjjob-art.github.io/worship-ppt/ 에서 확인하세요."
