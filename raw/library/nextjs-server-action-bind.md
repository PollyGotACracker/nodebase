---
title: Next.js Server Action 인자 전달
description: "bind로 Server Action에 폼 입력값 외의 인자를 전달하는 방법을 정리한 문서이다."
type: raw
tags:
  - nextjs
  - react
  - form
status: draft
sources:
  - id: nextjs-forms
    resource: https://nextjs.org/docs/app/guides/forms
    title: Next.js Forms 공식 문서
  - id: nextjs-use-server
    resource: https://nextjs.org/docs/app/api-reference/directives/use-server
    title: Next.js use server 공식 문서
created: 2026-10-09
modified: 2026-12-29
verified: 2026-12-29
---

`<form>`의 `action`에 전달한 Server Action은 `FormData`를 인자로 받는다.
수정할 항목의 ID처럼 폼 입력값이 아닌 값은 `bind`로 전달한다.[^nextjs-forms]

## Server Action 정의

`bind`로 전달한 값이 앞쪽 인자가 되고, `formData`는 마지막 인자가 된다.
파일 상단에는 `"use server"`를 작성한다.[^nextjs-use-server]

```ts
// app/items/_actions.ts
"use server";

export async function updateItem(itemId: string, formData: FormData) {
  const content = formData.get("content");
}
```

## 인자 전달

`bind`의 첫 번째 인자는 `this`이므로 `null`을 전달하고, 두 번째 인자부터 Server Action에 전달할 값을 작성한다.

```tsx
// app/items/ItemForm.tsx
import { updateItem } from "./_actions";

export function ItemForm({ itemId }: { itemId: string }) {
  const updateItemWithId = updateItem.bind(null, itemId);

  return (
    <form action={updateItemWithId}>
      <input type="text" name="content" />
      <button type="submit">수정</button>
    </form>
  );
}
```

`bind`는 Server Component와 Client Component에서 모두 사용할 수 있다.[^nextjs-forms]

[^nextjs-forms]: [Next.js: Forms](https://nextjs.org/docs/app/guides/forms)

[^nextjs-use-server]: [Next.js: use server](https://nextjs.org/docs/app/api-reference/directives/use-server)
