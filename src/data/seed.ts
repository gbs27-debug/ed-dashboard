// Seed data for a fictional nonprofit so the dashboard is fully alive on first
// load, with no account or real donor data required. Dates are anchored so the
// derived followups, deadlines, and warmth signals all have something to show.
//
// Anchor "today" used when generating these fixtures: 2026-06-11.
// Replace this whole file (or import via CSV) when you go live.

import type { Database } from './types'

// Fictional org: Riverbend Youth Arts, a small arts education nonprofit.
export const ORG_NAME = 'Riverbend Youth Arts'

const U_ED = 'u_ed'
const U_DEV = 'u_dev'
const U_VIEW = 'u_view'

// Helper to keep timestamps readable. All times midday UTC for stability.
const dt = (d: string) => `${d}T12:00:00.000Z`

export function buildSeed(): Database {
  return {
    users: [
      { id: U_ED, name: 'Maya Okonkwo', email: 'maya@riverbendarts.org', role: 'admin' },
      { id: U_DEV, name: 'Daniel Reyes', email: 'daniel@riverbendarts.org', role: 'member' },
      { id: U_VIEW, name: 'Board Chair (read only)', email: 'chair@riverbendarts.org', role: 'viewer' },
    ],

    stage_config: [
      { stage: 'researching', label: 'Researching', order: 1, probability: 0.05 },
      { stage: 'contacted', label: 'Contacted', order: 2, probability: 0.1 },
      { stage: 'in_conversation', label: 'In Conversation', order: 3, probability: 0.25 },
      { stage: 'drafting', label: 'Application Drafting', order: 4, probability: 0.4 },
      { stage: 'submitted', label: 'Submitted', order: 5, probability: 0.6 },
      { stage: 'awarded', label: 'Awarded', order: 6, probability: 1 },
      { stage: 'declined', label: 'Declined', order: 7, probability: 0 },
      { stage: 'reporting', label: 'Reporting', order: 8, probability: 1 },
    ],

    cadence_settings: [
      { contact_type: 'program officer', followup_days: 14 },
      { contact_type: 'donor', followup_days: 30 },
      { contact_type: 'board member', followup_days: 90 },
      { contact_type: 'partner', followup_days: 45 },
      { contact_type: 'other', followup_days: 60 },
    ],

    organizations: [
      { id: 'o_hewitt', name: 'Hewitt Family Foundation', website: 'https://hewittfdn.org', type: 'foundation', focus_areas: ['arts', 'youth'], typical_grant_size_min: 25000, typical_grant_size_max: 75000, owner_id: U_ED, notes: 'Multi-year history. Program officer is responsive.', is_active: true, created_at: dt('2025-09-02'), updated_at: dt('2026-05-20') },
      { id: 'o_meridian', name: 'Meridian Community Trust', website: 'https://meridiantrust.org', type: 'foundation', focus_areas: ['education'], typical_grant_size_min: 10000, typical_grant_size_max: 30000, owner_id: U_DEV, notes: 'New relationship from spring conference.', is_active: true, created_at: dt('2026-04-15'), updated_at: dt('2026-05-30') },
      { id: 'o_brightline', name: 'Brightline Corp Giving', website: 'https://brightline.com/giving', type: 'corporate', focus_areas: ['arts', 'community'], typical_grant_size_min: 5000, typical_grant_size_max: 20000, owner_id: U_DEV, notes: 'Corporate match program available.', is_active: true, created_at: dt('2026-01-10'), updated_at: dt('2026-03-12') },
      { id: 'o_statearts', name: 'State Arts Council', website: 'https://state.gov/arts', type: 'government', focus_areas: ['arts'], typical_grant_size_min: 15000, typical_grant_size_max: 50000, owner_id: U_ED, notes: 'Annual operating support cycle.', is_active: true, created_at: dt('2025-07-01'), updated_at: dt('2026-06-01') },
      { id: 'o_localprint', name: 'Local Print Co (partner)', website: null, type: 'partner', focus_areas: ['in-kind'], typical_grant_size_min: null, typical_grant_size_max: null, owner_id: U_DEV, notes: 'Donates printing for events.', is_active: true, created_at: dt('2025-11-20'), updated_at: dt('2026-02-02') },
    ],

    contacts: [
      { id: 'c_helen', first_name: 'Helen', last_name: 'Park', email: 'hpark@hewittfdn.org', phone: '555-0142', title: 'Senior Program Officer', organization_id: 'o_hewitt', contact_type: 'program officer', do_not_contact: false, last_contacted_at: dt('2026-05-20'), tags: ['arts'], is_active: true, created_at: dt('2025-09-02'), updated_at: dt('2026-05-20') },
      { id: 'c_omar', first_name: 'Omar', last_name: 'Said', email: 'osaid@meridiantrust.org', phone: null, title: 'Grants Manager', organization_id: 'o_meridian', contact_type: 'program officer', do_not_contact: false, last_contacted_at: dt('2026-05-12'), tags: [], is_active: true, created_at: dt('2026-04-15'), updated_at: dt('2026-05-12') },
      { id: 'c_janet', first_name: 'Janet', last_name: 'Cole', email: 'janet.cole@example.com', phone: '555-0199', title: null, organization_id: null, contact_type: 'donor', do_not_contact: false, last_contacted_at: dt('2025-12-15'), tags: ['major-donor'], is_active: true, created_at: dt('2024-06-01'), updated_at: dt('2025-12-15') },
      { id: 'c_raj', first_name: 'Raj', last_name: 'Patel', email: 'raj.patel@example.com', phone: null, title: null, organization_id: null, contact_type: 'donor', do_not_contact: false, last_contacted_at: dt('2026-02-01'), tags: ['recurring'], is_active: true, created_at: dt('2024-03-10'), updated_at: dt('2026-02-01') },
      { id: 'c_lydia', first_name: 'Lydia', last_name: 'Brooks', email: 'lydia@example.com', phone: '555-0123', title: 'Board Chair', organization_id: null, contact_type: 'board member', do_not_contact: false, last_contacted_at: dt('2026-06-02'), tags: ['board'], is_active: true, created_at: dt('2024-01-15'), updated_at: dt('2026-06-02') },
      { id: 'c_george', first_name: 'George', last_name: 'Whitman', email: 'george.w@example.com', phone: null, title: 'Treasurer', organization_id: null, contact_type: 'board member', do_not_contact: false, last_contacted_at: dt('2026-03-01'), tags: ['board'], is_active: true, created_at: dt('2024-01-15'), updated_at: dt('2026-03-01') },
      { id: 'c_nina', first_name: 'Nina', last_name: 'Alvarez', email: 'nina@brightline.com', phone: null, title: 'CSR Lead', organization_id: 'o_brightline', contact_type: 'partner', do_not_contact: false, last_contacted_at: dt('2026-03-12'), tags: [], is_active: true, created_at: dt('2026-01-10'), updated_at: dt('2026-03-12') },
      { id: 'c_tom', first_name: 'Tom', last_name: 'Becker', email: 'tom.becker@example.com', phone: null, title: null, organization_id: null, contact_type: 'donor', do_not_contact: true, last_contacted_at: dt('2025-11-01'), tags: [], is_active: true, created_at: dt('2024-09-01'), updated_at: dt('2025-11-01') },
    ],

    grants: [
      { id: 'g_hewitt26', organization_id: 'o_hewitt', title: 'Hewitt Youth Arts 2026', amount_requested: 60000, amount_awarded: null, stage: 'submitted', deadline: '2026-04-30', report_due: null, decision_expected: '2026-05-25', restricted: false, owner_id: U_ED, notes: 'Submitted on time. Decision now overdue.', is_active: true, created_at: dt('2026-02-10'), updated_at: dt('2026-04-30') },
      { id: 'g_meridian26', organization_id: 'o_meridian', title: 'Meridian Education Access', amount_requested: 25000, amount_awarded: null, stage: 'drafting', deadline: '2026-06-20', report_due: null, decision_expected: null, restricted: true, owner_id: U_DEV, notes: 'Draft in progress, due in 9 days.', is_active: true, created_at: dt('2026-05-01'), updated_at: dt('2026-06-05') },
      { id: 'g_state26', organization_id: 'o_statearts', title: 'State Operating Support FY26', amount_requested: 40000, amount_awarded: 40000, stage: 'reporting', deadline: '2025-09-15', report_due: '2026-06-30', decision_expected: null, restricted: false, owner_id: U_ED, notes: 'Awarded. Final report due end of month.', is_active: true, created_at: dt('2025-08-01'), updated_at: dt('2026-01-15') },
      { id: 'g_brightline26', organization_id: 'o_brightline', title: 'Brightline Community Grant', amount_requested: 15000, amount_awarded: null, stage: 'in_conversation', deadline: '2026-08-01', report_due: null, decision_expected: null, restricted: false, owner_id: U_DEV, notes: 'CSR lead interested, exploring fit.', is_active: true, created_at: dt('2026-03-12'), updated_at: dt('2026-05-15') },
      { id: 'g_anon26', organization_id: null, title: 'New Family Foundation (prospect)', amount_requested: 20000, amount_awarded: null, stage: 'researching', deadline: null, report_due: null, decision_expected: null, restricted: false, owner_id: U_ED, notes: 'Found via Foundation Directory.', is_active: true, created_at: dt('2026-06-01'), updated_at: dt('2026-06-01') },
      { id: 'g_hewitt25', organization_id: 'o_hewitt', title: 'Hewitt Youth Arts 2025', amount_requested: 50000, amount_awarded: 50000, stage: 'awarded', deadline: '2025-04-30', report_due: '2025-12-31', decision_expected: null, restricted: false, owner_id: U_ED, notes: 'Prior cycle, closed.', is_active: true, created_at: dt('2025-02-10'), updated_at: dt('2025-12-31') },
      { id: 'g_meridian25', organization_id: 'o_meridian', title: 'Meridian 2025 (declined)', amount_requested: 20000, amount_awarded: null, stage: 'declined', deadline: '2025-06-20', report_due: null, decision_expected: null, restricted: false, owner_id: U_DEV, notes: 'Declined, encouraged to reapply.', is_active: true, created_at: dt('2025-05-01'), updated_at: dt('2025-07-30') },
    ],

    gifts: [
      // Janet gave last year but not this year => lapsing.
      { id: 'gift_1', contact_id: 'c_janet', organization_id: null, amount: 5000, received_at: '2025-12-15', campaign: 'Year-end 2025', restricted: false, acknowledgment_sent: true, created_at: dt('2025-12-15'), updated_at: dt('2025-12-15') },
      { id: 'gift_2', contact_id: 'c_raj', organization_id: null, amount: 1200, received_at: '2026-02-01', campaign: 'Recurring', restricted: false, acknowledgment_sent: true, created_at: dt('2026-02-01'), updated_at: dt('2026-02-01') },
      { id: 'gift_3', contact_id: 'c_raj', organization_id: null, amount: 1200, received_at: '2026-05-01', campaign: 'Recurring', restricted: false, acknowledgment_sent: false, created_at: dt('2026-05-01'), updated_at: dt('2026-05-01') },
      { id: 'gift_4', contact_id: null, organization_id: 'o_statearts', amount: 40000, received_at: '2026-01-15', campaign: 'State Operating Support FY26', restricted: false, acknowledgment_sent: true, created_at: dt('2026-01-15'), updated_at: dt('2026-01-15') },
      { id: 'gift_5', contact_id: 'c_tom', organization_id: null, amount: 250, received_at: '2026-03-20', campaign: 'Spring appeal', restricted: false, acknowledgment_sent: true, created_at: dt('2026-03-20'), updated_at: dt('2026-03-20') },
    ],

    interactions: [
      { id: 'i_1', contact_id: 'c_helen', organization_id: 'o_hewitt', grant_id: 'g_hewitt26', type: 'email', direction: 'outbound', subject: 'Submitted 2026 application', body_or_summary: 'Sent the completed application package.', occurred_at: dt('2026-04-30'), user_id: U_ED, email_status: 'opened', created_at: dt('2026-04-30'), updated_at: dt('2026-04-30') },
      { id: 'i_2', contact_id: 'c_helen', organization_id: 'o_hewitt', grant_id: 'g_hewitt26', type: 'email', direction: 'outbound', subject: 'Checking in on timeline', body_or_summary: 'Polite nudge on decision timing.', occurred_at: dt('2026-05-20'), user_id: U_ED, email_status: 'sent', created_at: dt('2026-05-20'), updated_at: dt('2026-05-20') },
      { id: 'i_3', contact_id: 'c_omar', organization_id: 'o_meridian', grant_id: 'g_meridian26', type: 'meeting', direction: 'outbound', subject: 'Intro call', body_or_summary: 'Discussed priorities and fit.', occurred_at: dt('2026-05-12'), user_id: U_DEV, email_status: null, created_at: dt('2026-05-12'), updated_at: dt('2026-05-12') },
      { id: 'i_4', contact_id: 'c_lydia', organization_id: null, grant_id: null, type: 'call', direction: 'outbound', subject: 'Board prep', body_or_summary: 'Reviewed agenda for June meeting.', occurred_at: dt('2026-06-02'), user_id: U_ED, email_status: null, created_at: dt('2026-06-02'), updated_at: dt('2026-06-02') },
      { id: 'i_5', contact_id: 'c_janet', organization_id: null, grant_id: null, type: 'email', direction: 'outbound', subject: 'Year-end thank you', body_or_summary: 'Acknowledged 2025 gift.', occurred_at: dt('2025-12-15'), user_id: U_ED, email_status: 'opened', created_at: dt('2025-12-15'), updated_at: dt('2025-12-15') },
    ],

    tasks: [
      { id: 't_1', title: 'Finish Meridian draft', description: 'Complete narrative and budget.', due_date: '2026-06-11', status: 'open', assigned_to: U_DEV, related_grant_id: 'g_meridian26', related_contact_id: null, related_meeting_id: null, reminder_offset_days: 3, snoozed_until: null, created_at: dt('2026-06-05'), updated_at: dt('2026-06-05') },
      { id: 't_2', title: 'Submit State FY26 final report', description: 'Outcomes + financials.', due_date: '2026-06-30', status: 'open', assigned_to: U_ED, related_grant_id: 'g_state26', related_contact_id: null, related_meeting_id: null, reminder_offset_days: 14, snoozed_until: null, created_at: dt('2026-05-20'), updated_at: dt('2026-05-20') },
      { id: 't_3', title: 'Send June board packet', description: null, due_date: '2026-06-09', status: 'open', assigned_to: U_ED, related_grant_id: null, related_contact_id: 'c_lydia', related_meeting_id: 'm_june', reminder_offset_days: 3, snoozed_until: null, created_at: dt('2026-06-01'), updated_at: dt('2026-06-01') },
      { id: 't_4', title: 'Thank Raj for May gift', description: 'Acknowledgment not yet sent.', due_date: '2026-06-12', status: 'open', assigned_to: U_DEV, related_grant_id: null, related_contact_id: 'c_raj', related_meeting_id: null, reminder_offset_days: null, snoozed_until: null, created_at: dt('2026-06-08'), updated_at: dt('2026-06-08') },
      { id: 't_5', title: 'Renew nonprofit insurance', description: 'Compare two quotes.', due_date: '2026-07-15', status: 'open', assigned_to: U_ED, related_grant_id: null, related_contact_id: null, related_meeting_id: null, reminder_offset_days: 14, snoozed_until: null, created_at: dt('2026-05-01'), updated_at: dt('2026-05-01') },
    ],

    board_meetings: [
      { id: 'm_june', title: 'June Board Meeting', meeting_date: '2026-06-18', agenda: '1. Finance review\n2. Summer program\n3. Fundraising update', packet_url: null, minutes_url: null, status: 'scheduled', created_at: dt('2026-05-15'), updated_at: dt('2026-06-01') },
      { id: 'm_march', title: 'March Board Meeting', meeting_date: '2026-03-19', agenda: 'Q1 review', packet_url: null, minutes_url: 'https://drive.example.com/mar-minutes', status: 'held', created_at: dt('2026-02-20'), updated_at: dt('2026-03-19') },
    ],

    action_items: [
      { id: 'a_1', board_meeting_id: 'm_march', description: 'ED to circulate revised budget', owner_id: U_ED, due_date: '2026-04-15', status: 'done', created_at: dt('2026-03-19'), updated_at: dt('2026-04-10') },
      { id: 'a_2', board_meeting_id: 'm_march', description: 'Treasurer to confirm audit firm', owner_id: U_DEV, due_date: '2026-06-15', status: 'open', created_at: dt('2026-03-19'), updated_at: dt('2026-03-19') },
    ],

    goals: [
      { id: 'goal_1', title: 'Raise $250K in FY26', description: 'Annual revenue goal.', target_metric: 'dollars', current_value: null, target_value: 250000, period: 'FY2026', status: 'on_track', created_at: dt('2025-07-01'), updated_at: dt('2026-06-01') },
      { id: 'goal_2', title: 'Serve 400 youth', description: 'Program reach.', target_metric: 'youth', current_value: 280, target_value: 400, period: 'FY2026', status: 'on_track', created_at: dt('2025-07-01'), updated_at: dt('2026-06-01') },
      { id: 'goal_3', title: 'Recruit 2 board members', description: 'Governance.', target_metric: 'members', current_value: 1, target_value: 2, period: 'FY2026', status: 'at_risk', created_at: dt('2025-07-01'), updated_at: dt('2026-06-01') },
    ],

    kpis: [
      { id: 'k_cash', name: 'Cash on hand', value: 185000, target: null, unit: 'usd', period: 'current', source_link: 'https://quickbooks.example.com', last_updated_by: U_ED, last_updated_at: dt('2026-06-01'), created_at: dt('2026-06-01'), updated_at: dt('2026-06-01') },
      { id: 'k_burn', name: 'Avg monthly expenses', value: 32000, target: null, unit: 'usd', period: 'current', source_link: 'https://quickbooks.example.com', last_updated_by: U_ED, last_updated_at: dt('2026-06-01'), created_at: dt('2026-06-01'), updated_at: dt('2026-06-01') },
      { id: 'k_annual_goal', name: 'Annual revenue goal', value: 250000, target: null, unit: 'usd', period: 'FY2026', source_link: null, last_updated_by: U_ED, last_updated_at: dt('2025-07-01'), created_at: dt('2025-07-01'), updated_at: dt('2025-07-01') },
      { id: 'k_youth', name: 'Youth served (program)', value: 280, target: 400, unit: 'count', period: 'FY2026', source_link: 'https://program-tracker.example.com', last_updated_by: U_DEV, last_updated_at: dt('2026-05-31'), created_at: dt('2026-05-31'), updated_at: dt('2026-05-31') },
    ],

    compliance_items: [
      { id: 'comp_990', name: 'Form 990 filing', category: 'filing', due_date: '2026-11-15', recurrence: 'annual', reminder_offset_days: 30, responsible_user_id: U_ED, status: 'open' },
      { id: 'comp_charreg', name: 'State charitable registration renewal', category: 'registration', due_date: '2026-06-30', recurrence: 'annual', reminder_offset_days: 30, responsible_user_id: U_ED, status: 'open' },
      { id: 'comp_ins', name: 'General liability insurance renewal', category: 'insurance', due_date: '2026-07-15', recurrence: 'annual', reminder_offset_days: 14, responsible_user_id: U_ED, status: 'open' },
    ].map((c) => ({ ...c, created_at: dt('2025-07-01'), updated_at: dt('2026-06-01') })) as Database['compliance_items'],
  }
}
