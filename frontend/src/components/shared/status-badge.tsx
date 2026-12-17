import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { InvoiceStatus, OrderStatus, SupportTicket } from '@/types';

type Status = OrderStatus | InvoiceStatus | SupportTicket['status'];

const styles: Record<Status, string> = {
  'Out for delivery': 'border-blue-100 bg-blue-50 text-blue-700',
  'In transit': 'border-violet-100 bg-violet-50 text-violet-700',
  Delivered: 'border-emerald-100 bg-emerald-50 text-emerald-700',
  Booked: 'border-slate-200 bg-slate-50 text-slate-600',
  Delayed: 'border-amber-100 bg-amber-50 text-amber-700',
  Cancelled: 'border-rose-100 bg-rose-50 text-rose-700',
  Paid: 'border-emerald-100 bg-emerald-50 text-emerald-700',
  Due: 'border-blue-100 bg-blue-50 text-blue-700',
  Overdue: 'border-red-100 bg-red-50 text-red-700',
  Open: 'border-blue-100 bg-blue-50 text-blue-700',
  'Waiting on you': 'border-amber-100 bg-amber-50 text-amber-700',
  Resolved: 'border-emerald-100 bg-emerald-50 text-emerald-700',
};

export function StatusBadge({ status }: { status: Status }) {
  return (
    <Badge
      variant="outline"
      className={cn(
        'gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap shadow-none',
        styles[status]
      )}
    >
      <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
      {status}
    </Badge>
  );
}
