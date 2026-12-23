import { test } from "node:test"
import assert from "node:assert/strict"
import ModifiedDate from "./ModifiedDate"
import { QuartzComponentProps } from "./types"

test("modified date is rendered only when its day differs from the created date", () => {
  const render = (created: string, modified: string) =>
    ModifiedDate({
      cfg: { locale: "en-US" },
      fileData: { dates: { created: new Date(created), modified: new Date(modified) } },
    } as QuartzComponentProps)

  assert.notEqual(render("2026-10-25T00:00:00", "2026-12-22T00:00:00"), null)
  assert.equal(render("2026-10-25T00:00:00", "2026-10-25T12:00:00"), null)
})

test("modified date label follows the site locale and falls back to English", () => {
  const label = (locale: string) =>
    (
      ModifiedDate({
        cfg: { locale },
        fileData: {
          dates: { created: new Date("2026-10-25"), modified: new Date("2026-12-22") },
        },
      } as QuartzComponentProps) as any
    ).props.children.props.children[0].props.label

  assert.equal(label("en-US"), "Last modified")
  assert.equal(label("ko-KR"), "최종 수정")
  assert.equal(label("ja-JP"), "Last modified")
})
