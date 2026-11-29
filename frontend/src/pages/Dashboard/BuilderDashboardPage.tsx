import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { api } from '../../api/client';
import {
  Users,
  UserCheck,
  MousePointerClick,
  PieChart,
  AlertCircle,
  ArrowRight,
  ExternalLink,
  CheckCircle2,
  TrendingUp,
  Plus,
  Sparkles,
  Clock,
  Layers,
  ChevronDown,
  Activity,
  Boxes,
  ShieldCheck,
  RefreshCw,
  MessageCircle,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from 'recharts';
import { Link, useNavigate } from 'react-router-dom';

export const BuilderDashboardPage: React.FC = () => {
  const { activeApp, activeScore, userRole, allApps, setActiveAppId, refreshActiveScore } = useApp();
  const navigate = useNavigate();

  // Role guard
  useEffect(() => {
    if (userRole === 'buyer') {
      navigate('/buyer/overview', { replace: true });
    }
  }, [userRole, navigate]);

  const [metrics, setMetrics] = useState<any>({
    visitors: 0,
    signups: 0,
    price_clicks: 0,
    ad_clicks: 0,
    replies: 0,
    waitlist_rate: 0,
    price_click_rate: 0,
    daily: [],
    recent_events: [],
  });
  const [loadingMetrics, setLoadingMetrics] = useState(false);
  const [appScores, setAppScores] = useState<Record<string, any>>({});

  // Fetch metrics every 5 seconds for the active app
  useEffect(() => {
    if (!activeApp.id) return;

    let isMounted = true;
    const fetchMetrics = async () => {
      try {
        const data = await api.getAppMetrics(activeApp.id);
        if (isMounted && data) {
          setMetrics(data);
        }
      } catch (err) {
        // Silently keep current metrics on network error
      }
    };

    fetchMetrics();
    const interval = setInterval(fetchMetrics, 5000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [activeApp.id]);

  // Load scores for all apps for the "My Applications" cards
  useEffect(() => {
    let isMounted = true;
    Promise.all(
      allApps.map(async (app) => {
        try {
          const res = await api.getPublicListing(app.id);
          return { id: app.id, score: res?.score || null };
        } catch {
          return { id: app.id, score: null };
        }
      })
    ).then((results) => {
      if (!isMounted) return;
      const scoreMap: Record<string, any> = {};
      results.forEach((r) => {
        if (r.score) scoreMap[r.id] = r.score;
      });
      setAppScores(scoreMap);
    });

    return () => {
      isMounted = false;
    };
  }, [allApps]);

  const visitors = metrics.visitors || activeScore?.inputs.visitors || 0;
  const signups = metrics.signups || activeScore?.inputs.signups || 0;
  const priceClicks = metrics.price_clicks || activeScore?.inputs.price_clicks || 0;

  const waitlistRate = visitors > 0 ? ((signups / visitors) * 100).toFixed(1) : '0.0';
  const priceClickRate = signups > 0 ? ((priceClicks / signups) * 100).toFixed(1) : '0.0';

  // Dynamic next recommended action based on real state
  const getNextAction = () => {
    if (!activeApp.id) {
      return {
        title: 'Register Your First Application',
        desc: 'Begin by describing your vibe-coded product to run autonomous demand validation.',
        cta: 'Start Onboarding',
        link: '/onboarding',
        urgent: true,
      };
    }
    if (visitors === 0) {
      return {
        title: 'Share Your Public Testing Link',
        desc: `No visitors recorded yet. Deploy your landing page (/l/${activeApp.id}) and share across community channels to start capturing demand signals.`,
        cta: 'Copy Assets in Studio',
        link: '/studio',
        urgent: true,
      };
    }
    if (visitors < 30) {
      return {
        title: `Collect ${30 - visitors} More Visitors to Unlock Wilson Confidence`,
        desc: `Statistical integrity requires at least 30 visitors before publishing a verified Demand Score. Currently logged: ${visitors}/30.`,
        cta: 'View Ad Variations in Studio',
        link: '/studio',
        urgent: false,
      };
    }
    if (!activeScore || activeScore.score_mid === 0) {
      return {
        title: 'Compute Verified Demand Score',
        desc: 'Sample size threshold met (30+ visitors). Generate your 95% Wilson confidence band and valuation estimate.',
        cta: 'Run Scoring Algorithm',
        link: '/demand-score',
        urgent: true,
      };
    }
    return {
      title: 'Ready for Acquisition: List on Marketplace',
      desc: `Your app has a verified Demand Score (${activeScore.score_mid}/100, ${activeScore.confidence} confidence). Connect with active institutional buyers.`,
      cta: 'Explore Marketplace Matches',
      link: '/marketplace?tab=matches',
      urgent: false,
    };
  };

  const nextAction = getNextAction();

  // Real funnel data
  const funnelData = [
    { stage: 'Reachable Audience', count: activeApp.reachable_audience || 5000 },
    { stage: 'Site Visitors', count: visitors },
    { stage: 'Waitlist Signups', count: signups },
    { stage: 'Price Interest Clicks', count: priceClicks },
    { stage: 'Inquiries Received', count: metrics.replies || 0 },
  ];

  return (
    <div className="space-y-8 max-w-7xl">
      {/* ─────────────────────────────────────────────────────────────
          TOP BAR: Active App Switcher & Onboarding Action
         ───────────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono badge-olive uppercase font-bold tracking-wider mb-2">
            <Activity className="w-3.5 h-3.5 text-[#526647]" />
            <span>REAL-TIME BUILDER TELEMETRY</span>
          </div>
          <h1 className="font-serif italic text-3xl sm:text-4xl text-[#1C1A18] tracking-tight font-bold">
            Overview & Telemetry Hub
          </h1>
          <p className="text-[#5C554B] text-sm mt-0.5 font-normal">
            Live visitor streams, Wilson interval signals, and workspace switcher for{' '}
            <strong className="text-[#1C1A18] font-bold">{activeApp.name}</strong>.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to={`/l/${activeApp.id}`}
            target="_blank"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full btn-gallery-secondary text-xs font-semibold shadow-gallery-sm"
          >
            <span>Live Test Page</span>
            <ExternalLink className="w-3.5 h-3.5 text-[#C59341]" />
          </Link>
          <Link
            to="/onboarding"
            className="btn-gold inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-bold shadow-gallery-sm"
          >
            <Plus className="w-3.5 h-3.5 text-white" />
            <span>Add Application</span>
          </Link>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          SECTION: Next Recommended Action Banner
         ───────────────────────────────────────────────────────────── */}
      <div
        className={`p-6 sm:p-7 rounded-[28px] border transition-all ${
          nextAction.urgent
            ? 'bg-[#FAF5ED] border-[#C59341] shadow-[0_10px_30px_-10px_rgba(197,147,65,0.25)]'
            : 'bg-white border-[#E8DFC8] shadow-gallery-sm'
        }`}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-sm ${
                nextAction.urgent ? 'bg-[#C59341] text-white' : 'bg-[#FAF5ED] text-[#8F6522] border border-[#E8DFC8]'
              }`}
            >
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[10px] font-mono uppercase tracking-wider text-[#8F6522] font-bold">
                  RECOMMENDED NEXT STEP
                </span>
                {nextAction.urgent && (
                  <span className="px-2 py-0.5 rounded text-[9px] font-mono font-bold bg-[#A8423F] text-white">
                    ACTION NEEDED
                  </span>
                )}
              </div>
              <h3 className="text-lg font-serif italic text-[#1C1A18] font-bold">{nextAction.title}</h3>
              <p className="text-xs text-[#5C554B] mt-0.5 max-w-2xl leading-relaxed">{nextAction.desc}</p>
            </div>
          </div>
          <Link
            to={nextAction.link}
            className="btn-gold px-5 py-2.5 rounded-full text-xs font-bold shrink-0 inline-flex items-center gap-2 shadow-gallery-sm"
          >
            <span>{nextAction.cta}</span>
            <ArrowRight className="w-3.5 h-3.5 text-white" />
          </Link>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          SECTION: My Applications Switcher & Status Grid
         ───────────────────────────────────────────────────────────── */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Boxes className="w-4 h-4 text-[#C59341]" />
            <h2 className="text-xl font-serif italic text-[#1C1A18] font-bold">My Applications</h2>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-[#FAF5ED] text-[#8F6522] border border-[#E8DFC8]">
              {allApps.length} Registered
            </span>
          </div>
          <Link to="/onboarding" className="text-xs font-semibold text-[#8F6522] hover:text-[#C59341] flex items-center gap-1">
            <span>Register another</span>
            <ArrowRight className="w-3 h-3" />
          </Link>
        </div>

        {allApps.length === 0 ? (
          <div className="p-10 rounded-[28px] border border-[#E8DFC8] bg-white text-center shadow-gallery-sm space-y-3">
            <Boxes className="w-10 h-10 text-[#7D756C]/40 mx-auto" />
            <h3 className="text-base font-serif italic text-[#1C1A18]">No Applications Yet</h3>
            <p className="text-xs text-[#5C554B] max-w-md mx-auto">
              Register your software or prototype to generate validation test assets and compute demand scores.
            </p>
            <Link to="/onboarding" className="btn-gold px-5 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 shadow-gallery-sm">
              <Plus className="w-3.5 h-3.5" />
              <span>Create Application</span>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {allApps.map((app) => {
              const isSelected = app.id === activeApp.id;
              const appScore = appScores[app.id];
              return (
                <div
                  key={app.id}
                  onClick={() => setActiveAppId(app.id)}
                  className={`p-5 rounded-[24px] cursor-pointer transition-all relative overflow-hidden border ${
                    isSelected
                      ? 'border-2 border-[#C59341] bg-[#FAF5ED]/50 shadow-[0_15px_40px_-10px_rgba(197,147,65,0.25)]'
                      : 'border-[#E8DFC8] bg-white hover:border-[#C59341]/60 shadow-gallery-sm'
                  }`}
                >
                  {isSelected && (
                    <div className="absolute top-3 right-3 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold bg-[#C59341] text-white flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>ACTIVE</span>
                    </div>
                  )}

                  <div className="flex items-start gap-3 mb-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#1C1A18] to-[#34302C] text-[#D4A359] flex items-center justify-center font-bold text-sm shrink-0">
                      {app.name.substring(0, 2).toUpperCase()}
                    </div>
                    <div className="pr-12">
                      <h4 className="font-display font-bold text-base text-[#1C1A18] truncate">{app.name}</h4>
                      <span className="text-[10px] font-mono uppercase text-[#7D756C]">{app.category || 'SaaS'}</span>
                    </div>
                  </div>

                  <p className="text-xs text-[#5C554B] line-clamp-2 mb-4 leading-relaxed font-light">
                    {app.summary || 'Empirical demand testing active.'}
                  </p>

                  <div className="pt-3 border-t border-[#E8DFC8] flex items-center justify-between text-xs font-mono">
                    <div>
                      <span className="text-[10px] text-[#7D756C] block uppercase">DEMAND SCORE</span>
                      <span className="font-bold text-sm text-[#1C1A18]">
                        {appScore ? `${appScore.score_mid}/100` : 'Testing'}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] text-[#7D756C] block uppercase">CONFIDENCE</span>
                      <span className="font-bold text-xs text-[#526647]">
                        {appScore ? appScore.confidence : 'Pending'}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ─────────────────────────────────────────────────────────────
          SECTION: Live Signals & Funnel for Active App
         ───────────────────────────────────────────────────────────── */}
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-serif italic text-[#1C1A18] font-bold">
              Active Telemetry: {activeApp.name}
            </h2>
            <p className="text-xs text-[#5C554B]">Streaming from database events (polling every 5s)</p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-mono text-[#526647]">
            <span className="w-2 h-2 rounded-full bg-[#2E7D52] animate-pulse" />
            <span>LIVE SOCKET</span>
          </span>
        </div>

        {/* 4 Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-6 rounded-[24px] bg-white border border-[#E8DFC8] shadow-gallery-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-mono uppercase text-[#7D756C] font-semibold">UNIQUE VISITORS</span>
              <Users className="w-4 h-4 text-[#C59341]" />
            </div>
            <div className="text-3xl font-display font-extrabold text-[#1C1A18]">{visitors}</div>
            <span className="text-[11px] text-[#7D756C] mt-1 block">
              {visitors >= 30 ? '30+ threshold met' : `${30 - visitors} needed for Wilson CI`}
            </span>
          </div>

          <div className="p-6 rounded-[24px] bg-white border border-[#E8DFC8] shadow-gallery-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-mono uppercase text-[#7D756C] font-semibold">WAITLIST SIGNUPS</span>
              <UserCheck className="w-4 h-4 text-[#2E7D52]" />
            </div>
            <div className="text-3xl font-display font-extrabold text-[#1C1A18]">{signups}</div>
            <span className="text-[11px] text-[#2E7D52] font-semibold mt-1 block">
              {waitlistRate}% Conversion Rate
            </span>
          </div>

          <div className="p-6 rounded-[24px] bg-white border border-[#E8DFC8] shadow-gallery-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-mono uppercase text-[#7D756C] font-semibold">PRICE INTEREST</span>
              <MousePointerClick className="w-4 h-4 text-[#8F6522]" />
            </div>
            <div className="text-3xl font-display font-extrabold text-[#1C1A18]">{priceClicks}</div>
            <span className="text-[11px] text-[#8F6522] font-semibold mt-1 block">
              {priceClickRate}% of signups clicked pre-order
            </span>
          </div>

          <div className="p-6 rounded-[24px] bg-white border border-[#E8DFC8] shadow-gallery-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-mono uppercase text-[#7D756C] font-semibold">DEMAND SCORE</span>
              <PieChart className="w-4 h-4 text-[#C59341]" />
            </div>
            <div className="text-3xl font-display font-extrabold text-[#1C1A18]">
              {activeScore && activeScore.score_mid > 0 ? `${activeScore.score_mid}/100` : '—'}
            </div>
            <span className="text-[11px] text-[#7D756C] mt-1 block">
              {activeScore ? `${activeScore.confidence} confidence` : 'Awaiting 30 visitors'}
            </span>
          </div>
        </div>

        {/* Funnel & Recent Activity Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Conversion Funnel */}
          <div className="p-7 rounded-[28px] bg-white border border-[#E8DFC8] shadow-gallery-sm space-y-4">
            <h3 className="text-lg font-serif italic text-[#1C1A18] font-bold">Conversion Funnel Progression</h3>
            <p className="text-xs text-[#5C554B]">
              Real drop-off progression from audience to verified interest.
            </p>
            <div className="space-y-3 pt-2">
              {funnelData.map((item, idx) => {
                const maxVal = Math.max(funnelData[0].count, 1);
                const pct = Math.min(100, Math.max(4, Math.round((item.count / maxVal) * 100)));
                return (
                  <div key={idx} className="space-y-1">
                    <div className="flex justify-between text-xs font-mono">
                      <span className="text-[#5C554B]">{item.stage}</span>
                      <span className="font-bold text-[#1C1A18]">{item.count.toLocaleString()}</span>
                    </div>
                    <div className="h-3 w-full rounded-full bg-[#FAF7F2] overflow-hidden border border-[#E8DFC8]">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#C59341] to-[#8F6522] transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Recent Events Log */}
          <div className="p-7 rounded-[28px] bg-white border border-[#E8DFC8] shadow-gallery-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-serif italic text-[#1C1A18] font-bold">Recent Telemetry Events</h3>
              <span className="text-[10px] font-mono text-[#7D756C]">Latest {metrics.recent_events?.length || 0}</span>
            </div>

            {(!metrics.recent_events || metrics.recent_events.length === 0) ? (
              <div className="p-8 text-center rounded-2xl bg-[#FAF7F2] border border-[#E8DFC8] text-xs font-mono text-[#7D756C] space-y-1">
                <Clock className="w-5 h-5 mx-auto text-[#7D756C]/50 mb-1" />
                <p>No telemetry events logged yet.</p>
                <p className="text-[11px] text-[#8F6522]">Share /l/{activeApp.id} to capture live views and signups.</p>
              </div>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1 text-xs font-mono">
                {metrics.recent_events.map((evt: any, i: number) => (
                  <div
                    key={evt.id || i}
                    className="p-2.5 rounded-xl bg-[#FAF7F2] border border-[#E8DFC8] flex items-center justify-between"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-2 h-2 rounded-full ${
                          evt.type === 'signup'
                            ? 'bg-[#2E7D52]'
                            : evt.type === 'price_click'
                            ? 'bg-[#C59341]'
                            : evt.type === 'inquiry'
                            ? 'bg-[#8F6522]'
                            : 'bg-[#5C554B]'
                        }`}
                      />
                      <span className="font-semibold uppercase text-[#1C1A18]">{evt.type}</span>
                      {evt.country && (
                        <span className="px-1.5 py-0.2 rounded text-[10px] bg-white border border-[#E8DFC8] text-[#5C554B]">
                          {evt.country}
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] text-[#7D756C]">
                      {evt.created_at ? new Date(evt.created_at).toLocaleTimeString() : 'Just now'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
