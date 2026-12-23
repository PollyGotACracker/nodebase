import { QuartzComponent } from "./types"
import { formatDate } from "./Date"
import { MetaIcon } from "./IconMeta"
import { defaultTranslation, i18n } from "../i18n"

const ModifiedDate: QuartzComponent = ({ cfg, fileData }) => {
  const { created, modified } = fileData.dates ?? {}
  if (!created || !modified) return null

  const modifiedText = formatDate(modified, cfg.locale)
  if (modifiedText === formatDate(created, cfg.locale)) return null

  const label =
    i18n(cfg.locale).components.contentMeta.lastModified ??
    i18n(defaultTranslation).components.contentMeta.lastModified

  return (
    <p class="content-meta modified-date">
      <span class="meta-item">
        <MetaIcon name="pencil" label={label} />
        <time datetime={modified.toISOString()}>{modifiedText}</time>
      </span>
    </p>
  )
}

ModifiedDate.displayName = "ModifiedDate"
ModifiedDate.css = `
.content-meta.modified-date {
  margin-top: -0.75rem;
}
`

export default ModifiedDate
