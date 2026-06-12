// Core data model for the ED dashboard. Mirrors the Supabase schema in
// supabase/migrations/0001_init.sql. Keep the two in sync.
//
// Design rule from the blueprint: never store a number that can be calculated.
// Anything derived (runway, win rate, pipeline value, warmth) is computed in
// src/lib/derive.ts, never persisted.

export type ID = string
export type ISODate = string // 'YYYY-MM-DD'
export type ISODateTime = string // full timestamp

export type OrgType = 'foundation' | 'corporate' | 'government' | 'individual' | 'partner'
export type ContactType = 'program officer' | 'donor' | 'board member' | 'partner' | 'other'

// A grant opportunity moves through these stages. This is THE pipeline shown on
// the board. Funder relationships do not have a separate stage (see runbook,
// "Why the board tracks grants, not organizations").
export type GrantStage =
  | 'researching'
  | 'contacted'
  | 'in_conversation'
  | 'drafting'
  | 'submitted'
  | 'awarded'
  | 'declined'
  | 'reporting'

export type InteractionType = 'email' | 'call' | 'meeting' | 'note'
export type Direction = 'outbound' | 'inbound'
export type EmailStatus = 'logged' | 'queued' | 'sent' | 'opened' | 'clicked' | 'bounced'
export type TaskStatus = 'open' | 'done'
export type MeetingStatus = 'scheduled' | 'held'
export type ComplianceCategory = 'filing' | 'registration' | 'insurance' | 'contract'
export type Recurrence = 'annual' | 'biennial' | 'none'
export type UserRole = 'admin' | 'member' | 'viewer'

export interface Organization {
  id: ID
  name: string
  website: string | null
  type: OrgType
  focus_areas: string[]
  typical_grant_size_min: number | null
  typical_grant_size_max: number | null
  owner_id: ID | null
  notes: string | null
  is_active: boolean
  created_at: ISODateTime
  updated_at: ISODateTime
}

export interface Contact {
  id: ID
  first_name: string
  last_name: string
  email: string | null
  phone: string | null
  title: string | null
  organization_id: ID | null
  contact_type: ContactType
  do_not_contact: boolean
  last_contacted_at: ISODateTime | null
  tags: string[]
  is_active: boolean
  created_at: ISODateTime
  updated_at: ISODateTime
}

export interface Grant {
  id: ID
  organization_id: ID | null
  title: string
  amount_requested: number | null
  amount_awarded: number | null
  stage: GrantStage
  deadline: ISODate | null
  report_due: ISODate | null
  decision_expected: ISODate | null
  restricted: boolean
  owner_id: ID | null
  notes: string | null
  is_active: boolean
  created_at: ISODateTime
  updated_at: ISODateTime
}

// Money actually received. Added to the blueprint so raised-year-to-date and the
// lapsing-donor rule can derive from real facts instead of a typed-in number.
export interface Gift {
  id: ID
  contact_id: ID | null
  organization_id: ID | null
  amount: number
  received_at: ISODate
  campaign: string | null
  restricted: boolean
  acknowledgment_sent: boolean
  created_at: ISODateTime
  updated_at: ISODateTime
}

export interface Interaction {
  id: ID
  contact_id: ID | null
  organization_id: ID | null
  grant_id: ID | null
  type: InteractionType
  direction: Direction
  subject: string | null
  body_or_summary: string | null
  occurred_at: ISODateTime
  user_id: ID | null
  email_status: EmailStatus | null
  created_at: ISODateTime
  updated_at: ISODateTime
}

export interface Task {
  id: ID
  title: string
  description: string | null
  due_date: ISODate | null
  status: TaskStatus
  assigned_to: ID | null
  related_grant_id: ID | null
  related_contact_id: ID | null
  related_meeting_id: ID | null
  reminder_offset_days: number | null
  snoozed_until: ISODate | null
  created_at: ISODateTime
  updated_at: ISODateTime
}

export interface BoardMeeting {
  id: ID
  title: string
  meeting_date: ISODate
  agenda: string | null
  packet_url: string | null
  minutes_url: string | null
  status: MeetingStatus
  created_at: ISODateTime
  updated_at: ISODateTime
}

export interface ActionItem {
  id: ID
  board_meeting_id: ID
  description: string
  owner_id: ID | null
  due_date: ISODate | null
  status: TaskStatus
  created_at: ISODateTime
  updated_at: ISODateTime
}

export interface Goal {
  id: ID
  title: string
  description: string | null
  target_metric: string | null
  current_value: number | null
  target_value: number | null
  period: string | null
  status: string
  created_at: ISODateTime
  updated_at: ISODateTime
}

// Surface-only numbers entered periodically (finance, program, staff). These ARE
// stored because their source of truth lives in another system.
export interface Kpi {
  id: ID
  name: string
  value: number | null
  target: number | null
  unit: string | null
  period: string | null
  source_link: string | null
  last_updated_by: ID | null
  last_updated_at: ISODateTime
  created_at: ISODateTime
  updated_at: ISODateTime
}

export interface ComplianceItem {
  id: ID
  name: string
  category: ComplianceCategory
  due_date: ISODate
  recurrence: Recurrence
  reminder_offset_days: number | null
  responsible_user_id: ID | null
  status: TaskStatus
  created_at: ISODateTime
  updated_at: ISODateTime
}

export interface CadenceSetting {
  contact_type: ContactType
  followup_days: number
}

export interface StageConfig {
  stage: GrantStage
  label: string
  order: number
  probability: number // 0..1, used for the weighted pipeline forecast
}

export interface User {
  id: ID
  name: string
  email: string
  role: UserRole
}

export interface Database {
  organizations: Organization[]
  contacts: Contact[]
  grants: Grant[]
  gifts: Gift[]
  interactions: Interaction[]
  tasks: Task[]
  board_meetings: BoardMeeting[]
  action_items: ActionItem[]
  goals: Goal[]
  kpis: Kpi[]
  compliance_items: ComplianceItem[]
  cadence_settings: CadenceSetting[]
  stage_config: StageConfig[]
  users: User[]
}
