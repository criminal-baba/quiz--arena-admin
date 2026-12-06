export type Role = 'super_admin' | 'admin' | 'moderator';

export type Permission = 'adjust_coins' | 'delete_accounts';

export type Admin = {
  id: string;
  role: Role;
  username: string;
  display_name: string;
  must_change_password: boolean;
  permissions: Permission[];
};

export type LoginResult = {
  status: 'authenticated' | 'totp_setup_required';
  admin: Admin | null;
  csrf_token: string | null;
  setup_token: string | null;
};

export type TotpSetup = { secret: string; provisioning_uri: string };

export type Page<T> = { items: T[]; total: number };

export type Player = {
  id: string;
  display_name: string;
  phone: string | null;
  email: string | null;
  is_active: boolean;
  joined_at: string;
  last_active_at: string | null;
  games_played: number;
  wins: number;
  losses: number;
  play_seconds: number;
  coins_spent: number;
  coin_balance: number;
};

export type PlayerGame = {
  room_id: string;
  size: number;
  is_private: boolean;
  finished_at: string | null;
  rank: number;
  score: number;
  correct_count: number;
  is_winner: boolean;
};

export type CoinEntry = {
  sequence: number;
  amount: number;
  kind: string;
  round_id: string | null;
  room_size: number | null;
  note: string | null;
  created_at: string;
};

export type PlayerDetail = Player & {
  recent_games: PlayerGame[];
  coin_entries: CoinEntry[] | null;
};

export type PlayerSummary = {
  total: number;
  deactivated: number;
  joined_last_day: number;
  joined_last_7_days: number;
  active_last_day: number;
  active_last_7_days: number;
};

export type Category = {
  id: string;
  parent_id: string | null;
  name_en: string;
  name_bn: string;
  is_active: boolean;
};

export type Difficulty = 'easy' | 'medium' | 'hard';

export type QuestionKind = 'normal' | 'current' | 'important';

export type QuestionStatus = 'pending' | 'active' | 'retired' | 'rejected';

export type QuestionFields = {
  subcategory_id: string;
  difficulty: Difficulty;
  kind: QuestionKind;
  expires_on: string | null;
  admin_pick: boolean;
  text_en: string;
  text_bn: string;
  options_en: string[];
  options_bn: string[];
  correct_index: number;
};

export type Question = QuestionFields & {
  id: string;
  status: QuestionStatus;
  is_sample: boolean;
  created_by: string | null;
  proposed_changes: Partial<QuestionFields> | null;
  proposed_by: string | null;
  used_at: string | null;
  created_at: string;
};

export type Duplicate = {
  id: string;
  similarity: number;
  same_answer: boolean;
  status: string;
  question: Question;
  other: Question;
};

export type ImportReport = {
  total_rows: number;
  imported: number;
  possible_duplicates: number;
  dry_run: boolean;
  errors: { row: number; message: string }[];
};

export type StockLevel = 'ok' | 'low' | 'empty';

export type RepeatMode = 'once' | 'once_per_player';

export type CategoryStock = {
  id: string;
  name_en: string;
  unused: number;
  used_last_7_days: number;
  days_left: number | null;
  level: StockLevel;
};

export type Stock = {
  repeat_mode: RepeatMode;
  unused: number;
  games_left: number;
  games_with_full_mix_left: number;
  games_per_day: number;
  days_left: number | null;
  level: StockLevel;
  suggest_once_per_player: boolean;
  categories: (CategoryStock & {
    subcategories: (CategoryStock & { easy: number; medium: number; hard: number })[];
  })[];
};

export type GameSettings = {
  repeat_mode: RepeatMode;
  admin_pick_slots: number;
  private_games_per_day: number;
  low_stock_days: number;
  low_stock_minimum: number;
  busy_games_per_day: number;
  updated_at: string;
};

export type LiveRoom = {
  id: string;
  size: number;
  winner_places: number;
  is_private: boolean;
  status: 'open' | 'ready' | 'running';
  seats_taken: number;
  real_players: number;
  bots: number;
  question_position: number | null;
};

export type Maintenance = {
  on: boolean;
  message_en: string | null;
  message_bn: string | null;
  running_games: number;
  ready_games: number;
  waiting_players: number;
};

export type Notices = {
  maintenance: { on: boolean };
};

export type Announcement = {
  id: string;
  title_en: string;
  title_bn: string;
  body_en: string;
  body_bn: string;
  starts_at: string;
  ends_at: string;
  state: 'upcoming' | 'active' | 'ended';
};

export type CoinTotals = {
  signup_given: number;
  entry_charged: number;
  entry_refunded: number;
  staff_added: number;
  staff_removed: number;
  given: number;
  spent: number;
};

export type CoinReport = {
  since: string;
  until: string;
  totals: CoinTotals;
  days: (CoinTotals & { day: string })[];
  staff: {
    staff_id: string | null;
    name: string | null;
    role: Role | null;
    changes: number;
    added: number;
    removed: number;
  }[];
  held_by_players: number;
};

export type Staff = {
  id: string;
  username: string;
  display_name: string;
  role: Role;
  is_active: boolean;
  two_factor_set_up: boolean;
  must_change_password: boolean;
  permissions: Permission[];
  created_at: string;
};

export type Activity = {
  id: string;
  actor_user_id: string | null;
  actor_name: string | null;
  actor_role: string | null;
  action: string;
  target_type: string | null;
  details: Record<string, unknown> | null;
  created_at: string;
};
