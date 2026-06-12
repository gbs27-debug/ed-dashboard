// Small shared presentational pieces. Kept dependency free and minimal.

import type { ReactNode } from 'react'
import type { GrantStage } from '../data/types'
import type { Warmth } from '../lib/derive'

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">{children}</h2>
      {action}
    </div>
  )
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center">
      <p className="text-sm font-medium text-slate-600">{title}</p>
      {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
    </div>
  )
}

const STAGE_STYLE: Record<GrantStage, string> = {
  researching: 'bg-slate-100 text-slate-600',
  contacted: 'bg-sky-100 text-sky-700',
  in_conversation: 'bg-indigo-100 text-indigo-700',
  drafting: 'bg-amber-100 text-amber-700',
  submitted: 'bg-violet-100 text-violet-700',
  awarded: 'bg-green-100 text-green-700',
  declined: 'bg-rose-100 text-rose-700',
  reporting: 'bg-teal-100 text-teal-700',
}

const STAGE_LABEL: Record<GrantStage, string> = {
  researching: 'Researching',
  contacted: 'Contacted',
  in_conversation: 'In Conversation',
  drafting: 'Drafting',
  submitted: 'Submitted',
  awarded: 'Awarded',
  declined: 'Declined',
  reporting: 'Reporting',
}

export function StageBadge({ stage }: { stage: GrantStage }) {
  return <span className={`chip ${STAGE_STYLE[stage]}`}>{STAGE_LABEL[stage]}</span>
}

export function WarmthDot({ warmth }: { warmth: Warmth }) {
  const map: Record<Warmth, { color: string; label: string }> = {
    warm: { color: 'bg-green-500', label: 'Warm' },
    cooling: { color: 'bg-amber-500', label: 'Cooling' },
    cold: { color: 'bg-slate-400', label: 'Cold' },
  }
  const m = map[warmth]
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-slate-500" title={`${m.label} relationship`}>
      <span className={`h-2 w-2 rounded-full ${m.color}`} />
      {m.label}
    </span>
  )
}

export function DeadlineChip({ daysOut }: { daysOut: number }) {
  let cls = 'bg-slate-100 text-slate-600'
  let text = `in ${daysOut} days`
  if (daysOut < 0) {
    cls = 'bg-rose-100 text-rose-700'
    text = `${Math.abs(daysOut)} days overdue`
  } else if (daysOut === 0) {
    cls = 'bg-rose-100 text-rose-700'
    text = 'due today'
  } else if (daysOut <= 3) {
    cls = 'bg-amber-100 text-amber-700'
  } else if (daysOut <= 14) {
    cls = 'bg-sky-100 text-sky-700'
  }
  return <span className={`chip ${cls}`}>{text}</span>
}

const TYPE_STYLE: Record<string, string> = {
  grant: 'bg-violet-100 text-violet-700',
  report: 'bg-teal-100 text-teal-700',
  board: 'bg-indigo-100 text-indigo-700',
  compliance: 'bg-amber-100 text-amber-700',
  task: 'bg-slate-100 text-slate-600',
}

export function TypeTag({ type }: { type: string }) {
  return <span className={`chip ${TYPE_STYLE[type] ?? 'bg-slate-100 text-slate-600'}`}>{type}</span>
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/30 p-4 pt-16" onClick={onClose}>
      <div className="card w-full max-w-lg p-5" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-base font-semibold text-ink">{title}</h3>
          <button className="btn-ghost px-2 py-1" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}
