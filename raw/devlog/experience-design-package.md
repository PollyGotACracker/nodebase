---
title: 프론트엔드 공통 모듈의 사내 패키지화
description: "한 원격 저장소의 모듈별 브랜치를 서브모듈로 연결하고 tgz 파일로 배포하는 사내 패키지 저장소의 구조와 설계 근거를 정리한 문서이다."
type: raw
tags:
  - design
  - package
  - git-submodule
  - react
  - typescript
status: draft
sources:
  - id: git-scm-com-git-submodule
    resource: https://git-scm.com/docs/git-submodule
    title: "Git: git-submodule"
  - id: yarn-classic-pack
    resource: https://classic.yarnpkg.com/en/docs/cli/pack/
    title: "Yarn Classic: yarn pack"
  - id: yarn-classic-package-json
    resource: https://classic.yarnpkg.com/en/docs/package-json/
    title: "Yarn Classic: package.json"
  - id: yarn-classic-dependency-types
    resource: https://classic.yarnpkg.com/en/docs/dependency-types/
    title: "Yarn Classic: Types of dependencies"
created: 2025-11-01
modified: 2026-12-29
---

## 구현 목적

회사의 여러 프론트엔드 저장소가 공통으로 사용하는 코드를 한 패키지 저장소에서 관리하고 배포하기 위해 구현했다.
3개 저장소는 각자 다른 사이트지만 하나의 통합 서비스로 운영되고 있었다.
각 사이트의 경로와 사용자 데이터 구조가 일부 달라 어디까지 공통 모듈로 묶을지가 설계의 핵심이다.

공통 모듈에는 다음 코드가 포함된다.

- 사용자 인증 상태 및 초기 데이터 관리, 사이트별 접근 제한
- 데이터 통신 코드
- 목서버 구현 API 코드

## 요구사항

- 공통 코드를 여러 앱 저장소가 같은 소스로 재사용한다.
- 모듈마다 버전, 의존성, 빌드 설정을 독립적으로 관리한다.
- 모듈을 수정하면 앱 저장소의 디렉터리에서 바로 커밋하고 푸시한다.
- 앱과 모듈이 동시에 사용하는 라이브러리를 중복 설치하지 않는다.

## 환경

- TypeScript ~5.7.2, Vite ^6.2.0
- `vite-plugin-dts` ^4.5.3
- React 18.3.1
- 패키지 관리자: `yarn` 1.22.22

## 설계 흐름

### 모듈별 독립 브랜치 구성

- **orphan 브랜치**: `git checkout --orphan`으로 만드는, 다른 브랜치와 커밋 이력을 공유하지 않는 브랜치이다.

패키지 저장소(이하 코어 저장소)는 원격 저장소 하나에 모듈마다 이력이 독립된 브랜치를 두고 인증 모듈과 웹소켓 모듈을 관리한다.
기본 브랜치는 문서, README, 릴리스 스크립트만 가진다.
모듈 브랜치는 각각 패키지 설정, 의존성 잠금 파일, 빌드 설정, 소스, 릴리스 스크립트, 릴리스 결과물 폴더를 가진다.
새 모듈은 새 브랜치로 추가한다.

```shell
# 새 모듈용 orphan 브랜치 생성
git checkout --orphan <branch-name>
```

```text
코어 저장소 (원격 1개)
├── 기본 브랜치     문서, README, 릴리스 스크립트
├── 인증 모듈 브랜치     소스, 패키지 설정, 빌드 설정, 릴리스 스크립트, 릴리스 결과물
└── 웹소켓 모듈 브랜치   소스, 패키지 설정, 빌드 설정, 릴리스 스크립트, 릴리스 결과물
```

브랜치마다 패키지 설정과 의존성 잠금 파일이 따로 있어, 모듈의 버전, 의존성, 빌드가 서로 영향을 주지 않는다.

| **브랜치**         | **패키지**  | **책임**                                                 |
| ------------------ | ----------- | -------------------------------------------------------- |
| 기본 브랜치        | 없음        | 서브모듈 사용, 연결, 개발 문서와 릴리스 스크립트         |
| 인증 모듈 브랜치   | 인증 모듈   | 로그인 상태, 사용자 권한, 사이트 선택, 리디렉션 컴포넌트 |
| 웹소켓 모듈 브랜치 | 웹소켓 모듈 | STOMP 클라이언트, 요청 훅, 모의 서버                     |

### 서브모듈의 브랜치 추적 연결

- **git submodule**: `git submodule add -b`는 추적 브랜치를 `.gitmodules`에 기록한다.
  `update --remote`는 그 브랜치의 원격 최신 커밋을, 옵션 없는 `update`는 상위 저장소에 기록된 커밋을 체크아웃한다.

앱 저장소는 같은 원격 URL을 모듈마다 다른 서브모듈 경로와 브랜치로 연결한다.
앱 저장소의 인덱스에는 서브모듈 커밋의 SHA-1이 기록되므로, 앱은 갱신하기 전까지 특정 모듈 커밋에 고정된다.

```text
앱 저장소
├── .gitmodules            서브모듈 경로, 원격 URL, 추적 브랜치
├── (인덱스)               서브모듈이 가리키는 커밋 SHA-1
├── <인증 서브모듈 경로>/   코어 저장소의 인증 모듈 브랜치 체크아웃
│   └── 릴리스 결과물/*.tgz
└── 앱 패키지 설정          의존성으로 ../<인증 서브모듈 경로>/<릴리스 결과물>/<패키지>.tgz 지정
```

```shell
# 서브모듈 생성, 추적 브랜치 지정, 원격 최신 커밋으로 갱신
git submodule add <코어 저장소 URL> <서브모듈 경로>
git config -f .gitmodules submodule.<서브모듈 경로>.branch <브랜치>
git submodule update --remote --recursive

# 서브모듈이 연결된 저장소는 서브모듈 디렉터리까지 함께 가져온다.
git clone --recurse-submodules <앱 저장소 URL>
```

모듈은 앱 저장소의 서브모듈 디렉터리에서 직접 수정한다.
서브모듈에서 먼저 커밋하고 푸시한 뒤 앱 저장소를 커밋한다.
서브모듈 푸시를 빠뜨리지 않으려면 `git config push.recurseSubmodules on-demand`를 설정한다. 그러면 앱 저장소 푸시 전에 서브모듈을 푸시한다.

| **구성 요소**           | **책임**                                                           |
| ----------------------- | ------------------------------------------------------------------ |
| 앱 저장소 `.gitmodules` | 서브모듈 경로, 원격 URL, 추적 브랜치 기록                          |
| 서브모듈 디렉터리       | 코어 저장소의 한 브랜치를 체크아웃한 작업 디렉터리, 모듈 수정 위치 |
| 앱 저장소 인덱스        | 서브모듈이 가리키는 커밋의 SHA-1 기록                              |
| 앱 저장소 패키지 설정   | 서브모듈의 릴리스 결과물 `.tgz` 상대 경로를 의존성으로 지정        |

### `peerDependencies` 외부화와 `.tgz` 릴리스

모듈은 Vite 라이브러리 모드로 ES와 CJS 번들을 만들고, 릴리스 스크립트가 `npm pack`으로 `.tgz` 파일을 생성한다.
`react`, `react-dom`, `react-router-dom`은 `devDependencies`와 `peerDependencies`에 함께 선언하고 빌드의 외부 의존성으로 지정한다.
따라서 번들에 React가 포함되지 않고, 모듈은 앱이 설치한 React를 사용한다.

#### vite.config.ts 설정

- `build.lib`: 라이브러리 모드로 빌드한다.
  - `entry`: 번들의 진입 파일을 지정한다.
  - `formats`, `fileName`: ES와 CJS 번들을 만들고 `index.es.js`, `index.cjs.js`로 이름을 정한다.
- `build.rollupOptions.external`: 번들에 포함하지 않을 패키지를 지정한다.
- `vite-plugin-dts`: 타입 선언 파일을 만든다. `rollupTypes`는 선언 파일을 `dist/index.d.ts` 하나로 묶는다.

```ts
export default defineConfig({
  plugins: [
    react(),
    dts({
      rollupTypes: true,
      tsconfigPath: "./tsconfig.app.json",
    }),
  ],
  build: {
    outDir: "dist",
    rollupOptions: {
      external: ["react", "react-dom", "react-router-dom"],
    },
    lib: {
      entry: "src/index.ts",
      name: "<package-name>",
      formats: ["es", "cjs"],
      fileName: (format) => `index.${format}.js`,
    },
  },
});
```

#### package.json 설정

- `private`: `true`이면 레지스트리 배포를 막는다.
- `scripts.release`, `scripts.release:dev`: 릴리스 스크립트를 실행한다.
- `types`, `main`, `module`: 타입 선언, CJS 번들, ES 번들의 파일 경로를 지정한다.
- `exports`: 앱의 `import`는 ES 번들을, `require`는 CJS 번들을 열도록 구분한다.
  `"type": "module"`에서는 `.js` 파일을 ES 모듈로 해석하므로 Node.js의 `require`는 `index.cjs.js`를 불러오지 못한다.
- `sideEffects`: `false`이면 번들러가 사용하지 않는 export를 제거해도 된다.
- `devDependencies`: 모듈을 개발하고 빌드할 때 설치하는 패키지를 선언한다.
- `peerDependencies`: 이 패키지가 직접 설치하지 않고 앱이 설치한 것을 사용할 패키지와 버전 범위를 선언한다.
  - e.g. `"react": "^18.3.1"`은 앱이 18.3.1 이상 19 미만의 React를 설치해야 한다는 선언이다.
- `files`: `.tgz`에 넣을 파일과 폴더의 목록을 지정한다.
  - e.g. `["dist", "!src"]`는 `dist`를 넣고 `src`를 제외한다.

```json
{
  "name": "<package-name>",
  "private": true,
  "version": "3.0.1",
  "type": "module",
  "scripts": {
    "build": "tsc -b && vite build",
    "release": "node scripts/release.js",
    "release:dev": "node scripts/release_dev.js"
  },
  "sideEffects": false,
  "types": "./dist/index.d.ts",
  "main": "./dist/index.cjs.js",
  "module": "./dist/index.es.js",
  "exports": {
    ".": {
      "types": "./dist/index.d.ts",
      "import": "./dist/index.es.js",
      "require": "./dist/index.cjs.js"
    }
  },
  "devDependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "react-router-dom": "^7.2.0"
  },
  "peerDependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "react-router-dom": "^7.2.0"
  },
  "files": ["dist", "!src", "!node_modules", "!release"]
}
```

#### 릴리스 스크립트

`npm pack`은 패키지 폴더에서 실행하는 커맨드이다.
`package.json`의 `files`에 적힌 파일을 묶어 `.tgz` 파일 하나를 만들고, 만든 파일명만 출력한다.
e.g. `name`이 `pkg-demo`, `version`이 `1.2.3`이면 `pkg-demo-1.2.3.tgz`를 만들고 `pkg-demo-1.2.3.tgz`를 출력한다.

- `scripts/release.js`: `npm pack`이 만든 `<name>-<version>.tgz`를 `release` 폴더로 옮기고 `<name>-v<version>.tgz`로 이름을 바꾼다.
- `scripts/release_dev.js`: 이름 끝에 현재 커밋의 짧은 해시를 붙인다.

```js
// scripts/release.js
const pkg = createRequire(import.meta.url)("../package.json");
const PACKAGE_NAME = pkg.name;
const PACKAGE_VERSION = pkg.version;

const tgzName = execSync("npm pack").toString().trim();

const NEW_FILENAME = `${PACKAGE_NAME}-v${PACKAGE_VERSION}.tgz`;

const releaseDir = path.join(__dirname, "..", "release");
if (!fs.existsSync(releaseDir)) {
  fs.mkdirSync(releaseDir);
}

fs.renameSync(
  path.join(__dirname, "..", tgzName),
  path.join(releaseDir, NEW_FILENAME),
);
```

```js
// scripts/release_dev.js
const COMMIT_HASH = execSync("git rev-parse --short HEAD").toString().trim();

const NEW_FILENAME = `${PACKAGE_NAME}-v${PACKAGE_VERSION}-${COMMIT_HASH}.tgz`;
```

일반 웹 서비스용 프로젝트와 라이브러리용 프로젝트의 차이를 정리하며 커밋 해시 기반 `.tgz` 파일 생성과 패키지 캐싱 문제를 겪었다.
이 문제를 피하기 위해 패키지를 갱신할 때는 기존 패키지를 제거하고 yarn 캐시를 삭제한 뒤 재설치한다.

| **구성 요소**                  | **책임**                                                                     |
| ------------------------------ | ---------------------------------------------------------------------------- |
| 빌드 설정                      | 라이브러리 번들(ES, CJS), 외부 의존성 지정, 타입 선언 번들                   |
| 패키지 설정 `peerDependencies` | 앱이 설치해야 하는 `react`, `react-dom`, `react-router-dom`의 버전 범위 선언 |
| 패키지 설정 `files`            | tarball에 포함할 파일 선택(빌드 결과물만 포함)                               |
| 배포용 릴리스 스크립트         | 배포용 `.tgz` 생성과 이름 지정                                               |
| 개발용 릴리스 스크립트         | 커밋 해시가 붙은 개발용 `.tgz` 생성                                          |
