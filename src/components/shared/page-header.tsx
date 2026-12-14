import type { ReactNode } from 'react'

export function PageHeader({ eyebrow, title, description, children }: { eyebrow?: string; title: string; description: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        {eyebrow && <p className="mb-1 text-[11px] font-bold uppercase tracking-[0.16em] text-orange-600">{eyebrow}</p>}
        <h1 className="text-2xl font-extrabold tracking-[-0.035em] text-slate-950 sm:text-[30px]">{title}</h1>
        <p className="mt-1.5 text-sm leading-6 text-slate-500">{description}</p>
      </div>
      {children && <div className="flex shrink-0 items-center gap-2">{children}</div>}
    </div>
  )
}
