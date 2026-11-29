import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { api } from '../../api/client';
import { AppProduct, DemandScoreResult } from '../../types';
import {
  ShieldCheck,
  CheckCircle2,
  PieChart,
  DollarSign,
  Send,
  ArrowRight,
  Loader2,
} from 'lucide-react';

export const PublicListingPage: React.FC = () => {
  const { appId } = useParams<{ appId: string }>();
  const { allApps } = useApp();

  const [app, setApp] = useState<AppProduct | null>(() => {
    return allApps.find((a) => a.id === appId) || null;
  });
  const [score, setScore] = useState<DemandScoreResult | null>(null);
  const [loading, setLoading] = useState(true);

  const [inquiryText, setInquiryText] = useState('');
  const [inquirySent, setInquirySent] = useState(false);

  useEffect(() => {
    if (!appId) return;
    setLoading(true);

    api.getPublicListing(appId)
      .then((res) => {
        if (res.app) setApp(res.app);
        if (res.score) setScore(res.score);
      })
      .catch((err) => {
        console.warn('[PublicListing] Failed to fetch listing from backend:', err);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [appId]);

  const handleSendInquiry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inquiryText.trim()) return;
    setInquirySent(true);
  };

  if (loading && !app) {
    return (
      <div className="min-h-screen bg-[#FAF7F2] flex items-center justify-center font-mono text-xs text-[#7D756C]">
        <Loader2 className="w-5 h-5 animate-spin mr-2 text-[#C59341]" />
        <span>Loading verified application intelligence...</span>
      </div>
    );
  }

  const currentApp = app || {
    id: appId || 'demo',
    name: 'Verified Application',
    summary: 'Pre-revenue SaaS application.',
    category: 'Productivity & SaaS',
    features: ['Real-time Verification', 'Empirical Telemetry'],
    price: 499,
  };

  const isInsuff = !score || score.is_insufficient_data || (score.inputs?.visitors || 0) < 30;

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#1C1A18] selection:bg-[#C59341]/20 selection:text-[#1C1A18] flex flex-col justify-between">
      {/* Top Banner */}
      <div className="bg-[#FAF5ED] border-b border-[#E8DFC8] px-6 py-2.5 flex items-center justify-between text-xs font-mono text-[#7D756C] shadow-sm">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[#C59341]" />
          <span>VERIFIED DEMAND-TESTED APPLICATION LISTING</span>
        </div>
        <Link to="/marketplace" className="text-[#8F6522] hover:text-[#C59341] flex items-center gap-1 font-semibold">
          <span>Back to Marketplace</span>
          <ArrowRight className="w-3 h-3" />
        </Link>
      </div>

      <main className="max-w-5xl mx-auto px-6 py-12 flex-1 w-full space-y-8">
        {/* App Title Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 p-8 rounded-[28px] border border-[#E8DFC8] bg-white shadow-gallery-card">
          <div>
            <div className="flex items-center gap-2.5 mb-2">
              <span className="px-3 py-1 rounded-full text-xs font-mono font-bold bg-[#FAF5ED] text-[#8F6522] border border-[#C59341]/35">
                VERIFIED BADGE
              </span>
              <span className="text-xs font-mono text-[#7D756C]">{currentApp.category}</span>
            </div>
            <h1 className="font-serif italic text-3xl sm:text-4xl text-[#1C1A18] tracking-tight">
              {currentApp.name}
            </h1>
            <p className="text-[#5C554B] text-sm sm:text-base mt-2 max-w-2xl leading-relaxed font-light">
              {currentApp.summary}
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-[#FAF7F2] border border-[#E8DFC8] text-center shrink-0 min-w-[200px] shadow-sm">
            <span className="text-[10px] font-mono text-[#7D756C] block uppercase tracking-wider">DEMAND SCORE</span>
            <div className="text-5xl font-serif italic text-[#1C1A18] my-1">
              {isInsuff ? '--' : score?.score_mid}
            </div>
            <span className="text-xs font-mono text-[#8F6522] font-semibold">
              {isInsuff ? 'Insufficient Data' : `Band: ${score?.score_low} – ${score?.score_high}`}
            </span>
          </div>
        </div>

        {/* Evidence & Valuation Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Raw Demand Evidence */}
          <div className="p-7 rounded-[24px] border border-[#E8DFC8] bg-white shadow-gallery-sm space-y-4">
            <h2 className="text-lg font-serif italic text-[#1C1A18] flex items-center gap-2">
              <PieChart className="w-4 h-4 text-[#C59341]" />
              <span>Raw Demand Test Evidence</span>
            </h2>
            <div className="space-y-3 text-xs font-mono">
              <div className="flex justify-between py-2 border-b border-[#E8DFC8]">
                <span className="text-[#7D756C]">Unique Test Visitors:</span>
                <span className="text-[#1C1A18] font-bold">{score?.inputs?.visitors || 0}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-[#E8DFC8]">
                <span className="text-[#7D756C]">Waitlist Signups:</span>
                <span className="text-[#8F6522] font-bold">
                  {score?.inputs?.signups || 0} ({score && score.inputs?.visitors ? (((score.inputs.signups || 0) / score.inputs.visitors) * 100).toFixed(1) : 0}%)
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-[#E8DFC8]">
                <span className="text-[#7D756C]">Fake-Door Price Clicks:</span>
                <span className="text-[#C59341] font-bold">
                  {score?.inputs?.price_clicks || 0} ({score && score.inputs?.signups ? (((score.inputs.price_clicks || 0) / score.inputs.signups) * 100).toFixed(1) : 0}%)
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-[#E8DFC8]">
                <span className="text-[#7D756C]">Wilson Confidence:</span>
                <span className="text-[#1C1A18] font-medium">{score?.confidence || 'Pending'}</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-[#7D756C]">Recommendation:</span>
                <span className="text-[#2E7D52] font-bold">{score?.recommendation || 'Pending Test'}</span>
              </div>
            </div>
          </div>

          {/* Valuation Range */}
          <div className="p-7 rounded-[24px] border border-[#E8DFC8] bg-white shadow-gallery-sm space-y-4">
            <h2 className="text-lg font-serif italic text-[#1C1A18] flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-[#C59341]" />
              <span>Valuation & Financial Model</span>
            </h2>
            <div className="p-5 rounded-2xl bg-[#FAF7F2] border border-[#E8DFC8] text-center shadow-inner">
              <span className="text-[10px] font-mono text-[#7D756C] uppercase tracking-wider">ESTIMATED VALUATION RANGE</span>
              <div className="text-3xl font-serif italic text-[#1C1A18] mt-1">
                {isInsuff ? '₹0 – ₹0' : `₹${score?.value_low.toLocaleString()} – ₹${score?.value_high.toLocaleString()}`}
              </div>
              <div className="text-xs text-[#8F6522] mt-1 font-mono font-semibold">
                Baseline Mid: ₹{isInsuff ? 0 : score?.value_mid.toLocaleString()}
              </div>
            </div>
            <div className="text-xs text-[#5C554B] leading-relaxed font-light">
              Based on Flippa H1 2026 comparable multiples (2.62x - 5.46x) with a strict 0.5 pre-revenue risk discount. No payments or escrow are processed.
            </div>
          </div>
        </div>

        {/* Features List */}
        <div className="p-7 rounded-[24px] border border-[#E8DFC8] bg-white shadow-gallery-sm">
          <h2 className="text-lg font-serif italic text-[#1C1A18] mb-4">Core Features Included in Acquisition</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(currentApp.features || []).map((feat, idx) => (
              <div key={idx} className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E8DFC8] text-xs text-[#1C1A18] flex items-center gap-2.5 hover:border-[#C59341] transition-colors">
                <CheckCircle2 className="w-4 h-4 text-[#C59341] shrink-0" />
                <span>{feat}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Inquiry Form */}
        <div className="p-8 rounded-[28px] border border-[#E8DFC8] bg-white shadow-gallery-card">
          <div className="mb-4">
            <h2 className="text-xl font-serif italic text-[#1C1A18]">Send Direct Buyer Inquiry</h2>
            <p className="text-xs text-[#5C554B] mt-0.5 font-light">
              Submit an acquisition proposal directly to the verified builder.
            </p>
          </div>

          {inquirySent ? (
            <div className="p-5 rounded-2xl bg-[#FAF5ED] border border-[#C59341]/40 text-[#8F6522] text-xs">
              <div className="font-serif italic text-base mb-1 text-[#1C1A18]">Inquiry Registered</div>
              Your inquiry has been submitted. In production, this notifies the builder directly with verified demand metrics.
            </div>
          ) : (
            <form onSubmit={handleSendInquiry} className="space-y-4">
              <textarea
                rows={3}
                placeholder="State your acquisition interest, budget range, and timeline..."
                value={inquiryText}
                onChange={(e) => setInquiryText(e.target.value)}
                className="gallery-input w-full p-3.5 rounded-xl text-xs resize-none"
              />
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-[11px] font-mono text-[#7D756C]">
                  Notice: No transaction or escrow occurs on TractionLab.
                </div>
                <button
                  type="submit"
                  className="btn-gold px-6 py-2.5 rounded-full text-xs font-semibold flex items-center justify-center gap-1.5 shadow-gallery-sm"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send Acquisition Inquiry</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </main>

      <footer className="border-t border-[#E8DFC8] py-8 text-center text-xs text-[#7D756C] font-mono bg-white/60">
        TractionLab • Verified Listing Interface • Non-Escrow Information Platform
      </footer>
    </div>
  );
};
