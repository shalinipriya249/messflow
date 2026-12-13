import type { ReactNode } from 'react'

export default function PageHeading({ eyebrow, title, subtitle, actions }: { eyebrow: string; title: ReactNode; subtitle: string; actions?: ReactNode }) {
  return <div className="page-heading">
    <div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{subtitle}</p></div>
    {actions && <div className="page-heading-actions">{actions}</div>}
  </div>
}
