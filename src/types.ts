// Core domain entities — mirror the Postgres schema (see supabase/migrations).

export type AttendanceStatus = 'present' | 'absent' | 'late';

export interface Student {
  id: string;
  full_name: string;
  name?: string;
  belt: string;
  grade?: string;
  dob?: string;
  admission_id?: string;
  parent_phone?: string;
  parent_email?: string;
  photo_url?: string | null;
  left_at?: string | null;
  created_at?: string;
  [key: string]: unknown;
}

export interface AttendanceRecord {
  id: string;
  student_id: string;
  date: string; // ISO yyyy-mm-dd (Asia/Colombo)
  status: AttendanceStatus;
  session_id?: string | null;
  marked_by?: string | null;
  created_at?: string;
  [key: string]: unknown;
}

export type Placement = 'Gold' | 'Silver' | 'Bronze' | 'Best 8' | 'Participant';
export type AchievementLevel = 'School' | 'Zonal' | 'Provincial' | 'National' | 'International';

export interface Achievement {
  id: string;
  student_id: string;
  tournament_id?: string | null;
  event_id?: string | null;
  title: string;
  level: string;
  placement: string;
  date: string;
  notes?: string | null;
  created_at?: string;
  [key: string]: unknown;
}

export interface TournamentSeries {
  id: string;
  name: string;
  level?: string;
  [key: string]: unknown;
}

export interface Tournament {
  id: string;
  series_id?: string | null;
  name: string;
  level?: string;
  date?: string | null;
  location?: string | null;
  [key: string]: unknown;
}

export interface TournamentEvent {
  id: string;
  tournament_id: string;
  name: string;
  category: 'individual' | 'team';
  team_size?: number | null;
  dates?: string[];
  [key: string]: unknown;
}

export interface EventRegistration {
  id: string;
  event_id: string;
  student_id: string;
  [key: string]: unknown;
}

export interface Session {
  id: string;
  name: string;
  time: string; // "HH:MM"
  days: number[]; // 0=Sunday..6=Saturday
  [key: string]: unknown;
}

export type ProfileRole = 'captain' | 'vice_captain' | 'coach' | 'senior_player' | 'parent' | 'admin' | 'super_admin';

export interface Profile {
  id: string;
  name?: string;
  full_name?: string;
  email?: string | null;
  role: ProfileRole;
  avatar_url?: string | null;
  phone?: string | null;
  position?: string | null;
  disabled_at?: string | null;
  [key: string]: unknown;
}

// Many-to-many: one parent login can be linked to several children, and a
// child can have more than one parent (see migration 0005).
export interface ParentStudentLink {
  parent_id: string;
  student_id: string;
  created_at?: string;
  [key: string]: unknown;
}

export interface AttendanceOverviewMonth {
  month: string; // "2026-08"
  label: string; // "Aug"
  total: number;
  present: number;
  absent: number;
  late: number;
  rate: number; // late counts as half credit, 1 decimal
}

export interface AttendanceOverview {
  students: number; // distinct students with any attendance record
  total: number;
  present: number;
  absent: number;
  late: number;
  rate: number;
  today: { present: number; absent: number; late: number };
  months: AttendanceOverviewMonth[];
}

export interface ClubSettings {
  id: number;
  updated_at?: string;
  [key: string]: unknown;
}

export interface AppUser {
  id: string;
  email?: string;
  role?: string;
  user_metadata?: Record<string, unknown>;
}

export interface AppSession {
  user: AppUser;
  access_token?: string;
  refresh_token?: string;
  expires_at?: number;
}

export interface AttendanceBreakdown {
  total: number;
  present: number;
  late: number;
  absent: number;
  rate: number; // present + late*0.5 over total, rounded to 1 decimal, percent
}

export interface AttendanceSummary extends AttendanceBreakdown {
  presentPct: number;
  presentOnlyPct: number;
  absentPct: number;
  latePct: number;
}

export interface MedalCounts {
  Gold: number;
  Silver: number;
  Bronze: number;
}

export interface TrendDatum {
  label: string;
  rate: number;
  total: number;
  [key: string]: unknown;
}

export interface ImportResult {
  valid: Student[];
  skipped: { row: number; reason: string }[];
}

export interface NotificationsItem {
  id: string;
  type: string;
  icon: unknown;
  tint: string;
  text: string;
  date: string;
}

export interface UserPermissions {
  user_id: string;
  can_mark_attendance: boolean;
  can_manage_students: boolean;
  can_add_achievements: boolean;
  can_register_tournaments: boolean;
  can_promote_belts: boolean;
  created_at?: string;
  updated_at?: string;
  [key: string]: unknown;
}

export interface AdminUserRow {
  user_id: string;
  email: string;
  full_name: string;
  role: ProfileRole | string;
  disabled_at: string | null;
  created_at: string;
  last_sign_in_at: string | null;
}

export interface AdminActivityLog {
  id: string;
  performed_by_id: string | null;
  performed_by_name: string | null;
  action_type: string;
  target_user_id: string | null;
  target_user_name: string | null;
  performed_at: string;
  description: string | null;
  metadata?: Record<string, unknown> | null;
}

export interface LinkingCodeRow {
  id: string;
  student_id: string;
  created_by_name: string;
  created_at: string;
  expires_at: string;
  is_expired: boolean;
}

export type ParentChangeField =
  | 'guardian_name'
  | 'guardian_phone'
  | 'guardian_whatsapp'
  | 'guardian_email'
  | 'guardian_address'
  | 'name'
  | 'full_name'
  | 'dob'
  | 'grade'
  | 'birth_cert_no'
  | 'nic';

export type ChangeRequestStatus = 'pending' | 'approved' | 'rejected';

export interface ParentChangeRequest {
  id: string;
  parent_id?: string;
  parent_name?: string | null;
  student_id: string;
  student_name: string;
  field_name: ParentChangeField;
  old_value: string | null;
  new_value: string;
  status: ChangeRequestStatus;
  submitted_at: string;
  reviewed_at: string | null;
  reviewed_by_name?: string | null;
  reviewer_notes: string | null;
}
