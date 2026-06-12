// The grant pipeline board: opportunities grouped by stage, drag and drop to
// move a grant between stages. The board tracks grants (not organizations), so
// the weighted forecast and "where things stall" reporting have one clear
// source. Uses native HTML5 drag and drop, no extra dependency.

import { useState } from 'react'
import { useDb, moveGrantStage } from '../data/store'
import { useAuth } from '../auth/AuthContext'
import { orderedStages, weightedPipeline, pipelineValue } from '../lib/derive'
import { usd, formatDate } from '../lib/format'
import type { Grant, GrantStage } from '../data/types'

export default function Pipeline() {
  const db = useDb()
  const { can } = useAuth()
  const editable = can('member')
  const stages = orderedStages(db)
  const [dragId, setDragId] = useState<string | null>(null)
  const [overStage, setOverStage] = useState<GrantStage | null>(null)

  const orgName = (id: string | null) => db.organizations.find((o) => o.id === id)?.name ?? 'No funder'

  const onDrop = (stage: GrantStage) => {
    if (dragId && editable) moveGrantStage(dragId, stage)
    setDragId(null)
    setOverStage(null)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-ink">Pipeline</h1>
          <p className="text-sm text-slate-500">
            {pipelineValue(db) > 0 ? usd(pipelineValue(db)) : '$0'} in active opportunities · weighted forecast{' '}
            <span className="font-medium text-ink">{usd(weightedPipeline(db))}</span>
          </p>
        </div>
        {!editable && <span className="chip bg-amber-100 text-amber-700">read only role</span>}
      </div>

      <div className="flex gap-3 overflow-x-auto pb-4">
        {stages.map((s) => {
          const cards = db.grants.filter((g) => g.is_active && g.stage === s.stage)
          const colTotal = cards.reduce((sum, g) => sum + (g.amount_requested ?? 0), 0)
          return (
            <div
              key={s.stage}
              onDragOver={(e) => {
                if (!editable) return
                e.preventDefault()
                setOverStage(s.stage)
              }}
              onDragLeave={() => setOverStage((cur) => (cur === s.stage ? null : cur))}
              onDrop={() => onDrop(s.stage)}
              className={`flex w-64 shrink-0 flex-col rounded-xl border p-2 ${
                overStage === s.stage ? 'border-brand-400 bg-brand-50' : 'border-slate-200 bg-slate-50'
              }`}
            >
              <div className="mb-2 flex items-center justify-between px-1">
                <span className="text-sm font-semibold text-ink">{s.label}</span>
                <span className="chip bg-white text-slate-500">{cards.length}</span>
              </div>
              <p className="mb-2 px-1 text-xs text-slate-400">
                {usd(colTotal, true)} · {Math.round(s.probability * 100)}% weight
              </p>
              <div className="space-y-2">
                {cards.map((g) => (
                  <Card
                    key={g.id}
                    grant={g}
                    orgName={orgName(g.organization_id)}
                    draggable={editable}
                    onDragStart={() => setDragId(g.id)}
                    onDragEnd={() => setDragId(null)}
                  />
                ))}
                {cards.length === 0 && <div className="rounded-lg border border-dashed border-slate-200 py-4 text-center text-xs text-slate-300">empty</div>}
              </div>
            </div>
          )
        })}
      </div>
      {editable && <p className="text-xs text-slate-400">Drag a card to another column to change its stage.</p>}
    </div>
  )
}

function Card({
  grant,
  orgName,
  draggable,
  onDragStart,
  onDragEnd,
}: {
  grant: Grant
  orgName: string
  draggable: boolean
  onDragStart: () => void
  onDragEnd: () => void
}) {
  const overdue = grant.deadline && new Date(grant.deadline) < new Date() && (grant.stage === 'drafting' || grant.stage === 'submitted')
  return (
    <div
      draggable={draggable}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      className={`card cursor-grab p-3 active:cursor-grabbing ${draggable ? '' : 'cursor-default'}`}
    >
      <p className="text-sm font-medium text-ink">{grant.title}</p>
      <p className="text-xs text-slate-400">{orgName}</p>
      <div className="mt-2 flex items-center justify-between">
        <span className="text-sm font-semibold text-ink">{usd(grant.amount_requested, true)}</span>
        {grant.deadline && (
          <span className={`text-xs ${overdue ? 'text-danger' : 'text-slate-400'}`}>{formatDate(grant.deadline)}</span>
        )}
      </div>
      {grant.report_due && (grant.stage === 'awarded' || grant.stage === 'reporting') && (
        <p className="mt-1 text-xs text-teal-600">report due {formatDate(grant.report_due)}</p>
      )}
    </div>
  )
}
