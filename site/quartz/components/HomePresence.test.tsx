import { test } from "node:test"
import assert from "node:assert/strict"
import HomePresence from "./HomePresence"
import { QuartzComponentProps } from "./types"

const render = (slug: string, locale = "ko-KR") =>
  HomePresence({ cfg: { locale }, fileData: { slug } } as QuartzComponentProps) as any

test("presence frame is rendered only on the homepage", () => {
  const [, frame] = render("index").props.children
  assert.equal(frame.type, "iframe")
  assert.equal(frame.props.src, "./static/home-presence.html")
  assert.equal(render("raw/git-worktree"), null)
  assert.equal(render("wiki/index"), null)
})

test("presence widget text follows the site locale and falls back to English", () => {
  const title = (locale: string) => render("index", locale).props.children[0].props.children

  assert.equal(title("ko-KR"), "접속 현황")
  assert.equal(title("en-US"), "Home Presence")
  assert.equal(title("ja-JP"), "Home Presence")
})
