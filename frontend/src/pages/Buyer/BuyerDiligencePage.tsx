import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { api } from '../../api/client';
import { AppProduct, DemandScoreResult, AppValidationResult } from '../../types';
import {
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Scale,
  Sparkles,
  TrendingUp,
  DollarSign,
  Users2,
  ExternalLink,
  Loader2,
  Layers,
  ArrowRight,
  Bookmark,
  Check,
} from 'lucide-react';

export const BuyerDiligencePage: React.FC = () => {
  const { allApps, currentUser } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialAppId = searchParams.get('appId') || allApps[0]?.id || 'app-strong-demand';

  const [activeAppId, setActiveAppId] = useState<string>(initialAppId);
  const [activeApp, setActiveApp] = useState<AppProduct | null>(null);
  const [scoreData, setScoreData] = useState<DemandScoreResult | null>(null);
  const [validationData, setValidationData] = useState<AppValidationResult | null>(null);
  const [loading, setLoading] = useState(true);

  // Comparison State (up to 3 apps)
  const [compareMode, setCompareMode] = useState(false);
  const [selectedForCompare, setSelectedForCompare] = useState<string[]>(
    allApps.slice(0, 3).map((a) => a.id)
  );
  const [compareData, setCompareData] = useState<
    Array<{
      app: AppProduct;
      score: DemandScoreResult | null;
      validation: AppValidationResult | null;
    }>
  >([]);
  const [loadingCompare, setLoadingCompare] = useState(false);

  useEffect(() => {
    const urlAppId = searchParams.get('appId');
    if (urlAppId && allApps.some((a) => a.id === urlAppId)) {
      setActiveAppId(urlAppId);
    }
  }, [searchParams, allApps]);

  useEffect(() => {
    const app = allApps.find((a) => a.id === activeAppId);
    if (app) setActiveApp(app);
  }, [activeAppId, allApps]);

  useEffect(() => {
    if (!activeAppId) return;
    const fetchDiligence = async () => {
      try {
        setLoading(true);
        const [val, score] = await Promise.all([
          api.getValidation(activeAppId).catch(() => null),
          api.calculateScore(activeAppId).catch(() => null),
        ]);
        setValidationData(val);
        setScoreData(score);
      } catch (err) {
        console.error('Failed to load diligence data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchDiligence();
  }, [activeAppId]);

  // Load comparison data when compareMode is enabled
  useEffect(() => {
    if (!compareMode || selectedForCompare.length === 0) return;
    const fetchCompare = async () => {
      try {
        setLoadingCompare(true);
        const results = await Promise.all(
          selectedForCompare.map(async (id) => {
            const app = allApps.find((a) => a.id === id);
            if (!app) return null;
            const [val, score] = await Promise.all([
              api.getValidation(id).catch(() => null),
              api.calculateScore(id).catch(() => null),
            ]);
            return { app, score, validation: val };
          })
        );
        setCompareData(results.filter(Boolean) as any);
      } catch (err) {
        console.error('Failed to load comparison data:', err);
      } finally {
        setLoadingCompare(false);
      }
    };
    fetchCompare();
  }, [compareMode, selectedForCompare, allApps]);

  const toggleCompareApp = (id: string) => {
    if (selectedForCompare.includes(id)) {
      if (selectedForCompare.length <= 1) return; // Keep at least 1
      setSelectedForCompare(selectedForCompare.filter((item) => item !== id));
    } else {
      if (selectedForCompare.length >= 3) {
        // Replace oldest or keep max 3
        setSelectedForCompare([...selectedForCompare.slice(1), id]);
      } else {
        setSelectedForCompare([...selectedForCompare, id]);
      }
    }
  };

  const getStatusIcon = (status: 'pass' | 'warn' | 'fail') => {
    switch (status) {
      case 'pass':
        return <CheckCircle2 className="w-4 h-4 text-[#2E7D52]" />;
      case 'warn':
        return <AlertTriangle className="w-4 h-4 text-[#C59341]" />;
      case 'fail':
        return <XCircle className="w-4 h-4 text-[#A8423F]" />;
    }
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono text-[#3F4F37] badge-olive mb-2">
            <ShieldCheck className="w-3.5 h-3.5 text-[#526647]" />
            <span>M&A AUDIT & EMPIRICAL EVIDENCE</span>
          </div>
          <h1 className="font-serif italic text-3xl sm:text-4xl text-[#1C1A18] tracking-tight">
            Due Diligence & Verification Suite
          </h1>
          <p className="text-[#5C554B] text-sm mt-0.5 font-light">
            Audit statistical Wilson demand scores, cryptographic fake-door compliance, and compare multiple targets.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setCompareMode(!compareMode)}
            className={`px-5 py-2.5 rounded-full text-xs font-semibold flex items-center gap-2 shadow-gallery-sm transition-all ${
              compareMode ? 'btn-gold' : 'btn-gallery-secondary'
            }`}
          >
            <Scale className="w-3.5 h-3.5" />
            <span>{compareMode ? 'Exit Comparison Mode' : 'Compare Targets (Up to 3)'}</span>
          </button>
        </div>
      </div>

      {/* Target Selector Bar (when not in compare mode) */}
      {!compareMode && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-white border border-[#E8DFC8] shadow-gallery-sm">
          <div className="flex items-center gap-2 text-xs font-mono text-[#5C554B]">
            <span>AUDITING TARGET:</span>
            <select
              value={activeAppId}
              onChange={(e) => {
                setActiveAppId(e.target.value);
                setSearchParams({ appId: e.target.value });
              }}
              className="gallery-input px-3.5 py-1.5 rounded-xl text-xs font-medium text-[#1C1A18]"
            >
              {allApps.map((app) => (
                <option key={app.id} value={app.id}>
                  {app.name} ({app.category || 'General'})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <Link
              to={`/apps/${activeAppId}/listing`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FAF5ED] border border-[#C59341]/30 text-[#8F6522] font-semibold hover:bg-[#FAF0E0] transition-colors"
            >
              <span>Inspect Public Listing</span>
              <ExternalLink className="w-3 h-3" />
            </Link>
            <Link
              to={`/buyer/valuation?appId=${activeAppId}`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full btn-olive text-[11px] font-semibold"
            >
              <span>Open Valuation Model</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>
      )}

      {/* SIDE-BY-SIDE COMPARISON VIEW */}
      {compareMode ? (
        <div className="space-y-6">
          {/* Target selector pills for comparison */}
          <div className="p-5 rounded-2xl bg-white border border-[#E8DFC8] shadow-gallery-sm space-y-3">
            <div className="text-xs font-mono text-[#7D756C] font-semibold uppercase">
              SELECT UP TO 3 TARGETS TO COMPARE ({selectedForCompare.length}/3 SELECTED):
            </div>
            <div className="flex flex-wrap gap-2">
              {allApps.map((app) => {
                const isSelected = selectedForCompare.includes(app.id);
                return (
                  <button
                    key={app.id}
                    type="button"
                    onClick={() => toggleCompareApp(app.id)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-medium flex items-center gap-1.5 border transition-all ${
                      isSelected
                        ? 'bg-[#FAF5ED] text-[#8F6522] border-[#C59341] font-bold shadow-sm'
                        : 'bg-[#FAF7F2] text-[#5C554B] border-[#E8DFC8] hover:border-[#C59341]/50'
                    }`}
                  >
                    {isSelected && <Check className="w-3 h-3 text-[#C59341]" />}
                    <span>{app.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {loadingCompare ? (
            <div className="py-16 flex flex-col items-center justify-center text-[#7D756C]">
              <Loader2 className="w-7 h-7 animate-spin text-[#C59341] mb-2" />
              <span className="text-xs font-mono">Synthesizing comparison matrix...</span>
            </div>
          ) : (
            <div className="p-7 rounded-[28px] border border-[#E8DFC8] bg-white shadow-gallery-sm overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#E8DFC8] text-[#7D756C] font-mono text-[10px] uppercase">
                    <th className="py-3 px-4 w-48">Audit Metric</th>
                    {compareData.map((cd) => (
                      <th key={cd.app.id} className="py-3 px-4 min-w-[200px]">
                        <div className="font-serif italic text-base text-[#1C1A18] font-bold">
                          {cd.app.name}
                        </div>
                        <div className="text-[10px] font-mono text-[#7D756C]">
                          {cd.app.category || 'General'}
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8DFC8]/60 font-sans">
                  {/* Demand Score */}
                  <tr>
                    <td className="py-3.5 px-4 font-mono font-semibold text-[#7D756C]">
                      DEMAND SCORE
                    </td>
                    {compareData.map((cd) => (
                      <td key={cd.app.id} className="py-3.5 px-4">
                        <span className="font-bold text-lg font-mono text-[#1C1A18]">
                          {cd.score?.demand_score_mid ?? '—'}
                        </span>
                        <span className="text-[#7D756C]"> / 100</span>
                      </td>
                    ))}
                  </tr>

                  {/* Confidence Interval */}
                  <tr>
                    <td className="py-3.5 px-4 font-mono font-semibold text-[#7D756C]">
                      WILSON CONFIDENCE BAND
                    </td>
                    {compareData.map((cd) => (
                      <td key={cd.app.id} className="py-3.5 px-4 font-mono text-xs">
                        <span className="font-semibold text-[#1C1A18]">
                          {cd.score ? `[${cd.score.score_low} – ${cd.score.score_high}]` : '—'}
                        </span>
                        <span className="text-[#7D756C] ml-1">
                          ({cd.score?.confidence_band || 'Standard'})
                        </span>
                      </td>
                    ))}
                  </tr>

                  {/* Visitors & Signups */}
                  <tr>
                    <td className="py-3.5 px-4 font-mono font-semibold text-[#7D756C]">
                      TRAFFIC & WAITLIST SIGNUPS
                    </td>
                    {compareData.map((cd) => (
                      <td key={cd.app.id} className="py-3.5 px-4 font-mono">
                        <span className="text-[#1C1A18] font-bold">
                          {cd.app.signups || 0} signups
                        </span>
                        <span className="text-[#7D756C] ml-1">
                          / {cd.app.visitors || 0} visitors
                        </span>
                        <div className="text-[11px] text-[#2E7D52] font-semibold">
                          {(
                            ((cd.app.signups || 0) / Math.max(1, cd.app.visitors || 1)) *
                            100
                          ).toFixed(1)}
                          % conversion
                        </div>
                      </td>
                    ))}
                  </tr>

                  {/* Fake Door Price Clicks */}
                  <tr>
                    <td className="py-3.5 px-4 font-mono font-semibold text-[#7D756C]">
                      INTENT PRICE CLICKS
                    </td>
                    {compareData.map((cd) => (
                      <td key={cd.app.id} className="py-3.5 px-4 font-mono">
                        <span className="font-bold text-[#8F6522]">
                          {cd.app.price_clicks || 0} clicks
                        </span>
                        <span className="text-[#7D756C] text-[11px] block">
                          at ${cd.app.price || 499}/mo
                        </span>
                      </td>
                    ))}
                  </tr>

                  {/* Validation Integrity */}
                  <tr>
                    <td className="py-3.5 px-4 font-mono font-semibold text-[#7D756C]">
                      VALIDATION INTEGRITY
                    </td>
                    {compareData.map((cd) => (
                      <td key={cd.app.id} className="py-3.5 px-4">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-mono font-bold ${
                            (cd.validation?.validity_percentage ?? 0) >= 80
                              ? 'bg-[#E8F0E6] text-[#2E7D52]'
                              : 'bg-[#FAF5ED] text-[#8F6522]'
                          }`}
                        >
                          {cd.validation?.validity_percentage ?? 0}% Certified
                        </span>
                        <span className="text-[10px] text-[#7D756C] block mt-1">
                          {cd.validation?.checks.filter((c) => c.status === 'pass').length || 0} of{' '}
                          {cd.validation?.checks.length || 8} checks passed
                        </span>
                      </td>
                    ))}
                  </tr>

                  {/* Valuation Bracket */}
                  <tr>
                    <td className="py-3.5 px-4 font-mono font-semibold text-[#7D756C]">
                      VALUATION BRACKET
                    </td>
                    {compareData.map((cd) => (
                      <td key={cd.app.id} className="py-3.5 px-4 font-mono">
                        <span className="font-bold text-[#1C1A18] text-sm">
                          ${((cd.score?.value_mid || 0) * 0.012).toLocaleString(undefined, {
                            maximumFractionDigits: 0,
                          })}
                        </span>
                        <span className="text-[#7D756C] block text-[10px]">
                          Range: ${(
                            (cd.score?.value_low || 0) * 0.012
                          ).toLocaleString(undefined, { maximumFractionDigits: 0 })} – $
                          {((cd.score?.value_high || 0) * 0.012).toLocaleString(undefined, {
                            maximumFractionDigits: 0,
                          })}
                        </span>
                      </td>
                    ))}
                  </tr>

                  {/* Recommendation */}
                  <tr>
                    <td className="py-3.5 px-4 font-mono font-semibold text-[#7D756C]">
                      DECISION RECOMMENDATION
                    </td>
                    {compareData.map((cd) => (
                      <td key={cd.app.id} className="py-3.5 px-4">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-mono font-bold uppercase ${
                            cd.score?.recommendation === 'PUSH'
                              ? 'bg-[#E8F0E6] text-[#2E7D52]'
                              : cd.score?.recommendation === 'PIVOT'
                              ? 'bg-[#FAF0F0] text-[#A8423F]'
                              : 'bg-[#FAF5ED] text-[#8F6522]'
                          }`}
                        >
                          {cd.score?.recommendation || 'VALIDATE'}
                        </span>
                      </td>
                    ))}
                  </tr>

                  {/* Actions */}
                  <tr>
                    <td className="py-3.5 px-4 font-mono font-semibold text-[#7D756C]">
                      ACTIONS
                    </td>
                    {compareData.map((cd) => (
                      <td key={cd.app.id} className="py-3.5 px-4">
                        <div className="flex flex-col gap-2">
                          <Link
                            to={`/buyer/valuation?appId=${cd.app.id}`}
                            className="btn-olive px-3 py-1.5 rounded-full text-xs font-semibold text-center"
                          >
                            Valuation Model
                          </Link>
                          <Link
                            to={`/apps/${cd.app.id}/listing`}
                            className="btn-gallery-secondary px-3 py-1.5 rounded-full text-xs font-semibold text-center"
                          >
                            Inspect Listing
                          </Link>
                        </div>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        /* SINGLE APP DUE DILIGENCE DEEP DIVE */
        <div className="space-y-8">
          {/* Top Score & Summary Banner */}
          <div className="p-7 rounded-[28px] border border-[#E8DFC8] bg-white shadow-gallery-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-[#FAF5ED] text-[#8F6522] border border-[#C59341]/30">
                  {activeApp?.category || 'General'}
                </span>
                <span className="text-xs text-[#7D756C] font-mono">
                  Target ID: {activeApp?.id}
                </span>
              </div>
              <h2 className="text-2xl font-serif italic text-[#1C1A18] font-bold">
                {activeApp?.name}
              </h2>
              <p className="text-xs text-[#5C554B] max-w-2xl leading-relaxed font-light">
                {activeApp?.pitch || 'No pitch provided.'}
              </p>
            </div>

            <div className="flex items-center gap-6 shrink-0 bg-[#FAF7F2] p-5 rounded-2xl border border-[#E8DFC8]">
              <div>
                <div className="text-[10px] font-mono uppercase text-[#7D756C] font-semibold">
                  WILSON DEMAND SCORE
                </div>
                <div className="text-3xl font-bold font-mono text-[#1C1A18] mt-0.5">
                  {loading ? '—' : scoreData?.demand_score_mid ?? '—'}
                  <span className="text-xs text-[#7D756C] font-normal"> / 100</span>
                </div>
                <div className="text-[11px] font-mono text-[#526647] font-semibold mt-0.5">
                  {scoreData?.confidence_band || 'Empirical'} Band
                </div>
              </div>

              <div className="w-px h-12 bg-[#E8DFC8]" />

              <div>
                <div className="text-[10px] font-mono uppercase text-[#7D756C] font-semibold">
                  VALIDATION INTEGRITY
                </div>
                <div className="text-3xl font-bold font-mono text-[#2E7D52] mt-0.5">
                  {loading ? '—' : `${validationData?.validity_percentage ?? 0}%`}
                </div>
                <div className="text-[11px] font-mono text-[#7D756C] mt-0.5">
                  Server Authenticated
                </div>
              </div>
            </div>
          </div>

          {/* Verification Checks Grid (Real DB checks) */}
          <div className="p-7 rounded-[28px] border border-[#E8DFC8] bg-white shadow-gallery-sm space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase bg-[#F3EFE6] text-[#6E6557] border border-[#E8DFC8] mb-1 font-semibold">
                  <ShieldCheck className="w-3 h-3 text-[#526647]" />
                  <span>DATABASE AUDIT CHECKS</span>
                </div>
                <h3 className="text-xl font-serif italic text-[#1C1A18]">Integrity & Validation Evidence</h3>
                <p className="text-xs text-[#5C554B] mt-0.5 font-light">
                  Evaluated in real-time by FastAPI server-side heuristics against the events and applications tables.
                </p>
              </div>
            </div>

            {loading ? (
              <div className="py-8 flex flex-col items-center justify-center text-[#7D756C]">
                <Loader2 className="w-6 h-6 animate-spin text-[#C59341] mb-2" />
                <span className="text-xs font-mono">Running live database audit...</span>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {validationData?.checks.map((check) => (
                  <div
                    key={check.id}
                    className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#E8DFC8] flex items-start gap-3.5"
                  >
                    <div className="mt-0.5 shrink-0">{getStatusIcon(check.status)}</div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-[#1C1A18]">
                          {check.label}
                        </span>
                        <span
                          className={`text-[9px] font-mono uppercase px-2 py-0.5 rounded-full font-bold ${
                            check.status === 'pass'
                              ? 'bg-[#E8F0E6] text-[#2E7D52]'
                              : check.status === 'warn'
                              ? 'bg-[#FAF5ED] text-[#8F6522]'
                              : 'bg-[#FAF0F0] text-[#A8423F]'
                          }`}
                        >
                          {check.status}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#5C554B] leading-relaxed font-sans">
                        {check.detail}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Component Scores Breakdown */}
          {scoreData?.components && (
            <div className="p-7 rounded-[28px] border border-[#E8DFC8] bg-white shadow-gallery-sm space-y-4">
              <h3 className="text-xl font-serif italic text-[#1C1A18]">Component Score Vectors</h3>
              <p className="text-xs text-[#5C554B] font-light">
                Relative contribution across conversion, willingness-to-pay, outreach, and synthetic persona resonance.
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2">
                {Object.entries(scoreData.components).map(([key, val]) => (
                  <div
                    key={key}
                    className="p-3.5 rounded-2xl bg-[#FAF7F2] border border-[#E8DFC8] text-center"
                  >
                    <div className="text-[10px] font-mono uppercase text-[#7D756C] font-semibold truncate">
                      {key.replace('_', ' ')}
                    </div>
                    <div className="text-xl font-bold font-mono text-[#1C1A18] mt-1">
                      {typeof val === 'number' ? val.toFixed(1) : val}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
