import { test } from "node:test"
import assert from "node:assert/strict"
import IconMeta from "./IconMeta"
import { QuartzComponent, QuartzComponentProps } from "./types"

test("reading time is shortened only for the Korean locale", () => {
  const contentMeta = (() => (
    <p>{[<time>2026-10-25</time>, <span>3 min read</span>]}</p>
  )) as QuartzComponent
  const readingTime = (locale: string) => {
    const meta = IconMeta(
      contentMeta,
      () => null,
    )({
      cfg: { locale },
    } as QuartzComponentProps) as any
    return meta.props.children.at(-1).props.children[1].props.children
  }

  assert.deepEqual(readingTime("ko-KR"), [3, "분"])
  assert.equal(readingTime("en-US"), "3 min read")
})

test("modified date is placed between the created date and the reading time", () => {
  const contentMeta = (() => (
    <p>{[<time>2026-10-25</time>, <span>3 min read</span>]}</p>
  )) as QuartzComponent
  const modifiedDate = (() => <span>2026-12-22</span>) as QuartzComponent
  const meta = IconMeta(
    contentMeta,
    modifiedDate,
  )({ cfg: { locale: "en-US" } } as QuartzComponentProps) as any

  assert.equal(meta.props.children.length, 3)
  assert.equal(meta.props.children[1].props.children, "2026-12-22")
})
