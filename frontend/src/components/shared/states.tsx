import { AlertCircle, Inbox, LoaderCircle, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Logo } from './logo'

export function FullScreenLoader() {
  return (
    <div className="grid min-h-screen place-items-center bg-[#f6f7f9]" role="status" aria-label="Loading your session">
      <div className="flex flex-col items-center gap-5">
        <Logo />
        <LoaderCircle className="size-5 animate-spin text-orange-500" aria-hidden="true" />
      </div>
    </div>
  )
}

export function PageSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-6" aria-label="Loading content" role="status">
      <div className="flex justify-between gap-4">
        <div className="space-y-2"><Skeleton className="h-8 w-48" /><Skeleton className="h-4 w-72 max-w-full" /></div>
        <Skeleton className="h-10 w-32" />
      </div>
      <div className="grid gap-4 sm:grid-cols-3"><Skeleton className="h-28" /><Skeleton className="h-28" /><Skeleton className="h-28" /></div>
      <div className="rounded-2xl border bg-white p-5">
        <Skeleton className="mb-6 h-6 w-40" />
        {Array.from({ length: rows }).map((_, index) => <Skeleton key={index} className="mb-4 h-14 w-full last:mb-0" />)}
      </div>
    </div>
  )
}

export function ErrorState({ title = 'We couldn’t load this page', message, onRetry }: { title?: string; message?: string; onRetry: () => void }) {
  return (
    <div className="grid min-h-[420px] place-items-center rounded-2xl border border-dashed bg-white p-8 text-center" role="alert">
      <div className="max-w-sm">
        <span className="mx-auto mb-4 grid size-12 place-items-center rounded-full bg-red-50 text-red-600"><AlertCircle className="size-6" /></span>
        <h2 className="text-lg font-bold text-slate-950">{title}</h2>
        <p className="mt-2 text-sm leading-6 text-slate-500">{message || 'The request didn’t complete. Check your connection and try again.'}</p>
        <Button className="mt-5" variant="outline" onClick={onRetry}><RefreshCw className="size-4" />Try again</Button>
      </div>
    </div>
  )
}

export function EmptyState({ title, description, action }: { title: string; description: string; action?: React.ReactNode }) {
  return (
    <div className="grid min-h-64 place-items-center rounded-b-2xl bg-white p-8 text-center">
      <div className="max-w-sm">
        <span className="mx-auto mb-4 grid size-12 place-items-center rounded-full bg-slate-100 text-slate-500"><Inbox className="size-6" /></span>
        <h3 className="font-bold text-slate-950">{title}</h3>
        <p className="mt-2 text-sm leading-6 text-slate-500">{description}</p>
        {action && <div className="mt-5">{action}</div>}
      </div>
    </div>
  )
}
