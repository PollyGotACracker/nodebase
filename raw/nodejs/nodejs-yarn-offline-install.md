---
title: Node.js와 Yarn 오프라인 설치
description: "인터넷에 연결되지 않은 환경에 Node.js와 Yarn을 오프라인으로 설치하는 방법을 정리한 문서이다."
type: raw
tags:
  - nodejs
  - yarn
status: draft
created: 2024-10-04
modified: 2026-12-22
---

# Node.js와 Yarn 오프라인 설치

해당 문서는 Windows 기준이며 다음 버전을 사용하여 작성되었다.
Node.js v20.11.1
yarn v1.22.22

인터넷에 연결된 컴퓨터에서 설치 파일을 미리 다운로드하고 설치할 컴퓨터로 옮긴다.

## 설치 파일 준비

- [Node.js v20.11.1](https://nodejs.org/download/release/v20.11.1/)
- [Yarn releases](https://github.com/yarnpkg/yarn/releases)

| **OS**  |           **Node.js**            |        **Yarn**        |
| :-----: | :------------------------------: | :--------------------: |
| Windows |   `node-v20.11.1-win-x64.zip`    | `yarn-v1.22.22.tar.gz` |
|  Linux  | `node-v20.11.1-linux-x64.tar.gz` | `yarn-v1.22.22.tar.gz` |

Windows용 Node.js는 `tar.gz` 파일이 제공되지 않는다.
`tar.gz` 파일은 Windows와 Linux에서 같은 커맨드로 압축을 해제한다.

```bash
tar -xvzf <파일명>.tar.gz -C .
```

## Windows Node.js 설치

명령 프롬프트를 관리자 권한으로 실행한다.

### zip 파일

1. `C:\Program Files`에서 압축을 해제한다.
2. 폴더 이름을 `nodejs`로 바꾼다.

```bat
cd "C:\Program Files"
```

```bat
ren node-v20.11.1-win-x64 nodejs
```

3. 시스템 속성의 환경 변수 창에서 시스템 `Path`에 `C:\Program Files\nodejs`를 추가한다.
   `setx /m PATH "%PATH%;..."`는 사용자 `Path`가 함께 저장되고 1024자를 넘으면 잘리므로 사용하지 않는다.

### msi 파일

설치 중 native modules 도구 설치 항목은 온라인 다운로드가 필요하므로 선택을 해제한다.

### 설치 확인

명령 프롬프트를 다시 열고 버전을 확인한다.
`v20.11.1`과 `10.2.4`가 출력된다.

```bat
node -v
```

```bat
npm -v
```

`Path`에 `C:\Program Files\nodejs`가 있는지 확인한다.

```bat
echo %PATH%
```

## Windows Yarn 설치

### tar.gz 파일

1. `C:\Program Files (x86)`에서 압축을 해제한다.
2. 폴더 이름을 `Yarn`으로 바꾼다.

```bat
cd "C:\Program Files (x86)"
```

```bat
ren yarn-v1.22.22 Yarn
```

3. 시스템 `Path`에 다음 두 경로를 추가한다.

```text
C:\Program Files (x86)\Yarn\bin
C:\Users\<username>\AppData\Local\Yarn\bin
```

### msi 파일

msi 파일은 설치 프로그램을 실행한다.

### 설치 확인

`1.22.22`가 출력된다.

```bat
yarn -v
```

`Path`에 위의 두 Yarn 경로가 있는지 확인한다.

```bat
echo %PATH%
```

## 오프라인 환경 참고

- 설치 여부는 `-v` 옵션의 출력으로 확인한다.
- Yarn이 설치되어 있어도 `Program Files\nodejs`에 파일이 없을 수 있다.
- Windows에서 설정 파일은 `notepad <파일명>`으로 열어 수정할 수 있다.
- 숫자 패드의 Home, End 키는 Shift 키와 함께 사용한다.
- `npx serve -s build`는 `serve`가 로컬에 없으면 내려받으려 하므로, 오프라인에서는 `serve`를 미리 설치해 둔다.

## 심볼릭 링크

압축을 푼 폴더를 다른 위치에 둘 때 링크를 만든다.

Windows에서는 링크 경로, 원본 경로 순서로 지정한다.

```bat
mklink /d "C:\Program Files\nodejs" "<압축 푼 nodejs 폴더 경로>"
```

Linux에서는 실행 파일을 링크한다.

```bash
sudo ln -s <압축 푼 nodejs 폴더 경로>/bin/node /usr/local/bin/node
```

## 관련 문서

프로젝트 패키지를 오프라인으로 설치하는 방법은 [Yarn 오프라인 설치](../package-manager/yarn-offline-install.md)에서 설명한다.
