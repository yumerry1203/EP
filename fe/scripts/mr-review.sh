#!/usr/bin/env bash
#
# fe/scripts/mr-review.sh
#
# Moggoji 프론트엔드(fe/) MR 자동 AI 리뷰 스크립트
#
# 동작 개요
#   1. GitLab API + git diff 로 MR 변경분(.ts/.tsx/.js/.jsx 등) 수집
#   2. 변경 파일 경로로 scope (webAdmin / appUser / packages / mixed) 추론
#   3. fe/.claude/agents/ 의 webAdmin-reviewer.md / appUser-reviewer.md 를
#      scope 에 맞춰 임베드 (단일 source of truth — 로컬 /review 슬래시 커맨드와 동일)
#   4. Claude Code CLI 호출 → PASS / WARN / BLOCK 판정 + 리뷰 코멘트 생성
#   5. GitLab MR 에 discussion 으로 코멘트 게시
#   6. **Verdict**: BLOCK 이거나 "### 🔴 BLOCK" 섹션에 실질 항목이 있으면 exit 1 → 잡 실패
#
# 호출 방식
#   GitLab CI 의 review:ai 잡에서 직접 실행. 어디서 호출해도 자기 위치(BASH_SOURCE)
#   기준으로 .claude/agents/ 를 찾으므로 cwd 와 무관하게 동작.
#     bash fe/scripts/mr-review.sh
#     bash scripts/mr-review.sh   # cwd = fe/
#
# 필요한 환경 변수 (CI 변수)
#   CI_PROJECT_ID                 GitLab CI 자동 제공
#   CI_MERGE_REQUEST_IID          GitLab CI 자동 제공 (MR 트리거 시)
#   CI_PROJECT_PATH               GitLab CI 자동 제공
#   PF_EF_FE_MR_REVIEW_BOT_KEY    GitLab Group Access Token (api scope, masked)
#   PF_EF_FE_CLAUDE_CODE_OAUTH_TOKEN  Claude Code OAuth 토큰 (claude setup-token, masked)
#
# 선택 환경 변수
#   FE_MAX_DIFF_LINES             diff truncate 한계 (default: 2500)
#   FE_REVIEW_RULES_DIR           reviewer 에이전트 디렉토리 override
#                                 (default: ${SCRIPT_DIR}/../.claude/agents)
#
# 참고: Linux 는 claude -p "$거대문자열" 처럼 단일 argv 가 MAX_ARG_STRLEN(약 128KiB) 을
# 넘기면 "Argument list too long" 으로 실패한다. 프롬프트는 파일로 만든 뒤 stdin 으로 넘긴다.
#
# 단일 source of truth
#   로컬 Claude Code 세션의 `/review` 슬래시 커맨드 (`.claude/commands/review.md`) 와
#   본 CI 스크립트가 동일한 `.claude/agents/{webAdmin,appUser}-reviewer.md` 를 사용한다.
#   리뷰 룰을 수정할 때는 해당 에이전트 파일만 편집하면 양쪽이 즉시 적용된다.
#


set -euo pipefail


# ============================================================================
# 0. 상수 / 환경 변수
# ============================================================================


GITLAB_URL="${CI_SERVER_URL:-https://gitlab.fingate.kr}"
GITLAB_API="${GITLAB_URL%/}/api/v4"


# 스크립트 자기 위치 — fe/.claude/agents/ 를 찾기 위함
# 본 스크립트는 fe/scripts/mr-review.sh 에 위치하므로 ../.claude/agents 로 1단 위로
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
RULES_DIR="${FE_REVIEW_RULES_DIR:-${SCRIPT_DIR}/../.claude/agents}"


MAX_DIFF_LINES="${FE_MAX_DIFF_LINES:-2500}"


# 작업 임시 디렉토리
TMP_DIR="$(mktemp -d -t fe-mr-review-XXXXXX)"
DIFF_FILE="${TMP_DIR}/diff.patch"
PROMPT_FILE="${TMP_DIR}/prompt.md"
REVIEW_FILE="${TMP_DIR}/review.md"


cleanup() {
    rm -rf "${TMP_DIR}"
}
trap cleanup EXIT


log() {
    printf '[mr-review] %s\n' "$*" >&2
}


die() {
    printf '[mr-review][ERROR] %s\n' "$*" >&2
    exit 1
}


# ============================================================================
# 1. 사전 점검
# ============================================================================


check_requirements() {
    local missing=()


    [[ -z "${CI_PROJECT_ID:-}" ]] && missing+=("CI_PROJECT_ID")
    [[ -z "${CI_MERGE_REQUEST_IID:-}" ]] && missing+=("CI_MERGE_REQUEST_IID")
    [[ -z "${PF_EF_FE_MR_REVIEW_BOT_KEY:-}" ]] && missing+=("PF_EF_FE_MR_REVIEW_BOT_KEY")
    [[ -z "${PF_EF_FE_CLAUDE_CODE_OAUTH_TOKEN:-}" ]] && missing+=("PF_EF_FE_CLAUDE_CODE_OAUTH_TOKEN")

    if [[ ${#missing[@]} -gt 0 ]]; then
        die "다음 환경 변수가 누락되었습니다: ${missing[*]}"
    fi


    command -v curl >/dev/null 2>&1 || die "curl 이 필요합니다"
    command -v git  >/dev/null 2>&1 || die "git 이 필요합니다"
    command -v claude >/dev/null 2>&1 || die "claude CLI 가 필요합니다 (npm i -g @anthropic-ai/claude-code)"


    if ! command -v jq >/dev/null 2>&1; then
        log "WARN: jq 가 없습니다 — JSON 파싱 일부가 sed fallback 으로 동작합니다"
    fi
}


# ============================================================================
# 2. GitLab API 헬퍼
# ============================================================================


gitlab_api() {
    local path="$1"; shift
    curl -sf \
        --header "PRIVATE-TOKEN: ${PF_EF_FE_MR_REVIEW_BOT_KEY}" \
        "$@" \
        "${GITLAB_API}/${path#/}"
}


# JSON 문자열 escape — jq 가 있으면 jq 로, 없으면 sed 로 fallback
json_escape() {
    if command -v jq >/dev/null 2>&1; then
        jq -Rs . <<<"$1"
    else
        # 매우 단순한 fallback — backslash, double-quote, newline, tab, carriage return
        local s="$1"
        s="${s//\\/\\\\}"
        s="${s//\"/\\\"}"
        s="${s//    /\\t}"
        s="${s//$'\r'/\\r}"
        s="${s//$'\n'/\\n}"
        printf '"%s"' "$s"
    fi
}


# ============================================================================
# 3. 프로젝트 / 스코프 감지
# ============================================================================


# CI_PROJECT_PATH 힌트(로그용). 실제 리뷰 스코프는 변경 파일 경로(detect_scope_from_files)로 결정.
detect_project_type() {
    case "${CI_PROJECT_PATH:-}" in
        */webAdmin|webAdmin|platform-ef-web|*ef-web*)
            echo "webAdmin"
            ;;
        *)
            echo "monorepo"
            ;;
    esac
}


# 변경 파일 목록을 보고 어느 영역인지 추론
# 출력: webAdmin / appUser / packages / mixed
detect_scope_from_files() {
    local files_text="$1"
    local has_webadmin=0
    local has_appuser=0
    local has_packages=0


    while IFS= read -r f; do
        [[ -z "$f" ]] && continue
        case "$f" in
            webAdmin/*|*/webAdmin/*) has_webadmin=1 ;;
            appUser/*|*/appUser/*)   has_appuser=1 ;;
            packages/*|*/packages/*) has_packages=1 ;;
        esac
    done <<<"$files_text"


    local count=$((has_webadmin + has_appuser + has_packages))
    if [[ $count -gt 1 ]]; then
        echo "mixed"
    elif [[ $has_webadmin -eq 1 ]]; then
        echo "webAdmin"
    elif [[ $has_appuser -eq 1 ]]; then
        echo "appUser"
    elif [[ $has_packages -eq 1 ]]; then
        echo "packages"
    else
        echo "other"
    fi
}


# ============================================================================
# 4. MR diff 수집
# ============================================================================


# 한 라인이 너무 긴 경우(미니파이 JSON 등 path 필터를 우회한 케이스) 라인 자체만 잘라내
# 라인 단위 truncate 의 사각지대를 메운다. 일반 소스 라인은 보통 < 200자라 영향 없음.
cap_long_lines() {
    awk -v MAXLEN=2000 '
        length($0) > MAXLEN {
            print substr($0, 1, MAXLEN) "  /* ... line truncated, " (length($0) - MAXLEN) " chars elided ... */"
            next
        }
        { print }
    '
}


collect_mr_diff() {
    log "MR 변경분 수집 중 (project=${CI_PROJECT_ID}, MR=${CI_MERGE_REQUEST_IID})"


    local mr_json
    mr_json="$(gitlab_api "projects/${CI_PROJECT_ID}/merge_requests/${CI_MERGE_REQUEST_IID}/changes")" \
        || die "GitLab API merge_requests/changes 호출 실패"


    # 변경 파일 목록 추출
    local files_text=""
    if command -v jq >/dev/null 2>&1; then
        files_text="$(jq -r '.changes[]?.new_path // empty' <<<"$mr_json")"
    else
        files_text="$(sed -n 's/.*"new_path"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p' <<<"$mr_json")"
    fi


    if [[ -z "$files_text" ]]; then
        log "변경 파일이 없습니다 — 리뷰 종료"
        printf '' > "${DIFF_FILE}"
        echo "other" > "${TMP_DIR}/scope"
        echo "0" > "${TMP_DIR}/file_count"
        return 0
    fi


    # 프론트엔드 확장자 필터
    # 주의: 미니파이된 단일라인 JSON (lottie 애니메이션, 생성 캐시) 은
    # head -n 라인 truncate 를 우회해 프롬프트를 수백 KB ~ MB 로 부풀리고
    # Claude CLI 입력 한도를 넘겨 silent fail 을 유발한다 → AI 리뷰 가치도 0 이라 사전 제외.
    local filtered
    filtered="$(awk '
        # 제외 1: lottie / animations 폴더의 JSON (애니메이션 데이터, 미니파이 단일라인)
        # 주의: 문자 클래스 안의 / 도 BSD awk 호환을 위해 \/ 로 이스케이프
        /(^|\/)lottie\/[^\/]+\.json$/      { next }
        /(^|\/)animations\/[^\/]+\.json$/  { next }
        # 제외 2: 생성 캐시 (.cache-*.json — scripts/output/.cache-openapi.json 등)
        /(^|\/)\.cache-[^\/]+\.json$/      { next }
        # 제외 3: 명시적 minified JSON
        /\.min\.json$/                     { next }

        /\.(ts|tsx|js|jsx|cjs|mjs|json|ya?ml|md|css|scss)$/ {print}
        /(^|\/)(package\.json|pnpm-workspace\.yaml|tsconfig.*\.json|\.gitlab-ci\.yml|\.eslintrc.*|tailwind\.config\..*)$/ {print}
    ' <<<"$files_text" | sort -u)"


    if [[ -z "$filtered" ]]; then
        log "프론트엔드 관련 파일이 없습니다 — 리뷰 스킵"
        printf '' > "${DIFF_FILE}"
        echo "other" > "${TMP_DIR}/scope"
        echo "0" > "${TMP_DIR}/file_count"
        return 0
    fi


    local file_count
    file_count="$(printf '%s\n' "$filtered" | wc -l | tr -d ' ')"
    echo "$file_count" > "${TMP_DIR}/file_count"


    # scope 감지
    local scope
    scope="$(detect_scope_from_files "$filtered")"
    echo "$scope" > "${TMP_DIR}/scope"
    log "감지된 scope: ${scope} (${file_count} 파일)"


    # diff 본문 수집 — 직접 git diff 사용 (CI checkout 이미 되어 있음)
    # CI 환경에서는 base/source SHA 가 정확히 필요
    local base_sha="${CI_MERGE_REQUEST_DIFF_BASE_SHA:-}"
    local head_sha="${CI_COMMIT_SHA:-HEAD}"


    if [[ -n "$base_sha" ]] && git rev-parse --verify "$base_sha" >/dev/null 2>&1; then
        log "git diff ${base_sha}..${head_sha}"
        # shellcheck disable=SC2086
        git diff --no-color "${base_sha}" "${head_sha}" -- $(echo "$filtered" | tr '\n' ' ') 2>/dev/null \
            | cap_long_lines > "${DIFF_FILE}" || true
    else
        log "base SHA 없음 → MR API 의 diff 사용"
        if command -v jq >/dev/null 2>&1; then
            jq -r '
                .changes[]?
                | select(.new_path != null)
                | "diff --git a/" + (.old_path // .new_path) + " b/" + .new_path + "\n" + (.diff // "")
            ' <<<"$mr_json" \
                | cap_long_lines > "${DIFF_FILE}"
        else
            log "WARN: jq 없음 + base SHA 없음 → diff 본문 비어있을 수 있음"
            printf '' > "${DIFF_FILE}"
        fi
    fi


    # empty diff guard: 파일은 있으나 diff 본문이 비어있을 때 경고
    if [[ ! -s "${DIFF_FILE}" ]]; then
        log "WARN: ${file_count} 개 파일이 변경되었으나 diff 본문이 비어있습니다 (git diff 실패 또는 API fallback 부재)"
        log "WARN: 파일 목록만으로 리뷰를 진행합니다"
    fi


    # truncate
    local total_lines
    total_lines="$(wc -l < "${DIFF_FILE}" | tr -d ' ')"
    if [[ "$total_lines" -gt "$MAX_DIFF_LINES" ]]; then
        log "diff 가 ${total_lines} 줄 → ${MAX_DIFF_LINES} 줄로 truncate"
        head -n "$MAX_DIFF_LINES" "${DIFF_FILE}" > "${DIFF_FILE}.trimmed"
        printf '\n... (truncated %d more lines) ...\n' "$((total_lines - MAX_DIFF_LINES))" >> "${DIFF_FILE}.trimmed"
        mv "${DIFF_FILE}.trimmed" "${DIFF_FILE}"
    fi


    # 변경 파일 목록도 보관
    printf '%s\n' "$filtered" > "${TMP_DIR}/files.txt"
}


# ============================================================================
# 5. 리뷰 룰 로드 (.claude/agents/ 의 reviewer 에이전트 파일)
# ============================================================================


# 룰 파일 경로는 RULES_DIR 기준 (default = ${SCRIPT_DIR}/../.claude/agents)
WEBADMIN_REVIEWER_FILE="${RULES_DIR}/webAdmin-reviewer.md"
APPUSER_REVIEWER_FILE="${RULES_DIR}/appUser-reviewer.md"


# YAML frontmatter (---...---) 제거 — 에이전트 파일을 prompt 에 깔끔하게 임베드
strip_frontmatter() {
    local file="$1"
    awk '
        BEGIN { in_fm = 0; passed = 0 }
        /^---[[:space:]]*$/ {
            if (!passed) {
                if (in_fm == 0) { in_fm = 1; next }
                else            { in_fm = 0; passed = 1; next }
            }
        }
        { if (!in_fm) print }
    ' "$file"
}


load_review_rules() {
    log "리뷰 룰 로드: ${RULES_DIR}"


    if [[ ! -f "$WEBADMIN_REVIEWER_FILE" ]]; then
        die "webAdmin-reviewer.md 가 없습니다: ${WEBADMIN_REVIEWER_FILE}"
    fi
    if [[ ! -f "$APPUSER_REVIEWER_FILE" ]]; then
        die "appUser-reviewer.md 가 없습니다: ${APPUSER_REVIEWER_FILE}"
    fi


    log "  - $(basename "$WEBADMIN_REVIEWER_FILE") ($(wc -l < "$WEBADMIN_REVIEWER_FILE" | tr -d ' ') 줄)"
    log "  - $(basename "$APPUSER_REVIEWER_FILE")  ($(wc -l < "$APPUSER_REVIEWER_FILE" | tr -d ' ') 줄)"
}


# ============================================================================
# 6. 프롬프트 생성
# ============================================================================


build_prompt() {
    local scope="$1"
    local file_count="$2"


    local files_block
    files_block="$(cat "${TMP_DIR}/files.txt" 2>/dev/null || echo '(없음)')"


    local diff_block
    diff_block="$(cat "${DIFF_FILE}" 2>/dev/null || echo '(없음)')"


    # scope 별로 reviewer 에이전트 파일을 임베드
    # 단일 source of truth = .claude/agents/{webAdmin,appUser}-reviewer.md
    local reviewer_block=""
    case "$scope" in
        webAdmin)
            reviewer_block="### webAdmin-reviewer 에이전트


$(strip_frontmatter "$WEBADMIN_REVIEWER_FILE")"
            ;;
        appUser)
            reviewer_block="### appUser-reviewer 에이전트


$(strip_frontmatter "$APPUSER_REVIEWER_FILE")"
            ;;
        packages|mixed|other|*)
            # packages 변경은 양쪽 앱에 모두 영향 → 두 reviewer 모두 적용
            reviewer_block="### webAdmin-reviewer 에이전트


$(strip_frontmatter "$WEBADMIN_REVIEWER_FILE")


---


### appUser-reviewer 에이전트


$(strip_frontmatter "$APPUSER_REVIEWER_FILE")"
            ;;
    esac


    cat > "${PROMPT_FILE}" <<EOF
# Moggoji 프론트엔드 MR 자동 리뷰


당신은 Moggoji(EF) 프론트엔드 모노레포(\`fe/\`) 의 자동 코드 리뷰어입니다.
아래에 임베드된 reviewer 에이전트 정의 를 본인의 시스템 프롬프트로 간주하여
변경분을 평가하고, 판정(PASS / WARN / BLOCK) 과 함께 한국어 리뷰 코멘트를 작성하세요.


> 본 프롬프트의 reviewer 룰은 \`fe/.claude/agents/{webAdmin,appUser}-reviewer.md\` 와
> 동일 합니다. 로컬 Claude Code 세션에서 \`/review\` 슬래시 커맨드로 같은 룰을
> 사전 검증할 수 있습니다.


## MR 정보


- GitLab 프로젝트 경로: \`${CI_PROJECT_PATH:-?}\`
- MR IID: \`!${CI_MERGE_REQUEST_IID}\`
- 변경 파일 수: ${file_count}
- 감지된 스코프: \`${scope}\`
  - \`webAdmin\`: 관리자 웹 (React 19 + Vite + FSD Phase 4)
  - \`appUser\`:  RN 모바일 앱 (Expo SDK 55 + NativeWind v4 + Light FSD)
  - \`packages\`: 공유 패키지 (\`@repo/api\`, \`@repo/design-token\`, \`@repo/common-code\`, \`@repo/icons\`) — 양쪽 reviewer 모두 적용
  - \`mixed\`:    여러 영역 동시 변경 — 양쪽 reviewer 모두 적용
  - \`other\`:    파악 불가 (CI/문서 등) — 양쪽 reviewer 모두 적용


## 변경 파일 목록


\`\`\`
${files_block}
\`\`\`


## 변경 diff (unified)


\`\`\`diff
${diff_block}
\`\`\`


---


## 적용할 Reviewer 에이전트 룰


${reviewer_block}


---


## 출력 형식 (반드시 이대로)


\`\`\`markdown
## 🤖 Moggoji 프론트엔드 자동 리뷰


Verdict: PASS | WARN | BLOCK
Scope: ${scope}
Files: ${file_count}


### 요약
- 한 줄 요약 (변경 의도 + 위험도)


### 🔴 BLOCK (반드시 수정)
1. 파일경로:줄번호 — 한 줄 요약
   - 근거: reviewer 에이전트 룰의 어느 카테고리/체크리스트 항목 위반인지 명시
   - 제안 패치:
     \\\`\\\`\\\`diff
     - 잘못된 코드
     + 수정된 코드
     \\\`\\\`\\\`


### 🟡 WARN (권장)
- (없으면 "없음")


### 🟢 정보
- (없으면 생략)


### ✅ 잘 된 점
- 2~3개 (없으면 생략)
\`\`\`


## 판정 기준 (엄수)


- BLOCK: 다음 중 하나 이상 해당
  1. reviewer 에이전트 룰의 🔴 카테고리 위반 (FSD/Phase 4 의존성 방향, 레이어 역할, API 계층, 공통코드, 인증/토큰, UserRole, NativeWind 강제 규칙, Provider 순서, UX 인프라 등)
  2. 인증/토큰 아키텍처 훼손 (\`/session/refresh\` URL · isRefreshing 큐 · authReady 흐름)
  3. \`@repo/api\` · \`@repo/common-code\` 우회 import (구 \`shared/stores/commonCodeStore\`, \`features/*/api/\` 폴더 등)
  4. 시크릿/토큰 하드코딩, sanitize 없는 \`dangerouslySetInnerHTML\`, \`eval\`/\`Function\`, \`.env\` 신규 커밋
  5. \`as any\` / \`eslint-disable\` / \`@ts-ignore\` 신규 추가
- WARN: 🟡 카테고리 위반 (성능/접근성/네이밍/Fast Refresh 등) 으로 머지는 가능하나 권장 수정
- PASS: 위 어느 항목도 해당하지 않거나, 변경 자체가 주석/문서/사소한 리팩터링


## 작성 원칙


- reviewer 에이전트 룰에 명시되지 않은 개인 취향 코멘트 금지
- 추측 금지 — 확신 없으면 \`WARN\` 으로 다운그레이드
- 한국어로 간결하게. 같은 지적 반복 금지
- 반드시 \`**Verdict**: ...\` 라인을 출력 (BLOCK 자동 감지에 사용)
EOF
}


# ============================================================================
# 7. Claude CLI 호출
# ============================================================================


run_claude_review() {
    log "Claude Code CLI 호출 중..."
    # GitLab CI 변수명 → Claude CLI 가 인식하는 환경변수명으로 매핑
    export CLAUDE_CODE_OAUTH_TOKEN="${PF_EF_FE_CLAUDE_CODE_OAUTH_TOKEN}"
    local prompt_bytes
    prompt_bytes="$(wc -c < "${PROMPT_FILE}" | tr -d ' ')"
    log "프롬프트 파일 크기: ${prompt_bytes} bytes (stdin 전달 — argv 한도 회피)"


    # --output-format text 로 마크다운 텍스트만 받는다
    # --max-turns 5 — 단일 리뷰는 1 turn 이면 충분, 안전 마진
    # --disable-slash-commands — 셸 컨텍스트에서 슬래시 커맨드 차단
    # stdin 은 Claude CLI 에서 "보조 컨텍스트" 로 처리됨 → 짧은 지시만 -p 로, 큰 내용은 stdin 으로
    # 이렇게 하면 argv 에 거대 문자열이 들어가지 않아 Linux MAX_ARG_STRLEN 한도를 회피
    set +e
    cat "${PROMPT_FILE}" | claude -p "아래 stdin 컨텍스트에 MR 리뷰 지시와 diff 가 포함되어 있습니다. 지시대로 리뷰를 수행하세요." \
            --output-format text \
            --max-turns 5 \
            --disable-slash-commands \
            > "${REVIEW_FILE}" 2>"${TMP_DIR}/claude.err"
    local claude_exit=$?
    set -e

    if [[ $claude_exit -ne 0 ]]; then
        log "Claude CLI 호출 실패 (exit=${claude_exit}, prompt=${prompt_bytes} bytes)"
        log "stderr (전체):"
        cat "${TMP_DIR}/claude.err" >&2 || true
        if [[ -s "${REVIEW_FILE}" ]]; then
            log "stdout 마지막 4KB (참고 — 일부 CLI 는 에러를 stdout 으로도 흘림):"
            tail -c 4096 "${REVIEW_FILE}" >&2 2>/dev/null || true
        else
            log "stdout 비어있음"
        fi
        die "claude CLI 실패"
    fi


    if [[ ! -s "${REVIEW_FILE}" ]]; then
        die "Claude 응답이 비어있음"
    fi


    log "리뷰 응답 수신 — $(wc -l < "${REVIEW_FILE}" | tr -d ' ') 줄"
}


# ============================================================================
# 8. GitLab MR 에 코멘트 게시
# ============================================================================


post_review_comment() {
    log "MR 에 리뷰 코멘트 게시 중..."


    local body
    body="$(cat "${REVIEW_FILE}")"


    local body_json
    body_json="$(json_escape "$body")"


    local payload
    payload="{\"body\": ${body_json}}"


    local resp
    if ! resp="$(curl -sf \
            --header "PRIVATE-TOKEN: ${PF_EF_FE_MR_REVIEW_BOT_KEY}" \
            --header "Content-Type: application/json" \
            --data "$payload" \
            "${GITLAB_API}/projects/${CI_PROJECT_ID}/merge_requests/${CI_MERGE_REQUEST_IID}/discussions")"; then
        die "GitLab discussions API 호출 실패"
    fi


    log "코멘트 게시 완료"
}


# ============================================================================
# 9. Verdict 파싱 / 종료 코드 결정
# ============================================================================


# "### 🔴 BLOCK (반드시 수정)" ~ 다음 "###" 전까지 번호 목록이 있으면(플레이스홀더·"없음" 제외) 실질 BLOCK 항목으로 본다.
# 모델이 **Verdict**: WARN 과 본문 BLOCK 섹션을 엇갈리게 쓰는 경우 CI 와 MR 표시를 맞추기 위함.
has_substantive_block_section() {
    local file="$1"
    awk '
        BEGIN { in_sec = 0; found = 0 }
        /^###/ {
            if ($0 ~ /BLOCK/ && ($0 ~ /🔴/ || $0 ~ /반드시 수정/)) { in_sec = 1; next }
            in_sec = 0
            next
        }
        /^🔴[[:space:]]*BLOCK/ {
            in_sec = 1
            next
        }
        in_sec && /^[[:space:]]*[0-9]+\.[[:space:]]+/ {
            rest = $0
            sub(/^[[:space:]]*[0-9]+\.[[:space:]]+/, "", rest)
            gsub(/^[[:space:]]+|[[:space:]]+$/, "", rest)
            if (length(rest) == 0) next
            rl = tolower(rest)
            if (rl ~ /^없음([[:space:]]|$)/) next
            if (rest ~ /파일경로/ && rest ~ /줄번호/) next
            found = 1
        }
        END { exit(found ? 0 : 1) }
    ' "$file"
}


determine_verdict() {
    # 줄 선두 고정(^) 없음 — 인용/들여쓰기로 Verdict 줄이 맨 앞이 아닐 수 있음
    if grep -qiE '\*\*Verdict\*\*[[:space:]]*:[[:space:]]*BLOCK\b' "${REVIEW_FILE}"; then
        echo "BLOCK"
    elif grep -qiE '\*\*Verdict\*\*[[:space:]]*:[[:space:]]*WARN\b' "${REVIEW_FILE}"; then
        echo "WARN"
    elif grep -qiE '\*\*Verdict\*\*[[:space:]]*:[[:space:]]*PASS\b' "${REVIEW_FILE}"; then
        echo "PASS"
    else
        # Verdict 파싱 실패 → 안전하게 WARN
        echo "WARN"
    fi
}


# Verdict 줄과 본문 BLOCK 섹션을 합쳐 최종 판정 (둘 중 하나라도 BLOCK 이면 BLOCK)
resolve_final_verdict() {
    local stated="$1"
    local file="$2"


    if has_substantive_block_section "$file"; then
        if [[ "$stated" != "BLOCK" ]]; then
            log "BLOCK 섹션에 필수 수정 항목이 있으나 **Verdict** 는 ${stated} — 불일치로 BLOCK 처리"
        fi
        echo "BLOCK"
        return
    fi


    echo "$stated"
}


# ============================================================================
# 10. 메인
# ============================================================================


main() {
    log "===== Moggoji 프론트엔드 MR 자동 리뷰 시작 ====="
    check_requirements


    local proj_type
    proj_type="$(detect_project_type)"
    log "프로젝트 타입: ${proj_type}"


    collect_mr_diff


    local file_count
    file_count="$(cat "${TMP_DIR}/file_count")"
    if [[ "$file_count" == "0" ]]; then
        log "리뷰 대상 파일 없음 — PASS 처리하고 종료"
        exit 0
    fi


    local scope
    scope="$(cat "${TMP_DIR}/scope")"


    load_review_rules
    build_prompt "$scope" "$file_count"
    run_claude_review
    post_review_comment


    local stated verdict
    stated="$(determine_verdict)"
    verdict="$(resolve_final_verdict "$stated" "${REVIEW_FILE}")"
    log "Verdict: ${verdict} (모델 표기: ${stated})"


    case "$verdict" in
        BLOCK)
            log "===== BLOCK 판정 — 잡 실패 처리 (exit 1) ====="
            exit 1
            ;;
        WARN)
            log "===== WARN 판정 — 잡 통과 ====="
            exit 0
            ;;
        PASS)
            log "===== PASS 판정 — 잡 통과 ====="
            exit 0
            ;;
        *)
            log "WARN: Verdict 파싱 실패 — 안전하게 통과 처리"
            exit 0
            ;;
    esac
}


main "$@"