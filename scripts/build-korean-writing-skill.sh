#!/usr/bin/env bash
#
# build-korean-writing-skill. 한국어 룰을 claude.ai 계정에 올릴 스킬 파일로 묶는다.
#
# Claude 데스크탑 앱의 Chat 과 Cowork 는 `~/.claude/rules` 의 링크를 읽지 않는다.
# 계정에 스킬로 올려 두면 두 곳에서도 같은 규칙을 쓴다. 스킬 본문은 `rules/` 의
# 두 파일을 그대로 옮긴 것이라 따로 고치지 않는다. 룰을 고쳤으면 다시 묶어서
# 다시 올린다.
#
# - SKILL.md 는 아래 머리말 뒤에 `rules/korean-writing.md` 를 붙여 만든다
# - `rules/korean-writing-review.md` 는 `references/` 에 넣는다
# - 두 파일의 frontmatter 는 뺀다. `paths` 는 스킬에서 쓰이지 않는다
#
# Usage:
#   bash ~/.agents/scripts/build-korean-writing-skill.sh
#   open ~/.agents/dist/korean-writing.skill   # 데스크탑 앱에서 열어 계정에 더한다
#
# macOS bash 3.2 호환.

set -euo pipefail

AGENTS_DIR="$(cd "$(dirname "$0")/.." && pwd)"

NAME="korean-writing"
RULE="$AGENTS_DIR/rules/korean-writing.md"
REVIEW="$AGENTS_DIR/rules/korean-writing-review.md"
OUT="$AGENTS_DIR/dist/$NAME.skill"

# claude.ai 가 받는 한도다. https://claude.com/docs/skills/how-to
MAX_DESCRIPTION_CHARS=1024
MAX_SKILL_LINES=500

# 스킬은 설명이 요청과 맞을 때만 실린다. 한국어로 쓰는 글이면 짧은 답에도
# 실리도록 대상을 넓게 적는다. 룰을 이미 읽은 Claude Code 세션에서는 같은
# 내용을 두 번 싣지 않도록 마지막 문장을 둔다.
DESCRIPTION='한국어로 글을 쓰거나 고칠 때 지키는 문장 규칙이다. AI가 쓴 티가 나는 표현을 걸러 낸다. 가운뎃점과 화살표, em dash, 이모지, 한자, 강조 틀, 세워 놓고 뒤집는 대조, 거창한 끝맺음, 구호 같은 제목, 번역체와 비유가 대상이다. 누가 무엇을 하는지와 요점이 먼저 보이게 쓴다. 한국어 답변과 문서, 보고서, 이메일, 메신저 답장, 블로그 글, 커밋 메시지, 코드 주석을 쓰기 전에 반드시 먼저 읽는다. 사용자가 한국어로 말을 걸면 짧은 답이라도 이 스킬을 읽고 답한다. "AI 티 안 나게", "자연스럽게 다듬어 줘", "윤문", "퇴고", "글 좀 봐줘"처럼 한국어 글을 고치거나 검토해 달라는 요청에도 쓴다. 한국어 작성 규칙이 이미 지침으로 실려 있는 Claude Code 세션에서는 다시 읽지 않는다.'

pretty() {
	case "$1" in
		"$HOME"/*) echo "~${1#"$HOME"}" ;;
		*) echo "$1" ;;
	esac
}

strip_frontmatter() {
	awk 'NR == 1 && $0 == "---" { skip = 1; next }
		skip && $0 == "---" { skip = 0; next }
		!skip' "$1"
}

for source in "$RULE" "$REVIEW"; do
	if [ ! -f "$source" ]; then
		echo "ERROR: $(pretty "$source") 가 없습니다." >&2
		exit 1
	fi
done

STAGE="$(mktemp -d)"
trap 'rm -rf "$STAGE"' EXIT

SKILL_DIR="$STAGE/$NAME"
mkdir -p "$SKILL_DIR/references"

{
	printf -- '---\nname: %s\ndescription: %s\n---\n\n' "$NAME" "$DESCRIPTION"
	cat <<'EOF'
<!-- docagents 저장소의 rules/korean-writing.md 에서 만든 파일이다. 고칠 때는 룰을 고치고 scripts/build-korean-writing-skill.sh 로 다시 묶는다. -->

아래 한국어 작성 규칙은 답변과 문서, 이메일, 메신저 답장, 코드 주석, 커밋 메시지처럼 한국어로 쓰는 글 전부에 적용한다. 규칙을 지키려고 내용을 바꾸거나 빼지 않는다. 규칙을 지켰다고 따로 알리지도 않는다.

본문에 나오는 `korean-writing.md`는 이 파일이고 `korean-writing-review.md`는 `references/korean-writing-review.md`다. 본문은 검토 파일이 함께 실린다고 적지만 스킬에서는 실리지 않는다. 다음 경우에 직접 읽는다.

- 문서나 보고서, 블로그 글처럼 여러 문단인 글을 쓸 때
- 이미 있는 글을 고치거나 검토할 때
- 비유나 영어 용어를 옮긴 말을 쓸지 판단할 때

검토 파일의 검사 명령은 글이 파일로 있고 셸을 쓸 수 있을 때만 돌린다. 대화 답변처럼 파일이 없는 글은 내기 전에 눈으로 확인한다.

1. 가운뎃점과 화살표, em dash, 이모지, 한자가 남았는지 본다. 규칙을 설명하려고 예로 든 경우는 예외다
2. 금지 표현 목록의 말이 들어갔는지 본다
3. 문장마다 명확성 절의 세 결함을 묻는다. 누가 무엇을 하는지가 주어와 서술어에 있는가. 지시어와 명사 묶음이 무엇을 가리키는지 처음 읽는 사람이 바로 아는가. 첫 문장만 읽고 요점을 말할 수 있는가
4. 고친 문장을 따로 다시 읽는다. 고치면서 뜻이나 확신의 정도가 바뀌지 않았는지 본다
EOF
	strip_frontmatter "$RULE"
} > "$SKILL_DIR/SKILL.md"

strip_frontmatter "$REVIEW" > "$SKILL_DIR/references/korean-writing-review.md"

description_chars="$(printf '%s' "$DESCRIPTION" | LC_ALL=en_US.UTF-8 wc -m | tr -d ' ')"
if [ "$description_chars" -gt "$MAX_DESCRIPTION_CHARS" ]; then
	echo "ERROR: description 이 ${description_chars}자입니다. ${MAX_DESCRIPTION_CHARS}자까지 올릴 수 있습니다." >&2
	exit 1
fi

skill_lines="$(wc -l < "$SKILL_DIR/SKILL.md" | tr -d ' ')"
if [ "$skill_lines" -ge "$MAX_SKILL_LINES" ]; then
	echo "ERROR: SKILL.md 가 ${skill_lines}줄입니다. ${MAX_SKILL_LINES}줄 아래로 줄입니다." >&2
	exit 1
fi

# zip 은 이미 있는 파일에 항목을 더하므로 먼저 지운다.
mkdir -p "$(dirname "$OUT")"
rm -f "$OUT"
(cd "$STAGE" && zip -qrX "$OUT" "$NAME")

echo "만들었습니다: $(pretty "$OUT")"
echo "  description ${description_chars}자, SKILL.md ${skill_lines}줄"
