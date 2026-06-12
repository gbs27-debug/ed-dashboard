// Grant tracker. Lists every grant with both deadlines (application and the
// reporting date the blueprint flags as the one that damages funder
// relationships when missed). Filter by stage, change stage inline, expand a row
// to see its interaction timeline and add a task against it.

import { Fragment, useMemo, useState } from 'react'
import { useDb, updateGrant, addTask } from '../data/store'
import { useAuth } from '../auth/AuthContext'
import { orderedStages } from '../lib/derive'
import { usd, formatDate, daysFromToday, todayISO } from '../lib/format'
import { StageBadge, EmptyState } from '../components/ui'
import type { GrantStage } from '../data/types'

type Filter = 'all' | 'active' | 'reporting' | GrantStage

export default function Grants() {
  const db = useDb()
  const { can } = useAuth()
  const editable = can('member')
  const stages = orderedStages(db)
  const [filter, setFilter] = useState<Filter>('active')
  const [openId, setOpenId] = useState<string | null>(null)

  const rows = useMemo(() => {
    const active = ['researching', 'contacted', 'in_conversation', 'drafting', 'submitted']
    let list = db.grants.filter((g) => g.is_active)
    if (filter === 'active') list = list.filter((g) => active.includes(g.stage))
    else if (filter === 'reporting') list = list.filter((g) => g.stage === 'reporting' || (g.report_due && g.stage === 'awarded'))
    else if (filter !== 'all') list = list.filter((g) => g.stage === filter)
    return list.sort((a, b) => (a.deadline ?? a.report_due ?? '9999').localeCompare(b.deadline ?? b.report_due ?? '9999'))
  }, [db.grants, filter])

  const orgName = (id: string | null) => db.organizations.find((o) => o.id === id)?.name ?? '—'

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-ink">Grants</h1>

      <div className="flex flex-wrap gap-1">
        {(['active', 'reporting', 'all'] as Filter[]).map((f) => (
          <FilterBtn key={f} active={filter === f} onClick={() => setFilter(f)} label={f === 'active' ? 'Active' : f === 'reporting' ? 'Reporting due' : 'All'} />
        ))}
        {stages.map((s) => (
          <FilterBtn key={s.stage} active={filter === s.stage} onClick={() => setFilter(s.stage)} label={s.label} />
        ))}
      </div>

      {rows.length === 0 ? (
        <EmptyState title="No grants match this filter" hint="Use Quick add to start a grant." />
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-400">
              <tr>
                <th className="px-4 py-2">Grant</th>
                <th className="px-4 py-2">Stage</th>
                <th className="px-4 py-2 text-right">Requested</th>
                <th className="px-4 py-2">App deadline</th>
                <th className="px-4 py-2">Report due</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((g) => {
                const reportSoon = g.report_due && daysFromToday(g.report_due) >= 0 && daysFromToday(g.report_due) <= 30
                return (
                  <Fragment key={g.id}>
                    <tr className="cursor-pointer hover:bg-slate-50" onClick={() => setOpenId(openId === g.id ? null : g.id)}>
                      <td className="px-4 py-3">
                        <div className="font-medium text-ink">{g.title}</div>
                        <div className="text-xs text-slate-400">{orgName(g.organization_id)}</div>
                      </td>
                      <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                        {editable ? (
                          <select
                            className="rounded border border-slate-200 bg-white px-2 py-1 text-xs"
                            value={g.stage}
                            onChange={(e) => updateGrant(g.id, { stage: e.target.value as GrantStage })}
                          >
                            {stages.map((s) => (
                              <option key={s.stage} value={s.stage}>
                                {s.label}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <StageBadge stage={g.stage} />
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-medium">{usd(g.amount_requested, true)}</td>
                      <td className="px-4 py-3 text-slate-500">{formatDate(g.deadline)}</td>
                      <td className={`px-4 py-3 ${reportSoon ? 'font-medium text-teal-600' : 'text-slate-500'}`}>{formatDate(g.report_due)}</td>
                    </tr>
                    {openId === g.id && (
                      <tr className="bg-slate-50">
                        <td colSpan={5} className="px-4 py-3">
                          <GrantDetail grantId={g.id} editable={editable} />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function FilterBtn({ active, onClick, label }: { active: boolean; onClick: () => void; label: string }) {
  return (
    <button
      onClick={onClick}
      className={`rounded-lg px-3 py-1.5 text-xs font-medium ${active ? 'bg-brand-500 text-white' : 'bg-white text-slate-600 hover:bg-slate-100'}`}
    >
      {label}
    </button>
  )
}

function GrantDetail({ grantId, editable }: { grantId: string; editable: boolean }) {
  const db = useDb()
  const grant = db.grants.find((g) => g.id === grantId)
  const timeline = db.interactions.filter((i) => i.grant_id === grantId).sort((a, b) => (a.occurred_at < b.occurred_at ? 1 : -1))
  if (!grant) return null
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div>
        <h4 className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-400">Notes</h4>
        <p className="text-sm text-slate-600">{grant.notes || 'No notes.'}</p>
        <div className="mt-2 flex gap-3 text-xs text-slate-500">
          <span>Awarded: {usd(grant.amount_awarded)}</span>
          {grant.decision_expected && <span>Decision expected {formatDate(grant.decision_expected)}</span>}
          {grant.restricted && <span className="chip bg-amber-100 text-amber-700">restricted</span>}
        </div>
        {editable && (
          <button
            className="btn-outline mt-3 px-2.5 py-1 text-xs"
            onClick={() => addTask({ title: `Follow up: ${grant.title}`, related_grant_id: grant.id, due_date: todayISO() })}
          >
            + Add task for this grant
          </button>
        )}
      </div>
      <div>
        <h4 className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-400">Timeline</h4>
        {timeline.length === 0 ? (
          <p className="text-sm text-slate-400">No logged interactions yet.</p>
        ) : (
          <ul className="space-y-1.5">
            {timeline.map((i) => (
              <li key={i.id} className="text-sm">
                <span className="text-slate-400">{formatDate(i.occurred_at.slice(0, 10))}</span>{' '}
                <span className="capitalize text-slate-500">{i.type}</span> — <span className="text-ink">{i.subject || i.body_or_summary || '—'}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
