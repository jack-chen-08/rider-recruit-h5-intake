export type FieldKey =
  | 'name'
  | 'birth_ym'
  | 'area_text'
  | 'job_type'
  | 'has_ebike'
  | 'start_text'
  | 'experience_text'

export const FIELD_LABELS: Record<FieldKey, string> = {
  name: '称呼',
  birth_ym: '出生年月',
  area_text: '意向区域',
  job_type: '岗位意向',
  has_ebike: '是否有电动车',
  start_text: '可到岗时间',
  experience_text: '配送经验',
}

export const FIELD_ORDER: FieldKey[] = [
  'name',
  'birth_ym',
  'area_text',
  'job_type',
  'has_ebike',
  'start_text',
  'experience_text',
]

export interface Progress {
  done: number
  total: number
  fields: string[]
  labels?: string[]
  remaining?: string[]
}

export interface Action {
  type: string
  field?: string
  label?: string
  card?: string
  to?: string
  booking?: Booking
}

export interface Booking {
  booking_id: string
  site_name: string
  slot: string
  status: string
  created_at: number
  note?: string
}

export interface MessageOut {
  reply: string
  quick_replies: string[]
  progress: Progress
  actions: Action[]
  echoed_client_msg_id: string
  duplicate?: boolean
}

export interface Site {
  id: string
  name: string
  distance: string
  openings: number
  slots: string[]
}
