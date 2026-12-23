import { loadQuartzConfig, loadQuartzLayout } from "./quartz/plugins/loader/config-loader"
import HomePresence from "./quartz/components/HomePresence"
import IconMeta from "./quartz/components/IconMeta"
import ModifiedDate from "./quartz/components/ModifiedDate"
import { byCreatedThenModified } from "./quartz/components/recentSort"
import { i18n } from "./quartz/i18n"
import { componentRegistry } from "./quartz/components/registry"
import { PageTypeDispatcher } from "./quartz/plugins/pageTypes/dispatcher"
import { registerCondition } from "./quartz/plugins/loader/conditions"

registerCondition("home-only", (props) => props.fileData.slug === "index")
const config = await loadQuartzConfig()
export default config
componentRegistry.setOptionOverrides("@quartz-community/recent-notes", {
  title: i18n(config.configuration.locale).components.recentNotes.title,
  sort: byCreatedThenModified,
})
export const layout = await loadQuartzLayout()

componentRegistry.register("HomePresence", () => HomePresence, "nodebase")
const sidebars = new Set([
  layout.defaults.right,
  ...Object.values(layout.byPageType).map((page) => page.right),
])
for (const sidebar of sidebars) {
  if (sidebar?.length) sidebar.splice(1, 0, HomePresence)
}

const articleHeaders = new Set([
  layout.defaults.beforeBody,
  ...Object.values(layout.byPageType).map((page) => page.beforeBody),
])
for (const header of articleHeaders) {
  const contentMeta = header?.findIndex((component) => component.name === "ContentMetadata") ?? -1
  if (contentMeta >= 0) header!.splice(contentMeta, 1, IconMeta(header![contentMeta]), ModifiedDate)
}

const dispatcher = config.plugins.emitters.findIndex(
  (emitter) => emitter.name === "PageTypeDispatcher",
)
config.plugins.emitters[dispatcher] = PageTypeDispatcher(layout)
