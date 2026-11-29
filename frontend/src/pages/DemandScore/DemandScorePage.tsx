import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { api } from '../../api/client';
import { AppValidationResult } from '../../types';
import {
  PieChart,
  ShieldCheck,
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  RefreshCw,
  Sliders,
  Sparkles,
  Info,
  ExternalLink,
} from 'lucide-react';

export const DemandScorePage: React.FC = () => {
  const { activeApp, activeScore, refreshActiveScore } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') === 'validation' ? 'validation' : 'score';
  const [activeTab, setActiveTab] = useState<'score' | 'validation'>(initialTab);

  const [validationData, setValidationData] = useState<AppValidationResult | null>(null);
  const [loadingValidation, setLoadingValidation] = useState(false);
  const [configData, setConfigData] = useState<any>(null);
  const [isComputingScore, setIsComputingScore] = useState(false);

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam === 'validation' && activeTab !== 'validation') {
      setActiveTab('validation');
    } else if (!tabParam && activeTab === 'validation') {
      setActiveTab('score');
    }
  }, [searchParams]);

  const handleSelectTab = (t: 'score' | 'validation') => {
    setActiveTab(t);
    setSearchParams(t === 'validation' ? { tab: 'validation' } : {});
  };

  // Fetch real validation data from backend
  const fetchValidation = async () => {
    if (!activeApp.id) return;
    setLoadingValidation(true);
    try {
      const data = await api.getValidation(activeApp.id);
      setValidationData(data);
    } catch (err) {
      console.warn('Failed to load validation checks:', err);
    } finally {
      setLoadingValidation(false);
    }
  };

  useEffect(() => {
    fetchValidation();
  }, [activeApp.id]);

  // Load assumptions from GET /api/config
  useEffect(() => {
    api.getConfig()
      .then((cfg) => setConfigData(cfg))
      .catch((err) => console.warn('Could not load assumptions:', err));
  }, []);

  const handleRunScore = async () => {
    if (!activeApp.id) return;
    setIsComputingScore(true);
    try {
      await api.computeScore(activeApp.id);
      await refreshActiveScore();
      await fetchValidation();
    } catch (err) {
      console.error('Scoring error:', err);
    } finally {
      setIsComputingScore(false);
    }
  };

  const visitors = activeScore?.inputs?.visitors || 0;
  const isInsufficient = !activeScore || activeScore.is_insufficient_data || visitors < 30;

  return (
    <div className="space-y-8 max-w-7xl">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono text-[#8F6522] bg-[#FAF5ED] border border-[#C59341]/30 mb-2 font-bold">
            <PieChart className="w-3.5 h-3.5 text-[#C59341]" />
            <span>WILSON CONFIDENCE & AUDIT SUITE</span>
          </div>
          <h1 className="font-serif italic text-3xl sm:text-4xl text-[#1C1A18] tracking-tight font-bold">
            Demand Score & Validation Suite
          </h1>
          <p className="text-[#5C554B] text-sm mt-0.5 font-normal">
            Statistical demand evaluation and server-verified empirical integrity checks for{' '}
            <strong className="text-[#1C1A18] font-bold">{activeApp.name}</strong>.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleRunScore}
            disabled={isComputingScore}
            className="btn-gold inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-bold shadow-gallery-sm"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isComputingScore ? 'animate-spin' : ''}`} />
            <span>{isComputingScore ? 'Computing...' : 'Re-compute Score'}</span>
          </button>
        </div>
      </div>

      {/* Tabs: Score vs Validation */}
      <div className="flex items-center gap-2 border-b-2 border-[#E8DFC8] pb-1">
        <button
          onClick={() => handleSelectTab('score')}
          className={`flex items-center gap-2 px-6 py-2.5 rounded-full text-xs font-mono font-bold transition-all ${
            activeTab === 'score'
              ? 'bg-[#1C1A18] text-[#FAF7F2] shadow-sm'
              : 'text-[#7D756C] hover:text-[#1C1A18] bg-[#FAF7F2]'
          }`}
        >
          <PieChart className="w-3.5 h-3.5" />
          <span>Demand Score & Bands</span>
        </button>
        <button
          onClick={() => handleSelectTab('validation')}
          className={`flex items-center gap-2 px-6 py-2.5 rounded-full text-xs font-mono font-bold transition-all ${
            activeTab === 'validation'
              ? 'bg-[#1C1A18] text-[#FAF7F2] shadow-sm'
              : 'text-[#7D756C] hover:text-[#1C1A18] bg-[#FAF7F2]'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Validator Tester (Integrity Checks)</span>
          {validationData && (
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase ${
                validationData.status === 'valid'
                  ? 'bg-[#2E7D52] text-white'
                  : validationData.status === 'conditional'
                  ? 'bg-[#C59341] text-white'
                  : 'bg-[#A8423F] text-white'
              }`}
            >
              {validationData.status}
            </span>
          )}
        </button>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          TAB 1: DEMAND SCORE
         ───────────────────────────────────────────────────────────── */}
      {activeTab === 'score' && (
        <div className="space-y-8">
          {/* Insufficient Data State Banner */}
          {isInsufficient && (
            <div className="p-6 rounded-[28px] border border-[#C59341]/60 bg-[#FAF5ED] text-[#1C1A18] shadow-gallery-sm space-y-3">
              <div className="flex items-center gap-3">
                <AlertCircle className="w-6 h-6 text-[#C59341] shrink-0" />
                <h2 className="text-lg font-serif italic text-[#1C1A18] font-bold">
                  Insufficient Data State Active
                </h2>
              </div>
              <p className="text-xs text-[#5C554B] leading-relaxed max-w-2xl font-normal">
                To guarantee mathematical rigor and prevent vanity ratings, TractionLab requires at least 30 unique visitors before computing a numerical Demand Score. Your application currently has logged{' '}
                <strong className="text-[#1C1A18] font-bold">{visitors}/30 unique visitors</strong>.
              </p>
              <div className="pt-2 flex items-center gap-3">
                <Link
                  to="/studio"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full btn-gold font-bold text-xs shadow-gallery-sm"
                >
                  <span>Deploy Ad Variants in Studio</span>
                  <ArrowRight className="w-3.5 h-3.5 text-white" />
                </Link>
                <Link
                  to={`/l/${activeApp.id}`}
                  target="_blank"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full btn-gallery-secondary font-bold text-xs shadow-gallery-sm"
                >
                  <span>Open Public Test Page</span>
                  <ExternalLink className="w-3.5 h-3.5 text-[#C59341]" />
                </Link>
              </div>
            </div>
          )}

          {/* Main Score & Recommendation Card */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-center">
            {/* Circular Gauge */}
            <div className="p-8 rounded-[28px] border border-[#E8DFC8] bg-white shadow-gallery-elevated flex flex-col items-center justify-center text-center relative overflow-hidden min-h-[380px]">
              <div className="relative w-56 h-56 flex items-center justify-center my-2">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" r="42" fill="none" stroke="#E8DFC8" strokeWidth="6" />
                  {!isInsufficient && activeScore && (
                    <circle
                      cx="50"
                      cy="50"
                      r="42"
                      fill="none"
                      stroke="#C59341"
                      strokeWidth="6"
                      strokeDasharray="264"
                      strokeDashoffset={264 - (264 * activeScore.score_mid) / 100}
                      strokeLinecap="round"
                    />
                  )}
                </svg>

                <div className="absolute w-40 h-40 rounded-full bg-[#FAF7F2] border border-[#E8DFC8] shadow-inner flex flex-col items-center justify-center p-3">
                  <span className="text-[10px] font-mono text-[#7D756C] uppercase tracking-wider font-semibold">
                    DEMAND SCORE
                  </span>
                  <div className="text-5xl font-serif italic text-[#1C1A18] mt-1 font-bold">
                    {isInsufficient ? '—' : activeScore?.score_mid}
                  </div>
                  <span className="text-[11px] font-mono text-[#8F6522] mt-1 font-bold">
                    {isInsufficient
                      ? 'Insufficient Data'
                      : `Band: ${activeScore?.score_low} – ${activeScore?.score_high}`}
                  </span>
                </div>
              </div>

              <div className="text-xs font-mono text-[#7D756C] mt-2">
                Confidence:{' '}
                <span className="font-bold text-[#1C1A18]">
                  {isInsufficient ? 'Low (<30 visitors)' : activeScore?.confidence}
                </span>
              </div>
            </div>

            {/* Recommendation & Breakdown */}
            <div className="lg:col-span-2 p-8 rounded-[28px] border border-[#E8DFC8] bg-white shadow-gallery-sm space-y-6">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-[#7D756C] font-semibold">
                  ALGORITHMIC RECOMMENDATION
                </span>
                <div className="flex items-center gap-3 mt-1">
                  <h2 className="text-2xl font-serif italic text-[#1C1A18] font-bold">
                    {activeScore?.recommendation || 'Testing in Progress'}
                  </h2>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-mono font-bold ${
                      activeScore?.recommendation === 'Push'
                        ? 'bg-[#E8F0E6] text-[#2E7D52]'
                        : activeScore?.recommendation === 'Pivot'
                        ? 'bg-[#FAF0F0] text-[#A8423F]'
                        : 'bg-[#FAF5ED] text-[#8F6522]'
                    }`}
                  >
                    {activeScore?.confidence || 'Pending'} Confidence
                  </span>
                </div>
                <p className="text-xs text-[#5C554B] mt-2 leading-relaxed font-light">
                  {activeScore?.recommendation_reason ||
                    'Collect more traffic to allow our multi-signal algorithm to evaluate buyer intent.'}
                </p>
              </div>

              {/* 4 Signals Bar */}
              <div className="space-y-3 pt-2 border-t border-[#E8DFC8]">
                <h4 className="text-xs font-mono uppercase tracking-wider text-[#7D756C] font-semibold">
                  Component Signal Breakdown
                </h4>
                {activeScore?.components && (
                  <div className="grid grid-cols-2 gap-3 text-xs font-mono">
                    <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E8DFC8]">
                      <div className="flex justify-between text-[#7D756C]">
                        <span>Real Intent (40%)</span>
                        <span className="font-bold text-[#1C1A18]">
                          {activeScore.components.real_intent.contribution} pts
                        </span>
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E8DFC8]">
                      <div className="flex justify-between text-[#7D756C]">
                        <span>Willingness to Pay (30%)</span>
                        <span className="font-bold text-[#1C1A18]">
                          {activeScore.components.willingness_to_pay.contribution} pts
                        </span>
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E8DFC8]">
                      <div className="flex justify-between text-[#7D756C]">
                        <span>Market Pull (20%)</span>
                        <span className="font-bold text-[#1C1A18]">
                          {activeScore.components.market_pull.contribution} pts
                        </span>
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E8DFC8]">
                      <div className="flex justify-between text-[#7D756C]">
                        <span>Message Resonance (10%)</span>
                        <span className="font-bold text-[#1C1A18]">
                          {activeScore.components.message_resonance.contribution} pts
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Model Assumptions Panel */}
          {configData && (
            <div className="p-7 rounded-[28px] border border-[#E8DFC8] bg-white shadow-gallery-sm space-y-4">
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-[#C59341]" />
                <h3 className="text-lg font-serif italic text-[#1C1A18] font-bold">
                  Mathematical Assumptions & Parameters (GET /api/config)
                </h3>
              </div>
              <p className="text-xs text-[#5C554B]">
                Open mathematical constants governing confidence bands, decision thresholds, and financial models:
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono pt-1">
                <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E8DFC8]">
                  <span className="text-[10px] text-[#7D756C] block uppercase">MIN VISITORS</span>
                  <span className="font-bold text-[#1C1A18]">{configData.min_visitors} visitors</span>
                </div>
                <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E8DFC8]">
                  <span className="text-[10px] text-[#7D756C] block uppercase">K-FACTOR DECAY</span>
                  <span className="font-bold text-[#1C1A18]">{configData.k_factor}</span>
                </div>
                <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E8DFC8]">
                  <span className="text-[10px] text-[#7D756C] block uppercase">PRE-REV DISCOUNT</span>
                  <span className="font-bold text-[#1C1A18]">
                    {((configData.pre_revenue_discount || 0.5) * 100).toFixed(0)}%
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E8DFC8]">
                  <span className="text-[10px] text-[#7D756C] block uppercase">VALUATION MULTIPLES</span>
                  <span className="font-bold text-[#1C1A18]">
                    {configData.multiple_low_mid}x – {configData.multiple_high}x
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          TAB 2: VALIDATOR TESTER (Real Server-Side Integrity Checks)
         ───────────────────────────────────────────────────────────── */}
      {activeTab === 'validation' && (
        <div className="space-y-6">
          {/* Header Bar */}
          <div className="p-7 rounded-[28px] border border-[#E8DFC8] bg-white shadow-gallery-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <span className="px-3 py-1 rounded-full badge-olive text-[10px] font-mono uppercase font-bold tracking-wider">
                  SERVER-SIDE AUDIT RUNNER
                </span>
                <span className="text-xs font-mono font-bold text-[#526647]">
                  ● REAL DATABASE TELEMETRY
                </span>
              </div>
              <h2 className="text-2xl font-serif italic text-[#1C1A18] font-bold">
                Empirical Validation Protocol
              </h2>
              <p className="text-xs text-[#5C554B] mt-0.5 max-w-xl font-light">
                Every check is computed directly from live database tables (<span className="font-mono text-[#8F6522]">events</span>, <span className="font-mono text-[#8F6522]">variants</span>, <span className="font-mono text-[#8F6522]">waitlist</span>). No simulated or fake animations.
              </p>
            </div>

            <div className="flex items-center gap-4 shrink-0">
              <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#E8DFC8] text-center">
                <span className="text-[10px] font-mono text-[#7D756C] block uppercase">TEST INTEGRITY</span>
                <span className="text-3xl font-serif italic font-bold text-[#1C1A18]">
                  {validationData?.validity_percentage || 0}%
                </span>
              </div>
              <button
                onClick={fetchValidation}
                className="btn-gallery-secondary p-3 rounded-2xl shadow-sm text-[#7D756C] hover:text-[#1C1A18]"
                title="Re-run validation check suite"
              >
                <RefreshCw className={`w-4 h-4 ${loadingValidation ? 'animate-spin text-[#C59341]' : ''}`} />
              </button>
            </div>
          </div>

          {/* Checks Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {validationData?.checks.map((check) => (
              <div
                key={check.id}
                className={`p-6 rounded-[24px] border transition-all ${
                  check.status === 'pass'
                    ? 'bg-white border-[#E8DFC8]'
                    : check.status === 'warn'
                    ? 'bg-[#FAF5ED] border-[#C59341]/60'
                    : 'bg-[#FAF0F0] border-[#A8423F]/40'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    {check.status === 'pass' ? (
                      <CheckCircle2 className="w-5 h-5 text-[#2E7D52] shrink-0" />
                    ) : check.status === 'warn' ? (
                      <AlertTriangle className="w-5 h-5 text-[#C59341] shrink-0" />
                    ) : (
                      <XCircle className="w-5 h-5 text-[#A8423F] shrink-0" />
                    )}
                    <h4 className="font-display font-bold text-sm text-[#1C1A18]">{check.label}</h4>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase ${
                      check.status === 'pass'
                        ? 'bg-[#E8F0E6] text-[#2E7D52]'
                        : check.status === 'warn'
                        ? 'bg-[#FDF0D5] text-[#8F6522]'
                        : 'bg-[#FBE8E8] text-[#A8423F]'
                    }`}
                  >
                    {check.status}
                  </span>
                </div>
                <p className="text-xs text-[#5C554B] leading-relaxed font-light pl-7">
                  {check.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
