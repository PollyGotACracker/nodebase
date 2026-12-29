---
title: 학습 서비스의 설치형 웹 앱 전환
description: "학습 서비스를 설치형 웹 앱으로 제공하기 위한 매니페스트, 아이콘, HTML 연결, 서비스 워커 등록의 설계와 채택 근거를 정리한 문서이다."
type: raw
tags:
  - design
  - javascript
  - pwa
status: draft
repo: https://github.com/PollyGotACracker/project-noteit
sources:
  - id: noteit-design-web-push
    resource: noteit-design-web-push.md
    title: 사용자 지정 시각의 알림 Web Push 적용
  - id: web-dev-install-criteria
    resource: https://web.dev/articles/install-criteria
    title: "web.dev: Installation criteria"
  - id: developer-mozilla-org-progressive-web-apps
    resource: https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps
    title: "MDN: Progressive web apps"
  - id: developer-mozilla-org-start-url
    resource: https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest/Reference/start_url
    title: "MDN: start_url"
  - id: webkit-org-web-push-for-web-apps-on-ios-and-ipados
    resource: https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/
    title: "WebKit: Web Push for Web Apps on iOS and iPadOS"
  - id: developer-mozilla-org-icons
    resource: https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest/Reference/icons
    title: "MDN: icons"
  - id: developer-mozilla-org-push-api
    resource: https://developer.mozilla.org/en-US/docs/Web/API/Push_API
    title: "MDN: Push API"
  - id: developer-mozilla-org-skipwaiting
    resource: https://developer.mozilla.org/en-US/docs/Web/API/ServiceWorkerGlobalScope/skipWaiting
    title: "MDN: skipWaiting"
created: 2024-05-24
modified: 2026-12-29
---

## 구현 목적

학습 서비스는 반복 접속을 전제로 하므로, 사용자가 주소를 입력하지 않고 기기에서 바로 실행할 수 있는 진입점이 필요했다.
개발 난이도를 낮추면서도 사용자의 모바일 기기에 앱을 설치하도록 유도할 수 있어 PWA(Progressive Web App)를 택했다.
PWA는 웹 기술로 만든 앱을 기기에 설치해 독립된 창에서 실행하는 방식이다.
설치 정보는 웹 앱 매니페스트(이름, 아이콘, 시작 주소, 표시 모드 등을 담는 JSON 파일)가 제공하고, 푸시 알림 처리는 서비스 워커(페이지와 분리되어 이벤트를 처리하는 스크립트)가 담당한다.

## 요구사항

- 설치한 앱에 표시할 이름과 아이콘을 지정한다.
- 설치한 앱을 브라우저 주소창 없이 독립된 창으로 실행한다.
- 앱 시작 주소와 테마 색상, 배경색을 지정한다.
- 기기가 아이콘을 원형이나 둥근 사각형 마스크로 자를 때도 아이콘이 잘리지 않게 한다.
- iOS 홈 화면 아이콘을 지정한다.
- 푸시 알림을 처리할 서비스 워커를 앱 진입 시 등록한다.

## 환경

- 클라이언트: React `^18.2.0`, Vite `^4.4.5`, JavaScript
- 서비스 워커와 설치 기능은 HTTPS 환경을 전제로 한다.

## 데이터 흐름

```text
브라우저가 index.html 로드
  → <link rel="manifest"> 의 매니페스트 요청
  → 이름, 아이콘, start_url, display 값 해석
  → 설치 기준 충족 시 브라우저가 설치 UI 제공
  → 설치 후 start_url을 독립 창(standalone)으로 실행

앱 모듈 실행(main)
  → 화면 렌더링
  → navigator.serviceWorker.register("/service_worker.js")
  → 서비스 워커 install → skipWaiting → activate → clients.claim
```

## 설계 흐름

### 독립 창 표시의 매니페스트 구성

브라우저가 설치 UI를 제공하려면 매니페스트와 페이지가 조건을 충족해야 한다. Chrome의 조건은 다음과 같다.

- 설치 가능 기준
  - HTTPS
  - `short_name` 또는 `name`
  - 192px과 512px 아이콘
  - `start_url`
  - `display`: `fullscreen`, `standalone`, `minimal-ui`, `window-controls-overlay` 중 하나
  - `prefer_related_applications`가 없거나 `false`
  - 앱이 아직 설치되지 않음
  - 사용자가 페이지를 한 번 이상 클릭 또는 탭하고 30초 이상 열람

매니페스트는 `client/public`의 정적 JSON 파일로 두고 HTML의 `<link rel="manifest">`로 연결한다.
이름은 `name`과 `short_name`에 같은 값을 지정하고, 시작 주소는 `"."`, 표시 모드는 `standalone`으로 지정한다.
`start_url`의 상대 경로는 매니페스트 파일의 URL을 기준으로 해석되며, `"."`은 매니페스트가 있는 디렉터리를 가리킨다.
매니페스트가 루트 경로에서 제공되므로 이 값은 서비스 루트를 시작 주소로 지정한 것과 같다.
테마 색상과 배경색은 같은 어두운 색 하나로 통일했다.

```json
{
  "short_name": "App",
  "name": "App",
  "icons": [
    {
      "src": "favicon.ico",
      "sizes": "64x64 32x32 24x24 16x16",
      "type": "image/x-icon"
    },
    {
      "src": "logo192.png",
      "type": "image/png",
      "sizes": "192x192",
      "purpose": "any"
    },
    {
      "src": "logo512.png",
      "type": "image/png",
      "sizes": "512x512",
      "purpose": "any"
    },
    {
      "src": "logo192_maskable.png",
      "type": "image/png",
      "sizes": "192x192",
      "purpose": "maskable"
    },
    {
      "src": "logo512_maskable.png",
      "type": "image/png",
      "sizes": "512x512",
      "purpose": "maskable"
    }
  ],
  "start_url": ".",
  "display": "standalone",
  "theme_color": "#181818",
  "background_color": "#181818"
}
```

`display: standalone`은 설치 조건과 알림 조건을 함께 충족한다.
iOS 16.4 이상에서 웹 푸시를 받으려면 매니페스트의 `display`가 `standalone` 또는 `fullscreen`이어야 한다.

| **구성 요소**  | **책임**                                                         |
| -------------- | ---------------------------------------------------------------- |
| 매니페스트     | 이름, 아이콘 목록, 시작 주소, 표시 모드, 테마 색상과 배경색 지정 |
| HTML `<head>`  | 매니페스트 연결, iOS 터치 아이콘 연결, 브라우저 테마 색상 지정   |
| 정적 파일 폴더 | 매니페스트, 아이콘 이미지, 서비스 워커를 루트 경로로 제공        |

### any와 maskable 아이콘 분리 제공

아이콘은 일반용과 마스크용을 별도 파일로 만들어 각각 192px, 512px 크기로 제공한다.
`purpose`는 아이콘의 사용 용도를 지정하는 키워드이며, 생략하면 `any`이다.
`maskable`은 기기가 적용하는 마스크의 세이프 존을 고려해 디자인된 아이콘이며, 세이프 존 밖의 영역은 잘릴 수 있다.
따라서 마스크가 적용되는 환경과 적용되지 않는 환경에서 각각 맞는 이미지가 사용된다.

```html
<link rel="manifest" href="/manifest.json" />
<link rel="apple-touch-icon" href="/logo192_maskable.png" />
<link rel="apple-touch-icon" href="/logo512_maskable.png" />
<meta name="theme-color" content="#181818" />
```

HTML에는 매니페스트 연결 외에 iOS 홈 화면용 `apple-touch-icon`과 `theme-color` 메타 태그를 둔다.
`apple-touch-icon`에는 마스크용 이미지 두 개를 지정했다.
`theme-color` 메타 태그의 값은 매니페스트의 `theme_color`와 같다.

| **구성 요소**                  | **책임**                                       |
| ------------------------------ | ---------------------------------------------- |
| `purpose: any` 아이콘 2종      | 마스크가 없는 환경의 일반 아이콘(192px, 512px) |
| `purpose: maskable` 아이콘 2종 | 마스크가 적용되는 환경의 아이콘(192px, 512px)  |
| `apple-touch-icon` 링크        | iOS 홈 화면 아이콘 지정                        |
| `favicon.ico`                  | 브라우저 탭 아이콘과 소형 크기 지정            |

### 앱 진입 시 서비스 워커 등록

푸시 메시지를 받으려면 활성 서비스 워커가 필요하므로, 클라이언트 진입 모듈의 마지막 줄에서 `/service_worker.js`를 등록한다.
스크립트가 `public` 폴더에 있어 빌드 결과의 루트 경로에서 제공되므로, 서비스 워커의 제어 범위는 루트 전체이다.
`install` 이벤트에서는 `skipWaiting()`을 호출해 대기 단계를 건너뛴다.
`activate` 이벤트에서는 `clients.claim()`을 호출해 최초 등록처럼 아직 제어되지 않는 열린 페이지를 즉시 제어한다.
기존 서비스 워커가 제어하던 페이지는 `skipWaiting()`으로 새 서비스 워커에 전환된다.

```javascript
// 진입 모듈: 렌더링 후 서비스 워커 등록
ReactDOM.createRoot(document.getElementById("root")).render(<App />);
navigator.serviceWorker.register("/service_worker.js");

// 서비스 워커
self.addEventListener("install", () => {
  self.skipWaiting();
});
self.addEventListener("activate", () => {
  clients.claim();
});
```

이 서비스 워커에는 캐시 기능이 없다.
Chrome의 설치 가능 기준 문서는 서비스 워커나 `fetch` 핸들러를 요구 조건으로 나열하지 않는다.
따라서 캐시 없는 서비스 워커는 문서에 나열된 설치 조건에 영향을 주지 않는다.

| **구성 요소**          | **책임**                                       |
| ---------------------- | ---------------------------------------------- |
| 클라이언트 진입 모듈   | 렌더링 후 서비스 워커 등록                     |
| 서비스 워커 `install`  | `skipWaiting()`으로 대기 없이 활성화 단계 진입 |
| 서비스 워커 `activate` | `clients.claim()`으로 열린 페이지 제어 인계    |
