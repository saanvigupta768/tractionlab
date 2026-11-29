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
  ExternalLink,
  Loader2,
  ArrowRight,
  Check,
} from 'lucide-react';

const inr = (n: number | undefined | null) =>
  `₹${(n ?? 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

const scoreText = (s: DemandScoreResult | null | undefined) => {
  if (!s) return '—';
  if (s.is_insufficient_data) return 'Insufficient data';
  return String(s.score_mid);
};

const bandText = (s: DemandScoreResult | null | undefined) => {
  if (!s) return '—';
  if (s.is_insufficient_data) return 'Fewer than 30 visitors';
  return `[${s.score_low} – ${s.score_high}] (${s.confidence} confidence)`;
};

type CompareRow = {
  app: AppProduct;
  score: DemandScoreResult | null;
  validation: AppValidationResult | null;
};

export const BuyerDiligencePage: React.FC = () => {
  const { allApps } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();

  const [activeAppId, setActiveAppId] = useState<string>(
    searchParams.get('appId') || allApps[0]?.id || ''
  );
  const [activeApp, setActiveApp] = useState<AppProduct | null>(null);
  const [scoreData, setScoreData] = useState<DemandScoreResult | null>(null);
  const [validationData, setValidationData] = useState<AppValidationResult | null>(null);
  const [loading, setLoading] = useState(true);

  const [compareMode, setCompareMode] = useState(false);
  const [selectedForCompare, setSelectedForCompare] = useState<string[]>([]);
  const [compareData, setCompareData] = useState<CompareRow[]>([]);
  const [loadingCompare, setLoadingCompare] = useState(false);

  // Pick a default app once apps have loaded
  useEffect(() => {
    if (!activeAppId && allApps.length > 0) {
      setActiveAppId(allApps[0].id);
    }
    if (selectedForCompare.length === 0 && allApps.length > 0) {
      setSelectedForCompare(allApps.slice(0, 3).map((a) => a.id));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allApps]);

  useEffect(() => {
    const urlAppId = searchParams.get('appId');
    if (urlAppId && allApps.some((a) => a.id === urlAppId)) {
      setActiveAppId(urlAppId);
    }
  }, [searchParams, allApps]);

  useEffect(() => {
    const app = allApps.find((a) => a.id === activeAppId);
    setActiveApp(app || null);
  }, [activeAppId, allApps]);

  // Read the latest saved score (does NOT recompute) + live validation checks
  useEffect(() => {
    if (!activeAppId) {
      setLoading(false);
      return;
    }
    const fetchDiligence = async () => {
      try {
        setLoading(true);
        const [val, score] = await Promise.all([
          api.getValidation(activeAppId).catch(() => null),
          api
            .getPublicListing(activeAppId)
            .then((l) => l.score)
            .catch(() => null),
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
              api
                .getPublicListing(id)
                .then((l) => l.score)
                .catch(() => null),
            ]);
            return { app, score, validation: val } as CompareRow;
          })
        );
        setCompareData(results.filter(Boolean) as CompareRow[]);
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
      if (selectedForCompare.length <= 1) return;
      setSelectedForCompare(selectedForCompare.filter((item) => item !== id));
    } else if (selectedForCompare.length >= 3) {
      setSelectedForCompare([...selectedForCompare.slice(1), id]);
    } else {
      setSelectedForCompare([...selectedForCompare, id]);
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

  if (allApps.length === 0) {
    return (
      <div className="max-w-3xl mx-auto py-20 text-center text-[#5C554B]">
        <ShieldCheck className="w-8 h-8 mx-auto mb-3 text-[#526647]" />
        <h1 className="font-serif italic text-2xl text-[#1C1A18]">No apps to audit yet</h1>
        <p className="text-sm mt-1 font-light">
          Apps listed on the marketplace will appear here with their test evidence.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono text-[#3F4F37] badge-olive mb-2">
            <ShieldCheck className="w-3.5 h-3.5 text-[#526647]" />
            <span>EVIDENCE REVIEW</span>
          </div>
          <h1 className="font-serif italic text-3xl sm:text-4xl text-[#1C1A18] tracking-tight">
            Due Diligence
          </h1>
          <p className="text-[#5C554B] text-sm mt-0.5 font-light">
            Review the demand score and its confidence band, the raw test numbers, and the
            integrity checks for each app. Compare up to 3 apps side by side.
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
            <span>{compareMode ? 'Exit comparison' : 'Compare (up to 3)'}</span>
          </button>
        </div>
      </div>

      {/* Target selector (single mode) */}
      {!compareMode && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-white border border-[#E8DFC8] shadow-gallery-sm">
          <div className="flex items-center gap-2 text-xs font-mono text-[#5C554B]">
            <span>REVIEWING:</span>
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
              <span>Public listing</span>
              <ExternalLink className="w-3 h-3" />
            </Link>
            <Link
              to={`/buyer/valuation?appId=${activeAppId}`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full btn-olive text-[11px] font-semibold"
            >
              <span>Open valuation</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>
      )}

      {compareMode ? (
        <div className="space-y-6">
          <div className="p-5 rounded-2xl bg-white border border-[#E8DFC8] shadow-gallery-sm space-y-3">
            <div className="text-xs font-mono text-[#7D756C] font-semibold uppercase">
              Select up to 3 apps to compare ({selectedForCompare.length}/3 selected):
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
              <span className="text-xs font-mono">Loading comparison...</span>
            </div>
          ) : (
            <div className="p-7 rounded-[28px] border border-[#E8DFC8] bg-white shadow-gallery-sm overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#E8DFC8] text-[#7D756C] font-mono text-[10px] uppercase">
                    <th className="py-3 px-4 w-48">Metric</th>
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
                  <tr>
                    <td className="py-3.5 px-4 font-mono font-semibold text-[#7D756C]">
                      DEMAND SCORE
                    </td>
                    {compareData.map((cd) => (
                      <td key={cd.app.id} className="py-3.5 px-4">
                        <span className="font-bold text-lg font-mono text-[#1C1A18]">
                          {scoreText(cd.score)}
                        </span>
                        {cd.score && !cd.score.is_insufficient_data && (
                          <span className="text-[#7D756C]"> / 100</span>
                        )}
                      </td>
                    ))}
                  </tr>

                  <tr>
                    <td className="py-3.5 px-4 font-mono font-semibold text-[#7D756C]">
                      SCORE BAND (WILSON)
                    </td>
                    {compareData.map((cd) => (
                      <td key={cd.app.id} className="py-3.5 px-4 font-mono text-xs">
                        <span className="font-semibold text-[#1C1A18]">{bandText(cd.score)}</span>
                      </td>
                    ))}
                  </tr>

                  <tr>
                    <td className="py-3.5 px-4 font-mono font-semibold text-[#7D756C]">
                      VISITORS & SIGNUPS
                    </td>
                    {compareData.map((cd) => {
                      const v = cd.score?.inputs.visitors ?? 0;
                      const s = cd.score?.inputs.signups ?? 0;
                      return (
                        <td key={cd.app.id} className="py-3.5 px-4 font-mono">
                          {cd.score ? (
                            <>
                              <span className="text-[#1C1A18] font-bold">{s} signups</span>
                              <span className="text-[#7D756C] ml-1">/ {v} visitors</span>
                              <div className="text-[11px] text-[#2E7D52] font-semibold">
                                {v > 0 ? ((s / v) * 100).toFixed(1) : '0.0'}% conversion
                              </div>
                            </>
                          ) : (
                            '—'
                          )}
                        </td>
                      );
                    })}
                  </tr>

                  <tr>
                    <td className="py-3.5 px-4 font-mono font-semibold text-[#7D756C]">
                      PRICE CLICKS (FAKE DOOR)
                    </td>
                    {compareData.map((cd) => (
                      <td key={cd.app.id} className="py-3.5 px-4 font-mono">
                        {cd.score ? (
                          <>
                            <span className="font-bold text-[#8F6522]">
                              {cd.score.inputs.price_clicks} clicks
                            </span>
                            <span className="text-[#7D756C] text-[11px] block">
                              listed price {inr(cd.app.price)}/mo
                            </span>
                          </>
                        ) : (
                          '—'
                        )}
                      </td>
                    ))}
                  </tr>

                  <tr>
                    <td className="py-3.5 px-4 font-mono font-semibold text-[#7D756C]">
                      INTEGRITY CHECKS
                    </td>
                    {compareData.map((cd) => {
                      const checks = cd.validation?.checks ?? [];
                      const passed = checks.filter((c) => c.status === 'pass').length;
                      const pct = cd.validation?.validity_percentage ?? 0;
                      return (
                        <td key={cd.app.id} className="py-3.5 px-4">
                          {cd.validation ? (
                            <>
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-xs font-mono font-bold ${
                                  pct >= 80
                                    ? 'bg-[#E8F0E6] text-[#2E7D52]'
                                    : 'bg-[#FAF5ED] text-[#8F6522]'
                                }`}
                              >
                                {pct}% passed
                              </span>
                              <span className="text-[10px] text-[#7D756C] block mt-1">
                                {passed} of {checks.length} checks
                              </span>
                            </>
                          ) : (
                            '—'
                          )}
                        </td>
                      );
                    })}
                  </tr>

                  <tr>
                    <td className="py-3.5 px-4 font-mono font-semibold text-[#7D756C]">
                      ESTIMATED VALUE RANGE
                    </td>
                    {compareData.map((cd) => (
                      <td key={cd.app.id} className="py-3.5 px-4 font-mono">
                        {cd.score && !cd.score.is_insufficient_data ? (
                          <>
                            <span className="font-bold text-[#1C1A18] text-sm">
                              {inr(cd.score.value_mid)}
                            </span>
                            <span className="text-[#7D756C] block text-[10px]">
                              Range: {inr(cd.score.value_low)} – {inr(cd.score.value_high)}
                            </span>
                          </>
                        ) : (
                          '—'
                        )}
                      </td>
                    ))}
                  </tr>

                  <tr>
                    <td className="py-3.5 px-4 font-mono font-semibold text-[#7D756C]">
                      RECOMMENDATION
                    </td>
                    {compareData.map((cd) => (
                      <td key={cd.app.id} className="py-3.5 px-4">
                        {cd.score && !cd.score.is_insufficient_data ? (
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-mono font-bold uppercase ${
                              cd.score.recommendation === 'Push'
                                ? 'bg-[#E8F0E6] text-[#2E7D52]'
                                : cd.score.recommendation === 'Pivot'
                                ? 'bg-[#FAF0F0] text-[#A8423F]'
                                : 'bg-[#FAF5ED] text-[#8F6522]'
                            }`}
                          >
                            {cd.score.recommendation}
                          </span>
                        ) : (
                          <span className="text-[#7D756C]">Not enough data</span>
                        )}
                      </td>
                    ))}
                  </tr>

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
                            Valuation
                          </Link>
                          <Link
                            to={`/apps/${cd.app.id}/listing`}
                            className="btn-gallery-secondary px-3 py-1.5 rounded-full text-xs font-semibold text-center"
                          >
                            Public listing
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
        <div className="space-y-8">
          {/* Summary banner */}
          <div className="p-7 rounded-[28px] border border-[#E8DFC8] bg-white shadow-gallery-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-[#FAF5ED] text-[#8F6522] border border-[#C59341]/30">
                  {activeApp?.category || 'General'}
                </span>
              </div>
              <h2 className="text-2xl font-serif italic text-[#1C1A18] font-bold">
                {activeApp?.name}
              </h2>
              <p className="text-xs text-[#5C554B] max-w-2xl leading-relaxed font-light">
                {activeApp?.summary || 'No description provided.'}
              </p>
            </div>

            <div className="flex items-center gap-6 shrink-0 bg-[#FAF7F2] p-5 rounded-2xl border border-[#E8DFC8]">
              <div>
                <div className="text-[10px] font-mono uppercase text-[#7D756C] font-semibold">
                  DEMAND SCORE
                </div>
                <div className="text-3xl font-bold font-mono text-[#1C1A18] mt-0.5">
                  {loading ? '—' : scoreText(scoreData)}
                  {!loading && scoreData && !scoreData.is_insufficient_data && (
                    <span className="text-xs text-[#7D756C] font-normal"> / 100</span>
                  )}
                </div>
                <div className="text-[11px] font-mono text-[#526647] font-semibold mt-0.5">
                  {loading ? '' : bandText(scoreData)}
                </div>
              </div>

              <div className="w-px h-12 bg-[#E8DFC8]" />

              <div>
                <div className="text-[10px] font-mono uppercase text-[#7D756C] font-semibold">
                  INTEGRITY CHECKS
                </div>
                <div className="text-3xl font-bold font-mono text-[#2E7D52] mt-0.5">
                  {loading ? '—' : validationData ? `${validationData.validity_percentage}%` : '—'}
                </div>
                <div className="text-[11px] font-mono text-[#7D756C] mt-0.5">
                  Computed on the server
                </div>
              </div>
            </div>
          </div>

          {/* Raw test numbers */}
          {scoreData && (
            <div className="p-7 rounded-[28px] border border-[#E8DFC8] bg-white shadow-gallery-sm space-y-4">
              <h3 className="text-xl font-serif italic text-[#1C1A18]">Raw test numbers</h3>
              <p className="text-xs text-[#5C554B] font-light">
                The measured signals the score is built from. Small samples give a wide band.
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                {[
                  ['Visitors', scoreData.inputs.visitors],
                  ['Signups', scoreData.inputs.signups],
                  ['Price clicks', scoreData.inputs.price_clicks],
                  ['Ad clicks', scoreData.inputs.ad_clicks ?? 0],
                ].map(([label, value]) => (
                  <div
                    key={label as string}
                    className="p-3.5 rounded-2xl bg-[#FAF7F2] border border-[#E8DFC8] text-center"
                  >
                    <div className="text-[10px] font-mono uppercase text-[#7D756C] font-semibold">
                      {label}
                    </div>
                    <div className="text-xl font-bold font-mono text-[#1C1A18] mt-1">{value}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Integrity checks */}
          <div className="p-7 rounded-[28px] border border-[#E8DFC8] bg-white shadow-gallery-sm space-y-6">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase bg-[#F3EFE6] text-[#6E6557] border border-[#E8DFC8] mb-1 font-semibold">
                <ShieldCheck className="w-3 h-3 text-[#526647]" />
                <span>INTEGRITY CHECKS</span>
              </div>
              <h3 className="text-xl font-serif italic text-[#1C1A18]">Test validity</h3>
              <p className="text-xs text-[#5C554B] mt-0.5 font-light">
                Computed by the server from the events and app records: sample size, tracking
                activity, landing page and disclosure checks.
              </p>
            </div>

            {loading ? (
              <div className="py-8 flex flex-col items-center justify-center text-[#7D756C]">
                <Loader2 className="w-6 h-6 animate-spin text-[#C59341] mb-2" />
                <span className="text-xs font-mono">Running checks...</span>
              </div>
            ) : !validationData ? (
              <div className="py-6 text-center text-xs text-[#7D756C]">
                Validation data is not available for this app yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {validationData.checks.map((check) => (
                  <div
                    key={check.id}
                    className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#E8DFC8] flex items-start gap-3.5"
                  >
                    <div className="mt-0.5 shrink-0">{getStatusIcon(check.status)}</div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-[#1C1A18]">{check.label}</span>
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

          {/* Score components */}
          {scoreData?.components && !scoreData.is_insufficient_data && (
            <div className="p-7 rounded-[28px] border border-[#E8DFC8] bg-white shadow-gallery-sm space-y-4">
              <h3 className="text-xl font-serif italic text-[#1C1A18]">Score components</h3>
              <p className="text-xs text-[#5C554B] font-light">
                How real intent, willingness to pay, market pull and (simulated) message
                resonance contribute to the score.
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2">
                {Object.entries(scoreData.components).map(([key, val]) => (
                  <div
                    key={key}
                    className="p-3.5 rounded-2xl bg-[#FAF7F2] border border-[#E8DFC8] text-center"
                  >
                    <div className="text-[10px] font-mono uppercase text-[#7D756C] font-semibold truncate">
                      {key.replace(/_/g, ' ')}
                    </div>
                    <div className="text-xl font-bold font-mono text-[#1C1A18] mt-1">
                      {typeof val === 'number' ? val.toFixed(2) : val.score.toFixed(2)}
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