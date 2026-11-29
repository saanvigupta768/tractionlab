export type UserRole = 'builder' | 'buyer';

export interface User {
  id: string;
  role: UserRole;
  name: string;
  email: string;
}

export type AppStatus = 'draft' | 'testing' | 'scored' | 'listed';

export interface AppProduct {
  id: string;
  owner_id: string;
  name: string;
  url: string;
  summary: string;
  pitch?: string;             // AI-generated product pitch
  target_user: string;
  features: string[];
  price: number;
  reachable_audience: number;
  margin: number;
  status: AppStatus;
  category?: string;
  created_at?: string;
  // Telemetry counters (populated from events table)
  visitors?: number;
  signups?: number;
  price_clicks?: number;
  // Manual scoring inputs
  ad_impressions?: number;
  outreach_sent?: number;
  outreach_replies?: number;
  market_discussions?: number;
  competitor_count?: number;
}

export type VariantKind = 'landing' | 'ad';

export interface LandingContent {
  headline: string;
  subheadline: string;
  benefits: string[];
  features: { title: string; description: string }[];
  cta_text: string;
  proposed_price: number;
  price_button_text: string;
}

export interface AdVariantContent {
  id: string;
  headline: string;
  supporting_copy: string;
  cta: string;
  target_audience: string;
  marketing_angle: string;
}

export interface CommunityPostContent {
  id: string;
  platform: 'reddit' | 'linkedin' | 'x' | 'indiehackers' | 'devto';
  title?: string;
  body: string;
  tags?: string[];
  notes?: string;
}

export interface PersonaRating {
  id: string;
  variant_id: string;
  persona: string;
  persona_role: string;
  rating: number; // 1-10
  reason: string;
}

export interface EventRecord {
  id: string;
  app_id: string;
  variant_id?: string;
  visitor_id: string;
  type: 'view' | 'signup' | 'ad_click' | 'price_click' | 'reply' | 'inquiry';
  country?: string;
  created_at: string;
}

export type ConfidenceLevel = 'High' | 'Medium' | 'Low';

export interface ValidationCheck {
  id: string;
  label: string;
  status: 'pass' | 'warn' | 'fail';
  detail: string;
}

export interface AppValidationResult {
  app_id: string;
  status: 'valid' | 'conditional' | 'insufficient';
  checks: ValidationCheck[];
  unique_visitors: number;
  total_events: number;
  validity_percentage: number;
}

export interface CountryDemand {
  country: string;
  name: string;
  views: number;
  signups: number;
  price_clicks: number;
  waitlist_rate: number;
}

export interface AppGeoResult {
  app_id: string;
  countries: CountryDemand[];
  total_countries: number;
  total_geo_events: number;
}

export interface WatchlistItem {
  id: string;
  buyer_id: string;
  app_id: string;
  created_at: string;
  score_mid_at_save: number;
  score_mid_current?: number;
  score_change?: number;
  app: AppProduct;
  score?: DemandScoreResult | null;
}

export interface InquiryItem {
  id: string;
  app_id: string;
  app_name?: string;
  buyer_id: string;
  message: string;
  created_at: string;
}

export interface BuyerOverview {
  buyer_id: string;
  kpis: {
    needs_posted: number;
    matches_found: number;
    watchlisted_apps: number;
    inquiries_sent: number;
  };
  watchlist: WatchlistItem[];
}

export interface SystemStats {
  total_apps: number;
  total_events: number;
  total_signups: number;
  total_visitors: number;
  avg_waitlist_rate: number;
}

export interface ScoreInputs {
  visitors: number;
  signups: number;
  price_clicks: number;
  ad_impressions?: number;
  ad_clicks?: number;
  outreach_sent?: number;
  outreach_replies?: number;
  market_discussions?: number;
  persona_mean_rating?: number;
  competitor_count?: number;
  k_assumption?: number;
  margin_assumption?: number;
  discount_assumption?: number;
  multiple_low_mid?: number;
  multiple_high?: number;
}

export interface DemandScoreResult {
  id: string;
  app_id: string;
  computed_at: string;
  score_low: number;
  score_mid: number;
  score_high: number;
  /** Alias for score_mid — some API responses include this field */
  demand_score_mid?: number;
  confidence: ConfidenceLevel;
  /** Alias for confidence — some API responses include this field */
  confidence_band?: string;
  inputs: ScoreInputs;
  revenue_low: number;
  revenue_mid: number;
  revenue_high: number;
  value_low: number;
  value_mid: number;
  value_high: number;
  components: {
    real_intent: { score: number; weight: number; contribution: number };
    willingness_to_pay: { score: number; weight: number; contribution: number };
    market_pull: { score: number; weight: number; contribution: number };
    message_resonance: { score: number; weight: number; contribution: number };
    competition_factor: number;
  };
  recommendation: 'Push' | 'Pivot' | 'Consider listing for sale';
  recommendation_reason: string;
  is_insufficient_data?: boolean;
}

export interface BuyerNeed {
  id: string;
  buyer_id: string;
  text: string;
  budget_min: number;
  budget_max: number;
  category: string;
  created_at?: string;
}

export interface AppMatch {
  id: string;
  app_id: string;
  need_id: string;
  match_score: number; // 0 - 100
  similarity: number;
  budget_fit: number;
  app?: AppProduct;
  score?: DemandScoreResult;
  created_at: string;
}

export interface CountryIntelligence {
  code: string;
  name: string;
  region: string;
  market_opportunity: 'Very High' | 'High' | 'Moderate' | 'Emerging' | 'Limited';
  estimated_audience: number;
  demand_signals: {
    search_volume: string;
    vibe_app_interest: string;
    trend: '+18%' | '+24%' | '+8%' | '+32%' | '-4%';
  };
  competition_level: 'High' | 'Medium' | 'Low';
  willingness_to_pay: 'High' | 'Medium' | 'Low';
  estimated_monthly_potential_inr: string;
  confidence: 'High' | 'Medium' | 'Low' | 'Insufficient Data';
  data_source: string;
  is_demo: boolean;
}
