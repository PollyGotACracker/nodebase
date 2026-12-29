---
title: 정적 인덱스 기반 사이트 검색 설계
description: "포트폴리오 사이트의 공개 페이지를 배포 전에 수집해 검색 인덱스를 만들고, 검색 패널과 터미널의 grep, 본문 강조에 함께 사용하는 사이트 검색의 설계와 채택 근거를 정리한 문서이다."
type: raw
tags:
  - design
  - javascript
  - nextjs
  - puppeteer
  - search
status: draft
repo: https://github.com/PollyGotACracker/ide-portfolio-nextjs
sources:
  - id: portfolio-design-puppeteer
    resource: portfolio-design-puppeteer.md
    title: Puppeteer PDF 생성 설계
  - id: crawlee-dev-adding-urls
    resource: https://crawlee.dev/js/docs/introduction/adding-urls
    title: "Crawlee: Adding more URLs"
  - id: pptr-dev-puppeteer-page-eval
    resource: https://pptr.dev/api/puppeteer.page._eval
    title: "Puppeteer: Page.$eval()"
  - id: pagefind-app-indexing
    resource: https://pagefind.app/docs/indexing/
    title: "Pagefind: Configuring what content is indexed"
  - id: pagefind-app-metadata
    resource: https://pagefind.app/docs/metadata/
    title: "Pagefind: Setting up metadata"
  - id: github-com-readability-643
    resource: https://github.com/mozilla/readability/issues/643
    title: "mozilla/readability 이슈 643"
  - id: developer-mozilla-org-css-custom-highlight-api
    resource: https://developer.mozilla.org/en-US/docs/Web/API/CSS_Custom_Highlight_API
    title: "MDN: CSS Custom Highlight API"
  - id: developer-mozilla-org-text-fragments
    resource: https://developer.mozilla.org/en-US/docs/Web/URI/Reference/Fragment/Text_fragments
    title: "MDN: Text fragments"
  - id: nextjs-org-uselightningcss
    resource: https://nextjs.org/docs/app/api-reference/config/next-config-js/useLightningcss
    title: "Next.js: useLightningcss"
  - id: nextjs-org-link
    resource: https://nextjs.org/docs/app/api-reference/components/link
    title: "Next.js: Link Component"
created: 2026-12-22
modified: 2026-12-29
---

## 구현 목적

포트폴리오 사이트는 VS Code의 화면 구성을 따르며, 사이드 패널에는 검색 화면이, 하단 패널에는 터미널이 있다.
두 화면에서 사이트 전체의 내용을 검색하고, 결과를 선택하면 해당 위치로 이동하는 기능이 필요했다.
이를 위해 배포 전에 공개 페이지의 텍스트를 검색 인덱스로 저장하고, 브라우저가 이 파일을 내려받아 검색하게 했다.
검색 인덱스는 페이지별 주소, 제목, 본문 텍스트를 담은 JSON 파일이다.

## 요구사항

- 모든 공개 페이지의 제목과 본문을 검색한다.
- 페이지나 콘텐츠를 추가해도 검색용 목록을 따로 수정하지 않는다.
- 검색 패널과 터미널의 `grep`이 같은 데이터를 검색한다.
- 대소문자 구분, 단어 단위, 정규표현식 조건을 지원한다.
- 결과를 선택하면 일치하는 섹션이나 문구로 이동하고, 본문에서 일치하는 문구를 강조한다.
- PDF 출력 전용 페이지와 이미지, 패널의 텍스트는 검색에서 제외한다.

## 환경

- Next.js `16.1.6`(App Router), React `19.2.3`, TypeScript
- `@crawlee/puppeteer` `^3.18.3`: 여러 페이지를 순회하며 수집하는 크롤러
- `puppeteer` `^24.37.2`: 페이지를 렌더링하는 Chrome 제어
- `jiti` `^2.7.0`: Node.js 스크립트에서 앱의 TypeScript 모듈을 불러오는 로더

## 데이터 흐름

```text
인덱스 생성(배포 전)
  빌드 결과의 경로 목록 + 동적 페이지의 주소 매개변수
    → 임시 서버에서 페이지 렌더링
    → <main>의 텍스트를 행 단위로 추출
    → 누락된 페이지 검사
    → search.json 저장

검색(브라우저)
  검색 패널 또는 grep 입력
    → search.json 요청(최초 1회)
    → 검색 조건을 정규표현식으로 변환
    → 일치하는 페이지와 행 표시
    → 현재 페이지의 일치 문구 강조
    → 결과 선택 시 섹션 또는 첫 일치 위치로 이동
```

## 설계 흐름

| **구성 요소**        | **책임**                                                                   |
| -------------------- | -------------------------------------------------------------------------- |
| 인덱스 생성 스크립트 | 페이지 주소를 수집하고, 렌더링한 본문을 추출해 인덱스 파일로 저장한다.     |
| 텍스트 추출 함수     | 본문을 행으로 나눈다. 인덱스 생성과 본문 강조가 함께 사용한다.             |
| 검색 모듈            | 인덱스를 불러와 검색하고, 현재 검색 조건을 보관한다.                       |
| 검색 패널            | 검색어와 조건을 입력받아 페이지별 결과를 표시한다.                         |
| 터미널 `grep`        | 옵션을 검색 조건으로 해석하고 `경로: 일치한 행` 형식으로 출력한다.         |
| 강조 컴포넌트        | 본문의 일치 문구를 강조하고, 결과를 선택한 경우 첫 일치 위치로 스크롤한다. |

### 배포 전 정적 인덱스 생성

검색 데이터는 배포 전에 한 번 생성해 정적 파일로 배포하고, 검색은 브라우저에서 처리한다.
포트폴리오의 콘텐츠는 배포할 때만 바뀌므로 요청마다 서버에서 검색할 필요가 없다.
페이지 8개를 수집한 인덱스의 크기는 약 11KB여서 브라우저가 전체를 내려받아도 부담이 작다.

생성 스크립트는 Chrome을 실행하므로 배포 커맨드에서 실행한다.
`vercel`로 배포하면 Vercel 서버가 `build` 스크립트를 다시 실행하므로, `build`에 인덱스 생성을 포함하면 서버에도 Chrome이 필요하다.
따라서 `build`는 `next build`만 실행하고 완성된 인덱스 파일을 업로드한다.
[PDF 생성](portfolio-design-puppeteer.md)도 Chrome이 필요하므로 배포 커맨드에서 실행한다.

```json
{
  "scripts": {
    "build": "next build",
    "pdf": "node scripts/generatePdf.mjs",
    "search": "node scripts/generateSearch.mjs",
    "remove-dev-files": "node -e \"for (const f of ['public/files/portfolio.dev.pdf', 'public/search.dev.json']) require('fs').rmSync(f, { force: true })\"",
    "deploy": "pnpm run build && pnpm run pdf && pnpm run search && pnpm run remove-dev-files && vercel --prod"
  }
}
```

인덱스는 임시 파일에 먼저 쓴 뒤 이름을 바꿔 교체한다.
페이지 하나라도 수집하지 못하면 오류로 종료하며, 이때 기존 인덱스는 그대로 남는다.

```js
async function writeIndex(origin, routes, file) {
  const entries = await crawl(origin, routes);
  const temp = file + "." + process.pid + ".tmp";
  await writeFile(temp, JSON.stringify(entries));
  await rename(temp, file);
}
```

### 렌더링된 본문의 행 단위 추출

본문 텍스트는 원본 데이터 파일 대신 브라우저가 렌더링한 페이지의 `<main>`에서 추출한다.
콘텐츠는 JSON과 Markdown에 나뉘어 있어, 원본을 읽으면 데이터 형식마다 변환 코드가 필요하다.
렌더링된 페이지를 읽으면 새 페이지를 추가해도 추출 코드가 바뀌지 않고, 검색 결과가 화면의 문구와 일치한다.

추출 함수는 블록 요소를 기준으로 행을 나누고, 버튼, 아이콘, 코드의 행 번호를 제외한다.
같은 함수를 인덱스 생성과 본문 강조에 모두 사용하므로 두 기능의 행 구분과 공백 처리가 같다.
Puppeteer의 `page.$eval()`은 선택한 요소를 인자로 전달해 함수를 페이지 안에서 실행한다.
이때 함수 외부의 변수에는 접근할 수 없으므로, 필요한 값을 모두 함수 안에서 정의했다.

```ts
export function searchContent(root: Element, pattern?: RegExp) {
  const rows: { line: string; section: string; heading: boolean }[] = [];
  const ranges: Range[] = [];
  // pattern이 없으면 인덱스에 저장할 rows를, 있으면 강조할 ranges를 채운다.
  return { rows, ranges };
}
```

```js
const { rows } = await page.$eval("main", searchContent);
```

기존 라이브러리는 다음 이유로 채택하지 않았다.

- Pagefind: 정적 사이트용 검색 라이브러리이며, 인덱싱과 검색에서 대부분의 문장 부호를 제거한다.
  코드 기호를 포함한 검색과 정규표현식 검색에 맞지 않았다.
  기본 제목은 첫 `h1`인데, 이 사이트의 강의와 프로젝트 제목은 각각 `h2`와 `h3`이다.
- Readability: 기사 본문을 추출하는 라이브러리이며, 링크 비율이 높은 목록을 제거한 사례가 있다.
  강의와 프로젝트 설명이 목록으로 구성되어 내용이 누락될 수 있었다.

### 경로 목록 기반 페이지 수집

고정 페이지의 주소는 Next.js 빌드 결과의 경로 목록에서 읽고, 동적 페이지의 주소는 본문의 링크로 찾는다.
링크 탐색으로는 링크가 없는 주소를 찾지 못하므로, `?type=toy` 쿼리로 구분되는 토이 프로젝트와 파일명으로 정해지는 과목의 주소는 데이터에서 직접 구한다.

동적 페이지의 폴더에 `search.ts`를 두면 생성 스크립트가 이 파일에서 주소 매개변수 목록을 받는다.
주소를 만드는 규칙이 해당 페이지 옆에 있어 경로를 옮겨도 함께 이동하고, 데이터에 항목을 추가하면 다음 생성부터 반영된다.

```ts
export default async function searchParams({
  readJson,
}: {
  readJson: (file: string) => Promise<ProjectType[]>;
}) {
  const toys = await readJson(FILES.PROJECTS_TOY);
  return toys.map(({ title }) => encodeURIComponent(title) + TOY_QUERY);
}
```

수집이 끝나면 예정한 주소와 실제 수집한 페이지를 대조한다.
링크와 `search.ts` 어느 쪽으로도 주소를 구하지 못한 동적 경로가 있으면 해당 경로를 출력하고 실패로 처리한다.
이 검사로 새 페이지가 검색에서 빠진 채 배포되는 상황을 막는다.

### 검색 조건의 정규표현식 통합

일반 검색, 대소문자 구분, 단어 단위, 정규표현식 조건을 하나의 정규표현식으로 변환한다.
검색 패널의 버튼과 `grep`의 옵션이 같은 조건 객체를 만들므로 두 화면의 검색 규칙이 같다.

```ts
const WORD = String.raw`[\p{L}\p{N}_]`;

export function createPattern({
  query,
  caseSensitive,
  wholeWord,
  regex,
}: SearchOptions) {
  const text = query.trim();
  const source = regex ? text : text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const body = wholeWord ? `(?<!${WORD})(?:${source})(?!${WORD})` : source;
  return new RegExp(body, caseSensitive ? "gu" : "giu");
}
```

JavaScript의 `\b`는 한글을 단어 문자로 인식하지 않아 한글 검색에서 단어 경계를 찾지 못한다.
그래서 유니코드 문자와 숫자를 기준으로 앞뒤 문자를 검사한다.

| **검색 패널** | **`grep` 옵션** | **동작**                            |
| :-----------: | :-------------: | ----------------------------------- |
|     `Aa`      |    `-i` 생략    | 대소문자를 구분한다.                |
|     `ab`      |      `-w`       | 단어 단위로 검색한다.               |
|     `.*`      |      `-E`       | JavaScript 정규표현식으로 검색한다. |

검색 패널은 대소문자를 구분하지 않는 상태가 기본이고, `grep`은 실제 커맨드와 같이 구분하는 상태가 기본이다.

### CSS Custom Highlight API 기반 본문 강조

본문의 일치 문구는 CSS Custom Highlight API로 강조한다.
이 API는 텍스트 범위를 등록하고 CSS로 스타일을 지정하는 방식이며, DOM 구조를 변경하지 않는다.
일치 문구를 `<mark>`로 감싸면 React가 관리하는 DOM을 외부에서 바꿔야 한다.
주소에 문구를 지정하는 Text fragments는 페이지를 이동할 때만 적용되어, 검색어를 입력하는 동안 현재 페이지를 강조할 수 없다.

```tsx
const { ranges } = searchContent(root, pattern);
if (CSS.highlights) CSS.highlights.set(NAME, new Highlight(...ranges));
```

강조 스타일은 전역 CSS 파일 대신 컴포넌트의 `<style>` 요소로 추가한다.
전역 CSS에 `::highlight()`를 작성하면 운영 빌드가 CSS 파싱 오류로 중단되었다.
Next.js의 Turbopack은 항상 Lightning CSS로 CSS를 처리하는데, 당시 Turbopack에 내장된 Lightning CSS가 이 선택자를 인식하지 못했다.

페이지를 이동하거나 모달이 열리면 본문이 늦게 표시될 수 있으므로, `MutationObserver`로 본문의 변경을 감지해 강조를 다시 적용한다.

### 섹션 우선 이동과 일회성 스크롤

결과를 선택하면 일치한 행이 속한 섹션으로 이동하고, 섹션이 없는 페이지에서는 첫 일치 문구로 스크롤한다.
홈과 강의 페이지는 섹션마다 id가 있어 `/#projects`와 같은 주소로 이동할 수 있다.
토이 프로젝트와 과목의 상세 페이지에는 섹션 id가 없으므로, 이동할 주소를 저장해 두고 강조를 적용한 뒤 스크롤한다.

저장한 주소는 스크롤할 때 한 번만 사용하고 삭제한다.
삭제하지 않으면 본문이 바뀔 때마다 강조가 다시 적용되면서 사용자가 옮긴 스크롤 위치가 되돌아간다.

```ts
export function consumeSearchNavigation(url: string) {
  if (destination !== url) return false;
  destination = undefined;
  return true;
}
```

이동 처리는 `Link`의 `onNavigate`에서 실행한다.
`onClick`은 새 탭으로 여는 클릭에도 실행되지만, `onNavigate`는 현재 화면에서 이동할 때만 실행된다.

### 한계

- `grep`은 옵션이 없으면 입력을 일반 문자열로 처리하며, `-E`에는 POSIX 확장 정규표현식 대신 JavaScript 문법을 적용한다.
- CSS Custom Highlight API를 지원하지 않는 브라우저에서는 강조 없이 이동만 한다.
- 콘텐츠를 바꾼 뒤 인덱스를 다시 생성하지 않으면 검색 결과에 이전 내용이 표시된다.
- 정규표현식 검색은 브라우저의 메인 스레드에서 실행되므로, 처리 시간이 긴 패턴을 입력하면 화면 응답이 지연될 수 있다.
