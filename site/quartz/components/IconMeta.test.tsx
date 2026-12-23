import { test } from "node:test"
import assert from "node:assert/strict"
import IconMeta from "./IconMeta"
import { QuartzComponent, QuartzComponentProps } from "./types"

test("reading time is shortened only for the Korean locale", () => {
  const contentMeta = (() => (
    <p>{[<time>2026-10-25</time>, <span>3 min read</span>]}</p>
  )) as QuartzComponent
  const readingTime = (locale: string) => {
    const meta = IconMeta(contentMeta)({ cfg: { locale } } as QuartzComponentProps) as any
    return meta.props.children[1].props.children[1].props.children
  }

  assert.deepEqual(readingTime("ko-KR"), [3, "분"])
  assert.equal(readingTime("en-US"), "3 min read")
})
