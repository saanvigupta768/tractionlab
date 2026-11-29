import {
  AppProduct,
  DemandScoreResult,
  BuyerNeed,
  AppMatch,
  LandingContent,
  AdVariantContent,
  PersonaRating,
  EventRecord,
  AppValidationResult,
  AppGeoResult,
  WatchlistItem,
  InquiryItem,
  BuyerOverview,
  SystemStats,
  User,
} from '../types';
import {
  SEED_APPS,
  SEED_SCORES,
  SEED_LANDING_CONTENT,
  SEED_AD_VARIANTS,
  SEED_COMMUNITY_POSTS,
  SEED_PERSONAS,
  SEED_BUYER_NEEDS,
  SEED_MATCHES,
} from './seedData';

const rawBase = import.meta.env.VITE_API_BASE_URL || '/api';
const BASE_URL = rawBase.endsWith('/api') ? rawBase : `${rawBase.replace(/\/$/, '')}/api`;
const DEMO_MODE = import.meta.env.VITE_ENABLE_DEMO_MODE === 'true';

let _demoModeTriggered = false;
const _demoListeners: Array<(active: boolean) => void> = [];

export const isDemoModeActive = () => _demoModeTriggered;
export const onDemoModeChange = (listener: (active: boolean) => void) => {
  _demoListeners.push(listener);
  return () => {
    const idx = _demoListeners.indexOf(listener);
    if (idx !== -1) _demoListeners.splice(idx, 1);
  };
};

function markDemoModeActive() {
  if (!_demoModeTriggered) {
    _demoModeTriggered = true;
    _demoListeners.forEach((fn) => fn(true));
  }
}

class ApiClient {
  private async request<T>(
    endpoint: string,
    options: RequestInit = {},
    fallbackData?: T
  ): Promise<T> {
    try {
      const response = await fetch(`${BASE_URL}${endpoint}`, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          ...(options.headers || {}),
        },
      });

      if (!response.ok) {
        const errorJson = await response.json().catch(() => ({ error: 'Network error' }));
        throw new Error(errorJson.error || `HTTP ${response.status}`);
      }

      return await response.json();
    } catch (err) {
      // ONLY use offline fallback when DEMO_MODE is explicitly enabled AND fetch fails
      if (DEMO_MODE && fallbackData !== undefined) {
        console.warn(`[TractionLab Demo Adapter] Fallback active for ${endpoint}:`, err);
        markDemoModeActive();
        return fallbackData;
      }
      throw err;
    }
  }

  // GET /apps
  async listApps(category?: string, includeScore?: boolean): Promise<AppProduct[]> {
    const params = new URLSearchParams();
    if (category) params.append('category', category);
    if (includeScore !== undefined) params.append('include_score', String(includeScore));
    const qs = params.toString() ? `?${params.toString()}` : '';

    return this.request(`/apps${qs}`, {
      method: 'GET',
    }, SEED_APPS);
  }

  // GET /apps/{id}
  async getApp(appId: string): Promise<AppProduct> {
    const fallback = SEED_APPS.find((a) => a.id === appId) || SEED_APPS[0];
    return this.request(`/apps/${appId}`, {
      method: 'GET',
    }, fallback);
  }

  // PATCH /apps/{id}
  async updateApp(appId: string, updates: Partial<AppProduct>): Promise<AppProduct> {
    const fallback = { ...(SEED_APPS.find((a) => a.id === appId) || SEED_APPS[0]), ...updates };
    return this.request(`/apps/${appId}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    }, fallback);
  }

  // POST /apps
  async createApp(payload: Partial<AppProduct>): Promise<AppProduct> {
    const fallback: AppProduct = {
      id: `app-${Date.now()}`,
      owner_id: payload.owner_id || '',
      name: payload.name || 'Untitled App',
      url: payload.url || '',
      summary: payload.summary || '',
      target_user: payload.target_user || '',
      features: payload.features || [],
      price: payload.price || 499,
      reachable_audience: payload.reachable_audience || 5000,
      margin: payload.margin || 0.60,
      status: 'draft',
      category: payload.category || 'Productivity & SaaS',
      created_at: new Date().toISOString(),
    };

    return this.request('/apps', {
      method: 'POST',
      body: JSON.stringify(payload),
    }, fallback);
  }

  // POST /apps/intake
  async extractIntake(url?: string, description?: string): Promise<Partial<AppProduct>> {
    const fallback: Partial<AppProduct> = {
      name: 'Custom Product Concept',
      category: 'Productivity & SaaS',
      summary: description || 'Autonomous workflow assistant',
      target_user: 'Indie software engineers, creators, and remote tech founders',
      features: [
        'Intelligent automated workflow engine',
        'Real-time webhook and API integration',
        'Deterministic privacy with local execution',
      ],
      price: 499,
      reachable_audience: 5000,
      margin: 0.60,
    };

    return this.request('/apps/intake', {
      method: 'POST',
      body: JSON.stringify({ url, description }),
    }, fallback);
  }

  // POST /apps/{id}/intake (F1)
  async runIntake(appId: string, payload: { url?: string; description?: string }): Promise<Partial<AppProduct>> {
    const fallback: Partial<AppProduct> = {
      name: 'Custom Product Concept',
      category: 'Productivity & Finance',
      summary: payload.description || 'Autonomous document extraction and invoice reconciliation API for SMB finance teams.',
      target_user: 'B2B finance managers, accounting firms, and freelance bookkeepers',
      features: [
        'Multi-format PDF & invoice OCR extraction',
        'Automated reconciliation with QuickBooks & Xero',
        'Natural language audit query engine',
      ],
      price: 499,
      reachable_audience: 5000,
      margin: 0.60,
    };

    return this.request(`/apps/${appId}/intake`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }, fallback);
  }

  // GET /apps/{id}/generated
  async getGeneratedAssets(appId: string): Promise<{
    landing: LandingContent | null;
    ads: AdVariantContent[];
    posts: any[];
    personas: PersonaRating[];
  }> {
    const fallback = {
      landing: SEED_LANDING_CONTENT[appId] || null,
      ads: SEED_AD_VARIANTS[appId] || [],
      posts: SEED_COMMUNITY_POSTS[appId] || [],
      personas: SEED_PERSONAS[appId] || [],
    };

    return this.request(`/apps/${appId}/generated`, {
      method: 'GET',
    }, fallback);
  }

  // POST /apps/{id}/generate (F2, F3)
  async generateMarketing(appId: string): Promise<{ landing: LandingContent; ads: AdVariantContent[] }> {
    const fallback = {
      landing: SEED_LANDING_CONTENT[appId] || SEED_LANDING_CONTENT['app-strong-demand'],
      ads: SEED_AD_VARIANTS[appId] || SEED_AD_VARIANTS['app-strong-demand'],
    };

    return this.request(`/apps/${appId}/generate`, {
      method: 'POST',
    }, fallback);
  }

  // GET /l/{app_id}
  async getLandingData(appId: string): Promise<{
    app: AppProduct;
    landing: LandingContent;
    variant_id: string;
  }> {
    const fallbackApp = SEED_APPS.find((a) => a.id === appId) || SEED_APPS[0];
    const fallbackLanding = SEED_LANDING_CONTENT[appId] || SEED_LANDING_CONTENT['app-strong-demand'];
    return this.request(`/l/${appId}`, {
      method: 'GET',
    }, {
      app: fallbackApp,
      landing: fallbackLanding,
      variant_id: `var-${appId}-demo`,
    });
  }

  // POST /l/{app_id}/signup
  async signupWaitlist(appId: string, email: string): Promise<{ success: boolean; message?: string }> {
    return this.request(`/l/${appId}/signup`, {
      method: 'POST',
      body: JSON.stringify({ email }),
    }, { success: true, message: "Added to waitlist (demo mode)" });
  }

  // POST /l/{app_id}/price-click
  async recordPriceClick(appId: string, visitorId?: string): Promise<{ success: boolean; message?: string }> {
    return this.request(`/l/${appId}/price-click`, {
      method: 'POST',
      body: JSON.stringify({ visitor_id: visitorId || 'anon-visitor' }),
    }, { success: true, message: "Price click recorded (demo mode)" });
  }

  // POST /events
  async recordEvent(event: Partial<EventRecord>): Promise<{ success: boolean }> {
    return this.request('/events', {
      method: 'POST',
      body: JSON.stringify(event),
    }, { success: true });
  }

  // POST /apps/{id}/resonance (F5)
  async runPersonaResonance(appId: string): Promise<PersonaRating[]> {
    return this.request(`/apps/${appId}/resonance`, {
      method: 'POST',
    }, SEED_PERSONAS[appId] || SEED_PERSONAS['app-strong-demand']);
  }

  // POST /apps/{id}/score (F6, F7)
  async computeScore(appId: string): Promise<DemandScoreResult> {
    return this.request(`/apps/${appId}/score`, {
      method: 'POST',
    }, SEED_SCORES[appId] || SEED_SCORES['app-strong-demand']);
  }

  // GET /apps/{id}/listing (F10)
  async getPublicListing(appId: string): Promise<{ app: AppProduct; score: DemandScoreResult }> {
    const app = SEED_APPS.find((a) => a.id === appId) || SEED_APPS[0];
    const score = SEED_SCORES[appId] || SEED_SCORES['app-strong-demand'];

    return this.request(`/apps/${appId}/listing`, {
      method: 'GET',
    }, { app, score });
  }

  // GET /needs
  async listNeeds(buyerId?: string): Promise<BuyerNeed[]> {
    const qs = buyerId ? `?buyer_id=${encodeURIComponent(buyerId)}` : '';
    return this.request(`/needs${qs}`, {
      method: 'GET',
    }, SEED_BUYER_NEEDS);
  }

  // POST /needs (F9)
  async createBuyerNeed(payload: Partial<BuyerNeed>): Promise<BuyerNeed> {
    const fallback: BuyerNeed = {
      id: `need-${Date.now()}`,
      buyer_id: payload.buyer_id || '',
      text: payload.text || '',
      budget_min: payload.budget_min || 100000,
      budget_max: payload.budget_max || 500000,
      category: payload.category || 'General',
      created_at: new Date().toISOString(),
    };

    return this.request('/needs', {
      method: 'POST',
      body: JSON.stringify(payload),
    }, fallback);
  }

  // GET /needs/{id}/matches (F8)
  async getMatchesForNeed(needId: string): Promise<AppMatch[]> {
    return this.request(`/needs/${needId}/matches`, {
      method: 'GET',
    }, SEED_MATCHES);
  }

  // GET /apps/{id}/matches (F8)
  async getMatchesForApp(appId: string): Promise<AppMatch[]> {
    return this.request(`/apps/${appId}/matches`, {
      method: 'GET',
    }, SEED_MATCHES.filter((m) => m.app_id === appId));
  }

  // GET /config
  async getConfig(): Promise<any> {
    return this.request('/config', {
      method: 'GET',
    });
  }

  // GET /apps/{id}/metrics
  async getAppMetrics(appId: string): Promise<any> {
    const fallback = {
      visitors: 0,
      signups: 0,
      price_clicks: 0,
      ad_clicks: 0,
      replies: 0,
      waitlist_rate: 0,
      price_click_rate: 0,
      daily: [],
      recent_events: [],
    };
    return this.request(`/apps/${appId}/metrics`, {
      method: 'GET',
    }, fallback);
  }

  // GET /apps/{id}/validation
  async getValidation(appId: string): Promise<AppValidationResult> {
    const fallback: AppValidationResult = {
      app_id: appId,
      status: 'conditional',
      checks: [
        { id: 'landing_generated', label: 'Public Demand Landing Page', status: 'pass', detail: 'Landing page configured.' },
        { id: 'fake_door_disclosure', label: 'Fake-Door Pre-Order Disclosure', status: 'pass', detail: 'Pre-order intent disclaimed.' },
        { id: 'privacy_guarantee', label: 'Deterministic Privacy Guarantee', status: 'pass', detail: 'Zero-retention privacy policy present.' },
        { id: 'tracking_active', label: 'Real-Time Telemetry Stream', status: 'pass', detail: 'Telemetry active.' },
        { id: 'sample_size', label: 'Wilson Statistical Minimum (N >= 30)', status: 'warn', detail: 'Statistical threshold pending.' },
        { id: 'traffic_sources', label: 'Independent Traffic Diversification', status: 'pass', detail: 'Multi-channel attribution active.' },
        { id: 'duplicate_signups', label: 'Waitlist Deduplication Integrity', status: 'pass', detail: 'Deduplication filter active.' },
        { id: 'manual_inputs', label: 'Off-Page Context Telemetry', status: 'pass', detail: 'Manual metrics recorded.' },
      ],
      unique_visitors: 24,
      total_events: 112,
      validity_percentage: 85,
    };

    return this.request(`/apps/${appId}/validation`, {
      method: 'GET',
    }, fallback);
  }

  // GET /apps/{id}/geo
  async getAppGeo(appId: string): Promise<AppGeoResult> {
    const fallback: AppGeoResult = {
      app_id: appId,
      countries: [],
      total_countries: 0,
      total_geo_events: 0,
    };

    return this.request(`/apps/${appId}/geo`, {
      method: 'GET',
    }, fallback);
  }

  // GET /watchlist
  async getWatchlist(buyerId?: string): Promise<WatchlistItem[]> {
    const qs = buyerId ? `?buyer_id=${encodeURIComponent(buyerId)}` : '';
    return this.request(`/watchlist${qs}`, {
      method: 'GET',
    }, []);
  }

  // POST /watchlist
  async addToWatchlist(buyerId: string, appId: string): Promise<WatchlistItem> {
    return this.request('/watchlist', {
      method: 'POST',
      body: JSON.stringify({ buyer_id: buyerId, app_id: appId }),
    });
  }

  // DELETE /watchlist/{id}
  async removeFromWatchlist(itemId: string): Promise<{ success: boolean; id: string }> {
    return this.request(`/watchlist/${itemId}`, {
      method: 'DELETE',
    });
  }

  // GET /inquiries
  async getInquiries(params?: { buyer_id?: string; app_id?: string }): Promise<InquiryItem[]> {
    const qs = new URLSearchParams();
    if (params?.buyer_id) qs.set('buyer_id', params.buyer_id);
    if (params?.app_id) qs.set('app_id', params.app_id);
    const queryStr = qs.toString() ? `?${qs.toString()}` : '';
    return this.request(`/inquiries${queryStr}`, {
      method: 'GET',
    }, []);
  }

  // POST /apps/{id}/inquiries
  async createInquiry(appId: string, buyerId: string, message: string): Promise<{ success: boolean; id: string }> {
    return this.request(`/apps/${appId}/inquiries`, {
      method: 'POST',
      body: JSON.stringify({ buyer_id: buyerId, message }),
    });
  }

  // GET /buyers/{id}/overview
  async getBuyerOverview(buyerId: string): Promise<BuyerOverview> {
    const fallback: BuyerOverview = {
      buyer_id: buyerId,
      kpis: {
        needs_posted: 0,
        matches_found: 0,
        watchlisted_apps: 0,
        inquiries_sent: 0,
      },
      watchlist: [],
    };

    return this.request(`/buyers/${buyerId}/overview`, {
      method: 'GET',
    }, fallback);
  }

  // PATCH /needs/{id}
  async updateBuyerNeed(needId: string, data: Partial<BuyerNeed>): Promise<BuyerNeed> {
    return this.request(`/needs/${needId}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  // DELETE /needs/{id}
  async deleteBuyerNeed(needId: string): Promise<{ success: boolean; id: string }> {
    return this.request(`/needs/${needId}`, {
      method: 'DELETE',
    });
  }

  // GET /users/me
  async getCurrentUser(role: string = 'builder'): Promise<User> {
    const fallback: User = {
      id: `user-${role}-1`,
      role: role as any,
      name: role === 'buyer' ? 'Acquisition Principal' : 'Lead Product Builder',
      email: `${role}@tractionlab.io`,
    };

    return this.request(`/users/me?role=${encodeURIComponent(role)}`, {
      method: 'GET',
    }, fallback);
  }

  // GET /stats
  async getSystemStats(): Promise<SystemStats> {
    const fallback: SystemStats = {
      total_apps: 0,
      total_events: 0,
      total_signups: 0,
      total_visitors: 0,
      avg_waitlist_rate: 12.4,
    };

    return this.request('/stats', {
      method: 'GET',
    }, fallback);
  }

  // ── Convenience aliases ──────────────────────────────────────────────────

  /** Alias for listApps(): get all apps from the backend */
  async getApps(): Promise<AppProduct[]> {
    return this.listApps();
  }

  /** Alias for listNeeds(): get buyer needs */
  async getBuyerNeeds(buyerId?: string): Promise<BuyerNeed[]> {
    return this.listNeeds(buyerId);
  }

  /** Alias for computeScore(): POST /apps/{id}/score and return result */
  async calculateScore(appId: string): Promise<DemandScoreResult> {
    return this.computeScore(appId);
  }
}

export const api = new ApiClient();
