---
title: AI 에이전트 엔지니어링
description: "AI 에이전트 엔지니어링 강의와 Claude Code 자료에서 학습한 컨텍스트, 하네스, 루프, 그래프 엔지니어링의 핵심 개념과 도구별 운용법을 정리한 문서이다."
type: raw
tags:
  - ai
  - ai-agent
  - claude-code
  - langgraph
status: draft
sources:
  - id: lecture-five-stages
    resource: https://biz.inflearn.com/course/mastering-the-5-stag/dashboard?cid=343507
    title: 하네스·루프·그래프 엔지니어링 - 프롬프트 다음의 AI 에이전트 다섯 단계(코드브릿지) 강의
  - id: context-engineering
    resource: https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents
    title: Effective context engineering for AI agents
  - id: harness-engineering
    resource: https://martinfowler.com/articles/harness-engineering.html
    title: Harness engineering for coding agent users
  - id: ralph
    resource: https://ghuntley.com/ralph/
    title: Ralph Wiggum as a "software engineer"
  - id: loop-engineering
    resource: https://addyosmani.com/blog/loop-engineering/
    title: Loop Engineering
  - id: multi-agent-research
    resource: https://www.anthropic.com/engineering/multi-agent-research-system
    title: How we built our multi-agent research system
  - id: dont-build-multi-agents
    resource: https://cognition.ai/blog/dont-build-multi-agents
    title: Don't Build Multi-Agents
  - id: langgraph-graph-api
    resource: https://docs.langchain.com/oss/python/langgraph/graph-api
    title: LangGraph Graph API 공식 문서
  - id: orca
    resource: https://www.onorca.dev/
    title: Orca 공식 사이트
  - id: claude-code-setup
    resource: https://code.claude.com/docs/en/setup
    title: Claude Code 설치 문서
  - id: claude-code-commands
    resource: https://code.claude.com/docs/en/commands
    title: Claude Code 커맨드 문서
  - id: claude-code-permission-modes
    resource: https://code.claude.com/docs/en/permission-modes
    title: Claude Code 권한 모드 문서
  - id: claude-code-memory
    resource: https://code.claude.com/docs/en/memory
    title: Claude Code CLAUDE.md 문서
  - id: claude-code-skills
    resource: https://code.claude.com/docs/en/skills
    title: Claude Code Skills 문서
  - id: claude-code-sub-agents
    resource: https://code.claude.com/docs/en/sub-agents
    title: Claude Code Subagents 문서
  - id: claude-code-hooks
    resource: https://code.claude.com/docs/en/hooks
    title: Claude Code Hooks 문서
  - id: claude-code-mcp
    resource: https://code.claude.com/docs/en/mcp
    title: Claude Code MCP 문서
  - id: claude-code-scheduled-tasks
    resource: https://code.claude.com/docs/en/scheduled-tasks
    title: Claude Code /loop 문서
  - id: claude-code-goal
    resource: https://code.claude.com/docs/en/goal
    title: Claude Code /goal 문서
  - id: claude-code-routines
    resource: https://code.claude.com/docs/en/routines
    title: Claude Code 클라우드 예약 작업 문서
  - id: claude-code-overview
    resource: https://code.claude.com/docs/ko/overview
    title: Claude Code 개요 문서
  - id: claude-code-tools-reference
    resource: https://code.claude.com/docs/en/tools-reference
    title: Claude Code 도구 문서
  - id: claude-code-skills-ko
    resource: https://code.claude.com/docs/ko/skills
    title: Claude Code Skills 한국어 문서
  - id: claude-code-mcp-quickstart
    resource: https://code.claude.com/docs/ko/mcp-quickstart
    title: Claude Code MCP 서버 연결 문서
  - id: agent-skills-specification
    resource: https://agentskills.io/specification
    title: Agent Skills 명세
  - id: dale-claude-code-playlist
    resource: https://www.youtube.com/playlist?list=PLapoeRAdKitcew463CmkoR0zTzPuYBVo8
    title: 달레의 클로드 코드(달레의 코드) 재생목록
  - id: dale-claude-code-mcp
    resource: https://www.youtube.com/watch?v=sCRbVt0ZpqQ&list=PLapoeRAdKitcew463CmkoR0zTzPuYBVo8
    title: 클로드 코드에 MCP 서버를 연결하는 법(달레의 코드) 영상
  - id: dale-claude-code-statusline
    resource: https://daleseo.com/claude-code-statusline/
    title: 클로드 코드 상태줄을 나만의 터미널 대시보드로 꾸미기
  - id: yozm-claude-md
    resource: https://yozm.wishket.com/magazine/detail/3339/
    title: CLAUDE.md 이렇게 쓰면 정말 편합니다
created: 2026-11-25
modified: 2026-12-29
---

AI 에이전트의 결과는 프롬프트 문장과 함께 에이전트가 보는 정보, 도구, 검증 방식, 반복 조건의 영향을 받는다.
이 문서는 여러 강의와 참고 자료로 학습한 컨텍스트, 하네스, 루프, 그래프 엔지니어링의 개념을 정리한 것이다.

## 사용 도구

|  **도구**   | **용도**                                                            |
| :---------: | :------------------------------------------------------------------ |
| Claude Code | 컨텍스트, 하네스, 루프, 그래프를 구성하는 데 사용했다.              |
|  LangGraph  | 상태, 노드, 엣지로 구성하는 그래프의 구조를 학습하는 데 사용했다.   |
|    Orca     | Claude와 Hermes 에이전트를 한 화면에서 병렬로 실행하는 데 사용했다. |

## AI 엔지니어링의 다섯 단계

각 단계는 이전 단계를 포함하는 층이다. 안쪽 단계의 설계가 부실하면 바깥 단계를 추가해도 품질이 개선되지 않으므로 안쪽부터 설계하고, 업무에 필요한 단계까지만 적용한다.[^lecture-five-stages]

| **단계** | **설계 대상**               |
| :------: | :-------------------------- |
| 프롬프트 | 요청 문장                   |
| 컨텍스트 | 모델이 보는 정보 전체       |
|  하네스  | 도구, 권한, 검증 장치       |
|   루프   | 반복 실행과 정지 조건       |
|  그래프  | 여러 에이전트의 역할과 흐름 |

## 핵심 개념

### 컨텍스트 엔지니어링

모델이 작업을 시작할 때 보는 정보를 선별하는 방법이다. 관련 없는 문서와 오래된 메모가 쌓이면 모델이 핵심을 놓치기 쉬우므로, 정보의 양보다 작업과의 관련성을 우선한다.[^context-engineering]

- 프로젝트 개요, 코딩 규칙, 금지 사항을 짧은 문서로 작성한다.
- 통과할 테스트와 수정 금지 경로처럼 준수 여부를 확인할 수 있는 조건을 쓴다.
- 새 코드를 요청할 때 같은 구조의 기존 파일을 예시로 지정한다.
- 문서 없이 먼저 실행해 누락된 정보를 찾고, 그 문제를 막는 내용만 문서에 추가한다.

### 하네스 엔지니어링

모델을 둘러싼 도구, 규칙, 검증 장치를 설계하는 방법이다. 에이전트가 실수하면 규칙이나 검증 장치를 수정해 재발을 막는다. 구성 요소는 작업 전에 방향을 정하는 **guides**와 작업 후에 결과를 확인하는 **sensors**로 구분한다.[^harness-engineering] 강의에서는 에이전트가 할 수 있는 일을 뜻하는 capabilities를 추가한다.[^lecture-five-stages]

| **구성 요소** |   **구분**   | **역할**                                   |
| :-----------: | :----------: | :----------------------------------------- |
|   CLAUDE.md   |    guides    | 세션마다 불러오는 프로젝트 규칙            |
|    Skills     |    guides    | 필요할 때만 본문을 불러오는 절차서         |
|     Hooks     |   sensors    | 특정 이벤트에서 실행되는 검사와 차단 장치  |
|   Subagents   | capabilities | 별도 컨텍스트에서 작업하는 역할별 에이전트 |
|      MCP      | capabilities | 외부 도구와 데이터를 연결하는 규격         |

CLAUDE.md는 모델이 참고하는 컨텍스트이므로 준수가 강제되지 않는다. 반드시 막아야 하는 동작은 `PreToolUse` 훅으로 차단한다.[^claude-code-memory]

### 루프 엔지니어링

사람 대신 시스템이 에이전트에게 다음 작업을 지시하도록 설계하는 방법이다.[^loop-engineering] 초기 방식인 Ralph는 같은 프롬프트를 셸 반복문으로 계속 실행하는 기법이다.[^ralph] 새 세션으로 반복하면 이전 대화가 남지 않으므로 진행 상황을 파일에 기록한다.

| **부품**  | **역할**                | **작성 기준**                                     |
| :-------: | :---------------------- | :------------------------------------------------ |
|  트리거   | 작업을 시작한다.        | 시간, 이벤트, 수동 실행 중에서 정한다.            |
| 상태 파일 | 진행 상황을 기록한다.   | 완료 항목, 실패 항목, 시도 횟수를 남긴다.         |
|   검증    | 통과와 실패를 구분한다. | 테스트나 린트처럼 종료 코드가 있는 커맨드를 쓴다. |
| 정지 규칙 | 반복을 끝낸다.          | 완료 조건과 사람을 호출할 조건을 모두 정한다.     |

정지 규칙에는 최대 반복 횟수도 둔다. 이는 무한 반복을 막는 안전장치이며 완료 조건을 대신하지 못한다.

Ralph의 기본 형태는 검증과 정지 신호가 없는 다음 반복문이다.

```bash
while :; do cat PROMPT.md | claude -p --dangerously-skip-permissions; done
```

검증과 정지 규칙을 추가한 구성은 `PROMPT.md`, `verify.sh`, `loop.sh`로 나눈다. `PROMPT.md`는 작업 지시와 상태 파일을 겸한다.

```markdown
# 미션

tests/ 안에서 실패하는 테스트를 하나씩 고친다.

# 규칙

- 한 번에 테스트 하나만 고친다
- 소스를 고쳐서 통과시킨다. 테스트를 지우거나 약화시키지 않는다
- 고친 뒤 반드시 npm test로 확인하고, 통과하면 커밋한다

# 진행 상황 (매 실행마다 이 부분을 읽고, 여기에 갱신한다)

- [x] auth.test.js - 통과 (커밋 a1b2c3d)
- [ ] payment.test.js - 2회 시도, 원인 미파악
- [ ] report.test.js - 아직 안 봄

# 종료 신호

전부 통과했으면 마지막 줄에 정확히: DONE
더 못 하겠으면 마지막 줄에 정확히: BLOCKED: <이유>
```

`verify.sh`는 종료 코드로 통과와 실패를 구분한다.

```bash
#!/usr/bin/env bash
npm test --silent
```

`loop.sh`는 반복 실행, 종료 신호 감지, 검증을 연결한다. 격리된 환경에서만 실행한다.

```bash
#!/usr/bin/env bash

MAX=20  # 최대 반복 횟수

for i in $(seq 1 $MAX); do
  echo "-- 반복 $i / $MAX --"

  out=$(claude -p "$(cat PROMPT.md)" --permission-mode bypassPermissions 2>&1)
  echo "$out" | tail -n 5

  if echo "$out" | grep -q '^DONE$'; then  # 완료 조건
    echo "완료 선언"; exit 0
  fi
  if echo "$out" | grep -q '^BLOCKED:'; then  # 사람을 호출할 조건
    echo "막혔습니다 - 사용자가 확인해야 합니다" >&2; exit 2
  fi

  ./verify.sh || echo "검증 실패 - 다음 반복에서 재시도"
done

echo "$MAX회 도달 - 사용자 호출" >&2; exit 1
```

### 그래프 엔지니어링

여러 에이전트의 역할과 실행 순서를 노드와 엣지로 구성하는 방법이다. 서로 의존하지 않는 작업을 병렬로 처리하고, 작업한 에이전트와 검증하는 에이전트를 분리한다.

- **노드**: 개별 작업 단위
- **엣지**: 다음에 실행할 노드를 정하는 연결
- **상태**: 노드가 함께 읽고 갱신하는 데이터
- **맥락 경계**: 작업 과정의 대화를 검증자에게 전달하지 않는 구분
- **판정 규칙**: 작업자와 검증자의 의견이 다를 때 적용하는 기준
- **실패 격리**: 한 노드의 오류가 영향을 주는 범위의 제한

Cognition은 맥락을 공유하지 않는 에이전트들이 서로 다른 가정으로 작업해 결과가 충돌한다고 지적한다.[^dont-build-multi-agents] 강의에서는 이를 반영해 생성과 수정은 맥락을 공유하고, 읽기 전용 검증은 맥락을 분리하는 구성을 제안한다.[^lecture-five-stages]

Anthropic의 자체 데이터에서 에이전트는 일반 채팅의 약 4배, 다중 에이전트 시스템은 약 15배의 토큰을 사용했다.[^multi-agent-research] 병렬 처리나 독립 검증의 이점이 이 비용보다 큰 작업에 그래프를 적용한다.

## Claude Code 운용

### 설치와 실행

Claude 구독으로 사용하려면 Pro 이상의 플랜이 필요하다.[^claude-code-setup]

```bash
# macOS, Linux, WSL에 설치
curl -fsSL https://claude.ai/install.sh | bash

# 설치 상태 진단
claude doctor

# 프로젝트 폴더에서 실행
claude

# 가장 최근 대화 이어가기
claude --continue
```

```powershell
# Windows PowerShell에 설치
irm https://claude.ai/install.ps1 | iex
```

```batch
:: Windows CMD에 설치
curl -fsSL https://claude.ai/install.cmd -o install.cmd && install.cmd && del install.cmd
```

Windows에서 `claude` 커맨드를 찾지 못하면 사용자 환경 변수 `Path`에 `%USERPROFILE%\.local\bin`을 추가하고 터미널을 다시 연다.

### 권한 모드

실행 중에는 Shift+Tab으로 모드를 전환하고, 시작할 때는 `claude --permission-mode <모드>`로 지정한다.[^claude-code-permission-modes]

|      **모드**       | **승인 없이 실행하는 작업**            |
| :-----------------: | :------------------------------------- |
|      `default`      | 작업 폴더의 파일 읽기                  |
|    `acceptEdits`    | 읽기, 파일 편집, 기본 파일 커맨드      |
|       `plan`        | 읽기, 자동 검사를 통과한 커맨드        |
|       `auto`        | 분류 모델의 안전 검사를 거친 모든 작업 |
| `bypassPermissions` | 일부 예외를 제외한 모든 작업           |

`bypassPermissions`는 격리된 환경에서만 사용한다. 도구별 규칙은 `/permissions`에서 관리하며, 규칙에 쓰는 도구 이름은 공식 문서에서 확인한다.[^claude-code-tools-reference]

| **규칙** | **동작**               | **예시**               |
| :------: | :--------------------- | :--------------------- |
|  Allow   | 승인 없이 실행한다.    | `Bash(git status)`     |
|   Ask    | 실행 전 승인을 받는다. | `Bash(git push *)`     |
|   Deny   | 실행을 차단한다.       | `Bash(gh pr create *)` |

각 규칙은 현재 프로젝트의 개인 설정, 팀과 공유하는 프로젝트 설정, 모든 프로젝트에 적용하는 사용자 설정 중 한 곳에 저장한다.

### 기본 커맨드

|  **커맨드**   | **기능**                                         |
| :-----------: | :----------------------------------------------- |
|    `/help`    | 사용할 수 있는 커맨드를 표시한다.                |
|   `/status`   | 버전, 모델, 계정, 연결 상태를 표시한다.          |
|   `/config`   | 설정을 확인하고 변경한다.                        |
|   `/model`    | 사용할 모델을 변경한다.                          |
|   `/effort`   | 추론 강도를 변경한다.                            |
|    `/plan`    | 플랜 모드에서 작업 계획을 작성한다.              |
|    `/diff`    | 작업 트리의 변경 사항을 확인한다.                |
|    `/copy`    | 마지막 응답을 클립보드에 복사한다.               |
|   `/export`   | 대화를 텍스트로 내보낸다.                        |
|    `/mcp`     | MCP 서버의 연결과 인증을 관리한다.               |
| `/statusline` | 상태줄을 설정한다.[^dale-claude-code-statusline] |
|  `/upgrade`   | 상위 플랜으로 변경하는 페이지를 연다.            |

입력 앞에 `!`를 붙이면 셸 커맨드를 직접 실행한다.

### 컨텍스트 관리

|  **커맨드**   | **기능**                                     |
| :-----------: | :------------------------------------------- |
|    `/init`    | 프로젝트를 분석해 CLAUDE.md 초안을 생성한다. |
|   `/memory`   | CLAUDE.md를 편집한다.                        |
|  `/context`   | 항목별 컨텍스트 사용량을 표시한다.           |
|  `/compact`   | 현재 대화를 요약해 공간을 확보한다.          |
|   `/clear`    | 빈 컨텍스트로 새 대화를 시작한다.            |
|   `/resume`   | 이전 대화로 돌아간다.                        |
|   `/rewind`   | 대화와 코드를 이전 시점으로 되돌린다.        |
| `/btw <질문>` | 대화 기록에 추가하지 않고 별도 질문을 한다.  |
|   `/usage`    | 사용량을 확인한다.                           |

같은 작업을 이어갈 때는 `/compact`를 사용한다. 주제가 바뀌거나 검증을 시작할 때는 `/clear`를 사용한다.[^claude-code-commands] `/rewind`는 Bash로만 변경한 파일을 복구하지 못하므로 Git과 함께 사용한다.

### 하네스 구성

```text
프로젝트/
├── CLAUDE.md
├── .mcp.json
└── .claude/
    ├── settings.json
    ├── hooks/
    ├── skills/
    │   └── <스킬명>/
    │       └── SKILL.md
    └── agents/
        └── <에이전트명>.md
```

1. `CLAUDE.md`에 매 세션 필요한 규칙을 작성한다.
   상위 폴더와 현재 폴더의 파일은 이어 붙여 불러온다.[^claude-code-memory]
2. 반복 절차는 Skills로 옮긴다.
   `description`에 사용할 상황과 요청 표현을 구체적으로 적어야 자동으로 선택된다.[^claude-code-skills]
3. 검증 역할은 Subagents로 분리한다.
   `tools`를 `Read, Grep, Glob`으로 제한하면 파일을 수정하지 못한다.[^claude-code-sub-agents]
4. 반드시 지킬 규칙은 Hooks로 작성하고 `settings.json`에 등록한다.
   `PreToolUse` 훅이 종료 코드 2를 반환하면 도구 실행이 차단된다.[^claude-code-hooks]
5. 외부 도구가 필요하면 MCP 서버를 등록하고, 사용하지 않는 서버는 제거한다.

`CLAUDE.md`에는 준수 여부를 확인할 수 있는 규칙을 작성한다.

```markdown
# 결제 API 서버

Node/Express. 신규 엔드포인트는 /api/v2 하위에만 추가한다.

## 반드시 지킬 것

- DB 스키마 직접 수정 금지. migrations/ 폴더만 사용
- 커밋 전 npm test 통과 필수

## 참고

@docs/api-conventions.md
```

`.claude/skills/release-check/SKILL.md`는 배포 전 점검 절차서의 예시이다.

```markdown
---
name: release-check
description: 배포 전 점검. "배포해도 되나", "릴리스 전 확인" 같은 요청에 사용.
allowed-tools: Bash(npm test) Read
---

배포 전 다음을 순서대로 확인하고, 하나라도 실패하면 즉시 멈춘다.

1. npm test 실행 - 실패 시 중단
2. CHANGELOG.md에 이번 버전 항목이 있는지 확인
3. 환경 변수 파일이 커밋에 포함되지 않았는지 확인

결과를 통과/실패 표로 정리해 보고한다.
```

`.claude/agents/reviewer.md`는 읽기 전용 검증자의 예시이다.

```markdown
---
name: reviewer
description: 코드 변경을 비판적으로 검토한다. 작성이 끝난 뒤 허점을 찾을 때 사용.
tools: Read, Grep, Glob
model: sonnet
---

너는 코드를 고치지 않는다. 문제만 찾는다.

- 수정안을 제시하지 말고, 무엇이 왜 위험한지만 지적한다
- 근거 없는 지적은 하지 않는다. 파일과 줄 번호를 반드시 댄다
- 문제가 없으면 "문제 없음"이라고만 답한다
```

`.claude/hooks/guard.sh`는 위험한 Git 커맨드를 차단하는 훅이다. 표준 오류에 출력한 메시지는 Claude에 전달된다.

```bash
#!/usr/bin/env bash

input=$(cat)  # 훅 입력은 stdin으로 들어옴
if echo "$input" | grep -qE 'git (reset --hard|push --force)'; then
  echo "이 커맨드는 하네스에서 차단됩니다." >&2
  exit 2  # 차단
fi
exit 0  # 통과
```

`chmod +x`로 스크립트에 실행 권한을 부여하고, `.claude/settings.json`에 훅을 등록한다.

```json
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Bash",
        "hooks": [{ "type": "command", "command": "\"${CLAUDE_PROJECT_DIR}\"/.claude/hooks/guard.sh" }]
      }
    ]
  }
}
```

응답 종료 시점의 검사는 `Stop` 훅에 등록한다. 이 훅은 응답이 끝날 때마다 실행되므로 재작업 지시가 무한 반복되지 않게 작성한다.

MCP 서버를 등록할 때는 적용 범위인 스코프를 정한다. 스코프는 현재 프로젝트에서 혼자 쓰는 `local`(기본값), `.mcp.json`으로 팀과 공유하는 `project`, 모든 프로젝트에 적용하는 `user`로 구분한다.[^claude-code-mcp]

```bash
# 원격 서버 등록
claude mcp add --transport http notion https://mcp.notion.com/mcp

# 로컬 서버를 프로젝트 스코프로 등록
claude mcp add --scope project playwright -- npx -y @playwright/mcp@latest

# 연결 상태 확인
claude mcp list

# 서버 제거
claude mcp remove playwright
```

### 반복 실행

| **커맨드**  | **다음 실행 조건**            | **실행 위치**   |
| :---------: | :---------------------------- | :-------------- |
|   `/loop`   | 시간 간격                     | 현재 세션       |
|   `/goal`   | 완료 조건의 미충족            | 현재 세션       |
| `/schedule` | 예약 시각, API, GitHub 이벤트 | 클라우드        |
|  `/batch`   | 계획 승인 후 병렬 실행        | 작업별 worktree |

다음 예시는 순서대로 5분마다 배포 상태 확인, 테스트와 lint가 통과할 때까지 작업, 매일 오전 9시 코드 리뷰, `src/`의 Solid에서 React로의 이전을 지시한다.

```text
/loop 5m check the deploy status
/goal all tests in test/auth pass and the lint step is clean
/schedule daily code review at 9am
/batch migrate src/ from Solid to React
```

- `/loop`의 최소 간격은 1분이고, `/schedule`의 최소 간격은 1시간이다.[^claude-code-scheduled-tasks]
- `/goal`은 별도 모델이 대화에 나타난 결과로 완료 여부를 판정한다.
  조건은 테스트 출력처럼 대화에 표시되는 결과로 작성한다.[^claude-code-goal]
- `/schedule`은 클라우드에서 기본적으로 auto 모드로 실행되며, 기기를 꺼도 동작한다.
  ask 규칙에 해당하거나 차단이 반복되는 작업은 승인을 기다린다.[^claude-code-routines]

승인을 생략하는 반복 작업은 컨테이너나 VM에서 실행한다. worktree는 파일과 브랜치만 분리하고 셸이 전역 자격 증명에 접근하는 것은 막지 못한다. 첫 루프는 되돌릴 수 있는 작업으로 시작한다.

### 독립 검증

검증자가 작업 의도의 영향을 받지 않도록 결과물만 전달한다. `@` 멘션으로 서브에이전트를 부르면 현재 세션의 Claude가 전달할 프롬프트를 작성하므로 작업 의도가 섞일 수 있다. `--agent`로 새 세션을 시작하면 전달할 내용을 직접 정할 수 있다.[^claude-code-sub-agents]
다음은 감독자(`invigilator`)가 변경분을 검토하고 평가자(`evaluator`)가 두 주장을 판정하는 순서이며, 두 정의 파일은 아래에 있다.

```bash
# 작업 결과만 파일로 저장
git diff > /tmp/change.diff

# 감독자를 새 세션에서 실행해 변경분만 전달
claude --agent invigilator -p "$(cat /tmp/change.diff)"

# 평가자에게 작업자와 감독자의 주장만 전달
claude --agent evaluator -p "작업자: ... / 감독자: ..."
```

`.claude/agents/invigilator.md`는 작업물의 허술한 근거를 찾는 감독자이다.

```markdown
---
name: invigilator
description: 변경분만 보고 허술한 근거와 가짜 완료를 찾아낸다
tools: Read, Grep, Glob
disallowedTools: Write, Edit
model: opus
---

넘겨받은 변경분만 보고 판단하세요. 작성 의도는 묻지 말고, 고치지도 마세요.
다음 네 가지를 확인합니다.

1. 입력 검증이 빠진 곳
2. 에러 처리가 없는 경로
3. 이 저장소의 컨벤션을 벗어난 부분
4. 테스트가 실행하지 않는 분기

지적할 때는 반드시 파일명과 줄 번호를 대세요. 못 대면 지적하지 마세요.
```

`.claude/agents/evaluator.md`는 두 주장을 판정 규칙에 따라 비교하는 평가자이다.

```markdown
---
name: evaluator
description: 작업자와 감독자의 주장을 규칙대로 판정한다
tools: Read
model: opus
---

아래 순서로 위에서부터 적용하세요.

1. 감독자가 파일명·줄 번호를 댔다 → 감독자 채택
2. 근거 없이 의심만 했다 → 작업자 채택
3. 안전·데이터 손실이 걸려 있다 → 근거가 약해도 사용자 호출
4. 같은 지적이 두 번 반복됐다 → 사용자 호출
```

- 검증 항목을 구체적으로 정하고, 지적마다 파일명과 줄 번호를 요구한다.
- 근거가 있는 지적은 반영하고, 근거가 없는 의심은 반영하지 않는다.
- 데이터 손실이나 보안과 관련되거나 같은 지적이 반복되면 사람이 판단한다.
- 검증자가 실패하거나 판단하지 못한 결과는 보류로 처리한다.

일반적인 변경 검토에는 버그를 찾는 `/code-review`, 코드를 정리하는 `/simplify`, 앱을 실행해 동작을 확인하는 `/verify`를 사용한다.

## LangGraph 운용

LangGraph는 상태를 공유하는 노드를 엣지로 연결해 실행하는 프레임워크이다. 상태, 노드, 엣지 순서로 설계한다.[^langgraph-graph-api]

1. 노드가 주고받을 데이터의 형식을 상태로 정의한다.
2. 상태를 읽고 변경한 키만 반환하는 함수를 노드로 등록한다.
3. 고정된 순서는 `add_edge`, 조건에 따른 분기는 `add_conditional_edges`로 연결한다.
4. `compile`로 그래프를 생성하고 `invoke`로 실행한다.

문서 검색 결과에 따라 분기하는 그래프의 흐름은 다음과 같다.

```text
질문 → 문서 검색 → 문서 있음 → 답변 생성 → 종료
                 → 문서 없음 → 대체 응답 → 종료
```

```python
from typing import TypedDict, Annotated
import operator

from langgraph.graph import StateGraph, START, END


class State(TypedDict):
    question: str
    docs: Annotated[list[str], operator.add]  # 병렬로 써도 합쳐진다
    answer: str


def retrieve(state: State) -> dict:
    hits = search(state["question"])  # search는 별도로 구현한 검색 함수
    return {"docs": hits}  # 바뀐 키만 반환


def generate(state: State) -> dict:
    return {"answer": f"{len(state['docs'])}개 문서를 근거로 답합니다."}


def route(state: State) -> str:  # 노드가 아니라 분기 로직
    return "generate" if state["docs"] else "fallback"


g = StateGraph(State)
g.add_node("retrieve", retrieve)
g.add_node("generate", generate)
g.add_node("fallback", lambda s: {"answer": "관련 문서를 못 찾았습니다."})

g.add_edge(START, "retrieve")
g.add_conditional_edges("retrieve", route, {"generate": "generate", "fallback": "fallback"})
g.add_edge("generate", END)
g.add_edge("fallback", END)

app = g.compile()
out = app.invoke({"question": "그래프가 뭐야?", "docs": [], "answer": ""})
print(out["answer"])
```

한 노드에서 여러 엣지가 나가면 대상 노드는 같은 super-step에서 병렬로 실행되고, 합류 노드는 앞선 작업이 모두 끝난 뒤 실행된다.

```python
g.add_edge("retrieve", "web_search")
g.add_edge("retrieve", "db_search")

g.add_edge("web_search", "merge")
g.add_edge("db_search", "merge")
```

병렬 노드가 같은 키를 갱신하면 `docs`처럼 `Annotated`로 리듀서를 지정한다. 리듀서가 없는 키를 동시에 갱신하면 `InvalidUpdateError`가 발생한다.

그래프 실행기의 원리는 라이브러리 없이 다음과 같이 구현할 수 있다. 실행기는 현재 노드의 반환값을 상태에 병합하고, 엣지나 분기 함수로 다음 노드를 정한다.

```python
START, END = "__start__", "__end__"


class MiniGraph:
    def __init__(self):
        self.nodes, self.edges, self.routers = {}, {}, {}

    def add_node(self, name, fn): self.nodes[name] = fn
    def add_edge(self, a, b): self.edges[a] = b
    def add_conditional_edges(self, a, fn): self.routers[a] = fn

    def invoke(self, state):
        cur, log = self.edges[START], []
        while cur != END:
            state = {**state, **self.nodes[cur](state)}  # 부분 업데이트를 병합
            log.append(cur)
            cur = self.routers[cur](state) if cur in self.routers else self.edges[cur]
        return state, log
```

## Orca 운용

Orca는 여러 코딩 에이전트를 병렬로 실행하는 IDE이다.[^orca] 총괄과 검증은 Claude, 자료 조사와 개발은 Hermes에 배정해 포트폴리오 페이지를 제작했다.

```text
총괄(Claude) → 자료 조사(Hermes)
총괄(Claude) → 개발(Hermes) ↔ 검증(Claude)
검증 통과 → 총괄(Claude)
```

1. 설정에서 Orca CLI와 오케스트레이션 스킬을 설치한다.
2. 프로젝트를 추가하고 에이전트별 터미널을 연다.
3. 총괄 터미널에서 `/orchestration`으로 역할, 에이전트 수, 검증 조건을 지시한다.
4. 검증 에이전트에는 결과물만 전달하도록 명시한다.

## 참고 자료

- 강의: 하네스·루프·그래프 엔지니어링[^lecture-five-stages]
- 영상
  - 달레의 클로드 코드 재생목록[^dale-claude-code-playlist]
  - 클로드 코드에 MCP 서버를 연결하는 법[^dale-claude-code-mcp]
- 글
  - CLAUDE.md 이렇게 쓰면 정말 편합니다[^yozm-claude-md]
  - 클로드 코드 상태줄을 나만의 터미널 대시보드로 꾸미기[^dale-claude-code-statusline]
- 공식 문서
  - Claude Code 개요[^claude-code-overview]
  - Claude Code 도구[^claude-code-tools-reference]
  - Claude Code Skills 한국어 문서[^claude-code-skills-ko]
  - Claude Code MCP 서버 연결[^claude-code-mcp-quickstart]
  - Agent Skills 명세[^agent-skills-specification]

[^lecture-five-stages]: [인프런](https://biz.inflearn.com/course/mastering-the-5-stag/dashboard?cid=343507)

[^context-engineering]: [Anthropic](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents)

[^harness-engineering]: [Martin Fowler](https://martinfowler.com/articles/harness-engineering.html)

[^ralph]: [Geoffrey Huntley](https://ghuntley.com/ralph/)

[^loop-engineering]: [Addy Osmani](https://addyosmani.com/blog/loop-engineering/)

[^multi-agent-research]: [Anthropic](https://www.anthropic.com/engineering/multi-agent-research-system)

[^dont-build-multi-agents]: [Cognition](https://cognition.ai/blog/dont-build-multi-agents)

[^langgraph-graph-api]: [LangGraph](https://docs.langchain.com/oss/python/langgraph/graph-api)

[^orca]: [Orca](https://www.onorca.dev/)

[^claude-code-setup]: [Claude Code Docs](https://code.claude.com/docs/en/setup)

[^claude-code-commands]: [Claude Code Docs](https://code.claude.com/docs/en/commands)

[^claude-code-permission-modes]: [Claude Code Docs](https://code.claude.com/docs/en/permission-modes)

[^claude-code-memory]: [Claude Code Docs](https://code.claude.com/docs/en/memory)

[^claude-code-skills]: [Claude Code Docs](https://code.claude.com/docs/en/skills)

[^claude-code-sub-agents]: [Claude Code Docs](https://code.claude.com/docs/en/sub-agents)

[^claude-code-hooks]: [Claude Code Docs](https://code.claude.com/docs/en/hooks)

[^claude-code-mcp]: [Claude Code Docs](https://code.claude.com/docs/en/mcp)

[^claude-code-scheduled-tasks]: [Claude Code Docs](https://code.claude.com/docs/en/scheduled-tasks)

[^claude-code-goal]: [Claude Code Docs](https://code.claude.com/docs/en/goal)

[^claude-code-routines]: [Claude Code Docs](https://code.claude.com/docs/en/routines)

[^claude-code-overview]: [Claude Code Docs](https://code.claude.com/docs/ko/overview)

[^claude-code-tools-reference]: [Claude Code Docs](https://code.claude.com/docs/en/tools-reference)

[^claude-code-skills-ko]: [Claude Code Docs](https://code.claude.com/docs/ko/skills)

[^claude-code-mcp-quickstart]: [Claude Code Docs](https://code.claude.com/docs/ko/mcp-quickstart)

[^agent-skills-specification]: [Agent Skills](https://agentskills.io/specification)

[^dale-claude-code-playlist]: [YouTube](https://www.youtube.com/playlist?list=PLapoeRAdKitcew463CmkoR0zTzPuYBVo8)

[^dale-claude-code-mcp]: [YouTube](https://www.youtube.com/watch?v=sCRbVt0ZpqQ&list=PLapoeRAdKitcew463CmkoR0zTzPuYBVo8)

[^dale-claude-code-statusline]: [Dale Seo](https://daleseo.com/claude-code-statusline/)

[^yozm-claude-md]: [요즘IT](https://yozm.wishket.com/magazine/detail/3339/)
