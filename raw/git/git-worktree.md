---
title: Git worktree
description: "하나의 저장소에서 여러 브랜치를 동시에 작업하는 Git worktree의 커맨드와 AI 코딩 도구별 사용법을 정리한 문서이다."
type: raw
tags:
  - git
  - git-worktree
  - ai-tools
status: draft
sources:
  - id: git-worktree
    resource: https://git-scm.com/docs/git-worktree
    title: git-worktree 공식 문서
  - id: claude-code-worktrees
    resource: https://code.claude.com/docs/en/worktrees
    title: Claude Code worktree 문서
  - id: codex-worktrees
    resource: https://developers.openai.com/codex/app/worktrees
    title: Codex worktree 문서
  - id: codex-cli-reference
    resource: https://developers.openai.com/codex/cli/reference
    title: Codex CLI 레퍼런스
  - id: cursor-worktrees
    resource: https://cursor.com/docs/configuration/worktrees
    title: Cursor worktree 문서
  - id: cursor-changelog-2-0
    resource: https://cursor.com/changelog/2-0
    title: Cursor 2.0 변경 사항
created: 2026-10-02
modified: 2026-12-29
---

- 하나의 저장소에 작업 디렉터리를 여러 개 연결해 브랜치별로 동시에 작업하는 Git 기능이다.
- 모든 worktree는 같은 저장소 이력과 원격을 공유하고, 파일과 체크아웃 브랜치는 각자 가진다.

## 기본 Git 커맨드

### 생성

브랜치나 커밋을 지정해 worktree를 생성한다. 같은 브랜치는 동시에 두 worktree에 체크아웃할 수 없다.

기존 브랜치를 새 경로에 체크아웃한다.

```bash
git worktree add <경로> <브랜치>
```

새 브랜치를 만들며 worktree를 생성한다. 기준을 생략하면 현재 `HEAD`에서 분기한다.

```bash
git worktree add -b <새 브랜치> <경로> <기준>
```

브랜치 없이 특정 커밋을 체크아웃한다.

```bash
git worktree add --detach <경로> <커밋>
```

### 조회와 이동

연결된 worktree 목록을 출력한다.

```bash
git worktree list
```

스크립트에서 사용할 안정된 형식으로 목록을 출력한다.

```bash
git worktree list --porcelain
```

worktree 위치를 옮긴다.

```bash
git worktree move <경로> <새 경로>
```

### 삭제와 정리

worktree를 삭제한다. main worktree는 삭제할 수 없다.

```bash
git worktree remove <경로>
```

변경된 파일이나 추적하지 않는 파일이 있는 worktree를 삭제한다. 해당 파일의 변경 내용은 사라진다.

```bash
git worktree remove --force <경로>
```

폴더가 이미 지워진 worktree의 관리 정보(`$GIT_DIR/worktrees`) 중 정리할 대상을 미리 확인한다.

```bash
git worktree prune -n
```

관리 정보를 정리한다.

```bash
git worktree prune
```

### 잠금

이동식 디스크 등에 있는 worktree가 prune되지 않게 보호한다.

```bash
git worktree lock <경로>
```

잠금을 해제한다.

```bash
git worktree unlock <경로>
```

### 작업 예시

새 브랜치와 worktree를 생성하고 해당 폴더로 이동한다.

```bash
git worktree add -b feat/42 ../repo-feat-42 master
cd ../repo-feat-42
```

작업을 커밋하고 푸시한 뒤 이전 폴더로 돌아와 worktree와 브랜치를 삭제한다.

```bash
cd -
git worktree remove ../repo-feat-42
git branch -d feat/42
```

## AI 서비스별 사용법

### Claude Code

`.claude/worktrees/<이름>/`에 `worktree-<이름>` 브랜치를 만들고 그 안에서 세션을 시작한다.

```bash
claude --worktree <이름>
```

- 기본 분기 기준은 `origin/HEAD`이며 원격이 없으면 로컬 HEAD를 쓴다.
- 터미널마다 다른 이름으로 실행하면 세션별로 파일, 브랜치, context가 분리된다.
- 서브에이전트도 worktree 격리로 실행할 수 있다(에이전트 정의의 `isolation: worktree` 또는 "use worktrees for your agents" 요청).
- `.worktreeinclude`: `.env`처럼 Git이 추적하지 않는 파일 중 새 worktree에 복사할 파일을 지정한다.
- `.claude/worktrees/`는 `.gitignore`에 추가해 둔다.

### OpenAI Codex

- 앱: 새 채팅의 입력창 아래에서 **Worktree**와 기준 브랜치를 선택하면 worktree를 생성한다. 기본 상태는 detached HEAD이다.
- 앱의 Handoff는 채팅과 코드를 로컬 체크아웃으로 옮기고, **Create branch here**는 worktree에 브랜치를 생성한다.
- `.worktreeinclude`에 지정한 Git 무시 파일을 새 worktree에 복사한다.

CLI에서 새 worktree를 만들어 작업을 실행한다.

```bash
codex exec --worktree "<작업>"
```

CLI 대화 중에는 다음을 입력한다.

```text
/worktree
```

### Grok Build(구 Cursor)

- Cursor 2.0(2025-10)부터 최대 8개 에이전트를 병렬 실행하며, 각 에이전트는 별도 git worktree 또는 원격 머신에서 작업한다.
- Agents Window: 실행 위치 메뉴에서 **New worktree**를 선택한다.
- `.cursor/worktrees.json`: 새 worktree에서 실행할 설치 커맨드를 지정한다.
- worktree가 기본 한도인 25개를 넘으면 오래된 것부터 자동으로 정리하며, `git worktree add`로 만든 worktree도 대상이 될 수 있다.

IDE 채팅에서 worktree를 만들어 작업을 시작한다.

```text
/worktree <작업>
```

worktree의 변경 사항을 가져온다.

```text
/apply-worktree
```

worktree를 삭제한다.

```text
/delete-worktree
```

같은 작업을 모델별 worktree에서 실행해 결과를 비교한다.

```text
/best-of-n <모델 목록> <작업>
```

## 사용처

- AI 에이전트 병렬 작업: 기능 개발, 버그 수정, 리팩터링을 세션마다 분리해 충돌을 막는다.
- 구현안 비교: 같은 과제를 여러 에이전트에 맡기고 가장 좋은 결과만 병합한다.
- 긴급 수정(hotfix): 진행 중 작업을 stash하지 않고 별도 worktree에서 처리한다.
- PR 리뷰와 테스트: 현재 작업을 유지한 채 다른 브랜치를 체크아웃해 실행한다.
- 장시간 빌드와 테스트: 한 worktree에서 실행하는 동안 다른 worktree에서 작업을 이어간다.

## 주의점

- worktree마다 `node_modules` 등 의존성 설치와 디스크 공간이 따로 필요하다.
- 같은 포트나 DB를 쓰는 개발 서버는 worktree 간 충돌할 수 있다.
- 병렬 작업이 같은 파일을 수정하면 병합 단계에서 충돌이 발생한다.
- 작업 종료 후 `remove`와 브랜치 삭제로 정리한다.

