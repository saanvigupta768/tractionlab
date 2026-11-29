import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { api } from '../../api/client';
import { BuyerNeed, AppProduct } from '../../types';
import { MarketIntelligenceView } from '../../components/market/MarketIntelligenceView';
import {
  Globe2,
  Sparkles,
  Plus,
  Trash2,
  Edit3,
  Loader2,
  CheckCircle2,
  TrendingUp,
  X,
  Save,
  Layers,
  ArrowRight,
  DollarSign,
  AlertCircle,
} from 'lucide-react';

export const BuyerMarketPage: React.FC = () => {
  const { allApps, currentUser } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') === 'needs' ? 'needs' : 'market';
  const [activeTab, setActiveTab] = useState<'market' | 'needs'>(initialTab);

  const [selectedAppId, setSelectedAppId] = useState<string>(
    allApps[0]?.id || 'app-strong-demand'
  );

  // Buyer Needs state
  const [needs, setNeeds] = useState<BuyerNeed[]>([]);
  const [loadingNeeds, setLoadingNeeds] = useState(false);
  const [editingNeed, setEditingNeed] = useState<BuyerNeed | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  // Form fields
  const [formData, setFormData] = useState({
    text: '',
    budget_min: 50000,
    budget_max: 500000,
    category: 'Productivity & Finance',
  });
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const categories = [
    'Productivity & Finance',
    'Developer Tools',
    'Crypto & Web3',
    'AI & Automation',
    'Consumer & Social',
  ];

  useEffect(() => {
    if (allApps.length > 0 && !allApps.find((a) => a.id === selectedAppId)) {
      setSelectedAppId(allApps[0].id);
    }
  }, [allApps]);

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam === 'needs') setActiveTab('needs');
    else if (tabParam === 'market') setActiveTab('market');
  }, [searchParams]);

  const handleTabSwitch = (tab: 'market' | 'needs') => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  const loadNeeds = async () => {
    try {
      setLoadingNeeds(true);
      const data = await api.getBuyerNeeds();
      setNeeds(data);
    } catch (err) {
      console.error('Failed to load buyer needs:', err);
    } finally {
      setLoadingNeeds(false);
    }
  };

  useEffect(() => {
    loadNeeds();
  }, []);

  const handleOpenCreate = () => {
    setEditingNeed(null);
    setFormData({
      text: '',
      budget_min: 50000,
      budget_max: 500000,
      category: 'Productivity & Finance',
    });
    setIsCreating(true);
  };

  const handleOpenEdit = (need: BuyerNeed) => {
    setIsCreating(false);
    setEditingNeed(need);
    setFormData({
      text: need.text,
      budget_min: need.budget_min,
      budget_max: need.budget_max,
      category: need.category || 'Productivity & Finance',
    });
  };

  const handleDeleteNeed = async (id: string) => {
    if (!window.confirm('Delete this acquisition mandate?')) return;
    try {
      await api.deleteBuyerNeed(id);
      await loadNeeds();
      setStatusMessage('Acquisition mandate removed.');
      setTimeout(() => setStatusMessage(null), 3000);
    } catch (err) {
      console.error('Failed to delete need:', err);
    }
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.text.trim()) return;

    try {
      setSubmitting(true);
      if (editingNeed) {
        await api.updateBuyerNeed(editingNeed.id, {
          text: formData.text,
          budget_min: Number(formData.budget_min),
          budget_max: Number(formData.budget_max),
          category: formData.category,
        });
        setStatusMessage('Acquisition mandate updated.');
      } else {
        await api.createBuyerNeed({
          buyer_id: currentUser?.id || 'buyer-1',
          text: formData.text,
          budget_min: Number(formData.budget_min),
          budget_max: Number(formData.budget_max),
          category: formData.category,
        });
        setStatusMessage('New acquisition mandate registered.');
      }

      setIsCreating(false);
      setEditingNeed(null);
      await loadNeeds();
      setTimeout(() => setStatusMessage(null), 3000);
    } catch (err) {
      console.error('Failed to save acquisition need:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const selectedApp = allApps.find((a) => a.id === selectedAppId);

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono text-[#3F4F37] badge-olive mb-2">
            <Globe2 className="w-3.5 h-3.5 text-[#526647]" />
            <span>MARKET INTELLIGENCE & ACQUISITION SEARCH</span>
          </div>
          <h1 className="font-serif italic text-3xl sm:text-4xl text-[#1C1A18] tracking-tight">
            Market Geography & Buyer Needs
          </h1>
          <p className="text-[#5C554B] text-sm mt-0.5 font-light">
            Analyze global territorial demand and define acquisition mandates to find verified matches.
          </p>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-2 p-1 bg-[#FAF5ED] rounded-full border border-[#E8DFC8]">
          <button
            type="button"
            onClick={() => handleTabSwitch('market')}
            className={`px-5 py-2 rounded-full text-xs font-semibold transition-all ${
              activeTab === 'market'
                ? 'bg-white text-[#1C1A18] shadow-sm'
                : 'text-[#7D756C] hover:text-[#1C1A18]'
            }`}
          >
            Market Telemetry
          </button>
          <button
            type="button"
            onClick={() => handleTabSwitch('needs')}
            className={`px-5 py-2 rounded-full text-xs font-semibold transition-all flex items-center gap-1.5 ${
              activeTab === 'needs'
                ? 'bg-white text-[#1C1A18] shadow-sm'
                : 'text-[#7D756C] hover:text-[#1C1A18]'
            }`}
          >
            <span>My Acquisition Needs</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-[#FAF5ED] border border-[#C59341]/30 text-[#8F6522]">
              {needs.length}
            </span>
          </button>
        </div>
      </div>

      {statusMessage && (
        <div className="p-4 rounded-2xl bg-[#E8F0E6] border border-[#2E7D52]/30 text-[#2E7D52] text-xs flex items-center gap-2 shadow-sm">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* TAB 1: Market Intelligence Telemetry */}
      {activeTab === 'market' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between p-4 rounded-2xl bg-white border border-[#E8DFC8] shadow-gallery-sm">
            <div className="text-xs font-mono text-[#5C554B]">
              SELECT TARGET FOR GEOGRAPHIC TELEMETRY:
            </div>
            <select
              value={selectedAppId}
              onChange={(e) => setSelectedAppId(e.target.value)}
              className="gallery-input px-4 py-2 rounded-xl text-xs font-medium"
            >
              {allApps.map((app) => (
                <option key={app.id} value={app.id}>
                  {app.name} ({app.category || 'General'})
                </option>
              ))}
            </select>
          </div>

          <MarketIntelligenceView
            appId={selectedAppId}
            appName={selectedApp?.name}
          />
        </div>
      )}

      {/* TAB 2: My Needs CRUD */}
      {activeTab === 'needs' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-serif italic text-[#1C1A18]">Active Acquisition Mandates</h2>
              <p className="text-xs text-[#5C554B] mt-0.5 font-light">
                Define the problem statements, categories, and budgets for products you are looking to acquire.
              </p>
            </div>
            <button
              type="button"
              onClick={handleOpenCreate}
              className="btn-gold px-5 py-2.5 rounded-full text-xs font-semibold flex items-center gap-2 shadow-gallery-sm self-start sm:self-auto"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Define New Need</span>
            </button>
          </div>

          {/* Create or Edit Form Modal / Card */}
          {(isCreating || editingNeed) && (
            <form
              onSubmit={handleSubmitForm}
              className="p-6 rounded-[28px] border-2 border-[#C59341]/40 bg-white shadow-gallery-md space-y-4 animate-in fade-in duration-200"
            >
              <div className="flex items-center justify-between border-b border-[#E8DFC8] pb-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#C59341]" />
                  <span className="font-serif italic font-bold text-[#1C1A18] text-base">
                    {editingNeed ? 'Edit Acquisition Mandate' : 'Define New Acquisition Mandate'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsCreating(false);
                    setEditingNeed(null);
                  }}
                  className="p-1 rounded-full text-[#7D756C] hover:text-[#1C1A18]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div>
                <label className="text-xs font-mono text-[#7D756C] block mb-1 font-semibold">
                  MANDATE DESCRIPTION & SEARCH CRITERIA
                </label>
                <textarea
                  rows={3}
                  value={formData.text}
                  onChange={(e) => setFormData({ ...formData, text: e.target.value })}
                  placeholder="e.g. Looking for an automated document extraction or invoice reconciliation API for SMB finance teams with verified waitlist demand..."
                  className="gallery-input w-full p-3 rounded-xl text-xs font-sans leading-relaxed"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs font-mono">
                <div>
                  <label className="text-[#7D756C] block mb-1 font-semibold">SECTOR CATEGORY</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="gallery-input w-full p-2.5 rounded-xl text-xs"
                  >
                    {categories.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[#7D756C] block mb-1 font-semibold">MIN BUDGET (USD)</label>
                  <input
                    type="number"
                    min="0"
                    step="5000"
                    value={formData.budget_min}
                    onChange={(e) => setFormData({ ...formData, budget_min: Number(e.target.value) })}
                    className="gallery-input w-full p-2.5 rounded-xl text-xs font-mono"
                  />
                </div>

                <div>
                  <label className="text-[#7D756C] block mb-1 font-semibold">MAX BUDGET (USD)</label>
                  <input
                    type="number"
                    min="0"
                    step="10000"
                    value={formData.budget_max}
                    onChange={(e) => setFormData({ ...formData, budget_max: Number(e.target.value) })}
                    className="gallery-input w-full p-2.5 rounded-xl text-xs font-mono"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsCreating(false);
                    setEditingNeed(null);
                  }}
                  className="px-4 py-2 rounded-full text-xs font-semibold text-[#7D756C] hover:text-[#1C1A18]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-gold px-6 py-2.5 rounded-full text-xs font-semibold flex items-center gap-2 shadow-gallery-sm"
                >
                  {submitting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Save className="w-3.5 h-3.5" />
                  )}
                  <span>{editingNeed ? 'Save Changes' : 'Create Mandate'}</span>
                </button>
              </div>
            </form>
          )}

          {/* Needs List */}
          {loadingNeeds ? (
            <div className="py-12 flex flex-col items-center justify-center text-[#7D756C]">
              <Loader2 className="w-6 h-6 animate-spin text-[#C59341] mb-2" />
              <span className="text-xs font-mono">Loading acquisition mandates...</span>
            </div>
          ) : needs.length === 0 ? (
            <div className="p-10 rounded-2xl bg-[#FAF7F2] border border-[#E8DFC8] text-center">
              <Layers className="w-8 h-8 text-[#C59341] mx-auto mb-3 opacity-60" />
              <h3 className="font-serif italic text-lg text-[#1C1A18]">No Acquisition Mandates Yet</h3>
              <p className="text-xs text-[#5C554B] max-w-md mx-auto mt-1 leading-relaxed">
                Define the type of applications, user demographics, and budget criteria you wish to acquire. TractionLab automatically matches verified applications to your criteria.
              </p>
              <button
                type="button"
                onClick={handleOpenCreate}
                className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 rounded-full btn-gold text-xs font-semibold"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Define Your First Need</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {needs.map((need) => (
                <div
                  key={need.id}
                  className="p-6 rounded-2xl bg-white border border-[#E8DFC8] shadow-gallery-sm flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-2 max-w-3xl">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-[#FAF5ED] text-[#8F6522] border border-[#C59341]/30">
                        {need.category || 'General'}
                      </span>
                      <span className="text-[11px] font-mono text-[#7D756C]">
                        Budget: ${need.budget_min?.toLocaleString()} – ${need.budget_max?.toLocaleString()}
                      </span>
                    </div>
                    <p className="text-sm text-[#1C1A18] font-normal leading-relaxed">
                      {need.text}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
                    <Link
                      to={`/buyer/marketplace?tab=matches&needId=${need.id}`}
                      className="px-4 py-2 rounded-full btn-olive text-xs font-semibold flex items-center gap-1.5 shadow-gallery-sm"
                    >
                      <TrendingUp className="w-3.5 h-3.5" />
                      <span>View Matches</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(need)}
                      className="p-2 rounded-full text-[#7D756C] hover:text-[#1C1A18] hover:bg-[#FAF7F2] transition-colors"
                      title="Edit mandate"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteNeed(need.id)}
                      className="p-2 rounded-full text-[#7D756C] hover:text-[#A8423F] hover:bg-[#FAF0F0] transition-colors"
                      title="Delete mandate"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
