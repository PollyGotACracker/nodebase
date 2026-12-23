import { QuartzPluginData } from "../plugins/vfile"

export function byCreatedThenModified(a: QuartzPluginData, b: QuartzPluginData): number {
  return (
    (b.dates?.created.getTime() ?? 0) - (a.dates?.created.getTime() ?? 0) ||
    (b.dates?.modified.getTime() ?? 0) - (a.dates?.modified.getTime() ?? 0) ||
    (a.frontmatter?.title ?? "").localeCompare(b.frontmatter?.title ?? "")
  )
}
