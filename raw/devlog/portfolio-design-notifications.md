---
title: 블로그 새 글 알림 설계
description: "Quartz 블로그의 사이트맵과 콘텐츠 색인을 조회해 포트폴리오 사이트의 푸터에 새 글 알림을 표시하는 기능의 설계와 채택 근거를 정리한 문서이다."
type: raw
tags:
  - design
  - javascript
  - nextjs
  - notification
  - popover
status: draft
repo: https://github.com/PollyGotACracker/ide-portfolio-nextjs
sources:
  - id: quartz-content-index
    resource: https://quartz.jzhao.xyz/plugins/ContentIndex
    title: "Quartz: ContentIndex"
  - id: nextjs-org-fetch
    resource: https://nextjs.org/docs/app/api-reference/functions/fetch
    title: "Next.js: fetch"
  - id: nextjs-org-isr
    resource: https://nextjs.org/docs/app/guides/incremental-static-regeneration
    title: "Next.js: Incremental Static Regeneration"
  - id: react-dev-usesyncexternalstore
    resource: https://react.dev/reference/react/useSyncExternalStore
    title: "React: useSyncExternalStore"
  - id: developer-mozilla-org-popover-api
    resource: https://developer.mozilla.org/en-US/docs/Web/API/Popover_API/Using
    title: "MDN: Using the Popover API"
  - id: developer-mozilla-org-toggle-event
    resource: https://developer.mozilla.org/en-US/docs/Web/API/HTMLElement/toggle_event
    title: "MDN: HTMLElement toggle event"
created: 2026-12-25
modified: 2026-12-29
---

## 구현 목적

포트폴리오 사이트는 VS Code의 화면 구성을 따르며, 푸터 오른쪽 끝에 알림을 뜻하는 종 아이콘이 있다.
이 아이콘은 동작 없이 표시만 되고 있었고, 블로그는 외부 링크로만 연결되어 방문자가 새 글이 올라왔는지 알 수 없었다.
블로그에 새 글이 게시되면 종에 점을 표시하고, 종을 누르면 최근 글 목록을 보여주도록 구현했다.

## 요구사항

- 최근 글 5개의 제목과 날짜를 최신순으로 표시한다.
- 최근 글 5개 중 알림 창에 표시한 적이 없는 글이 있으면 종에 점을 표시하고, 알림 창을 열면 점을 제거한다.
- 블로그에 글을 게시하면 포트폴리오를 다시 배포하지 않아도 알림에 반영한다.
- 블로그 저장소의 설정과 코드는 변경하지 않는다.
- 블로그의 글 목록이나 푸터의 저장소 정보, 커밋 조회에 실패해도 종 버튼을 표시한다.

## 환경

- Next.js `16.1.6`(App Router), React `19.2.3`, TypeScript
- 블로그: Quartz로 생성해 GitHub Pages에 배포하는 정적 사이트

## 데이터 흐름

```text
글 목록 조회(서버)
  sitemap.xml(주소, 날짜) + contentIndex.json(제목)
    → 홈, 폴더, 태그 페이지 제외
    → 날짜 내림차순 정렬 후 5개 선택
    → 주소로 제목 연결
    → 푸터에 전달

새 글 표시(브라우저)
  글 목록 + 쿠키에 저장된 확인한 글 주소
    → 쿠키에 없는 주소가 있으면 종에 점 표시
    → 알림 창 열기
    → 표시한 글의 주소를 쿠키에 저장하고 점 제거
```

## 설계 흐름

| **구성 요소**      | **책임**                                                         |
| ------------------ | ---------------------------------------------------------------- |
| 블로그 조회 함수   | 블로그의 두 파일을 조회해 최근 글 목록으로 변환한다.             |
| 푸터 서버 컴포넌트 | 저장소 정보, 커밋, 글 목록을 함께 조회하고 실패를 각각 처리한다. |
| 알림 컴포넌트      | 종 버튼과 알림 창을 표시하고, 확인한 글을 쿠키에 저장한다.       |

### 사이트맵과 콘텐츠 색인의 결합

글 목록은 Quartz가 빌드할 때 생성하는 `sitemap.xml`과 `static/contentIndex.json`을 결합해 만든다.
사이트맵에는 모든 페이지의 주소와 날짜가 있지만 제목이 없고, 콘텐츠 색인에는 제목이 있지만 날짜가 없다.
사이트맵에서 최근 글을 먼저 고른 뒤, 주소의 경로를 키로 사용해 콘텐츠 색인에서 제목을 찾는다.

```ts
const SITEMAP_ENTRY = /<loc>([^<]+)<\/loc>\s*<lastmod>([^<]+)<\/lastmod>/g;

// 홈과 폴더 페이지의 주소는 "/"로 끝남
const isPost = (slug: string) => !/^tags\/|(^|\/)$/.test(slug);

return [...sitemap.matchAll(SITEMAP_ENTRY)]
  .map(([, link, date]) => ({
    link,
    date,
    slug: decodeURI(new URL(link).pathname).slice(1),
  }))
  .filter(({ slug }) => isPost(slug))
  .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
  .slice(0, limit)
  .map(({ link, date, slug }) => ({
    link,
    date: date.slice(0, "YYYY-MM-DD".length),
    title: contentIndex[slug]?.title ?? slug,
  }));
```

RSS 피드(`index.xml`)는 한 번의 요청으로 제목, 날짜, 요약을 모두 얻을 수 있어 먼저 검토했으나, 항목 10개가 모두 폴더 페이지여서 채택하지 않았다.
Quartz의 ContentIndex 플러그인은 날짜가 없는 페이지에 빌드 시각을 지정한다.
폴더와 태그 페이지에는 날짜가 없으므로 항상 최신 글로 정렬되고, 피드의 기본 항목 수인 10개를 폴더 페이지가 모두 차지했다.
피드에 글이 없으므로 포트폴리오에서 폴더 페이지를 걸러내도 표시할 글을 얻을 수 없었다.

플러그인의 `includeEmptyFiles` 옵션을 `false`로 지정하면 본문이 없는 페이지가 피드에서 제외된다.
이 옵션은 사이트맵과 콘텐츠 색인에도 적용되어 블로그의 검색과 그래프 뷰가 사용하는 데이터까지 바꾼다.
알림을 위해 블로그의 동작을 바꾸지 않도록, 폴더와 태그 페이지는 포트폴리오에서 주소 형식으로 제외했다.

### 서버 조회와 10분 간격 재검증

블로그의 두 파일은 푸터의 서버 컴포넌트에서 조회한다.
콘텐츠 색인은 모든 글의 본문을 포함해 크기가 약 300KB이므로, 브라우저에서 조회하면 제목 5개를 표시하기 위해 방문자마다 전체 파일을 내려받아야 한다.
서버에서 조회하면 브라우저에는 글 5개의 제목, 주소, 날짜만 전달된다.

```ts
async function fetchBlogFile(path: string) {
  const res = await fetch(new URL(path, BLOG_URL), {
    next: { revalidate: 600, tags: ["blog"] },
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) throw new Error("블로그 조회 실패");
  return res;
}
```

`next.revalidate`는 응답을 캐시에 보관할 시간을 초 단위로 지정하는 Next.js의 `fetch` 옵션이다.
GitHub Pages가 두 파일의 캐시 유효 시간을 10분으로 응답하므로 같은 값인 600초를 지정했다.
이 시간이 지난 뒤 첫 요청에는 기존 응답을 사용하면서 파일을 다시 조회하고, 이후 요청부터 갱신된 목록을 표시한다.
따라서 포트폴리오를 배포하지 않아도 새 글이 목록에 추가된다.

푸터는 공통 레이아웃에 포함되므로 블로그의 응답이 늦으면 이 레이아웃을 사용하는 페이지의 표시가 지연된다.
이를 제한하기 위해 요청마다 5초의 제한 시간을 두었다.

### 조회 실패의 개별 처리

푸터에서 사용하는 저장소 정보, 커밋, 글 목록의 조회 실패는 각각 처리하고, 실패한 항목만 화면에서 제외한다.
기존 푸터는 저장소 정보가 없으면 빈 푸터를 반환했기 때문에, 저장소 정보 조회에 실패하면 종도 함께 사라지는 구조였다.
저장소 정보에 의존하는 요소만 조건부로 표시하도록 바꿔 종은 항상 남게 했다.

```tsx
const [repo, commits, posts] = await Promise.all([
  getRepoInfo().catch(() => null),
  getRepoCommits({ perPage: 1 }).catch(() => null),
  getRecentPosts(5).catch(() => []),
]);
```

푸터와 같은 레이아웃에는 GitHub 활동 내역을 조회하는 Source Control 패널도 있다.
이 패널의 오류를 처리하지 않으면 레이아웃 전체가 오류 화면으로 바뀌어 종도 사라지므로, 조회에 실패하면 빈 목록을 표시한다.

글 목록을 조회하지 못하면 종에 점을 표시하지 않으며, 알림 창에는 안내 문구와 블로그 링크를 표시한다.

### 글 주소 기반 확인 여부 저장

방문자가 확인한 글은 주소 목록으로 쿠키에 저장하고, 현재 목록에 저장되지 않은 주소가 하나라도 있으면 새 글로 판단한다.
마지막 확인 날짜를 저장해 비교하면 같은 날 두 번째로 게시한 글을 구분할 수 없다.
블로그 글의 날짜는 시각 없이 일 단위로 기록되기 때문이다.

쿠키는 테마와 글자 크기 설정에 이미 사용하던 저장 방식이다.
알림 창을 열 때마다 쿠키를 현재 표시한 글의 주소로 교체하므로, 저장하는 주소는 최대 5개로 유지된다.

확인 여부는 브라우저의 쿠키로 계산하므로 `useSyncExternalStore`를 사용하는 기존 훅으로 읽는다.
이 훅은 서버 렌더링과 하이드레이션에서 지정한 기본값을 사용하고, 이후 브라우저에서 계산한 값으로 갱신한다.
기본값을 `false`로 지정해 이미 확인한 방문자의 화면에 점이 잠시 나타나는 현상을 막았다.

```tsx
const hasUnseenPost = useClientValue(() => {
  const seenLinks = readSeenLinks();
  return posts.some(({ link }) => !seenLinks.includes(link));
}, false);
```

### Popover API 기반 알림 창

알림 창은 브라우저가 제공하는 Popover API로 구현했다.
버튼의 `popoverTarget`에 대상의 id를 지정하면 별도 상태나 이벤트 처리 없이 창을 열고 닫을 수 있다.
`popover="auto"`는 바깥 영역 클릭과 Esc 키로 닫는 동작을 제공하고, 창이 열리면 Tab 키의 다음 이동 대상을 창 안의 요소로 지정한다.
열린 창은 다른 모든 요소 위의 최상위 레이어(top layer)에 표시되므로 패널 사이의 `z-index`를 조정할 필요가 없다.

```tsx
<button
  type="button"
  popoverTarget="notifications"
  aria-label={showDot ? "Notifications, new posts available" : "Notifications"}
>
  <Codicon name={showDot ? "bell-dot" : "bell"} />
</button>
<section id="notifications" popover="auto" onToggle={handleToggle}>
  {/* 최근 글 목록과 블로그 링크 */}
</section>
```

`toggle` 이벤트는 창이 열리거나 닫힌 직후에 발생한다.
이벤트의 `newState`가 `open`일 때만 글 주소를 저장해, 창을 연 시점에 확인한 것으로 처리한다.

### 한계

- 글은 최초 작성일을 기준으로 정렬하므로, 과거 날짜로 추가한 글은 최근 5개에 포함되지 않으면 알림에 표시되지 않는다.
- 재검증 간격과 GitHub Pages의 캐시로 인해 새 글이 알림에 표시되기까지 10분 이상 걸릴 수 있다.
- 확인 여부는 브라우저마다 저장되므로 다른 기기에서 접속하거나 쿠키를 삭제하면 점이 다시 표시된다.
- Quartz의 사이트맵이나 콘텐츠 색인 형식이 바뀌면 조회 함수를 함께 수정해야 한다.
