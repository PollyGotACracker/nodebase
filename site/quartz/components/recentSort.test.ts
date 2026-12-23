import { test } from "node:test"
import assert from "node:assert/strict"
import { byCreatedThenModified } from "./recentSort"
import { QuartzPluginData } from "../plugins/vfile"

test("recent notes are ordered by created date, then modified date, then title", () => {
  const page = (title: string, created: string, modified: string) =>
    ({
      frontmatter: { title },
      dates: { created: new Date(created), modified: new Date(modified) },
    }) as QuartzPluginData

  const sorted = [
    page("old", "2026-01-01", "2026-12-23"),
    page("b", "2026-12-22", "2026-12-22"),
    page("a", "2026-12-22", "2026-12-22"),
    page("edited", "2026-12-22", "2026-12-23"),
    page("new", "2026-12-23", "2026-12-23"),
  ].sort(byCreatedThenModified)

  assert.deepEqual(
    sorted.map((p) => p.frontmatter?.title),
    ["new", "edited", "a", "b", "old"],
  )
})
