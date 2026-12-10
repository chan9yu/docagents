# docagents

여러 AI 코딩 에이전트가 함께 쓰는 스킬과 룰을 모아 둔 저장소다.

스킬과 룰 파일은 `~/.agents`에만 둔다. 에이전트의 설정 폴더에는 이곳을 가리키는 심볼릭 링크를 만든다. 파일을 한 번 고치면 링크를 건 도구가 모두 고친 내용을 읽는다.

지금 링크를 거는 곳은 `~/.claude` 하나다. 다른 도구를 붙이려면 `scripts/link-agents.sh`의 `SKILL_TARGETS`와 `RULE_TARGETS`에 그 도구의 폴더를 더한다.

## 구조

```
.agents/
├── skills/                    # 에이전트 스킬
├── rules/                     # 언어와 도메인별 규칙 (12개)
├── scripts/
│   ├── link-agents.sh         # 설정 폴더에 링크를 만든다
│   ├── build-korean-writing-skill.sh  # 한국어 룰을 claude.ai 계정에 올릴 스킬 파일로 묶는다
│   └── strip-orca-lock.jq     # 커밋할 때 .skill-lock.json에서 Orca 스킬 항목을 빼는 필터
├── .skill-lock.json           # 설치한 스킬의 출처와 버전 해시
└── .gitattributes             # .skill-lock.json에 필터를 건다
```

## 스킬

직접 만든 스킬과 `npx skills`로 설치한 스킬이 함께 있다.

| 스킬 | 하는 일 | 출처 |
| --- | --- | --- |
| `frontend-fundamentals` | 가독성과 예측 가능성, 응집도, 결합도로 프론트엔드 코드를 진단한다 | 직접 |
| `frontend-sdk-development` | 외부 개발자가 쓰는 프론트엔드 SDK의 공개 API를 설계하고 고친다 | 직접 |
| `no-slop` | 지워도 동작이 그대로인 코드를 만들지 않게 자기 diff를 점검하고 받은 코드에서 그런 코드를 찾는다 | 직접 |
| `radio-system-design` | 코드를 쓰기 전에 프론트엔드 기능을 RADIO 5단계로 설계한다 | 직접 |
| `to-m4a` | 녹화 영상에서 음성만 뽑아 클로바노트용 m4a로 바꾼다 | 직접 |
| `code-review-skill` | 20개 넘는 언어와 프레임워크의 코드 리뷰 기준을 제공한다 | 설치 |
| `find-skills` | 스킬을 검색하고 설치한다 | 설치 |
| `grill-me` | 계획과 설계를 압박 질문으로 검증한다. 사용자가 직접 부를 때만 실행된다 | 설치 |
| `grilling` | 계획과 결정을 압박 질문으로 검증한다 | 설치 |
| `handoff` | 대화를 인수인계 문서로 줄인다 | 설치 |
| `ui-ux-pro-max` | 스타일과 팔레트, 글꼴 조합 같은 UI 디자인 자료를 검색한다 | 설치 |

새 스킬은 `skill-creator`로 만든다.

### Orca가 관리하는 스킬

`orca-cli`와 `orca-computer-use`, `orchestration`, `computer-use`는 Orca가 `skills/`에 설치하고 갱신한다. Orca가 기기마다 다시 설치하므로 `.gitignore`로 제외한다.

Orca는 이 스킬들의 항목을 `.skill-lock.json`에도 적는다. `.gitattributes`가 `.skill-lock.json`에 `strip-orca` 필터를 걸고, `git add`를 하면 필터가 출처가 `stablyai/orca`인 항목을 뺀 내용을 스테이징한다. 작업 폴더의 파일은 그대로다.

필터 정의는 `.git/config`에 들어가므로 저장소를 새로 받은 기기에서 한 번 등록한다.

```bash
git config --local filter.strip-orca.clean 'jq --indent 2 -f scripts/strip-orca-lock.jq'
git config --local filter.strip-orca.smudge cat
```

## 룰

모든 프로젝트에 적용하는 범용 규칙이다. 프로젝트 고유의 설정값과 경로, 사내 용어는 담지 않는다. 그런 내용은 각 저장소의 `.agents/rules/`가 같은 파일 이름으로 갖고, 두 규칙이 어긋나면 저장소 쪽을 따른다.

| 룰 | 내용 |
| --- | --- |
| `autonomy.md` | 사용자 확인이 필요한 변경, 금지 표현, 99% 확신, 커밋 시점 |
| `change-baseline.md` | 구현 전 확인, 검사 순서, 같은 검사가 세 번 실패하면 되돌리기 |
| `code-style.md` | 근접성과 빈 줄, 매직 넘버, 복잡한 조건, 시간과 식별자 정규화 |
| `comments.md` | 주석 총량 제한. 타입 선언 안과 선언부에 쓰고 본문에는 쓰지 않는다 |
| `git-baseline.md` | 커밋 분할, 강제 푸시, 금지 패턴, 포맷터 훅이 unstaged 변경을 잃는 경우 |
| `no-fallback.md` | 오류를 빈 값이나 기본값으로 감추는 코드와 임시 우회 금지 |
| `no-overbuild.md` | 쓰이지 않는 추상화와 플랫폼 재구현, 얕은 테스트, 사람이 검토할 수 없는 크기의 변경 금지 |
| `react.md` | 이벤트 핸들러와 이벤트 props, 훅의 이름 |
| `testing.md` | TDD 원칙, mock 정책, flaky 테스트 처리, 금지 패턴 |
| `typescript.md` | 타입 안전성, 반환 타입, 네이밍과 동사 선택, enum 대신 as const |
| `korean-writing.md` | 명확성을 해치는 세 결함, 기호와 한자, 금지 표현 목록, 제목과 구성, 대신 쓰는 메시지 |
| `korean-writing-review.md` | 명확성 검토 질문, 비유와 번역 은유 판정, 고칠 때 생기는 새 위반, 지나치게 고친 곳 검증, 검사 명령 |

### 룰이 실리는 때

frontmatter에 `paths`가 없는 룰은 세션마다 실린다. `autonomy.md`와 `change-baseline.md`, `git-baseline.md`, `korean-writing.md`가 그렇다. 넷 가운데 `korean-writing.md`가 26KB로 가장 크다.

`paths`가 있는 나머지 여덟 개는 에이전트가 그 패턴에 맞는 파일을 읽거나 고칠 때 실린다.

## 사용법

### 1. 저장소를 받는다

```bash
git clone https://github.com/chan9yu/docagents.git ~/.agents
```

### 2. 설정 폴더에 링크를 만든다

```bash
bash ~/.agents/scripts/link-agents.sh --dry-run   # 무엇이 바뀔지 먼저 본다
bash ~/.agents/scripts/link-agents.sh
```

스크립트는 스킬을 폴더 단위로, 룰을 파일 단위로 링크한다. 여러 번 실행해도 되고, 이곳에서 없어진 항목의 링크는 지운다. 스킬이나 룰을 더한 뒤에도 다시 실행한다.

링크를 거는 곳은 `~/.claude`다. `CLAUDE_CONFIG_DIR`을 설정했으면 그 폴더에 건다. `~/.agents`와 설정 폴더가 같은 부모 폴더 아래 있으면 상대 경로로 링크해서 기기마다 홈 경로가 달라도 링크가 유지된다.

Orca 세션은 `CLAUDE_CONFIG_DIR`을 프로필 폴더로 바꿔 둔다. Orca 세션 안에서 실행할 때는 변수를 지우고 `~/.claude`에 건다.

```bash
env -u CLAUDE_CONFIG_DIR bash ~/.agents/scripts/link-agents.sh
```

### 3. 스킬을 관리한다

```bash
npx skills find <query>          # 검색
npx skills add <owner/repo> -g   # 전역 설치
npx skills check                 # 업데이트를 확인하고 갱신까지 한다
npx skills update                # 전체 갱신
```

설치하거나 갱신한 뒤에는 `skills/`와 `.skill-lock.json`의 변경을 커밋한다. 직접 만든 스킬은 `.skill-lock.json`에 없다.

### 4. 한국어 룰을 claude.ai 계정에 올린다

Claude 데스크탑 앱의 Chat과 Cowork에는 `~/.claude/rules`의 룰이 실리지 않는다. Chat은 `~/.claude`를 읽지 않는다. Cowork는 `~/.claude/rules`의 룰 파일이 작업 폴더 밖을 가리키는 링크면 건너뛴다([How Claude remembers your project](https://code.claude.com/docs/en/memory)). 두 곳에서도 한국어 룰을 쓰려면 스킬로 묶어 계정에 올린다.

```bash
bash ~/.agents/scripts/build-korean-writing-skill.sh
open -a Claude ~/.agents/dist/korean-writing.skill
```

스크립트는 `rules/korean-writing.md`를 `SKILL.md`로, `rules/korean-writing-review.md`를 `references/`로 옮겨 `dist/korean-writing.skill`을 만든다. 파일을 열면 데스크탑 앱이 플러그인 업로드 화면에 미리보기를 띄우고, 업로드를 누르면 계정에 들어간다. `dist/`는 커밋하지 않는다.

계정에 올린 스킬은 룰을 고쳐도 바뀌지 않는다. 룰을 고쳤으면 다시 묶어서 다시 올린다.

스킬은 설명이 요청과 맞을 때만 실린다. 룰처럼 세션마다 실리지는 않는다.

## 요구 사항

- Node.js. `npx skills`를 실행한다
- [jq](https://jqlang.github.io/jq/). `strip-orca` 필터가 쓴다
- 심볼릭 링크를 지원하는 파일 시스템
