import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { api } from '../../api/client';
import {
  DollarSign,
  Sliders,
  Shield,
  Info,
  TrendingUp,
  Scale,
  Sparkles,
  ArrowUpRight,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Briefcase,
  RotateCcw,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  ReferenceLine,
  CartesianGrid,
} from 'recharts';

interface RevenueValuationPageProps {
  perspective?: 'builder' | 'buyer';
}

export const RevenueValuationPage: React.FC<RevenueValuationPageProps> = ({
  perspective = 'builder',
}) => {
  const { activeApp, activeScore } = useApp();

  const [configData, setConfigData] = useState<any>(null);
  const [currency, setCurrency] = useState<'INR' | 'USD'>('USD');
  const [buyerBudget, setBuyerBudget] = useState<number>(500000);

  // Load assumptions from GET /api/config
  useEffect(() => {
    api.getConfig()
      .then((cfg) => {
        if (cfg) {
          setConfigData(cfg);
          setKFactor(cfg.k_factor || 0.25);
          setMargin(cfg.default_margin || 0.60);
          setPreRevenueDiscount(cfg.pre_revenue_discount || 0.50);
        }
      })
      .catch((err) => console.warn('Could not load assumptions:', err));
  }, []);

  const [reachableAudience, setReachableAudience] = useState<number>(activeApp.reachable_audience || 5000);
  const [monthlyPrice, setMonthlyPrice] = useState<number>(activeApp.price || 499);
  const [kFactor, setKFactor] = useState<number>(0.25);
  const [margin, setMargin] = useState<number>(0.60);
  const [preRevenueDiscount, setPreRevenueDiscount] = useState<number>(0.50);

  useEffect(() => {
    if (activeApp.reachable_audience) setReachableAudience(activeApp.reachable_audience);
    if (activeApp.price) setMonthlyPrice(activeApp.price);
  }, [activeApp.id, activeApp.reachable_audience, activeApp.price]);

  const fxRate = currency === 'USD' ? 0.012 : 1;
  const currSym = currency === 'USD' ? '$' : '₹';

  // Real or empirical baseline values from activeScore
  const baseRevLow = activeScore?.revenue_low || 0;
  const baseRevMid = activeScore?.revenue_mid || 0;
  const baseRevHigh = activeScore?.revenue_high || 0;

  const baseValLow = activeScore?.value_low || 0;
  const baseValMid = activeScore?.value_mid || 0;
  const baseValHigh = activeScore?.value_high || 0;

  const revLow = Math.round(baseRevLow * fxRate);
  const revMid = Math.round(baseRevMid * fxRate);
  const revHigh = Math.round(baseRevHigh * fxRate);

  const valLow = Math.round(baseValLow * fxRate);
  const valMid = Math.round(baseValMid * fxRate);
  const valHigh = Math.round(baseValHigh * fxRate);

  const isInsuff = !activeScore || activeScore.is_insufficient_data || (activeScore.inputs?.visitors || 0) < 30;

  const scenarioData = [
    {
      scenario: 'Conservative (95% CI)',
      monthlyRev: revLow,
      valuation: valLow,
      multiple: `${configData?.multiple_low_mid || 2.6}x Multiple`,
      fill: '#D2DDC8',
    },
    {
      scenario: 'Empirical Baseline',
      monthlyRev: revMid,
      valuation: valMid,
      multiple: `${configData?.multiple_low_mid || 2.6}x Multiple`,
      fill: '#C59341',
    },
    {
      scenario: 'Institutional Bull',
      monthlyRev: revHigh,
      valuation: valHigh,
      multiple: `${configData?.multiple_high || 5.5}x Multiple`,
      fill: '#526647',
    },
  ];

  // Buyer budget fit computation
  const budgetInCurrentCurrency = buyerBudget * (currency === 'USD' ? 1 : 83);
  const budgetFitPct = valMid > 0 ? Math.round((budgetInCurrentCurrency / valMid) * 100) : 100;
  const isWithinBudget = valMid <= budgetInCurrentCurrency;

  return (
    <div className="space-y-8 max-w-7xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono badge-olive uppercase font-bold tracking-wider mb-2">
            <DollarSign className="w-3.5 h-3.5 text-[#526647]" />
            <span>
              {perspective === 'buyer' ? 'BUYER M&A VALUATION DESK' : 'REVENUE & MULTIPLE VALUATION'}
            </span>
          </div>
          <h1 className="font-serif italic text-3xl sm:text-5xl text-[#1C1A18] tracking-tight font-bold">
            {perspective === 'buyer' ? 'Valuation & Budget Compatibility' : 'Revenue & Multiple Valuation'}
          </h1>
          <p className="text-[#4A453F] text-sm sm:text-base mt-1 font-normal">
            Empirical demand modeled into verified institutional acquisition ranges for{' '}
            <strong className="text-[#1C1A18] font-extrabold">{activeApp.name}</strong>.
          </p>
        </div>

        {/* Currency Toggle */}
        <div className="flex items-center gap-3">
          <div className="flex items-center p-1 rounded-xl bg-white border border-[#E8DFC8] shadow-sm font-mono text-xs font-bold">
            <button
              onClick={() => setCurrency('USD')}
              className={`px-3 py-1 rounded-lg transition-all ${
                currency === 'USD'
                  ? 'bg-[#1C1A18] text-[#FAF7F2] shadow-sm'
                  : 'text-[#7D756C] hover:text-[#1C1A18]'
              }`}
            >
              USD ($)
            </button>
            <button
              onClick={() => setCurrency('INR')}
              className={`px-3 py-1 rounded-lg transition-all ${
                currency === 'INR'
                  ? 'bg-[#1C1A18] text-[#FAF7F2] shadow-sm'
                  : 'text-[#7D756C] hover:text-[#1C1A18]'
              }`}
            >
              INR (₹)
            </button>
          </div>
        </div>
      </div>

      {/* Insufficient Data Notification */}
      {isInsuff && (
        <div className="p-6 rounded-[28px] border border-[#C59341]/60 bg-[#FAF5ED] text-[#1C1A18] shadow-gallery-sm space-y-2">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-[#C59341]" />
            <h3 className="font-serif italic font-bold text-base text-[#1C1A18]">
              Valuation Calibration in Progress (N &lt; 30)
            </h3>
          </div>
          <p className="text-xs text-[#5C554B] leading-relaxed">
            In compliance with our statistical protocol, financial valuation ranges require verified Wilson intervals derived from at least 30 visitors. Values below will update once the statistical minimum is reached.
          </p>
        </div>
      )}

      {/* Buyer-Specific Budget Fit Card */}
      {perspective === 'buyer' && (
        <div className="p-7 rounded-[28px] border border-[#C59341] bg-[#FAF5ED] shadow-gallery-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-[10px] font-mono uppercase text-[#8F6522] font-bold">
                ACQUISITION BUDGET COMPATIBILITY
              </span>
              <h3 className="text-xl font-serif italic text-[#1C1A18] font-bold">
                Target Budget vs. Empirical Valuation
              </h3>
            </div>
            <div className="flex items-center gap-2 font-mono text-xs">
              <span className="text-[#7D756C]">Target Budget ({currSym}):</span>
              <input
                type="number"
                value={buyerBudget}
                onChange={(e) => setBuyerBudget(Math.max(1000, parseInt(e.target.value) || 0))}
                className="w-32 p-2 rounded-xl border border-[#E8DFC8] bg-white font-bold text-[#1C1A18]"
              />
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-[#E8DFC8] flex items-center justify-between text-xs font-mono">
            <div>
              <span className="text-[10px] text-[#7D756C] block uppercase">ESTIMATED VALUATION (MID)</span>
              <span className="text-lg font-bold text-[#1C1A18]">{currSym}{valMid.toLocaleString()}</span>
            </div>
            <div>
              <span className="text-[10px] text-[#7D756C] block uppercase">YOUR BUDGET</span>
              <span className="text-lg font-bold text-[#C59341]">{currSym}{budgetInCurrentCurrency.toLocaleString()}</span>
            </div>
            <div className="text-right">
              <span className="text-[10px] text-[#7D756C] block uppercase">BUDGET COMPATIBILITY</span>
              <span className={`text-lg font-bold ${isWithinBudget ? 'text-[#2E7D52]' : 'text-[#A8423F]'}`}>
                {isWithinBudget ? 'Within Budget' : 'Exceeds Budget'} ({budgetFitPct}%)
              </span>
            </div>
          </div>
        </div>
      )}

      {/* 3 Scenario Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Conservative */}
        <div className="p-7 rounded-[28px] bg-white border border-[#E8DFC8] shadow-gallery-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs font-mono text-[#7D756C] mb-3 font-bold">
              <span>CONSERVATIVE</span>
              <span className="px-2 py-0.5 rounded text-[10px] bg-[#FAF5ED] text-[#8F6522]">95% LOWER CI</span>
            </div>
            <span className="text-[10px] font-mono uppercase text-[#7D756C]">ESTIMATED MONTHLY RUN-RATE</span>
            <div className="text-3xl font-extrabold text-[#1C1A18] font-display mt-1">
              {currSym}{revLow.toLocaleString()}
            </div>
            <span className="text-[11px] text-[#5C554B] block mt-1">Lower confidence bound</span>
          </div>

          <div className="pt-4 mt-6 border-t border-[#E8DFC8] flex items-center justify-between text-xs font-mono">
            <span className="text-[#7D756C]">VALUATION</span>
            <span className="font-bold text-lg text-[#1C1A18]">{currSym}{valLow.toLocaleString()}</span>
          </div>
        </div>

        {/* Baseline */}
        <div className="p-7 rounded-[28px] bg-[#FAF5ED] border-2 border-[#C59341] shadow-[0_15px_40px_-10px_rgba(197,147,65,0.25)] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs font-mono text-[#8F6522] mb-3 font-bold">
              <span>EMPIRICAL BASELINE</span>
              <span className="px-2 py-0.5 rounded text-[10px] bg-[#C59341] text-white">RECOMMENDED</span>
            </div>
            <span className="text-[10px] font-mono uppercase text-[#7D756C]">ESTIMATED MONTHLY RUN-RATE</span>
            <div className="text-3xl font-extrabold text-[#1C1A18] font-display mt-1">
              {currSym}{revMid.toLocaleString()}
            </div>
            <span className="text-[11px] text-[#5C554B] block mt-1">Wilson center estimate</span>
          </div>

          <div className="pt-4 mt-6 border-t border-[#C59341]/30 flex items-center justify-between text-xs font-mono">
            <span className="text-[#8F6522] font-semibold">VALUATION</span>
            <span className="font-bold text-2xl text-[#1C1A18]">{currSym}{valMid.toLocaleString()}</span>
          </div>
        </div>

        {/* Bull */}
        <div className="p-7 rounded-[28px] bg-white border border-[#E8DFC8] shadow-gallery-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs font-mono text-[#7D756C] mb-3 font-bold">
              <span>INSTITUTIONAL BULL</span>
              <span className="px-2 py-0.5 rounded text-[10px] bg-[#E8F0E6] text-[#2E7D52]">95% UPPER CI</span>
            </div>
            <span className="text-[10px] font-mono uppercase text-[#7D756C]">ESTIMATED MONTHLY RUN-RATE</span>
            <div className="text-3xl font-extrabold text-[#1C1A18] font-display mt-1">
              {currSym}{revHigh.toLocaleString()}
            </div>
            <span className="text-[11px] text-[#5C554B] block mt-1">Upper confidence bound</span>
          </div>

          <div className="pt-4 mt-6 border-t border-[#E8DFC8] flex items-center justify-between text-xs font-mono">
            <span className="text-[#7D756C]">VALUATION</span>
            <span className="font-bold text-lg text-[#1C1A18]">{currSym}{valHigh.toLocaleString()}</span>
          </div>
        </div>
      </div>

      {/* Model Assumptions Panel */}
      {configData && (
        <div className="p-7 rounded-[28px] border border-[#E8DFC8] bg-white shadow-gallery-sm space-y-4">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-[#C59341]" />
            <h3 className="text-lg font-serif italic text-[#1C1A18] font-bold">
              Financial Assumptions (GET /api/config)
            </h3>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
            <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E8DFC8]">
              <span className="text-[10px] text-[#7D756C] block uppercase">K-FACTOR DECAY</span>
              <span className="font-bold text-[#1C1A18]">{configData.k_factor}</span>
            </div>
            <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E8DFC8]">
              <span className="text-[10px] text-[#7D756C] block uppercase">GROSS MARGIN BASELINE</span>
              <span className="font-bold text-[#1C1A18]">{((configData.default_margin || 0.6) * 100).toFixed(0)}%</span>
            </div>
            <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#E8DFC8]">
              <span className="text-[10px] text-[#7D756C] block uppercase">PRE-REVENUE DISCOUNT</span>
              <span className="font-bold text-[#1C1A18]">{((configData.pre_revenue_discount || 0.5) * 100).toFixed(0)}%</span>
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
  );
};
