// Contact directory: searchable, honors the do-not-contact flag, shows a
// relationship warmth signal from recency, and a few saved views that turn
// common questions into one click. Open a contact to see its full timeline and
// log a touch or add a task.

import { useMemo, useState } from 'react'
import { useDb, logInteraction, addTask, updateContact } from '../data/store'
import { useAuth } from '../auth/AuthContext'
import { warmth, type Warmth } from '../lib/derive'
import { fullName, formatDate, relativeDate, daysFromToday, todayISO } from '../lib/format'
import { WarmthDot, EmptyState } from '../components/ui'
import type { Contact } from '../data/types'

type View = 'all' | 'donors' | 'funders' | 'board' | 'stale' | 'dnc'

const VIEWS: { id: View; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'donors', label: 'Donors' },
  { id: 'funders', label: 'Funder contacts' },
  { id: 'board', label: 'Board' },
  { id: 'stale', label: 'Not contacted in 30 days' },
  { id: 'dnc', label: 'Do not contact' },
]

export default function Contacts() {
  const db = useDb()
  const { can } = useAuth()
  const editable = can('member')
  const [q, setQ] = useState('')
  const [view, setView] = useState<View>('all')
  const [openId, setOpenId] = useState<string | null>(null)

  const filtered = useMemo(() => {
    let list = db.contacts.filter((c) => c.is_active)
    const term = q.trim().toLowerCase()
    if (term) list = list.filter((c) => fullName(c).toLowerCase().includes(term) || (c.email ?? '').toLowerCase().includes(term))
    switch (view) {
      case 'donors':
        list = list.filter((c) => c.contact_type === 'donor')
        break
      case 'funders':
        list = list.filter((c) => c.contact_type === 'program officer')
        break
      case 'board':
        list = list.filter((c) => c.contact_type === 'board member')
        break
      case 'dnc':
        list = list.filter((c) => c.do_not_contact)
        break
      case 'stale':
        list = list.filter((c) => !c.do_not_contact && (!c.last_contacted_at || -daysFromToday(c.last_contacted_at.slice(0, 10)) > 30))
        break
    }
    return list.sort((a, b) => fullName(a).localeCompare(fullName(b)))
  }, [db.contacts, q, view])

  const orgName = (id: string | null) => db.organizations.find((o) => o.id === id)?.name

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-ink">Contacts</h1>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <input className="input sm:max-w-xs" placeholder="Search name or email" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="flex flex-wrap gap-1">
          {VIEWS.map((v) => (
            <button
              key={v.id}
              onClick={() => setView(v.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium ${view === v.id ? 'bg-brand-500 text-white' : 'bg-white text-slate-600 hover:bg-slate-100'}`}
            >
              {v.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState title="No contacts match" hint="Try a different view or add one with Quick add." />
      ) : (
        <div className="card divide-y divide-slate-100">
          {filtered.map((c) => (
            <div key={c.id}>
              <button onClick={() => setOpenId(openId === c.id ? null : c.id)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-slate-50">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-ink">{fullName(c)}</span>
                    {c.do_not_contact && <span className="chip bg-rose-100 text-rose-700">do not contact</span>}
                  </div>
                  <div className="text-xs text-slate-400">
                    {c.title ? `${c.title} · ` : ''}
                    {orgName(c.organization_id) ?? c.contact_type}
                  </div>
                </div>
                <div className="hidden text-right text-xs text-slate-400 sm:block">
                  last touch {c.last_contacted_at ? relativeDate(c.last_contacted_at.slice(0, 10)) : 'never'}
                </div>
                {!c.do_not_contact && <WarmthDot warmth={warmth(c, db.cadence_settings) as Warmth} />}
              </button>
              {openId === c.id && <ContactDetail contact={c} editable={editable} />}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function ContactDetail({ contact, editable }: { contact: Contact; editable: boolean }) {
  const db = useDb()
  const timeline = db.interactions
    .filter((i) => i.contact_id === contact.id)
    .sort((a, b) => (a.occurred_at < b.occurred_at ? 1 : -1))
  const gifts = db.gifts.filter((g) => g.contact_id === contact.id).sort((a, b) => (a.received_at < b.received_at ? 1 : -1))

  return (
    <div className="grid gap-4 bg-slate-50 px-4 py-4 md:grid-cols-2">
      <div>
        <h4 className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-400">Details</h4>
        <dl className="space-y-1 text-sm">
          <Row k="Email" v={contact.email ?? '—'} />
          <Row k="Phone" v={contact.phone ?? '—'} />
          <Row k="Type" v={contact.contact_type} />
          <Row k="Last contacted" v={contact.last_contacted_at ? formatDate(contact.last_contacted_at.slice(0, 10)) : 'never'} />
        </dl>
        {gifts.length > 0 && (
          <div className="mt-3">
            <h4 className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-400">Giving</h4>
            <ul className="text-sm text-slate-600">
              {gifts.map((g) => (
                <li key={g.id}>
                  ${g.amount.toLocaleString()} · {formatDate(g.received_at)} {g.campaign ? `· ${g.campaign}` : ''}
                </li>
              ))}
            </ul>
          </div>
        )}
        {editable && (
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              className="btn-outline px-2.5 py-1 text-xs"
              disabled={contact.do_not_contact}
              onClick={() => logInteraction({ type: 'email', contact_id: contact.id, direction: 'outbound', subject: 'Logged from directory' })}
            >
              Log email
            </button>
            <button className="btn-outline px-2.5 py-1 text-xs" onClick={() => addTask({ title: `Follow up with ${fullName(contact)}`, related_contact_id: contact.id, due_date: todayISO() })}>
              Add task
            </button>
            <button className="btn-ghost px-2.5 py-1 text-xs text-slate-400" onClick={() => updateContact(contact.id, { do_not_contact: !contact.do_not_contact })}>
              {contact.do_not_contact ? 'Clear do not contact' : 'Mark do not contact'}
            </button>
          </div>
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

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-slate-400">{k}</dt>
      <dd className="text-ink">{v}</dd>
    </div>
  )
}
