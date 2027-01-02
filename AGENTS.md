---
title: 저장소 원칙
description: "nodebase 저장소 에이전트에 적용되는 저장소 전체 지침을 정의한다. 저장소 문서를 읽거나 수정하기 전에 참고한다."
type: instruction
created: 2026-10-09
modified: 2027-01-02
---

# 저장소 원칙

## 작업 규칙

- `rules/`, `schema/` 경로에서 현재 작업에 관련된 규칙 및 절차를 참고한다.
- 이 저장소는 문장 및 문서 작성 지침이나 스킬이 이미 있는 것으로 가정하고 운영된다.  
  만약 문장 및 문서 작성 지침이 적용되어 있지 않은 경우, 아래의 두 문서를 전부 읽고 확인한 내용에 따라 작업해야 한다.
  - [문장 규칙](https://github.com/PollyGotACracker/nestlab/blob/master/AGENTS.global.md#%EB%AC%B8%EC%9E%A5-%EA%B7%9C%EC%B9%99)
  - [문서 작업 규칙(스킬)](https://github.com/PollyGotACracker/nestlab/blob/master/.agents-shared/skills/nestlab-implement-doc/SKILL.md)
- 작업과 연관된 모든 지침과 스킬을 읽은 후, 작업과 연관된 파일을 전부 확인한 뒤 작업한다.
- 이 저장소는 Obsidian, Quartz 도구를 사용한다.
- 지침은 Google Open Knowledge Format(OKF) v0.2를 기반으로 하며 일부 규칙은 필요에 맞게 변경 또는 재구성되었다.
- 규칙에 없는 모호한 상황은 상기한 도구와 규칙의 명세, 필요한 경우 설치된 plugin 명세를 확인 후 사용자에게 보고한다.
- 저작권이 있거나 접근이 제한된 원본은 정리 작업 전에 사용자에게 안내한다.  
  해당 파일은 비공개 저장소에 보관하고, 이 저장소의 문서에는 필요한 경우 원본의 위치만 작성한다.

## OKF

- OKF bundle 루트는 `wiki/` 로 둔다.
- OKF 관련 스킬을 포함한 설치 스킬을 사용하여 작업한다.
- OKF 버전 업데이트 시 호환성을 확인한다.

## Rules

다음은 저장소 운영에 필요한 상세 지침이다.
적용되는 상황의 제안, 계획, 작업을 수행하기 전 관련 문서를 확인하여 명시된 내용에 따라 진행한다.

| **규칙명**         | **경로**                            | **적용 상황**          |
| ------------------ | ----------------------------------- | ---------------------- |
| 폴더 구조          | `rules/directory-structure.md`      | 문서 생성, 파일 이동   |
| Frontmatter 규격   | `rules/doc-frontmatter-standard.md` | 문서 생성 및 수정      |
| 문서 작업 규칙     | `rules/doc-implement-rules.md`      | 문서 생성 및 수정      |
| Markdown 링크 규칙 | `rules/doc-markdown-link-rules.md`  | 문서 생성 및 수정      |
| 파일명 규칙        | `rules/file-naming-rules.md`        | 문서 생성, 파일명 변경 |
| Git 규칙           | `rules/git-rules.md`                | git 커밋, 푸시, PR     |

## Schema

다음은 저장소 운영 절차를 명시한 Schema이다.

| **작업** | **경로**           |
| -------- | ------------------ |
| ingest   | `schema/ingest.md` |
| query    | `schema/query.md`  |
| lint     | `schema/lint.md`   |

1. 현재 작업에 해당하는 ingest, query, lint 절차의 원문을 읽고 적용한다.
2. 해당 절차의 승인과 결과 보고 기준에 따라 작업을 완료한다.
