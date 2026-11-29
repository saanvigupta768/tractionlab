import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { api } from '../../api/client';
import { BuyerOverview, WatchlistItem, InquiryItem } from '../../types';
import {
  Briefcase,
  Bookmark,
  TrendingUp,
  MessageCircle,
  Plus,
  ArrowRight,
  ShieldCheck,
  Trash2,
  ExternalLink,
  Loader2,
  CheckCircle2,
  ArrowUpRight,
  ArrowDownRight,
  Scale,
  Sparkles,
} from 'lucide-react';

export const BuyerOverviewPage: React.FC = () => {
  const { currentUser, allApps } = useApp();
  const [overview, setOverview] = useState<BuyerOverview | null>(null);
  const [inquiries, setInquiries] = useState<InquiryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [removingId, setRemovingId] = useState<string | null>(null);

  const buyerId = currentUser?.id || 'buyer-1';

  const loadData = async () => {
    try {
      setLoading(true);
      const [ovData, inqData] = await Promise.all([
        api.getBuyerOverview(buyerId),
        api.getInquiries({ buyer_id: buyerId }),
      ]);
      setOverview(ovData);
      setInquiries(inqData);
    } catch (err) {
      console.error('Failed to load buyer overview:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [buyerId]);

  const handleRemoveWatchlist = async (id: string) => {
    try {
      setRemovingId(id);
      await api.removeFromWatchlist(id);
      await loadData();
    } catch (err) {
      console.error('Failed to remove from watchlist:', err);
    } finally {
      setRemovingId(null);
    }
  };

  const kpis = {
    needs_posted: overview?.kpis?.needs_posted ?? 0,
    matches_found: overview?.kpis?.matches_found ?? 0,
    watchlisted_apps: overview?.kpis?.watchlisted_apps ?? 0,
    inquiries_sent: overview?.kpis?.inquiries_sent ?? 0,
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono text-[#3F4F37] badge-olive mb-2">
            <Briefcase className="w-3.5 h-3.5 text-[#526647]" />
            <span>BUYER PORTFOLIO & DEAL FLOW</span>
          </div>
          <h1 className="font-serif italic text-3xl sm:text-4xl text-[#1C1A18] tracking-tight">
            Acquisition Intelligence & Watchlist
          </h1>
          <p className="text-[#5C554B] text-sm mt-0.5 font-light">
            Monitor verified demand scores, tracked target applications, and negotiation inquiries.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/buyer/market?tab=needs"
            className="btn-gold px-5 py-2.5 rounded-full text-xs font-semibold flex items-center gap-2 shadow-gallery-sm"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Post Acquisition Need</span>
          </Link>
          <Link
            to="/buyer/marketplace"
            className="btn-gallery-secondary px-5 py-2.5 rounded-full text-xs font-semibold flex items-center gap-2 shadow-gallery-sm"
          >
            <span>Explore Marketplace</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Active Needs Posted',
            value: loading ? '—' : kpis.needs_posted,
            sub: 'Search criteria matching sellers',
            icon: Sparkles,
            color: 'text-[#8F6522]',
            bg: 'bg-[#FAF5ED]',
            border: 'border-[#C59341]/30',
          },
          {
            label: 'Matched Applications',
            value: loading ? '—' : kpis.matches_found,
            sub: 'Based on semantic category & score',
            icon: TrendingUp,
            color: 'text-[#2E7D52]',
            bg: 'bg-[#E8F0E6]',
            border: 'border-[#2E7D52]/30',
          },
          {
            label: 'Watchlisted Targets',
            value: loading ? '—' : kpis.watchlisted_apps,
            sub: 'Applications under evaluation',
            icon: Bookmark,
            color: 'text-[#526647]',
            bg: 'bg-[#F3EFE6]',
            border: 'border-[#E8DFC8]',
          },
          {
            label: 'Inquiries Dispatched',
            value: loading ? '—' : kpis.inquiries_sent,
            sub: 'Direct expressions of interest sent',
            icon: MessageCircle,
            color: 'text-[#8F6522]',
            bg: 'bg-[#FAF5ED]',
            border: 'border-[#C59341]/30',
          },
        ].map((kpi, idx) => (
          <div
            key={idx}
            className="p-5 rounded-2xl bg-white border border-[#E8DFC8] shadow-gallery-sm flex flex-col justify-between"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-mono uppercase tracking-wider text-[#7D756C] font-semibold">
                {kpi.label}
              </span>
              <div className={`p-2 rounded-xl ${kpi.bg} border ${kpi.border}`}>
                <kpi.icon className={`w-4 h-4 ${kpi.color}`} />
              </div>
            </div>
            <div>
              <div className="text-3xl font-bold font-serif text-[#1C1A18]">
                {loading ? '—' : kpi.value}
              </div>
              <div className="text-[11px] text-[#7D756C] mt-1 font-sans">{kpi.sub}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Watchlist Section */}
      <div className="p-7 rounded-[28px] border border-[#E8DFC8] bg-white shadow-gallery-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase bg-[#F3EFE6] text-[#6E6557] border border-[#E8DFC8] mb-1 font-semibold">
              <Bookmark className="w-3 h-3 text-[#526647]" />
              <span>SAVED TARGETS</span>
            </div>
            <h2 className="text-xl font-serif italic text-[#1C1A18]">Due Diligence Watchlist</h2>
            <p className="text-xs text-[#5C554B] mt-0.5 font-light">
              Track score evolution and changes in Wilson confidence intervals for saved applications.
            </p>
          </div>

          <Link
            to="/buyer/diligence"
            className="inline-flex items-center gap-2 text-xs font-semibold text-[#526647] hover:text-[#3F4F37] transition-colors"
          >
            <span>Compare targets side-by-side</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="py-12 flex flex-col items-center justify-center text-[#7D756C]">
            <Loader2 className="w-6 h-6 animate-spin text-[#C59341] mb-2" />
            <span className="text-xs font-mono">Loading saved watchlist...</span>
          </div>
        ) : !overview?.watchlist || overview.watchlist.length === 0 ? (
          <div className="p-10 rounded-2xl bg-[#FAF7F2] border border-[#E8DFC8] text-center">
            <Bookmark className="w-8 h-8 text-[#C59341] mx-auto mb-3 opacity-60" />
            <h3 className="font-serif italic text-lg text-[#1C1A18]">Your Watchlist is Empty</h3>
            <p className="text-xs text-[#5C554B] max-w-md mx-auto mt-1 leading-relaxed">
              Browse verified applications in the marketplace and click the bookmark icon to monitor demand score fluctuations and run due diligence.
            </p>
            <Link
              to="/buyer/marketplace"
              className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 rounded-full btn-olive text-xs font-semibold"
            >
              <span>Browse Certified Applications</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E8DFC8] text-[#7D756C] font-mono text-[10px] uppercase">
                  <th className="py-3 px-4">Application</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Current Score</th>
                  <th className="py-3 px-4">Score Change</th>
                  <th className="py-3 px-4">Confidence Band</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8DFC8]/60 font-sans">
                {overview.watchlist.map((item) => {
                  const scoreDiff = item.score_change ?? 0;
                  const appName = item.app?.name ?? item.app_id;
                  const appCategory = item.app?.category ?? '—';
                  const currentMid = item.score_mid_current ?? item.score_mid_at_save;
                  const confidenceBand = item.score?.confidence_band ?? 'Empirical';
                  return (
                    <tr key={item.id} className="hover:bg-[#FAF7F2]/60 transition-colors">
                      <td className="py-3.5 px-4 font-semibold text-[#1C1A18]">
                        <div className="flex items-center gap-2">
                          <span>{appName}</span>
                          <Link
                            to={`/apps/${item.app_id}/listing`}
                            className="text-[#7D756C] hover:text-[#C59341] transition-colors"
                            title="Inspect certified listing"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-[#5C554B]">{appCategory}</td>
                      <td className="py-3.5 px-4 font-mono">
                        <span className="font-bold text-[#1C1A18] text-sm">
                          {currentMid ?? '—'}
                        </span>
                        <span className="text-[#7D756C]"> / 100</span>
                      </td>
                      <td className="py-3.5 px-4 font-mono">
                        {scoreDiff > 0 ? (
                          <span className="text-[#2E7D52] font-semibold flex items-center gap-0.5">
                            <ArrowUpRight className="w-3 h-3" />
                            +{scoreDiff.toFixed(1)}
                          </span>
                        ) : scoreDiff < 0 ? (
                          <span className="text-[#A8423F] font-semibold flex items-center gap-0.5">
                            <ArrowDownRight className="w-3 h-3" />
                            {scoreDiff.toFixed(1)}
                          </span>
                        ) : (
                          <span className="text-[#7D756C]">0.0 (Unchanged)</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-[11px] text-[#5C554B]">
                        {confidenceBand}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <Link
                            to={`/buyer/diligence?appId=${item.app_id}`}
                            className="px-3 py-1.5 rounded-full btn-gallery-secondary text-[11px] font-semibold"
                          >
                            Diligence
                          </Link>
                          <Link
                            to={`/buyer/valuation?appId=${item.app_id}`}
                            className="px-3 py-1.5 rounded-full btn-olive text-[11px] font-semibold"
                          >
                            Valuation
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleRemoveWatchlist(item.id)}
                            disabled={removingId === item.id}
                            className="p-1.5 rounded-full text-[#7D756C] hover:text-[#A8423F] hover:bg-[#FAF0F0] transition-colors"
                            title="Remove from watchlist"
                          >
                            {removingId === item.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Inquiries Section */}
      <div className="p-7 rounded-[28px] border border-[#E8DFC8] bg-white shadow-gallery-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase bg-[#F3EFE6] text-[#6E6557] border border-[#E8DFC8] mb-1 font-semibold">
              <MessageCircle className="w-3 h-3 text-[#C59341]" />
              <span>DIRECT INQUIRIES</span>
            </div>
            <h2 className="text-xl font-serif italic text-[#1C1A18]">Negotiation & Contact History</h2>
            <p className="text-xs text-[#5C554B] mt-0.5 font-light">
              Formal letters of intent and inquiries sent to founders through the verified marketplace.
            </p>
          </div>
        </div>

        {inquiries.length === 0 ? (
          <div className="p-8 rounded-2xl bg-[#FAF7F2] border border-[#E8DFC8] text-center text-xs text-[#7D756C]">
            No inquiries sent yet. When you discover an application of interest in the marketplace, click &quot;Inquire&quot; to begin confidential deal negotiations.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {inquiries.map((inq) => (
              <div
                key={inq.id}
                className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#E8DFC8] flex flex-col justify-between space-y-3"
              >
                <div>
                  <div className="flex items-center justify-between text-[11px] font-mono text-[#7D756C] mb-1">
                    <span className="font-semibold text-[#1C1A18]">{inq.app_name}</span>
                    <span>{new Date(inq.created_at).toLocaleDateString()}</span>
                  </div>
                  <p className="text-xs text-[#3F3933] italic leading-relaxed bg-white p-3 rounded-xl border border-[#E8DFC8]">
                    &quot;{inq.message}&quot;
                  </p>
                </div>
                <div className="flex items-center justify-between text-[10px] font-mono text-[#7D756C] pt-2 border-t border-[#E8DFC8]/60">
                  <span className="flex items-center gap-1 text-[#2E7D52]">
                    <CheckCircle2 className="w-3 h-3" />
                    Delivered to Founder
                  </span>
                  <Link
                    to={`/apps/${inq.app_id}/listing`}
                    className="hover:text-[#C59341] transition-colors"
                  >
                    View Listing &rarr;
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
