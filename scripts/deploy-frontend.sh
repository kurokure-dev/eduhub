#!/usr/bin/env bash
# scripts/deploy-frontend.sh — deploy-frontend.ps1과 같은 동작 (macOS·Linux·Git Bash)
# NFR-06, D-58: 사람이 직접 실행하는 배포·롤백 절차
# 사용: deploy-frontend.sh <shell|course-mfe|enrollment-mfe> [빌드 폴더] [--rollback]   (WEB_ROOT 기본: 프로젝트 루트의 run/web)
set -euo pipefail
APP="${1:?앱 이름 (shell|course-mfe|enrollment-mfe)}"; SRC="${2:-}"; ROLLBACK=false
if [[ "${2:-}" == "--rollback" || "${3:-}" == "--rollback" ]]; then
  ROLLBACK=true
  [[ "$SRC" == "--rollback" ]] && SRC=""
fi
ROOT="${WEB_ROOT:-$(cd "$(dirname "$0")/.." && pwd)/run/web}"
case "$APP" in
  shell) TARGET=shell; ENTRY=index.html ;;
  course-mfe) TARGET=mfe/course; ENTRY=remoteEntry.js ;;
  enrollment-mfe) TARGET=mfe/enrollment; ENTRY=remoteEntry.js ;;
  *) echo "알 수 없는 앱: $APP" >&2; exit 1 ;;
esac
DEST="$ROOT/$TARGET"; PREV="$DEST.prev"; NEW="$DEST.new"

if $ROLLBACK; then
  [[ -d "$PREV" ]] || { echo "되돌릴 이전 버전이 없습니다: $PREV" >&2; exit 1; }
  # 수정 시각을 지금으로: 더 오래된 파일이면 Last-Modified 재검증에서 304가 나와 이전 화면이 남는다
  find "$PREV" -type f -exec touch {} +
  rm -rf "$DEST.broken"
  if [[ -d "$DEST" ]]; then mv "$DEST" "$DEST.broken"; fi
  mv "$PREV" "$DEST"
  echo "롤백 완료: $APP <- 이전 버전 ($DEST). 문제가 된 버전은 $DEST.broken"
  exit 0
fi

SRC="${SRC:-$(dirname "$0")/../frontend/apps/$APP/dist}"
[[ -f "$SRC/$ENTRY" ]] || { echo "빌드 결과가 없습니다: $SRC/$ENTRY (npm run build:deploy 먼저)" >&2; exit 1; }
# 1) 새 버전을 옆 폴더(.new)에 모두 복사 2) 이름만 바꿔 교체, 직전 버전은 .prev로 한 단계 보관
rm -rf "$NEW"; mkdir -p "$(dirname "$DEST")"; cp -r "$SRC" "$NEW"
find "$NEW" -type f -exec touch {} +   # 예전 빌드를 다시 배포해도 브라우저가 바뀐 것으로 알게
rm -rf "$PREV"
if [[ -d "$DEST" ]]; then mv "$DEST" "$PREV"; fi
mv "$NEW" "$DEST" || { if [[ -d "$PREV" ]]; then mv "$PREV" "$DEST"; fi; exit 1; }
echo "배포 완료: $APP -> $DEST"
