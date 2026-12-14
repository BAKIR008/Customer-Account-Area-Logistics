import { cn } from '@/lib/utils'

export function Logo({ inverse = false, compact = false }: { inverse?: boolean; compact?: boolean }) {
  return (
    <div className="flex items-center gap-3" aria-label="CAA Logistics">
      <span className={cn('grid size-10 place-items-center rounded-xl', inverse ? 'bg-orange-500' : 'bg-slate-950')}>
        <svg viewBox="0 0 32 32" className="size-6" fill="none" aria-hidden="true">
          <path d="M7 22V10h12v12H7Z" stroke="white" strokeWidth="2.4" />
          <path d="M19 14h4l3 4v4h-7v-8Z" stroke="white" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M4 14h8M4 18h5" stroke="white" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="11" cy="23" r="2.3" fill="white" />
          <circle cx="22" cy="23" r="2.3" fill="white" />
        </svg>
      </span>
      {!compact && (
        <span className={cn('leading-none', inverse ? 'text-white' : 'text-slate-950')}>
          <span className="block text-[19px] font-extrabold tracking-[-0.04em]">CAA LOGISTICS</span>
          <span className={cn('mt-1 block text-[9px] font-semibold uppercase tracking-[0.24em]', inverse ? 'text-slate-400' : 'text-slate-500')}>Delivery, simplified</span>
        </span>
      )}
    </div>
  )
}
