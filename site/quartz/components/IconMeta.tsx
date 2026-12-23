import { VNode } from "preact"
import { QuartzComponent, QuartzComponentProps } from "./types"

const iconPaths = {
  calendar:
    "M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z",
  clock: "M12 6v6l4 2M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0z",
  pencil: "M17 3a2.83 2.83 0 0 1 4 4L8 20l-5 1 1-5zM15 5l4 4",
}

export const MetaIcon = ({ name, label }: { name: keyof typeof iconPaths; label?: string }) => (
  <svg
    class="meta-icon"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    role={label ? "img" : undefined}
    aria-label={label}
    aria-hidden={label ? undefined : "true"}
  >
    {label && <title>{label}</title>}
    <path d={iconPaths[name]} />
  </svg>
)

const iconMetaCss = `
.meta-item {
  display: inline-flex;
  align-items: center;
  gap: 0.3em;
  margin-right: 0.75em;
}
.meta-icon {
  width: 1em;
  height: 1em;
}
`

// content-meta 플러그인의 출력에서 날짜와 읽는 시간 앞에 아이콘을 표시하고, 작성일 뒤에 수정일을 추가한다.
export default function IconMeta(
  contentMeta: QuartzComponent,
  modifiedDate: QuartzComponent,
): QuartzComponent {
  const Component: QuartzComponent = (props: QuartzComponentProps) => {
    const meta = contentMeta(props) as VNode<{ children: VNode<{ children: string }>[] }> | null
    if (!meta) return null

    const items: ReturnType<QuartzComponent>[] = meta.props.children.map((child) => {
      const isReadingTime = child.type === "span"
      const text = child.props.children
      return (
        <span class="meta-item">
          <MetaIcon name={isReadingTime ? "clock" : "calendar"} />
          {!isReadingTime ? (
            child
          ) : props.cfg.locale === "ko-KR" ? (
            <span>{parseInt(text)}분</span>
          ) : (
            child
          )}
        </span>
      )
    })

    items.splice(1, 0, modifiedDate(props))

    return { ...meta, props: { ...meta.props, "show-comma": false, children: items } }
  }

  Object.assign(Component, contentMeta)
  Component.css = [contentMeta.css ?? [], iconMetaCss].flat()
  return Component
}
