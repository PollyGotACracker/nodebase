---
title: Git 커맨드
description: "문제 상황에서 사용할 수 있는 Git 커맨드를 정리한 문서이다."
type: raw
tags:
  - git
status: draft
sources:
  - id: git-rebase
    resource: https://git-scm.com/docs/git-rebase
    title: git-rebase 공식 문서
  - id: git-push
    resource: https://git-scm.com/docs/git-push
    title: git-push 공식 문서
  - id: git-cherry-pick
    resource: https://git-scm.com/docs/git-cherry-pick
    title: git-cherry-pick 공식 문서
  - id: git-stash
    resource: https://git-scm.com/docs/git-stash
    title: git-stash 공식 문서
  - id: git-reset
    resource: https://git-scm.com/docs/git-reset
    title: git-reset 공식 문서
  - id: git-merge
    resource: https://git-scm.com/docs/git-merge
    title: git-merge 공식 문서
  - id: git-tag
    resource: https://git-scm.com/docs/git-tag
    title: git-tag 공식 문서
  - id: git-submodule
    resource: https://git-scm.com/docs/git-submodule
    title: git-submodule 공식 문서
  - id: git-config
    resource: https://git-scm.com/docs/git-config
    title: git-config 공식 문서
  - id: git-mv
    resource: https://git-scm.com/docs/git-mv
    title: git-mv 공식 문서
  - id: git-add
    resource: https://git-scm.com/docs/git-add
    title: git-add 공식 문서
  - id: git-commit
    resource: https://git-scm.com/docs/git-commit
    title: git-commit 공식 문서
created: 2025-07-16
modified: 2026-12-29
---

## 사용자 설정

`--global` 설정은 현재 컴퓨터 사용자의 모든 저장소에 적용된다.
저장소마다 다른 계정을 쓰려면 해당 저장소에서 `--global` 없이 실행한다.

이름을 설정한다.

```bash
git config --global user.name "Hong Gildong"
```

이메일을 설정한다.

```bash
git config --global user.email gildong@example.com
```

## 커밋 author 변경

마지막 커밋의 author를 변경하며, 커밋 해시가 바뀐다.

```bash
git commit --amend --author="Hong Gildong <gildong@example.com>"
```

## 마지막 로컬 커밋 취소

push하지 않은 마지막 커밋을 취소하고 파일의 변경 내용은 유지한다.

커밋을 취소한다. `--soft`는 작업 디렉터리의 파일과 스테이징 상태를 유지한다.[^git-reset]

```bash
git reset --soft HEAD~1
```

스테이징도 취소하려면 이어서 실행한다.

```bash
git restore --staged .
```

## 변경 일부 스테이징

`-p`(`--patch`)는 인덱스(스테이징 영역)와 작업 디렉터리의 차이를 hunk(변경 덩어리) 단위로 보여 주고, 선택한 hunk만 스테이징한다. 작업 파일의 내용은 유지된다.[^git-add]

```bash
git add -p <파일 경로>
```

| **입력** | **동작**                                          |
| :------: | :------------------------------------------------ |
|   `y`    | 현재 hunk 스테이징                                |
|   `n`    | 현재 hunk 건너뛰기                                |
|   `a`    | 현재 hunk와 파일의 이후 hunk를 모두 스테이징      |
|   `d`    | 현재 hunk와 파일의 이후 hunk를 모두 건너뛰기      |
|   `s`    | 고치지 않은 줄을 기준으로 현재 hunk 나누기        |
|   `e`    | 현재 hunk 직접 편집                               |
|   `q`    | 종료                                              |
|   `?`    | 도움말                                            |

cf. 선택한 변경을 되돌리거나 스테이징에서 제외하는 `-p` 옵션은 [git-checkout](https://git-scm.com/docs/git-checkout), [git-restore](https://git-scm.com/docs/git-restore) 문서를 참고한다.

## 스테이징과 커밋 동시 실행

`-a`(`--all`)는 Git이 추적하는 파일의 수정과 삭제를 스테이징한 뒤 커밋한다. 새로 만든 파일은 포함하지 않으므로 `git add`로 먼저 스테이징한다.[^git-commit]

```bash
git commit -am "<커밋 메시지>"
```

## 커밋 시각 맞추기

- `--committer-date-is-author-date`는 다시 적용하는 커밋의 committer date를 author date와 같게 설정한다.[^git-rebase]
- 대상 커밋을 모두 새로 만들기 때문에 커밋 해시가 변경된다.

```bash
git rebase -i --committer-date-is-author-date HEAD~<커밋수>
```

## 특정 커밋까지 push

- 지정한 커밋을 원격 브랜치의 끝으로 만든다. 원격에 없는 이전 커밋도 함께 전송된다.[^git-push]
- 원격에 이미 있는 브랜치는 현재 끝이 지정한 커밋의 이전 이력에 없으면 push가 거부된다.

커밋 해시로 지정한다.

```bash
git push origin <커밋해시>:<브랜치명>
```

`HEAD` 기준 위치로 지정한다.

```bash
git push origin HEAD~2:<브랜치명>
```

원격에 없는 브랜치를 새로 만들 때는 전체 ref 이름을 지정한다.

```bash
git push origin HEAD~2:refs/heads/<브랜치명>
```

## upstream 설정

`-u`는 `--set-upstream`의 축약형이며, 로컬 브랜치가 추적할 원격 브랜치를 설정한다.[^git-push]
최초 push에서 한 번 설정하면 이후에는 원격 저장소와 브랜치를 생략하고 `git push`, `git pull`을 실행할 수 있다.

```bash
git push -u origin <브랜치명>
```

## 강제 push

원격 브랜치의 이력을 로컬 이력으로 교체한다. 원격에만 있는 커밋은 브랜치에서 사라진다.[^git-push]

원격 브랜치가 마지막으로 fetch한 상태와 다르면 push를 거부한다. 다른 사람이 새로 올린 커밋을 덮어쓰지 않도록 이 옵션을 우선 사용한다.

```bash
git push --force-with-lease origin <브랜치명>
```

`--force`는 원격 브랜치에 새 커밋이 있어도 거부하지 않고 로컬 이력으로 교체하므로, 다른 사람의 커밋이 사라질 수 있다.[^git-push]

```bash
git push --force origin <브랜치명>
```

브랜치명 앞에 `+`를 붙이면 해당 브랜치만 강제 push한다. 여러 브랜치를 함께 push할 때 강제 적용 대상을 한정할 수 있다.[^git-push]

```bash
git push origin +<브랜치명>
```

## 원격 저장소 이력 초기화

기존 커밋 이력을 모두 버리고, 현재 파일만 담은 첫 커밋으로 원격 브랜치를 교체하는 절차이다.
`.git`을 삭제하면 로컬의 모든 커밋, 브랜치, stash, 저장소 설정이 사라지므로 필요한 내용은 먼저 백업한다.

1. 다시 연결할 원격 저장소 URL을 확인한다.

```bash
git remote -v
```

2. 저장소 루트에서 `.git`을 삭제하고 저장소를 새로 만든다.

```bash
rm -rf .git
git init -b <브랜치명>
```

3. 파일을 스테이징하고 포함할 파일이 맞는지 확인한다.

```bash
git add -A
git status
```

4. 첫 커밋을 만든다.

```bash
git commit -m "Initial commit"
```

5. 원격 저장소를 연결하고 원격 브랜치의 현재 이력을 받는다. 6번의 `--force-with-lease`는 이때 받은 상태를 기준으로 원격의 변경 여부를 비교한다.

```bash
git remote add origin <저장소 URL>
git fetch origin <브랜치명>
```

6. 원격 브랜치의 이력을 새 이력으로 교체한다.

```bash
git push --force-with-lease -u origin <브랜치명>
```

## 로컬 저장소를 원격 저장소 상태로 강제 동기화

현재 로컬 브랜치를 원격 브랜치와 같은 상태로 만든다.
커밋하지 않은 변경과 현재 브랜치에만 있는 커밋이 브랜치에서 사라지므로, 필요한 내용은 먼저 보관한다.[^git-reset]

원격의 최신 이력을 받는다.

```bash
git fetch --all
```

현재 브랜치를 원격 브랜치에 맞춘다.

```bash
git reset --hard origin/<브랜치명>
```

이어서 원격 브랜치를 pull한다. `reset` 이후 원격에 추가된 커밋이 없으면 변경이 없다.

```bash
git pull origin <브랜치명>
```

## 로컬 커밋 유지 동기화

원격 브랜치의 최신 이력 위에 로컬 커밋을 다시 적용한다. 다시 적용한 커밋은 해시가 바뀐다.[^git-rebase]

원격의 최신 이력을 받는다.

```bash
git fetch origin
```

로컬 커밋을 원격 브랜치 위에 다시 적용한다.

```bash
git rebase origin/<브랜치명>
```

## 병합 충돌 자동 선택

`-X` 옵션은 *충돌한 부분*만 한쪽 내용으로 선택하며, 충돌하지 않은 변경은 양쪽 모두 반영된다.[^git-merge]

충돌한 부분은 현재 브랜치의 내용을 선택한다.

```bash
git merge -Xours <대상 브랜치>
```

충돌한 부분은 대상 브랜치의 내용을 선택한다.

```bash
git merge -Xtheirs <대상 브랜치>
```

## 브랜치 교체

A 브랜치를 B 브랜치와 같은 상태로 바꾼다.
병합 커밋은 생기지 않으며, A에만 있는 커밋과 커밋하지 않은 변경은 A에서 사라진다.[^git-reset]

A 브랜치로 이동한다.

```bash
git checkout <A 브랜치>
```

B 브랜치의 상태로 맞춘다.

```bash
git reset --hard <B 브랜치>
```

## cherry-pick

다른 브랜치의 커밋을 push 여부와 상관없이 현재 브랜치에 가져온다.[^git-cherry-pick]

적용할 브랜치로 이동한다.

```bash
git checkout <적용할 브랜치>
```

커밋을 가져온다. 해시는 공백으로 구분해 여러 개 지정할 수 있다.

```bash
git cherry-pick <커밋 해시>
```

충돌이 발생하면 파일을 수정한 뒤 스테이징한다.

```bash
git add <충돌 해결한 파일>
```

이어서 진행한다.

```bash
git cherry-pick --continue
```

적용할 변경이 없어 커밋이 비었다는 안내가 나오면 해당 커밋을 건너뛴다.

```bash
git cherry-pick --skip
```

cherry-pick을 취소하고 시작 전 상태로 돌아갈 때는 다음을 실행한다.

```bash
git cherry-pick --abort
```

## 스테이징 파일만 남기고 전부 stash하기

스테이징한 변경만 작업 디렉터리에 남기고, 나머지 변경은 stash에 보관하는 절차이다.[^git-stash]
`--staged`는 Git 2.35 이상에서 사용할 수 있다.

1. 스테이징한 변경만 stash에 보관한다.

```bash
git stash push --staged -m "staged_backup"
```

2. 남은 변경을 보관한다. `-u`는 추적하지 않는 새 파일을 포함한다.

```bash
git stash push -u -m "unstaged_backup"
```

3. 스테이징한 변경만 인덱스 상태를 유지해 복원한다.

```bash
git stash pop --index stash@{1}
```

4. 해당 작업을 마친 뒤 나머지 변경을 복원한다.

```bash
git stash pop
```

- `stash@{0}`이 가장 최근 항목이므로 기존 stash가 있어도 3번의 `stash@{1}`은 1번에서 보관한 항목이다.
- 1번이나 2번에서 보관할 변경이 없으면 stash 항목이 생기지 않아 번호가 달라진다.
  3번을 실행하기 전에 `git stash list`로 `staged_backup`의 번호를 확인한다.
- 한 파일에 스테이징한 변경과 스테이징하지 않은 변경이 함께 있으면 실행 전에 `git diff`와 `git diff --staged`로 내용을 확인한다.

## 태그

태그의 조회, 생성, 원격 반영, 삭제에 사용하는 커맨드이다.[^git-tag]

전체 목록을 조회한다.

```bash
git tag
```

조건으로 검색한다.

```bash
git tag -l 'v1.1.*'
```

현재 커밋에 태그를 붙인다.

```bash
git tag <태그명>
```

이전 커밋에 태그를 붙인다.

```bash
git tag <태그명> <커밋 해시>
```

태그 하나를 원격에 올린다.

```bash
git push origin <태그명>
```

전체 태그를 원격에 올린다.

```bash
git push origin --tags
```

로컬 태그를 삭제한다.

```bash
git tag -d <태그명>
```

원격 태그를 삭제한다.

```bash
git push origin :<태그명>
```

태그 시점으로 이동한다. 브랜치가 없는 detached HEAD 상태가 된다.

```bash
git checkout <태그명>
```

## Windows 파일 대소문자 불일치 문제 해결

Windows 파일 시스템은 기본적으로 대소문자를 구분하지 않아, 이름의 대소문자만 바꾸면 Git이 같은 파일로 처리할 수 있다.[^git-config]
`core.ignoreCase`를 `false`로 바꾸면 예상하지 못한 동작이 생길 수 있으므로 값은 그대로 두고 이름을 다시 지정한다.

Git에 기록된 이름을 확인한다.

```bash
git ls-files <폴더 경로>
```

### 이름 변경 반영

파일 이름은 `git mv`로 바로 바꾼다.[^git-mv]

```bash
git mv userCard.js UserCard.js
```

폴더 이름은 바로 바꾸면 `Invalid argument` 에러가 발생하므로 임시 이름을 거친다.
`components.tmp`는 임의의 임시 이름이다.

```bash
git mv components components.tmp
```

```bash
git mv components.tmp Components
```

변경한 이름을 커밋한다.

```bash
git commit -m "fix: 이름 대소문자 수정"
```

### 대소문자만 다른 파일 정리

`Button.js`와 `button.js`가 Git에 둘 다 올라가 있는 경우의 해결 방법이다.
Linux에서는 두 파일을 따로 만들 수 있지만 Windows는 같은 파일로 취급하므로, 저장소를 내려받으면 하나만 보인다.
파일을 수정하지 않았는데 `git status`에 `modified`가 계속 남으면 이 경우인지 확인한다.

1. Git Bash에서 대소문자만 다른 이름을 찾는다. 출력이 없으면 해당하는 파일이 없다.

```bash
git ls-files | sort -f | uniq -Di
```

2. 두 이름 중 버릴 쪽을 Git 기록에서 제거한다.

```bash
git rm --cached button.js
```

3. 남긴 파일의 내용을 Git에 기록된 내용으로 되돌린다. 해당 파일의 커밋하지 않은 수정은 사라진다.

```bash
git restore Button.js
```

4. 커밋한다.

```bash
git commit -m "fix: 대소문자 중복 파일 제거"
```

## 서브모듈 URL 갱신

비공개 서브모듈을 SSH로 받는 경우 `.gitmodules`의 URL을 `git@<호스트>:<그룹>/<저장소>` 형식으로 수정한 뒤 로컬 설정에 반영한다.
`git submodule sync`는 이미 초기화한 서브모듈의 URL을 `.git/config`에 복사한다.[^git-submodule]

```bash
git submodule sync
```

[^git-rebase]: [git-rebase](https://git-scm.com/docs/git-rebase)

[^git-push]: [git-push](https://git-scm.com/docs/git-push)

[^git-cherry-pick]: [git-cherry-pick](https://git-scm.com/docs/git-cherry-pick)

[^git-stash]: [git-stash](https://git-scm.com/docs/git-stash)

[^git-reset]: [git-reset](https://git-scm.com/docs/git-reset)

[^git-merge]: [git-merge](https://git-scm.com/docs/git-merge)

[^git-tag]: [git-tag](https://git-scm.com/docs/git-tag)

[^git-submodule]: [git-submodule](https://git-scm.com/docs/git-submodule)

[^git-config]: [git-config](https://git-scm.com/docs/git-config)

[^git-mv]: [git-mv](https://git-scm.com/docs/git-mv)

[^git-add]: [git-add](https://git-scm.com/docs/git-add)
[^git-commit]: [git-commit](https://git-scm.com/docs/git-commit)
