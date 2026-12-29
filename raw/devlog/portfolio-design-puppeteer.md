---
title: Puppeteer PDF 생성 설계
description: "포트폴리오 사이트의 웹 컴포넌트를 재사용해 배포 전 스크립트에서 PDF를 생성하기 위한 Puppeteer 실행, 요청 헤더 토큰 접근 제한, 인쇄 스타일, 폰트 주입, 링크 후처리의 설계와 채택 근거를 정리한 문서이다."
type: raw
tags:
  - design
  - javascript
  - puppeteer
status: draft
repo: https://github.com/PollyGotACracker/ide-portfolio-nextjs
sources:
  - id: vercel-com-deploying-puppeteer-with-nextjs-on-vercel
    resource: https://vercel.com/kb/guide/deploying-puppeteer-with-nextjs-on-vercel
    title: "Vercel 안내"
  - id: pptr-dev-puppeteer-puppeteerlifecycleevent
    resource: https://pptr.dev/api/puppeteer.puppeteerlifecycleevent
    title: "Puppeteer 문서"
  - id: pptr-dev-puppeteer-page-emulatemediatype
    resource: https://pptr.dev/api/puppeteer.page.emulatemediatype
    title: "Puppeteer 문서"
created: 2026-11-29
modified: 2026-12-29
---

## 구현 목적

포트폴리오 사이트의 콘텐츠를 내려받을 수 있는 PDF로 제공해야 했다.
웹 화면의 컴포넌트를 그대로 PDF에 사용하면 콘텐츠를 한 곳에서만 관리할 수 있다.
이를 위해 PDF 출력에만 사용하는 출력 전용 페이지를 만들고, 이 페이지를 Puppeteer로 렌더링해 PDF 파일로 저장했다.
Puppeteer는 DevTools Protocol로 Chrome을 제어하는 JavaScript 라이브러리이며, 페이지 이동, 스타일 지정, PDF 저장을 코드로 실행한다.

## 요구사항

- 웹 화면의 콘텐츠 컴포넌트를 재사용해 PDF를 생성한다.
- 사용자가 PDF를 빠르게 내려받을 수 있어야 한다.
- 시스템 테마와 관계없이 밝은 테마로 출력한다.
- 한글, 이미지, 아이콘 폰트가 누락되지 않아야 한다.
- 일반 방문자가 출력 전용 페이지에 직접 접근하지 못해야 한다.
- 생성 스크립트를 실행할 때마다 최신 빌드의 콘텐츠로 PDF가 만들어져야 한다.

## 환경

- `puppeteer` 패키지는 설치 시 Chrome을 함께 내려받고, 생성 스크립트는 이 브라우저를 사용한다.
- 출력 전용 페이지의 접근 토큰(`BUILD_BYPASS_TOKEN`)과 링크에 붙일 사이트 주소(`NEXT_PUBLIC_PROD_URL`)를 환경변수로 지정한다.

## 데이터 흐름

1. 배포 커맨드가 `next build`를 실행하고, 성공하면 생성 스크립트를 실행한다.
2. 스크립트가 `.env.local`, `.env.production`, `.env` 순서로 환경변수를 읽는다.
3. 이전 서버의 콘텐츠로 PDF가 생성되지 않도록 3333 포트를 점유한 프로세스를 종료한다.
4. 빌드 결과물로 서버를 실행하고, 응답할 때까지 1초 간격으로 최대 30회 확인한다.
5. 브라우저를 열고 접근 토큰 헤더를 지정한 뒤, JavaScript를 끈 상태로 출력 전용 페이지에 이동한다.
6. 인쇄 매체와 밝은 테마를 적용한다.
7. 한글 폰트를 Base64로 주입하고 폰트 준비를 기다린다.
8. PDF에서 열리지 않는 링크를 정리한다.
9. `public/files/portfolio.pdf`로 저장한 뒤 브라우저와 서버를 종료한다.
   배포 커맨드의 마지막 단계인 `vercel`이 이 파일을 정적 파일로 함께 배포한다.

## 설계 흐름

| **구성 요소**    | **책임**                                                                                           |
| ---------------- | -------------------------------------------------------------------------------------------------- |
| 생성 스크립트    | 포트 정리, `next start` 실행, 서버 대기, 브라우저 실행, 페이지 보정, PDF 저장을 순서대로 수행한다. |
| 출력 전용 페이지 | 요청 헤더를 검사하고 소개, 경력, 프로젝트, 교육, 저장소 섹션을 배치한다.                           |
| 문서 모드 스타일 | `data-portfolio-document` 속성과 `document` 속성으로 웹 화면의 장식과 레이아웃을 PDF용으로 바꾼다. |
| 인쇄 스타일      | `@media print`에서 여백, 페이지 나눔, 색상 변수를 지정한다.                                        |
| 배포 커맨드      | `build`, `pdf`, `search`, `remove-dev-files`, `vercel`을 `&&`로 연결해 순서대로 실행한다.           |

생성 스크립트는 빌드 결과물을 로컬 3333 포트에서 실행하고, Puppeteer가 이 서버의 출력 전용 페이지를 연다.
출력 전용 페이지는 웹 화면의 섹션 컴포넌트를 그대로 재사용한다.
PDF에 맞지 않는 요소는 문서 모드 속성과 CSS로 바꾼다.

### 배포 전 스크립트 생성

PDF는 빌드를 마친 뒤 배포 커맨드 안에서 한 번 생성하고, 결과 파일을 정적 파일로 배포한다.
초기 구현은 다운로드 요청마다 Vercel 서버리스 함수에서 Chromium을 실행해 PDF를 생성했다.
Vercel 안내에 따르면 `puppeteer`가 내려받는 Chrome은 약 280 MB로 함수 번들 한도를 넘는다.
그래서 초기 구현은 Chromium 압축 파일을 요청 처리 중에 내려받았고, 다운로드가 15초 이상 걸렸다.
현재 방식은 이 비용을 배포 시점에 한 번만 지불하고, 사용자는 완성된 정적 파일만 내려받는다.

배포 순서는 다음 `scripts`로 구성하며, `:dev`가 붙은 항목은 개발용이다.

```json
{
  "scripts": {
    "build:dev": "next build && pnpm run pdf:dev && pnpm run search",
    "pdf": "node scripts/generatePdf.mjs",
    "pdf:dev": "node scripts/generatePdf.mjs --dev",
    "search": "node scripts/generateSearch.mjs",
    "remove-dev-files": "node -e \"for (const f of ['public/files/portfolio.dev.pdf', 'public/search.dev.json']) require('fs').rmSync(f, { force: true })\"",
    "deploy": "pnpm run build && pnpm run pdf && pnpm run search && pnpm run remove-dev-files && vercel --prod",
    "deploy:dev": "pnpm run build:dev && pnpm run remove-dev-files && vercel"
  }
}
```

```js
// 포트를 점유한 이전 서버를 종료한다.
try {
  if (process.platform === "win32") {
    const result = execSync(`netstat -ano | findstr :${PORT}`, {
      stdio: "pipe",
    }).toString();
    const pids = [
      ...new Set(
        result
          .trim()
          .split("\n")
          .map((l) => l.trim().split(/\s+/).at(-1))
          .filter((p) => /^\d+$/.test(p)),
      ),
    ];
    pids.forEach((pid) => {
      try {
        execSync(`taskkill /F /PID ${pid}`, { stdio: "pipe" });
      } catch {}
    });
  } else {
    execSync(`lsof -ti:${PORT} | xargs kill -9`, { stdio: "pipe" });
  }
} catch {}

// 빌드 결과물을 서버로 실행하고 응답할 때까지 1초 간격으로 최대 30회 확인한다.
const server = spawn(
  process.execPath,
  ["node_modules/next/dist/bin/next", "start", "-p", PORT],
  { stdio: "inherit" },
);
for (let i = 0; i < 30; i++) {
  try {
    await fetch(URL);
    break;
  } catch {
    await new Promise((r) => setTimeout(r, 1000));
  }
}
```

서버는 빌드 결과물로 실행하므로 배포되는 결과물과 같은 코드를 렌더링한다.
포트 정리는 이전 서버가 남아 이전 콘텐츠로 PDF가 생성되는 상황을 막는다.

### 요청 헤더 토큰 기반 접근 제한

출력 전용 페이지는 공개 경로에 있으므로, 요청 헤더의 토큰을 검사해 일반 방문자의 접근을 막는다.
페이지는 `x-build-id` 헤더를 환경변수의 토큰과 비교하고, 다르면 404를 반환한다.
생성 스크립트는 모든 요청에 같은 값을 헤더로 붙인다.
이 방식은 별도 인증 시스템 없이 환경변수 하나로 스크립트와 페이지를 연결한다.

```tsx
export default async function Portfolio() {
  // pdf 생성용 페이지이므로 직접 접근 차단
  const headersList = await headers();
  const bypassToken = headersList.get("x-build-id");
  const secret = process.env.BUILD_BYPASS_TOKEN;
  if (!bypassToken || bypassToken !== secret) {
    return notFound();
  }

  return (
    <main className={styles.printPage} data-portfolio-document>
      <PortfolioDocument />
    </main>
  );
}
```

```js
await page.setExtraHTTPHeaders({
  "x-build-id": process.env.BUILD_BYPASS_TOKEN,
});
```

`headers()`는 요청 정보를 읽으므로 이 페이지는 요청 시점에 렌더링되고, 매번 토큰을 검사한다.
토큰 환경변수가 비어 있으면 모든 요청이 404가 되며, 생성 스크립트는 오류로 중단되어 PDF를 저장하지 않는다.

### JavaScript 비활성화와 networkidle2 대기

페이지 이동 전에 JavaScript를 끄고, `networkidle2` 조건과 120초 제한으로 이동한다.
서버가 완성된 HTML을 보내므로 PDF에는 클라이언트 JavaScript가 필요하지 않다.
JavaScript를 끄면 hydration 중의 DOM 변경과 이미지 지연 로딩이 PDF 생성에 영향을 주지 않는다.
`networkidle2`는 500ms 이상 네트워크 연결이 2개 이하인 상태이다.

```js
// React hydration 이슈 방지
await page.setJavaScriptEnabled(false);
const response = await page.goto(URL + pagePath, {
  waitUntil: "networkidle2",
  timeout: 120_000,
});
console.log("PDF Status:", response.status());
// 오류 화면이 PDF로 저장되는 상황 방지
if (!response.ok()) throw new Error(`Invalid response: ${pagePath}`);
```

### 인쇄 매체 에뮬레이션과 문서 모드 스타일

PDF는 인쇄 매체 스타일을 적용하고, 웹 화면과 다른 부분은 문서 모드 스타일이 담당한다.
`emulateMediaType()`은 페이지의 CSS 미디어 타입을 바꾼다.
시스템 테마와 관계없이 밝은 색상 체계와 밝은 테마 속성을 지정한다.
컴포넌트별 CSS 모듈은 문서 모드 속성 선택자로 PDF에서만 달라지는 스타일을 가진다.

```js
await page.emulateMediaType("print");
await page.emulateMediaFeatures([
  { name: "prefers-color-scheme", value: "light" },
]);
await page.evaluate(() => {
  document.documentElement.dataset.theme = "light";
});
```

```css
.printPage {
  /* printPage 스타일 */
}

@media print {
  /* 인쇄 문서 스타일 */
  /* cf. page-break-before: always; 를 사용하여 페이지를 나눌 수 있다. */
}
```

### Base64 폰트 주입

한글은 저장소의 NanumGothic 폰트 파일을 Base64로 읽어 `@font-face`로 주입한다.
폰트 파일을 저장소에 두면 실행 환경의 설치 폰트와 관계없이 같은 글꼴이 적용된다.
`data:` URL로 주입하면 폰트 요청이 따로 없고, 폰트 준비를 기다린 뒤 저장할 수 있다.
모든 요소에 폰트를 강제하면 아이콘 폰트도 바뀌므로 아이콘 클래스에는 원래 폰트를 다시 지정한다.

```js
const fontBuffer = fs.readFileSync(path.join(process.cwd(), STATIC_PATH_FONT));
const fontBase64 = fontBuffer.toString("base64");
await page.addStyleTag({
  content: `
    @font-face {
      font-family: 'NanumGothic';
      src: url(data:font/truetype;base64,${fontBase64}) format('truetype');
    }
    * { font-family: 'NanumGothic' !important; }
    .codicon { font-family: codicon !important; }
  `,
});
await page.evaluate(() => document.fonts.ready);
```

### 링크 후처리

PDF에서 열리지 않는 링크는 저장 직전에 DOM을 수정해 정리한다.
`mailto:` 링크는 `href`를 제거한다.
이미지 링크는 `/images`로 시작하는 상대 경로라 PDF에서 대상을 찾지 못하므로, 앞에 사이트 주소를 붙인다.
이 처리는 렌더링된 DOM에만 적용되며, 웹 화면의 컴포넌트 코드는 그대로 유지한다.

```js
await page.evaluate((prodUrl) => {
  document.querySelectorAll("a[href]").forEach((anchor) => {
    const href = anchor.getAttribute("href") ?? "";

    // mailto 제거
    if (/^mailto:/i.test(href.trim())) {
      anchor.removeAttribute("href");
    }
    // 이미지 링크에 사이트 주소 추가
    if (anchor.querySelector("img")) {
      anchor.setAttribute("href", `${prodUrl}${href}`);
    }
  });
}, process.env.NEXT_PUBLIC_PROD_URL);
```

브라우저 안에서는 Node의 `process.env`를 읽을 수 없으므로 사이트 주소를 인자로 전달한다.
