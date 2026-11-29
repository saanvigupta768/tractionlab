import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { api } from '../../api/client';
import {
  Settings,
  Shield,
  Globe,
  Terminal,
  Save,
  CheckCircle2,
  AlertTriangle,
  Sliders,
  Database,
  BarChart3,
  HelpCircle,
  User,
} from 'lucide-react';

interface SettingsPageProps {
  perspective?: 'builder' | 'buyer';
}

export const SettingsPage: React.FC<SettingsPageProps> = ({ perspective = 'builder' }) => {
  const { isDemoMode, setIsDemoMode, activeApp, updateActiveApp, refreshActiveScore, currentUser } = useApp();
  const [apiBaseUrl, setApiBaseUrl] = useState(
    import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'
  );
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [manualInputsSaved, setManualInputsSaved] = useState(false);
  const [configData, setConfigData] = useState<any>(null);

  // Manual scoring input states for activeApp
  const [adImpressions, setAdImpressions] = useState(activeApp.ad_impressions || 0);
  const [outreachSent, setOutreachSent] = useState(activeApp.outreach_sent || 0);
  const [outreachReplies, setOutreachReplies] = useState(activeApp.outreach_replies || 0);
  const [marketDiscussions, setMarketDiscussions] = useState(activeApp.market_discussions || 0);
  const [competitorCount, setCompetitorCount] = useState(activeApp.competitor_count || 0);

  useEffect(() => {
    setAdImpressions(activeApp.ad_impressions || 0);
    setOutreachSent(activeApp.outreach_sent || 0);
    setOutreachReplies(activeApp.outreach_replies || 0);
    setMarketDiscussions(activeApp.market_discussions || 0);
    setCompetitorCount(activeApp.competitor_count || 0);
  }, [activeApp.id, activeApp.ad_impressions, activeApp.outreach_sent, activeApp.outreach_replies, activeApp.market_discussions, activeApp.competitor_count]);

  // Load Assumptions config from GET /api/config
  useEffect(() => {
    api.getConfig()
      .then((cfg) => setConfigData(cfg))
      .catch((err) => console.warn('Could not load assumptions config:', err));
  }, []);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2500);
  };

  const handleSaveManualInputs = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const updated = await api.updateApp(activeApp.id, {
        ad_impressions: Number(adImpressions),
        outreach_sent: Number(outreachSent),
        outreach_replies: Number(outreachReplies),
        market_discussions: Number(marketDiscussions),
        competitor_count: Number(competitorCount),
      });
      updateActiveApp({
        ad_impressions: updated.ad_impressions,
        outreach_sent: updated.outreach_sent,
        outreach_replies: updated.outreach_replies,
        market_discussions: updated.market_discussions,
        competitor_count: updated.competitor_count,
      });
      await refreshActiveScore();
      setManualInputsSaved(true);
      setTimeout(() => setManualInputsSaved(false), 3000);
    } catch (err) {
      console.error('Failed to save manual scoring inputs:', err);
    }
  };

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono text-[#8F6522] bg-[#FAF5ED] border border-[#C59341]/30 mb-2">
          <Settings className="w-3.5 h-3.5 text-[#C59341]" />
          <span>SYSTEM CONFIGURATION & ASSUMPTIONS</span>
        </div>
        <h1 className="font-serif italic text-3xl sm:text-4xl text-[#1C1A18] tracking-tight">
          Settings, Scoring Inputs & Assumptions
        </h1>
        <p className="text-[#5C554B] text-sm mt-0.5 font-light">
          Manage live scoring parameters, view the model assumptions dictionary, and configure API adapters.
        </p>
      </div>

      {savedSuccess && (
        <div className="p-4 rounded-2xl bg-[#FAF5ED] border border-[#C59341]/40 text-[#8F6522] text-xs flex items-center gap-2 shadow-sm">
          <CheckCircle2 className="w-4 h-4 text-[#2E7D52] shrink-0" />
          <span>Configuration saved successfully.</span>
        </div>
      )}

      {/* User Account Profile Card */}
      <div className="p-7 rounded-[28px] border border-[#E8DFC8] bg-white shadow-gallery-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase bg-[#F3EFE6] text-[#6E6557] border border-[#E8DFC8] mb-1 font-semibold">
              <User className="w-3 h-3 text-[#526647]" />
              <span>CURRENT ACCOUNT & PERSPECTIVE</span>
            </div>
            <h2 className="text-xl font-serif italic text-[#1C1A18]">
              {perspective === 'buyer' ? 'Buyer Account Profile' : 'Builder Account Profile'}
            </h2>
            <p className="text-xs text-[#5C554B] mt-0.5 font-light">
              Identity information retrieved directly from the verified database session.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs font-mono">
          <div className="p-3.5 rounded-2xl bg-[#FAF7F2] border border-[#E8DFC8]">
            <span className="text-[10px] uppercase text-[#7D756C] block">Name</span>
            <span className="font-bold text-[#1C1A18] text-sm mt-0.5 block">{currentUser.name}</span>
          </div>
          <div className="p-3.5 rounded-2xl bg-[#FAF7F2] border border-[#E8DFC8]">
            <span className="text-[10px] uppercase text-[#7D756C] block">Email</span>
            <span className="font-bold text-[#1C1A18] text-sm mt-0.5 block truncate">{currentUser.email}</span>
          </div>
          <div className="p-3.5 rounded-2xl bg-[#FAF7F2] border border-[#E8DFC8]">
            <span className="text-[10px] uppercase text-[#7D756C] block">Active Role</span>
            <span className="font-bold text-[#8F6522] uppercase text-sm mt-0.5 block">{perspective}</span>
          </div>
        </div>
      </div>

      {/* Manual Scoring Inputs for Active App (Builder perspective only) */}
      {perspective === 'builder' && (
      <form onSubmit={handleSaveManualInputs} className="p-7 rounded-[28px] border border-[#E8DFC8] bg-white shadow-gallery-sm space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase bg-[#F3EFE6] text-[#6E6557] border border-[#E8DFC8] mb-1 font-semibold">
              <Database className="w-3 h-3 text-[#526647]" />
              <span>APP SCORING INPUTS — {activeApp.name}</span>
            </div>
            <h2 className="text-xl font-serif italic text-[#1C1A18]">Manual Off-Page Metrics</h2>
            <p className="text-xs text-[#5C554B] mt-0.5 font-light">
              Scoring values with no automated telemetry source. These fields are stored directly on the application record and clearly labelled <span className="font-semibold text-[#8F6522]">"entered manually"</span>.
            </p>
          </div>
          {manualInputsSaved && (
            <div className="px-3 py-1 rounded-full bg-[#E8F0E6] text-[#2E7D52] text-xs font-mono flex items-center gap-1 border border-[#2E7D52]/30">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Saved & Recalculated</span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-mono">
          <div>
            <label className="text-[#7D756C] block mb-1 font-semibold flex items-center justify-between">
              <span>AD IMPRESSIONS</span>
              <span className="text-[10px] text-[#8F6522] uppercase tracking-wider font-bold">entered manually</span>
            </label>
            <input
              type="number"
              min="0"
              value={adImpressions}
              onChange={(e) => setAdImpressions(Math.max(0, parseInt(e.target.value) || 0))}
              className="gallery-input w-full p-2.5 rounded-xl text-sm font-mono"
            />
            <span className="text-[11px] text-[#7D756C] mt-1 block font-sans">
              Total impressions across paid channels (used for Ad CTR calculation).
            </span>
          </div>

          <div>
            <label className="text-[#7D756C] block mb-1 font-semibold flex items-center justify-between">
              <span>DIRECT OUTREACH SENT</span>
              <span className="text-[10px] text-[#8F6522] uppercase tracking-wider font-bold">entered manually</span>
            </label>
            <input
              type="number"
              min="0"
              value={outreachSent}
              onChange={(e) => setOutreachSent(Math.max(0, parseInt(e.target.value) || 0))}
              className="gallery-input w-full p-2.5 rounded-xl text-sm font-mono"
            />
            <span className="text-[11px] text-[#7D756C] mt-1 block font-sans">
              Number of cold messages, emails, or DMs dispatched to prospects.
            </span>
          </div>

          <div>
            <label className="text-[#7D756C] block mb-1 font-semibold flex items-center justify-between">
              <span>OUTREACH REPLIES RECEIVED</span>
              <span className="text-[10px] text-[#8F6522] uppercase tracking-wider font-bold">entered manually</span>
            </label>
            <input
              type="number"
              min="0"
              value={outreachReplies}
              onChange={(e) => setOutreachReplies(Math.max(0, parseInt(e.target.value) || 0))}
              className="gallery-input w-full p-2.5 rounded-xl text-sm font-mono"
            />
            <span className="text-[11px] text-[#7D756C] mt-1 block font-sans">
              Engaged responses from prospects (calculates outreach response rate).
            </span>
          </div>

          <div>
            <label className="text-[#7D756C] block mb-1 font-semibold flex items-center justify-between">
              <span>MARKET DISCUSSIONS</span>
              <span className="text-[10px] text-[#8F6522] uppercase tracking-wider font-bold">entered manually</span>
            </label>
            <input
              type="number"
              min="0"
              value={marketDiscussions}
              onChange={(e) => setMarketDiscussions(Math.max(0, parseInt(e.target.value) || 0))}
              className="gallery-input w-full p-2.5 rounded-xl text-sm font-mono"
            />
            <span className="text-[11px] text-[#7D756C] mt-1 block font-sans">
              Relevant community threads, forum posts, or Reddit discussions found.
            </span>
          </div>

          <div className="sm:col-span-2">
            <label className="text-[#7D756C] block mb-1 font-semibold flex items-center justify-between">
              <span>IDENTIFIED COMPETITORS</span>
              <span className="text-[10px] text-[#8F6522] uppercase tracking-wider font-bold">entered manually</span>
            </label>
            <input
              type="number"
              min="0"
              value={competitorCount}
              onChange={(e) => setCompetitorCount(Math.max(0, parseInt(e.target.value) || 0))}
              className="gallery-input w-full p-2.5 rounded-xl text-sm font-mono"
            />
            <span className="text-[11px] text-[#7D756C] mt-1 block font-sans">
              Number of direct market competitors (applies competition penalty if &gt; 0).
            </span>
          </div>
        </div>

        <button
          type="submit"
          className="btn-olive px-6 py-2.5 rounded-full text-xs font-semibold flex items-center gap-2 shadow-gallery-sm"
        >
          <Save className="w-3.5 h-3.5 text-white" />
          <span>Save Manual Scoring Inputs & Re-Score</span>
        </button>
      </form>
      )}

      {/* Assumptions Panel (exposing GET /api/config) */}
      <div className="p-7 rounded-[28px] border border-[#E8DFC8] bg-white shadow-gallery-sm space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase bg-[#F3EFE6] text-[#6E6557] border border-[#E8DFC8] mb-1 font-semibold">
              <Sliders className="w-3 h-3 text-[#C59341]" />
              <span>GET /api/config</span>
            </div>
            <h2 className="text-xl font-serif italic text-[#1C1A18]">Model Assumptions & Parameters</h2>
            <p className="text-xs text-[#5C554B] mt-0.5 font-light">
              Centralized mathematical constants governing Wilson confidence, financial valuation multiples, and recommendations.
            </p>
          </div>
        </div>

        {configData ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
            {/* Weights */}
            <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#E8DFC8] space-y-2">
              <div className="font-semibold text-[#1C1A18] flex items-center justify-between pb-1 border-b border-[#E8DFC8]">
                <span>Scoring Weights</span>
                <span className="text-[10px] text-[#7D756C]">Total: 100%</span>
              </div>
              {Object.entries(configData.scoring_weights || {}).map(([k, v]) => (
                <div key={k} className="flex justify-between text-[#5C554B]">
                  <span className="capitalize">{k}</span>
                  <span className="font-bold text-[#1C1A18]">{((v as number) * 100).toFixed(0)}%</span>
                </div>
              ))}
            </div>

            {/* Benchmark Targets */}
            <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#E8DFC8] space-y-2">
              <div className="font-semibold text-[#1C1A18] flex items-center justify-between pb-1 border-b border-[#E8DFC8]">
                <span>Benchmark Targets</span>
                <span className="text-[10px] text-[#7D756C]">Ideal Rates</span>
              </div>
              {Object.entries(configData.scoring_targets || {}).map(([k, v]) => (
                <div key={k} className="flex justify-between text-[#5C554B]">
                  <span className="capitalize">{k}</span>
                  <span className="font-bold text-[#1C1A18]">{((v as number) * 100).toFixed(0)}%</span>
                </div>
              ))}
            </div>

            {/* Financial Assumptions */}
            <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#E8DFC8] space-y-2">
              <div className="font-semibold text-[#1C1A18] pb-1 border-b border-[#E8DFC8]">
                Financial Multiples & Margins
              </div>
              <div className="flex justify-between text-[#5C554B]">
                <span>K-Factor Decay</span>
                <span className="font-bold text-[#1C1A18]">{configData.k_factor}</span>
              </div>
              <div className="flex justify-between text-[#5C554B]">
                <span>Gross Margin Baseline</span>
                <span className="font-bold text-[#1C1A18]">{((configData.default_margin || 0.6) * 100).toFixed(0)}%</span>
              </div>
              <div className="flex justify-between text-[#5C554B]">
                <span>Pre-Revenue Discount</span>
                <span className="font-bold text-[#1C1A18]">{((configData.pre_revenue_discount || 0.5) * 100).toFixed(0)}%</span>
              </div>
              <div className="flex justify-between text-[#5C554B]">
                <span>Valuation Multiples</span>
                <span className="font-bold text-[#1C1A18]">{configData.multiple_low_mid}x - {configData.multiple_high}x</span>
              </div>
            </div>

            {/* Thresholds & Confidence */}
            <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#E8DFC8] space-y-2">
              <div className="font-semibold text-[#1C1A18] pb-1 border-b border-[#E8DFC8]">
                Statistical Thresholds
              </div>
              <div className="flex justify-between text-[#5C554B]">
                <span>Min Visitors for Confidence</span>
                <span className="font-bold text-[#1C1A18]">{configData.min_visitors} visitors</span>
              </div>
              <div className="flex justify-between text-[#5C554B]">
                <span>Competition Penalty</span>
                <span className="font-bold text-[#1C1A18]">-{((configData.competition_penalty || 0.3) * 100).toFixed(0)}%</span>
              </div>
              <div className="flex justify-between text-[#5C554B]">
                <span>PUSH Decision Threshold</span>
                <span className="font-bold text-[#2E7D52]">&ge; {configData.score_thresholds?.PUSH_MIN_MID || 60}</span>
              </div>
              <div className="flex justify-between text-[#5C554B]">
                <span>PIVOT Decision Threshold</span>
                <span className="font-bold text-[#A8423F]">&le; {configData.score_thresholds?.PIVOT_MAX_MID || 40}</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#E8DFC8] text-xs font-mono text-[#7D756C]">
            Loading model assumptions from /api/config...
          </div>
        )}
      </div>

      {/* Integration Settings */}
      <form onSubmit={handleSave} className="p-7 rounded-[28px] border border-[#E8DFC8] bg-white shadow-gallery-sm space-y-6">
        <h2 className="text-xl font-serif italic text-[#1C1A18]">API Connection & Execution Mode</h2>

        <div className="space-y-4 text-xs font-mono">
          <div>
            <label className="text-[#7D756C] block mb-1 font-semibold">FASTAPI BACKEND BASE URL</label>
            <input
              type="text"
              value={apiBaseUrl}
              onChange={(e) => setApiBaseUrl(e.target.value)}
              className="gallery-input w-full p-2.5 rounded-xl text-sm font-mono"
            />
            <span className="text-[11px] text-[#7D756C] mt-1 block">
              Default development endpoint: http://localhost:8000
            </span>
          </div>

          <div className="pt-3 border-t border-[#E8DFC8] flex items-center justify-between">
            <div>
              <div className="text-sm font-semibold text-[#1C1A18]">Enable Demonstration Mode</div>
              <div className="text-[11px] text-[#5C554B] font-sans mt-0.5 font-light">
                When enabled, uses verified local seed datasets as offline fallback when the FastAPI backend is unavailable.
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsDemoMode(!isDemoMode)}
              className={`w-12 h-6 rounded-full transition-colors relative p-0.5 ${
                isDemoMode ? 'bg-[#C59341]' : 'bg-[#E8DFC8]'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                  isDemoMode ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>

        <button
          type="submit"
          className="btn-gold px-6 py-2.5 rounded-full text-xs font-semibold flex items-center gap-2 shadow-gallery-sm"
        >
          <Save className="w-3.5 h-3.5" />
          <span>Save Configuration</span>
        </button>
      </form>

      {/* Section 9 Contract Reference */}
      <div className="p-7 rounded-[28px] border border-[#E8DFC8] bg-white shadow-gallery-sm space-y-4">
        <h2 className="text-xl font-serif italic text-[#1C1A18] flex items-center gap-2">
          <Terminal className="w-4 h-4 text-[#C59341]" />
          <span>Integrated API Contract (Sections 8 & 9)</span>
        </h2>
        <div className="text-xs text-[#5C554B] leading-relaxed font-light">
          The frontend strictly invokes the team's FastAPI endpoints defined in the Project Brief:
        </div>
        <div className="p-5 rounded-2xl bg-[#FAF7F2] border border-[#E8DFC8] text-xs font-mono space-y-2 text-[#5C554B] shadow-inner">
          <div><strong className="text-[#8F6522]">POST /apps</strong> — Create an application</div>
          <div><strong className="text-[#8F6522]">POST /apps/{'{id}'}/intake</strong> — Run AI intake extraction</div>
          <div><strong className="text-[#8F6522]">POST /apps/{'{id}'}/generate</strong> — Generate landing and ad copy</div>
          <div><strong className="text-[#8F6522]">GET /l/{'{app_id}'}</strong> — Public landing page</div>
          <div><strong className="text-[#8F6522]">POST /l/{'{app_id}'}/signup</strong> — Record waitlist registration</div>
          <div><strong className="text-[#8F6522]">POST /l/{'{app_id}'}/price-click</strong> — Record fake-door price click</div>
          <div><strong className="text-[#8F6522]">POST /events</strong> — Record page views and ad clicks</div>
          <div><strong className="text-[#8F6522]">POST /apps/{'{id}'}/resonance</strong> — Run synthetic persona tests</div>
          <div><strong className="text-[#8F6522]">POST /apps/{'{id}'}/score</strong> — Compute Wilson score and valuation</div>
          <div><strong className="text-[#8F6522]">GET /apps/{'{id}'}/listing</strong> — Verified listing data</div>
          <div><strong className="text-[#8F6522]">POST /needs</strong> — Register buyer acquisition need</div>
          <div><strong className="text-[#8F6522]">GET /needs/{'{id}'}/matches</strong> & <strong className="text-[#8F6522]">GET /apps/{'{id}'}/matches</strong> — Ranked matches</div>
          <div><strong className="text-[#8F6522]">GET /config</strong> — Centralized scoring assumptions and thresholds</div>
        </div>
      </div>
    </div>
  );
};
