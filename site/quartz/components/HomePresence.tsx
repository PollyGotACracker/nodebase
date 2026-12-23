import { QuartzComponent } from "./types"
import { pathToRoot } from "../util/path"
import { defaultTranslation, i18n } from "../i18n"

const HomePresence: QuartzComponent = ({ cfg, fileData }) => {
  if (fileData.slug !== "index") return null

  const text =
    i18n(cfg.locale).components.homePresence ?? i18n(defaultTranslation).components.homePresence!

  return (
    <div class="home-presence">
      <h3>{text.title}</h3>
      <iframe
        class="home-presence-iframe"
        title={text.frameTitle}
        data-locale={cfg.locale}
        data-text={JSON.stringify(text)}
        src={`${pathToRoot(fileData.slug)}/static/home-presence.html`}
      />
    </div>
  )
}

HomePresence.displayName = "HomePresence"
HomePresence.css = `
.home-presence>h3 {
  margin: 0;
  font-size: 1rem;
}
.home-presence>.home-presence-iframe {
  width: 100%;
  min-width: 254px;
  height: 240px;
  margin: .5em 0;
  border: 0;
  border-radius: 5px;
  flex-shrink: 0;
}
`

export default HomePresence
