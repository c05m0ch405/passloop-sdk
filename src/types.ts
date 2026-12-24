/**
 * Types derived from the PassLoop OpenAPI specification (v1.0.0).
 * Only the shapes relevant to validation / redemption / business logic and
 * external pass generation are modelled explicitly; free-form objects keep an
 * index signature so newer API fields remain accessible.
 */

export type PassType = 'loyalty' | 'coupon' | 'event' | 'gift_card' | 'generic';

export type PassBusinessType =
  | 'points_per_currency'
  | 'stamp_card'
  | 'tiered_membership'
  | 'gift_card'
  | 'visit_tracker'
  | 'coupon'
  | 'event_ticket'
  | 'custom';

export type RedemptionType =
  | 'full'
  | 'partial'
  | 'points'
  | 'check_in'
  | 'balance_deduction'
  | 'earn_points'
  | 'add_stamp'
  | 'purchase'
  | 'balance_reload';

/* ------------------------------------------------------------------ auth */

export interface Token {
  access_token: string;
  token_type?: string;
  expires_in: number;
}

/* ------------------------------------------------------------ validation */

export interface GenerateTokenRequest {
  pass_id: number;
  max_redemptions?: number | null;
  expires_in_days?: number | null;
}

export interface GenerateTokenResponse {
  token: string;
  pass_id: number;
  qr_url: string;
  qr_content: string;
  expires_at: string | null;
  max_redemptions: number | null;
}

export interface VerifyTokenResponse {
  is_valid: boolean;
  message: string;
  pass_id?: number | null;
  organization_name?: string | null;
  pass_type?: string | null;
  redemptions_count?: number | null;
  max_redemptions?: number | null;
  expires_at?: string | null;
  can_redeem?: boolean | null;
  /** Free-form pass payload — coupon config usually lives here. */
  pass_info?: Record<string, unknown> | null;
  business_type?: string | null;
  is_single_use?: boolean | null;
  [key: string]: unknown;
}

export interface RedeemPassRequest {
  token: string;
  redemption_type?: RedemptionType;
  amount?: number | null;
  redeemed_by?: string | null;
  location_id?: number | null;
  notes?: string | null;
  additional_data?: Record<string, unknown> | null;
  scanner_device_name?: string | null;
  pairing_token?: string | null;
  employee_name?: string | null;
}

export interface RedemptionResponse {
  id: number;
  pass_id: number;
  redemption_type: string;
  amount: number | null;
  redeemed_by: string | null;
  redeemed_at: string;
  notes: string | null;
  [key: string]: unknown;
}

export interface ResolveTokenResponse {
  token: string;
  pass_id: number;
}

export interface RedemptionHistoryItemResponse extends RedemptionResponse {
  pass_type: string | null;
  organization_name: string | null;
  location_name: string | null;
}

export interface PaginatedRedemptionHistoryResponse {
  items: RedemptionHistoryItemResponse[];
  total: number;
  skip: number;
  limit: number;
}

export interface RedemptionStatsResponse {
  total_redemptions: number;
  redemptions_by_type: Record<string, number>;
  redemptions_by_location: Record<string, number>;
}

/* -------------------------------------------------------------- business */

export interface PassBalanceResponse {
  success: boolean;
  message: string;
  new_points?: number | null;
  new_stamps?: number | null;
  new_balance?: number | null;
  new_tier?: string | null;
  rewards_earned?: Array<Record<string, unknown>>;
  next_reward_progress?: Record<string, unknown> | null;
}

/**
 * GET /api/pass-business/{pass_id}/balance returns a free-form object.
 * The balance is expected under `current_balance` / `balance`, points under
 * `current_points`, stamps under `current_stamps` — extra fields are kept.
 */
export interface PassBalance {
  current_balance?: number | null;
  balance?: number | null;
  current_points?: number | null;
  current_stamps?: number | null;
  [key: string]: unknown;
}

export interface UpdatePassBalanceRequest {
  pass_id: number;
  transaction_amount?: number | null;
  points_delta?: number | null;
  stamps_delta?: number | null;
  balance_delta?: number | null;
  transaction_note?: string | null;
  merchant_location_id?: number | null;
  is_reward_redemption?: boolean | null;
  reward_description?: string | null;
  scanner_device_name?: string | null;
  pairing_token?: string | null;
  employee_name?: string | null;
}

/**
 * Business configuration of a pass (loyalty rules, coupon values, gift-card
 * settings…). Modelled partially — see the PassLoop docs for all fields.
 */
export interface PassBusinessConfig {
  business_type?: PassBusinessType;
  points_per_currency_unit?: number | null;
  currency?: string;
  coupon_discount_type?: 'percentage' | 'fixed_amount' | null;
  coupon_discount_value?: number | null;
  coupon_description?: string | null;
  coupon_expires_at?: string | null;
  initial_balance?: number | null;
  current_balance?: number;
  current_points?: number;
  current_stamps?: number;
  webhook_url?: string | null;
  webhook_secret?: string | null;
  webhook_events?: string[];
  [key: string]: unknown;
}

/* ---------------------------------------------------------------- passes */

export interface PassGenerateRequest {
  template_id: number;
  platform?: 'apple' | 'google' | 'both';
  public?: boolean;
  overrides?: Record<string, unknown> | null;
  recipient_name?: string | null;
  recipient_email?: string | null;
  webhook_url?: string | null;
  webhook_secret?: string | null;
  linksModuleData?: Array<Record<string, unknown>> | null;
}

export interface PassGenerateResponse {
  pass_id: number;
  google_pass_id?: number | null;
  serial_number: string;
  pass_url?: string | null;
  redirect_id?: string | null;
  message?: string;
}

export interface TemplateResponse {
  id: number;
  name: string;
  description: string | null;
  config: Record<string, unknown>;
  is_active: boolean;
  created_at: string;
  updated_at: string | null;
}
