#!/bin/zsh
# 극장 미리보기 실행 — 실제 극장 모델(GLB)은 file:// 로는 못 읽어서 로컬 서버로 연다
cd "$(dirname "$0")"
lsof -ti tcp:8901 >/dev/null || (python3 -m http.server 8901 >/dev/null 2>&1 &)
sleep 1
open -a "Google Chrome" "http://localhost:8901/index.html"
