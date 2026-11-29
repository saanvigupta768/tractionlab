import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { api } from '../../api/client';
import { BuyerNeed, AppProduct, DemandScoreResult, AppMatch } from '../../types';
import {
  Store,
  Users2,
  Search,
  ShieldCheck,
  Plus,
  ChevronRight,
  CheckCircle2,
  X,
  Loader2,
  ArrowRight,
  MessageCircle,
  Bookmark,
  BookmarkCheck,
  Send,
  AlertCircle,
  DollarSign,
} from 'lucide-react';

interface AppWithScore extends AppProduct {
  score?: DemandScoreResult | null;
}

interface MarketplacePageProps {
  perspective?: 'builder' | 'buyer';
}

export const MarketplacePage: React.FC<MarketplacePageProps> = ({ perspective }) => {
  const { allApps, activeApp, userRole, currentUser } = useApp();
  const effectivePerspective = perspective || (userRole === 'buyer' ? 'buyer' : 'builder');
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') === 'matches' ? 'matches' : 'browse';
  const [activeTab, setActiveTab] = useState<'browse' | 'matches'>(initialTab);

  const [appsWithScore, setAppsWithScore] = useState<AppWithScore[]>([]);
  const [loading, setLoading] = useState(true);

  // Matches State
  const [matches, setMatches] = useState<AppMatch[]>([]);
  const [needs, setNeeds] = useState<BuyerNeed[]>([]);
  const [loadingMatches, setLoadingMatches] = useState(false);

  // Watchlist state
  const [watchlistedIds, setWatchlistedIds] = useState<Set<string>>(new Set());

  // Inquiry Modal
  const [inquiryModalApp, setInquiryModalApp] = useState<AppProduct | null>(null);
  const [inquiryMessage, setInquiryMessage] = useState('');
  const [inquirySent, setInquirySent] = useState(false);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [minScoreFilter, setMinScoreFilter] = useState<number>(0);
  const [maxBudget, setMaxBudget] = useState<number>(2500000);

  const categories = ['All', 'Productivity & Finance', 'Developer Tools', 'Crypto & Web3', 'AI & Automation'];

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam === 'matches' && activeTab !== 'matches') {
      setActiveTab('matches');
    } else if (!tabParam && activeTab === 'matches') {
      setActiveTab('browse');
    }
  }, [searchParams]);

  const handleSelectTab = (t: 'browse' | 'matches') => {
    setActiveTab(t);
    setSearchParams(t === 'matches' ? { tab: 'matches' } : {});
  };

  // Load apps
  useEffect(() => {
    setLoading(true);
    api.listApps(undefined, true)
      .then((apps: any[]) => {
        if (apps && Array.isArray(apps)) {
          setAppsWithScore(apps);
        } else {
          setAppsWithScore(allApps);
        }
      })
      .catch((err) => {
        console.warn('[Marketplace] Error loading apps with score:', err);
        setAppsWithScore(allApps);
      })
      .finally(() => setLoading(false));
  }, [allApps]);

  // Load matches when activeApp or matches tab changes
  useEffect(() => {
    if (activeTab === 'matches' && activeApp.id) {
      setLoadingMatches(true);
      Promise.all([
        api.getMatchesForApp(activeApp.id),
        api.listNeeds(),
      ])
        .then(([appMatches, allNeeds]) => {
          setMatches(appMatches || []);
          setNeeds(allNeeds || []);
        })
        .catch((err) => console.warn('Failed to load matches:', err))
        .finally(() => setLoadingMatches(false));
    }
  }, [activeTab, activeApp.id]);

  // Load buyer watchlist
  useEffect(() => {
    if (currentUser?.id) {
      api.getWatchlist(currentUser.id)
        .then((items) => {
          const ids = new Set(items.map((i) => i.app_id));
          setWatchlistedIds(ids);
        })
        .catch(() => {});
    }
  }, [currentUser?.id]);

  const toggleWatchlist = async (appId: string) => {
    const isWl = watchlistedIds.has(appId);
    try {
      if (isWl) {
        await api.removeFromWatchlist(appId);
        setWatchlistedIds((prev) => {
          const next = new Set(prev);
          next.delete(appId);
          return next;
        });
      } else {
        await api.addToWatchlist(currentUser?.id || 'buyer-1', appId);
        setWatchlistedIds((prev) => new Set(prev).add(appId));
      }
    } catch (err) {
      console.warn('Watchlist toggle failed:', err);
    }
  };

  const handleSendInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inquiryModalApp || !inquiryMessage.trim()) return;

    try {
      await api.createInquiry(inquiryModalApp.id, currentUser?.id || 'buyer-1', inquiryMessage.trim());
      setInquirySent(true);
      setTimeout(() => {
        setInquirySent(false);
        setInquiryModalApp(null);
        setInquiryMessage('');
      }, 2000);
    } catch (err) {
      console.error('Inquiry send error:', err);
    }
  };

  const filteredApps = appsWithScore.filter((app) => {
    const scoreVal = app.score?.score_mid || 0;
    const matchesSearch =
      app.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      app.summary.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || app.category === selectedCategory;
    const matchesScore = scoreVal >= minScoreFilter;
    const matchesBudget = (app.score?.value_mid || 0) <= maxBudget;

    return matchesSearch && matchesCategory && matchesScore && matchesBudget;
  });

  return (
    <div className="space-y-8 max-w-7xl">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono text-[#8F6522] bg-[#FAF5ED] border border-[#C59341]/30 mb-2 font-bold">
            <Store className="w-3.5 h-3.5 text-[#C59341]" />
            <span>PRE-REVENUE M&A EXCHANGE</span>
          </div>
          <h1 className="font-serif italic text-3xl sm:text-4xl text-[#1C1A18] tracking-tight font-bold">
            Pre-Revenue Deal Room
          </h1>
          <p className="text-[#5C554B] text-sm mt-0.5 font-normal">
            Browse software backed by verified Wilson demand scores and bidirectional buyer rankings.
          </p>
        </div>
      </div>

      {/* Tabs Bar: Browse vs Matches */}
      <div className="flex items-center gap-2 border-b-2 border-[#E8DFC8] pb-1">
        <button
          onClick={() => handleSelectTab('browse')}
          className={`flex items-center gap-2 px-6 py-2.5 rounded-full text-xs font-mono font-bold transition-all ${
            activeTab === 'browse'
              ? 'bg-[#1C1A18] text-[#FAF7F2] shadow-sm'
              : 'text-[#7D756C] hover:text-[#1C1A18] bg-[#FAF7F2]'
          }`}
        >
          <Store className="w-3.5 h-3.5" />
          <span>Browse Verified Applications</span>
          <span className="px-2 py-0.5 rounded text-[10px] bg-[#C59341] text-white">
            {appsWithScore.length}
          </span>
        </button>
        <button
          onClick={() => handleSelectTab('matches')}
          className={`flex items-center gap-2 px-6 py-2.5 rounded-full text-xs font-mono font-bold transition-all ${
            activeTab === 'matches'
              ? 'bg-[#1C1A18] text-[#FAF7F2] shadow-sm'
              : 'text-[#7D756C] hover:text-[#1C1A18] bg-[#FAF7F2]'
          }`}
        >
          <Users2 className="w-3.5 h-3.5" />
          <span>Buyer Matches for {activeApp.name}</span>
        </button>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          TAB 1: BROWSE APPLICATIONS
         ───────────────────────────────────────────────────────────── */}
      {activeTab === 'browse' && (
        <div className="space-y-6">
          {/* Filter Bar */}
          <div className="p-5 rounded-[24px] bg-white border border-[#E8DFC8] shadow-gallery-sm space-y-4">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#C59341] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter by keyword, problem, or technology..."
                  className="gallery-input w-full pl-9 pr-3 py-2.5 rounded-xl text-xs font-mono"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="p-2.5 rounded-xl border border-[#E8DFC8] bg-[#FAF7F2] text-xs font-mono text-[#1C1A18]"
                >
                  {categories.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>

                <div className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FAF7F2] border border-[#E8DFC8] text-xs font-mono">
                  <span className="text-[#7D756C]">Min Score:</span>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={minScoreFilter}
                    onChange={(e) => setMinScoreFilter(parseInt(e.target.value) || 0)}
                    className="w-12 bg-transparent font-bold text-[#1C1A18] outline-none"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Apps Cards Grid */}
          {loading ? (
            <div className="p-16 text-center rounded-[28px] border border-[#E8DFC8] bg-white space-y-3">
              <Loader2 className="w-8 h-8 animate-spin text-[#C59341] mx-auto" />
              <p className="text-xs font-mono text-[#7D756C]">Loading verified listings from database...</p>
            </div>
          ) : filteredApps.length === 0 ? (
            <div className="p-16 text-center rounded-[28px] border border-[#E8DFC8] bg-white shadow-gallery-sm space-y-2">
              <Store className="w-10 h-10 text-[#7D756C]/40 mx-auto mb-2" />
              <h3 className="text-lg font-serif italic text-[#1C1A18] font-bold">No Matching Listings Found</h3>
              <p className="text-xs text-[#5C554B] max-w-md mx-auto">
                No apps matched your filter criteria. Try adjusting the category or minimum score threshold.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredApps.map((app) => {
                const score = app.score;
                const isWatchlisted = watchlistedIds.has(app.id);

                return (
                  <div
                    key={app.id}
                    className="p-6 rounded-[28px] border border-[#E8DFC8] bg-white flex flex-col justify-between shadow-gallery-sm hover:border-[#C59341] transition-all"
                  >
                    <div>
                      {/* Top Badges */}
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span className="text-[10px] font-mono text-[#8F6522] bg-[#FAF5ED] px-2.5 py-0.5 rounded-full border border-[#E8DFC8] font-bold uppercase">
                          {app.category || 'SaaS'}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {score && score.score_mid > 0 ? (
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-[#E8F0E6] text-[#2E7D52]">
                              Score: {score.score_mid}
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-[#FAF7F2] text-[#7D756C]">
                              Testing
                            </span>
                          )}
                          <button
                            onClick={() => toggleWatchlist(app.id)}
                            className="p-1.5 rounded-lg hover:bg-[#FAF7F2] text-[#7D756C] hover:text-[#C59341]"
                            title={isWatchlisted ? 'Remove from Watchlist' : 'Save to Watchlist'}
                          >
                            {isWatchlisted ? (
                              <BookmarkCheck className="w-4 h-4 text-[#C59341]" />
                            ) : (
                              <Bookmark className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </div>

                      <h3 className="font-display font-bold text-lg text-[#1C1A18] mb-1.5">{app.name}</h3>
                      <p className="text-xs text-[#5C554B] line-clamp-3 leading-relaxed font-light mb-4">
                        {app.summary}
                      </p>

                      {/* Evidence Pill Box */}
                      <div className="p-3 rounded-2xl bg-[#FAF7F2] border border-[#E8DFC8] text-xs font-mono space-y-1.5 mb-4">
                        <div className="flex justify-between text-[#7D756C]">
                          <span>EST. VALUE RANGE</span>
                          <span className="font-bold text-[#1C1A18]">
                            {score?.value_mid ? `₹${Math.round(score.value_mid).toLocaleString()}` : '—'}
                          </span>
                        </div>
                        <div className="flex justify-between text-[#7D756C]">
                          <span>CONFIDENCE BAND</span>
                          <span className="font-bold text-[#526647]">
                            {score ? `${score.score_low} – ${score.score_high}` : '—'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[#E8DFC8] flex items-center justify-between gap-2">
                      <Link
                        to={`/apps/${app.id}/listing`}
                        className="text-xs font-semibold text-[#8F6522] hover:text-[#C59341] flex items-center gap-1"
                      >
                        <span>Audit Evidence</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </Link>

                      <button
                        onClick={() => setInquiryModalApp(app)}
                        className="btn-gold px-3.5 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 shadow-sm"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>Send Inquiry</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          TAB 2: BUYER MATCHES FOR ACTIVE APP
         ───────────────────────────────────────────────────────────── */}
      {activeTab === 'matches' && (
        <div className="space-y-6">
          <div className="p-6 rounded-[28px] border border-[#E8DFC8] bg-white shadow-gallery-sm">
            <h2 className="text-xl font-serif italic text-[#1C1A18] font-bold">
              Ranked Buyer Demand for {activeApp.name}
            </h2>
            <p className="text-xs text-[#5C554B] mt-0.5">
              Ranked using TF-IDF text similarity and budget compatibility against registered acquisition mandates.
            </p>
          </div>

          {loadingMatches ? (
            <div className="p-16 text-center rounded-[28px] border border-[#E8DFC8] bg-white">
              <Loader2 className="w-8 h-8 animate-spin text-[#C59341] mx-auto mb-2" />
              <p className="text-xs font-mono text-[#7D756C]">Calculating match ranks...</p>
            </div>
          ) : matches.length === 0 ? (
            <div className="p-16 text-center rounded-[28px] border border-[#E8DFC8] bg-white shadow-gallery-sm space-y-2">
              <Users2 className="w-10 h-10 text-[#7D756C]/40 mx-auto mb-2" />
              <h3 className="text-lg font-serif italic text-[#1C1A18] font-bold">No Active Buyer Matches Yet</h3>
              <p className="text-xs text-[#5C554B] max-w-md mx-auto">
                Once {activeApp.name} reaches 30+ visitors and is scored, matching acquisition briefs will appear here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {matches.map((match) => {
                const need = needs.find((n) => n.id === match.need_id);
                return (
                  <div
                    key={match.id}
                    className="p-7 rounded-[28px] border border-[#E8DFC8] bg-white flex flex-col justify-between shadow-gallery-sm hover:border-[#C59341] transition-all"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-[10px] font-mono text-[#8F6522] bg-[#FAF5ED] px-2.5 py-0.5 rounded-full border border-[#E8DFC8] font-bold uppercase">
                          MATCH SCORE: {match.match_score}/100
                        </span>
                        <span className="text-xs font-mono text-[#526647] font-semibold">
                          {(match.similarity * 100).toFixed(0)}% Similarity
                        </span>
                      </div>

                      <h4 className="font-display font-bold text-base text-[#1C1A18] mb-2">
                        Buyer Brief ({need?.category || 'General'})
                      </h4>
                      <p className="text-xs text-[#5C554B] line-clamp-3 font-light leading-relaxed mb-4">
                        "{need?.text || 'Looking for pre-revenue apps in this vertical.'}"
                      </p>

                      <div className="p-3 rounded-2xl bg-[#FAF7F2] border border-[#E8DFC8] text-xs font-mono flex items-center justify-between">
                        <span className="text-[#7D756C]">TARGET BUDGET</span>
                        <span className="font-bold text-[#1C1A18]">
                          ₹{need?.budget_min.toLocaleString()} – ₹{need?.budget_max.toLocaleString()}
                        </span>
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-[#E8DFC8] flex items-center justify-between">
                      <span className="text-[11px] text-[#7D756C] font-mono">
                        Budget fit: {(match.budget_fit * 100).toFixed(0)}%
                      </span>
                      <button
                        onClick={() => setInquiryModalApp(activeApp)}
                        className="btn-olive px-4 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 shadow-sm"
                      >
                        <MessageCircle className="w-3.5 h-3.5 text-white" />
                        <span>Send Deal Pitch</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          INQUIRY MODAL DIALOG
         ───────────────────────────────────────────────────────────── */}
      {inquiryModalApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="w-full max-w-lg p-7 rounded-[32px] bg-white border border-[#E8DFC8] shadow-gallery-elevated space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-mono uppercase text-[#8F6522] font-bold">
                  DIRECT ACQUISITION INQUIRY
                </span>
                <h3 className="text-xl font-serif italic text-[#1C1A18] font-bold">
                  Inquire on {inquiryModalApp.name}
                </h3>
              </div>
              <button
                onClick={() => setInquiryModalApp(null)}
                className="p-1 rounded-full text-[#7D756C] hover:text-[#1C1A18]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {inquirySent ? (
              <div className="p-8 text-center rounded-2xl bg-[#E8F0E6] text-[#2E7D52] space-y-2">
                <CheckCircle2 className="w-8 h-8 mx-auto" />
                <h4 className="font-bold text-sm">Inquiry Dispatched Successfully!</h4>
                <p className="text-xs font-light">The builder has received your inquiry in their live telemetry log.</p>
              </div>
            ) : (
              <form onSubmit={handleSendInquiry} className="space-y-4">
                <div>
                  <label className="text-xs font-mono font-semibold text-[#7D756C] block mb-1">
                    YOUR MESSAGE OR VALUATION INQUIRY
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={inquiryMessage}
                    onChange={(e) => setInquiryMessage(e.target.value)}
                    placeholder="We represent an institutional fund evaluating tools in this vertical. We'd like to review your telemetry..."
                    className="gallery-input w-full p-3 rounded-2xl text-xs font-mono"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setInquiryModalApp(null)}
                    className="px-5 py-2 rounded-full text-xs font-mono text-[#7D756C] hover:text-[#1C1A18]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn-gold px-6 py-2.5 rounded-full text-xs font-bold inline-flex items-center gap-2 shadow-gallery-sm"
                  >
                    <Send className="w-3.5 h-3.5 text-white" />
                    <span>Send Inquiry</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
