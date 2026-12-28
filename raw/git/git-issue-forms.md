---
title: GitHub Issue Forms 작성
description: "GitHub Issue Forms의 YAML 파일 위치, 키, 입력 요소, 템플릿 선택 화면 설정을 정리한 문서이다."
type: raw
tags:
  - git
  - github
  - issue-forms
status: draft
sources:
  - id: issue-forms-syntax
    resource: https://docs.github.com/en/communities/using-templates-to-encourage-useful-issues-and-pull-requests/syntax-for-issue-forms
    title: GitHub Issue Forms 문법 문서
  - id: form-schema
    resource: https://docs.github.com/en/communities/using-templates-to-encourage-useful-issues-and-pull-requests/syntax-for-githubs-form-schema
    title: GitHub form schema 문법 문서
  - id: issue-template-config
    resource: https://docs.github.com/en/communities/using-templates-to-encourage-useful-issues-and-pull-requests/configuring-issue-templates-for-your-repository
    title: GitHub 이슈 템플릿 설정 문서
created: 2026-12-29
modified: 2026-12-29
verified: 2026-12-29
---

- Issue Forms는 이슈 작성 화면을 입력란, 선택 목록, 체크박스로 구성하는 YAML 형식의 이슈 템플릿이다.
- 2026-12-29 기준 public preview 기능이므로 문법이 바뀔 수 있으며, Pull Request에는 사용할 수 없다.[^issue-forms-syntax]

## 파일 위치

폼 파일을 저장소의 기본 브랜치에 커밋하면 적용된다.[^issue-template-config]

```text
<저장소>/
└── .github/
    └── ISSUE_TEMPLATE/
        ├── 1-bug.yml
        ├── 2-feature.yml
        └── config.yml
```

템플릿은 YAML, Markdown 순으로 묶여 파일명순으로 표시된다.
순서를 정하려면 파일명 앞에 숫자를 붙이고, 템플릿이 10개 이상이면 `01-`처럼 자릿수를 맞춘다.[^issue-template-config]

## 작성 예시

```yaml
name: 버그 신고
description: 동작 오류를 신고합니다.
title: "[Bug] "
labels: ["bug"]
body:
  - type: markdown
    attributes:
      value: |
        같은 내용의 이슈가 있는지 먼저 확인해 주세요.
  - type: textarea
    id: reproduce
    attributes:
      label: 재현 절차
      placeholder: "1. 설정 화면을 연다."
    validations:
      required: true
  - type: textarea
    id: logs
    attributes:
      label: 로그
      render: shell
  - type: dropdown
    id: os
    attributes:
      label: 운영체제
      options:
        - Windows
        - macOS
        - Linux
  - type: checkboxes
    id: terms
    attributes:
      label: 확인 사항
      options:
        - label: 기존 이슈를 검색했습니다.
          required: true
```

## 최상위 키

| **키**        | **필수** | **설명**                                             |
| :------------ | :------: | :--------------------------------------------------- |
| `name`        |    O     | 템플릿 이름                                          |
| `description` |    O     | 템플릿 선택 화면에 표시하는 설명                     |
| `body`        |    O     | 입력 요소 배열                                       |
| `title`       |    X     | 이슈 제목의 기본값                                   |
| `labels`      |    X     | 자동으로 추가할 라벨                                 |
| `assignees`   |    X     | 자동으로 지정할 담당자                               |
| `type`        |    X     | 조직에서 정의한 이슈 유형                            |
| `projects`    |    X     | 이슈를 추가할 프로젝트(`<소유자>/<프로젝트 번호>`)   |

- `name`은 Markdown 템플릿을 포함한 모든 템플릿에서 고유해야 하며, 3자를 초과해야 선택 화면에 표시된다.[^issue-forms-syntax][^issue-template-config]
- 저장소에 없는 라벨은 추가되지 않는다.[^issue-forms-syntax]
- `projects`는 이슈 작성자에게 해당 프로젝트의 쓰기 권한이 있어야 적용된다.[^issue-forms-syntax]

## 입력 요소

`body`의 각 항목은 `type`과 `attributes`가 필수이고, `id`와 `validations`는 선택이다.
`id`에는 영문자, 숫자, `-`, `_`를 사용하며 폼 안에서 중복할 수 없다.[^form-schema]

| **type**     | **용도**           | **필수 속성**      | **선택 속성**                                            |
| :----------- | :----------------- | :----------------- | :------------------------------------------------------- |
| `markdown`   | 안내문             | `value`            | 없음                                                     |
| `input`      | 한 줄 입력         | `label`            | `description`, `placeholder`, `value`                    |
| `textarea`   | 여러 줄 입력       | `label`            | `description`, `placeholder`, `value`, `render`          |
| `dropdown`   | 선택 목록          | `label`, `options` | `description`, `multiple`, `default`                     |
| `checkboxes` | 체크박스           | `label`, `options` | `description`                                            |
| `upload`     | 파일 첨부          | `label`            | `description`                                            |

- `markdown`의 내용은 제출한 이슈에 포함되지 않는다. `#` 제목은 YAML 주석으로 처리되지 않도록 따옴표로 감싼다.[^form-schema]
- `render`에 언어를 지정하면 입력 내용을 해당 언어의 코드 블록으로 제출한다.[^form-schema]
- `dropdown`의 `options`는 비어 있거나 중복될 수 없다. `default`는 선택 항목의 인덱스이며, 지정하면 `None`과 `n/a`를 항목으로 둘 수 없다.[^form-schema]
- `upload`는 압축, 문서, 이미지, 영상, 텍스트 파일을 지원한다. 용량 제한은 이미지 10MB, 영상 100MB, 그 외 25MB이다.[^form-schema]

## 입력 검증

`required`는 공개 저장소에서만 적용된다.[^form-schema]

| **검증 키**  | **대상 type**           | **설명**                                   |
| :----------- | :---------------------- | :----------------------------------------- |
| `required`   | `markdown` 외 전체      | 입력하지 않으면 제출을 막는다              |
| `min_length` | `input`, `textarea`     | 최소 글자 수                               |
| `accept`     | `upload`                | 허용할 확장자를 쉼표로 구분한 문자열       |

`checkboxes`는 `options`의 항목마다 `required`를 지정할 수 있다.[^form-schema]

## 선택 화면 설정

`.github/ISSUE_TEMPLATE/config.yml`에서 빈 이슈 허용 여부와 외부 링크를 설정한다.[^issue-template-config]

```yaml
blank_issues_enabled: false
contact_links:
  - name: 질문과 토론
    url: https://github.com/<소유자>/<저장소>/discussions
    about: 사용 방법은 Discussions에 질문해 주세요.
```

`blank_issues_enabled`가 `false`여도 Write 이상의 권한이 있는 사용자에게는 빈 이슈 항목이 표시된다.[^issue-template-config]

[^issue-forms-syntax]: [GitHub Issue Forms 문법](https://docs.github.com/en/communities/using-templates-to-encourage-useful-issues-and-pull-requests/syntax-for-issue-forms)

[^form-schema]: [GitHub form schema 문법](https://docs.github.com/en/communities/using-templates-to-encourage-useful-issues-and-pull-requests/syntax-for-githubs-form-schema)

[^issue-template-config]: [GitHub 이슈 템플릿 설정](https://docs.github.com/en/communities/using-templates-to-encourage-useful-issues-and-pull-requests/configuring-issue-templates-for-your-repository)
