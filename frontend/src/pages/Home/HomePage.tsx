import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { CreationAdamHero } from '../../components/hero/CreationAdamHero';
import { GlobalIntelligenceHUD } from '../../components/globe/GlobalIntelligenceHUD';
import aiStudioHandshakeBg from '../../assets/ai-studio-handshake-bg.jpg';
import referenceArtBg from '../../assets/creation-reference-art.jpg';
import { api } from '../../api/client';
import { AppProduct, SystemStats } from '../../types';
import {
  ArrowRight,
  Sparkles,
  Globe2,
  Cpu,
  BarChart3,
  ShieldCheck,
  Layers,
  Eye,
  DollarSign,
  CheckCircle2,
  Compass,
  ArrowUpRight,
} from 'lucide-react';

export const HomePage: React.FC = () => {
  const [featuredApp, setFeaturedApp] = useState<AppProduct | null>(null);
  const [stats, setStats] = useState<SystemStats | null>(null);

  useEffect(() => {
    api.getApps()
      .then((apps) => {
        if (apps && apps.length > 0) {
          setFeaturedApp(apps[0]);
        }
      })
      .catch(() => {});
    api.getSystemStats()
      .then((st) => setStats(st))
      .catch(() => {});
  }, []);

  return (
    <div className="relative bg-[#FAF7F2] text-[#1C1A18] selection:bg-[#C59341]/25 selection:text-[#1C1A18] min-h-screen">
      
      {/* ─────────────────────────────────────────────────────────────
          THE SIGNATURE HERO INTERACTION: Creation of Adam Scroll Scene
         ───────────────────────────────────────────────────────────── */}
      <CreationAdamHero />

      {/* ─────────────────────────────────────────────────────────────
          SECTION 1: Global Market Intelligence Telemetry
         ───────────────────────────────────────────────────────────── */}
      <section id="features" className="relative z-10 py-32 px-6 sm:px-10 md:px-14 max-w-7xl mx-auto border-t border-[#E8DFC8]">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-16 gap-6">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[11px] font-mono tracking-[0.2em] text-[#8F6522] bg-[#FAF5ED] border border-[#C59341]/35 mb-4 uppercase">
              <Globe2 className="w-3.5 h-3.5 text-[#C59341]" />
              <span>Geographic Expansion Protocol</span>
            </div>
            <h2 className="font-serif italic text-4xl sm:text-5xl md:text-6xl font-normal text-[#1C1A18] tracking-tight leading-[1.05]">
              Interactive Global<br />Market Intelligence
            </h2>
            <p className="text-[#5C554B] text-base md:text-lg mt-4 max-w-2xl font-light leading-relaxed">
              Explore measured buyer density, search volume intensity, and empirical willingness-to-pay signals across 180+ global territories before committing capital.
            </p>
          </div>
          <Link
            to="/studio?tab=market"
            className="group inline-flex items-center gap-2 px-6 py-3 rounded-full btn-gallery-secondary text-sm font-semibold shadow-gallery-sm"
          >
            <span>Launch telemetry suite</span>
            <ArrowRight className="w-4 h-4 text-[#C59341] animate-arrow-glide group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>

        <GlobalIntelligenceHUD />
      </section>

      {/* ─────────────────────────────────────────────────────────────
          SECTION 2: AI Marketing Studio — The Laboratory of Resonance
         ───────────────────────────────────────────────────────────── */}
      <section className="relative z-10 w-full py-32 overflow-hidden border-t border-[#E8DFC8] bg-gradient-to-b from-[#FAF7F2] via-[#F5EFE6]/60 to-[#FAF7F2]">
        {/* Bold Visible Robotic-Human Handshake Backdrop */}
        <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden opacity-60 md:opacity-75">
          <img
            src={aiStudioHandshakeBg}
            alt="Human and Robotic Handshake Connection"
            aria-hidden="true"
            className="w-full h-full object-cover object-[center_30%] filter brightness-105 contrast-110 saturate-105"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#FAF7F2]/80 via-transparent to-[#FAF7F2]/90" />
          <div className="absolute inset-0 bg-radial from-transparent via-[#FAF7F2]/30 to-[#FAF7F2]/80" />
        </div>

        <div className="max-w-7xl mx-auto px-6 sm:px-10 md:px-14 relative z-10">
          <div className="max-w-3xl mb-16 p-6 sm:p-8 rounded-3xl glass-window-apple shadow-gallery-card">
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[11px] font-mono tracking-[0.2em] text-[#3F4F37] badge-olive mb-4 uppercase font-bold">
              <Sparkles className="w-3.5 h-3.5 text-[#C59341]" />
              <span>AI Marketing Studio & Shaking Hands Synergy</span>
            </div>
            <h2 className="font-serif italic text-4xl sm:text-5xl md:text-6xl font-bold text-[#1C1A18] tracking-tight leading-[1.05]">
              Deploy Real Demand Tests<br />in Under 15 Minutes
            </h2>
            <p className="text-[#3F3933] text-base md:text-lg mt-4 font-normal leading-relaxed">
              TractionLab extracts your product vision, crafts an ethical waitlist landing page with pre-launch pricing intent, synthesizes 3 targeted ad angles, and conducts simulated persona resonance panels.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                icon: <Layers className="w-5 h-5 text-[#C59341]" />,
                title: 'Live Public Landing Page',
                desc: 'Generates structured editorial hero, value propositions, and email waitlist. Ethical price button clearly disclaims pre-launch with zero payment taken.',
                link: '/studio',
                label: 'Configure Landing Page',
                highlight: false,
              },
              {
                icon: <Cpu className="w-5 h-5 text-[#526647]" />,
                title: '3 Multi-Angle Campaign Variants',
                desc: 'Pain-relief, efficiency, and trust-first hooks meticulously formatted for immediate copy-pasting to X, LinkedIn, Reddit, and Meta Ads.',
                link: '/studio',
                label: 'Inspect Ad Copy Variants',
                highlight: true,
              },
              {
                icon: <Eye className="w-5 h-5 text-[#C59341]" />,
                title: 'Synthetic Persona Resonance',
                desc: '10–20 realistic AI buyer personas evaluate each variant (1–10) with rationale. Transparently weighted and clearly labelled as simulated feedback.',
                link: '/studio',
                label: 'Test Simulated Panels',
                highlight: false,
              },
            ].map((card, i) => (
              <div
                key={i}
                className="p-8 rounded-[28px] glass-window-apple border border-[#E8DFC8] hover:border-[#C59341] transition-all flex flex-col justify-between group shadow-gallery-card hover:shadow-gallery-elevated"
              >
                <div>
                  <div className="w-12 h-12 rounded-2xl bg-[#FAF5ED] border border-[#E8DFC8] flex items-center justify-center mb-6 transition-colors group-hover:border-[#C59341] shadow-sm">
                    {card.icon}
                  </div>
                  <h3 className="text-2xl font-serif italic font-bold text-[#1C1A18] mb-3">{card.title}</h3>
                  <p className="text-sm text-[#4A453F] leading-relaxed font-normal">{card.desc}</p>
                </div>
                <Link
                  to={card.link}
                  className="mt-8 text-xs font-bold tracking-wide text-[#1C1A18] flex items-center gap-1.5 group-hover:text-[#C59341] transition-colors"
                >
                  <span>{card.label}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#C59341] animate-arrow-glide group-hover:translate-x-1 transition-transform" />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          SECTION 3: The Defensible Demand Score — Statistical Rigor
         ───────────────────────────────────────────────────────────── */}
      <section className="relative z-10 py-32 px-6 sm:px-10 md:px-14 max-w-7xl mx-auto border-t border-[#E8DFC8]">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[11px] font-mono tracking-[0.2em] text-[#8F6522] bg-[#FAF5ED] border border-[#C59341]/35 mb-4 uppercase">
              <BarChart3 className="w-3.5 h-3.5 text-[#C59341]" />
              <span>Statistical Validation Standard</span>
            </div>
            <h2 className="font-serif italic text-4xl sm:text-5xl md:text-6xl font-normal text-[#1C1A18] tracking-tight leading-[1.05]">
              The Defensible<br />Demand Score
            </h2>
            <p className="text-[#5C554B] text-base md:text-lg mt-4 font-light leading-relaxed">
              Real conversion mathematics. Every score is mathematically bound using 95% Wilson score confidence intervals across 4 empirical signals.
            </p>

            <div className="space-y-3 mt-8">
              {[
                { label: 'Real Intent', weight: '40%', desc: 'Verified waitlist signups and real-world ad click-through rate' },
                { label: 'Willingness to Pay', weight: '30%', desc: 'Fake-door pricing click conversion against total unique signups' },
                { label: 'Market Organic Pull', weight: '20%', desc: 'Community discussions, Reddit queries, and developer forum velocity' },
                { label: 'Message Resonance', weight: '10%', desc: 'Mean synthetic persona rating — lowest algorithmic weight' },
              ].map((s, i) => (
                <div
                  key={i}
                  className="p-4 rounded-xl border border-[#E8DFC8] bg-white hover:border-[#C59341] transition-all flex items-center justify-between gap-4 shadow-gallery-sm"
                >
                  <div>
                    <div className="text-sm font-semibold text-[#1C1A18]">{s.label}</div>
                    <div className="text-xs text-[#7D756C] mt-0.5 font-light">{s.desc}</div>
                  </div>
                  <span className="shrink-0 text-xs font-mono font-semibold px-3 py-1 rounded-full bg-[#FAF5ED] text-[#8F6522] border border-[#C59341]/30">
                    {s.weight}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-9">
              <Link
                to="/demand-score"
                className="group inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full btn-gold text-sm font-semibold shadow-gallery-sm"
              >
                <span>Explore Circular Score Visualizer</span>
                <ArrowRight className="w-4 h-4 text-white group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
          </div>

          {/* Score Card Exhibition Preview */}
          <div className="p-10 rounded-[28px] border border-[#E8DFC8] bg-white shadow-gallery-elevated flex flex-col items-center text-center relative">
            <div className="absolute top-5 right-5 px-3 py-1 rounded-full bg-[#FAF5ED] text-[10px] font-mono text-[#8F6522] border border-[#C59341]/30 uppercase font-semibold">
              SAMPLE BENCHMARK: 200 PROFILES
            </div>

            <div className="relative w-56 h-56 flex items-center justify-center my-8">
              {/* Refined Gold & Sand Concentric Dial */}
              <div className="absolute inset-0 rounded-full border-4 border-[#E8DFC8]" />
              <div
                className="absolute inset-0 rounded-full border-4 border-t-[#C59341] border-r-[#D4A359] border-b-transparent border-l-transparent -rotate-45"
                style={{ strokeDasharray: 200 }}
              />
              <div className="w-40 h-40 rounded-full bg-[#FAF7F2] border border-[#E8DFC8] flex flex-col items-center justify-center shadow-inner">
                <span className="text-[10px] font-mono tracking-widest text-[#7D756C] uppercase">DEMAND SCORE</span>
                <span className="text-6xl font-serif italic text-[#1C1A18] mt-1 font-normal">77</span>
                <span className="text-[11px] text-[#8F6522] font-mono font-medium mt-1">Band: 60 – 77</span>
              </div>
            </div>

            <div className="w-full flex items-center justify-between px-6 py-4 rounded-xl bg-[#FAF7F2] border border-[#E8DFC8] text-left">
              <div>
                <div className="text-[10px] text-[#7D756C] font-mono uppercase tracking-wider">Confidence Level</div>
                <div className="text-sm font-semibold text-[#1C1A18] mt-0.5">Medium Confidence (95% CI)</div>
              </div>
              <div className="text-right">
                <div className="text-[10px] text-[#7D756C] font-mono uppercase tracking-wider">Recommendation</div>
                <div className="text-sm font-semibold text-[#C59341] mt-0.5">Proceed to Product</div>
              </div>
            </div>

            <p className="text-xs text-[#7D756C] mt-6 max-w-sm leading-relaxed font-light">
              Applications with fewer than 30 visitors trigger an honest <strong className="text-[#1C1A18] font-semibold">Insufficient Data</strong> state rather than an unfounded vanity score.
            </p>
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          SECTION 4: Revenue & Valuation Funnel — Flippa Multiples
         ───────────────────────────────────────────────────────────── */}
      <section className="relative z-10 py-32 px-6 sm:px-10 md:px-14 max-w-7xl mx-auto border-t border-[#E8DFC8]">
        <div className="max-w-3xl mb-16">
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[11px] font-mono tracking-[0.2em] text-[#8F6522] bg-[#FAF5ED] border border-[#C59341]/35 mb-4 uppercase">
            <DollarSign className="w-3.5 h-3.5 text-[#C59341]" />
            <span>Valuation Mathematics</span>
          </div>
          <h2 className="font-serif italic text-4xl sm:text-5xl md:text-6xl font-normal text-[#1C1A18] tracking-tight leading-[1.05]">
            Revenue Modeling<br />& Valuation Ranges
          </h2>
          <p className="text-[#5C554B] text-base md:text-lg mt-4 font-light leading-relaxed">
            Project monthly recurring revenue and acquisition multiples anchored to measured conversion, pricing intent, and H1 2026 Flippa comparable transaction data.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-8 rounded-[24px] border border-[#E8DFC8] bg-white shadow-gallery-sm flex flex-col justify-between">
            <div>
              <span className="text-[10px] font-mono text-[#7D756C] uppercase tracking-widest font-semibold">Conservative Scenario</span>
              <div className="text-3xl font-serif italic text-[#1C1A18] mt-4 font-normal">
                ₹6,100 <span className="text-xs text-[#7D756C] font-mono not-italic font-normal">/ month</span>
              </div>
              <div className="text-sm font-semibold text-[#5C554B] mt-2">Valuation: ₹58,000</div>
            </div>
            <div className="mt-8 pt-4 border-t border-[#E8DFC8] text-xs text-[#7D756C] font-light leading-relaxed">
              Conservative Wilson lower bound applied to measured waitlist conversions.
            </div>
          </div>

          <div className="p-8 rounded-[24px] border-2 border-[#C59341] bg-[#FAF5ED] shadow-gallery-elevated relative flex flex-col justify-between">
            <div className="absolute -top-3.5 right-6 px-3 py-0.5 rounded-full text-[10px] font-mono bg-[#1C1A18] text-[#FAF7F2] font-semibold uppercase tracking-wider">
              MID BASELINE
            </div>
            <div>
              <span className="text-[10px] font-mono text-[#8F6522] uppercase tracking-widest font-semibold">Midpoint Scenario</span>
              <div className="text-4xl font-serif italic text-[#1C1A18] mt-4 font-normal">
                ₹18,700 <span className="text-xs text-[#7D756C] font-mono not-italic font-normal">/ month</span>
              </div>
              <div className="text-base text-[#C59341] mt-2 font-semibold">Valuation: ₹2,94,000</div>
            </div>
            <div className="mt-8 pt-4 border-t border-[#C59341]/30 text-xs text-[#5C554B] font-light leading-relaxed">
              Measured 12% waitlist conversion & 25% price clicks with 2.62x ARR median multiple.
            </div>
          </div>

          <div className="p-8 rounded-[24px] border border-[#E8DFC8] bg-white shadow-gallery-sm flex flex-col justify-between">
            <div>
              <span className="text-[10px] font-mono text-[#7D756C] uppercase tracking-widest font-semibold">Optimistic Scenario</span>
              <div className="text-3xl font-serif italic text-[#1C1A18] mt-4 font-normal">
                ₹48,300 <span className="text-xs text-[#7D756C] font-mono not-italic font-normal">/ month</span>
              </div>
              <div className="text-sm font-semibold text-[#8F6522] mt-2">Valuation: ₹9,50,000</div>
            </div>
            <div className="mt-8 pt-4 border-t border-[#E8DFC8] text-xs text-[#7D756C] font-light leading-relaxed">
              Upper-quartile 5.46x multiple applied to maximum Wilson bound under channel scale.
            </div>
          </div>
        </div>

        <div className="mt-10 flex justify-end">
          <Link
            to="/revenue-valuation"
            className="group text-sm font-semibold text-[#1C1A18] hover:text-[#C59341] flex items-center gap-2 transition-colors"
          >
            <span>Inspect Full Financial Funnel & Valuation Assumptions</span>
            <ArrowRight className="w-4 h-4 text-[#C59341] animate-arrow-glide group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          SECTION 5: Verified Pre-Revenue Acquisition Marketplace
         ───────────────────────────────────────────────────────────── */}
      <section className="relative z-10 py-32 px-6 sm:px-10 md:px-14 max-w-7xl mx-auto border-t border-[#E8DFC8]">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-16 gap-6">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[11px] font-mono tracking-[0.2em] text-[#8F6522] bg-[#FAF5ED] border border-[#C59341]/35 mb-4 uppercase">
              <ShieldCheck className="w-3.5 h-3.5 text-[#C59341]" />
              <span>Acquisition Marketplace</span>
            </div>
            <h2 className="font-serif italic text-4xl sm:text-5xl md:text-6xl font-normal text-[#1C1A18] tracking-tight leading-[1.05]">
              Verified Pre-Revenue<br />Acquisition
            </h2>
            <p className="text-[#5C554B] text-base md:text-lg mt-4 max-w-2xl font-light leading-relaxed">
              Acquirers browse apps backed by verifiable demand telemetries rather than founder pitch decks. Every listing carries certified test evidence.
            </p>
          </div>
          <Link
            to="/marketplace"
            className="group inline-flex items-center gap-2 text-sm font-semibold text-[#1C1A18] hover:text-[#C59341] transition-colors"
          >
            <span>View all verified listings</span>
            <ArrowRight className="w-4 h-4 text-[#C59341] animate-arrow-glide group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>

        {/* Featured App Showcase Card — real data from GET /api/apps */}
        <div className="p-8 md:p-12 rounded-[28px] border border-[#E8DFC8] bg-white shadow-gallery-card flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          {featuredApp ? (
            <>
              <div className="max-w-2xl">
                <div className="flex items-center gap-3 mb-3">
                  <span className="px-3 py-1 rounded-full text-[10px] font-mono bg-[#FAF5ED] text-[#8F6522] border border-[#C59341]/40 font-semibold tracking-wider">
                    CERTIFIED DEMAND TESTED
                  </span>
                  <span className="text-xs text-[#7D756C] font-mono">{featuredApp.category || 'General'}</span>
                </div>
                <h3 className="text-3xl font-serif italic text-[#1C1A18]">{featuredApp.name}</h3>
                <p className="text-sm text-[#5C554B] mt-2.5 leading-relaxed font-light">
                  {featuredApp.pitch || 'A verified demand-tested application available in the marketplace.'}
                </p>
                <div className="flex flex-wrap gap-4 mt-6 text-xs font-mono text-[#7D756C]">
                  <span>Visitors: <strong className="text-[#1C1A18]">{featuredApp.visitors || 0}</strong></span>
                  <span className="text-[#E8DFC8]">|</span>
                  <span>Signups: <strong className="text-[#1C1A18]">{featuredApp.signups || 0}</strong></span>
                  {featuredApp.price_clicks !== undefined && featuredApp.price_clicks !== null && (
                    <>
                      <span className="text-[#E8DFC8]">|</span>
                      <span>Price Clicks: <strong className="text-[#8F6522]">{featuredApp.price_clicks}</strong></span>
                    </>
                  )}
                </div>
              </div>
              <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
                <Link
                  to={`/apps/${featuredApp.id}/listing`}
                  className="w-full sm:w-auto px-6 py-3 rounded-full btn-gallery-secondary text-sm font-semibold text-center shadow-gallery-sm"
                >
                  Inspect Proof Badge
                </Link>
                <Link
                  to="/marketplace"
                  className="w-full sm:w-auto px-6 py-3 rounded-full btn-gold text-sm font-semibold text-center shadow-gallery-sm"
                >
                  Browse Marketplace
                </Link>
              </div>
            </>
          ) : (
            <div className="w-full text-center py-10">
              <p className="text-sm text-[#7D756C] font-light">
                No verified listings yet.{' '}
                <Link to="/onboarding" className="text-[#8F6522] font-semibold hover:underline">
                  Validate your first app
                </Link>{' '}
                to become the first featured listing.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          SECTION 6: The Validation Cycle — Museum Gallery Exhibition
         ───────────────────────────────────────────────────────────── */}
      <section id="how-it-works" className="relative z-10 py-32 px-6 sm:px-10 md:px-14 max-w-7xl mx-auto border-t border-[#E8DFC8]">
        <div className="text-center max-w-3xl mx-auto mb-20">
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[11px] font-mono tracking-[0.2em] text-[#8F6522] bg-[#FAF5ED] border border-[#C59341]/35 mb-4 uppercase">
            <span>The Six-Stage Protocol</span>
          </div>
          <h2 className="font-serif italic text-4xl sm:text-5xl md:text-6xl font-normal text-[#1C1A18] tracking-tight leading-[1.05]">
            How TractionLab Works
          </h2>
          <p className="text-[#5C554B] text-base md:text-lg mt-4 font-light leading-relaxed">
            A continuous loop from pre-revenue intuition to defensible acquisition evidence.
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
          {[
            { step: '01', title: 'Submit', desc: 'Paste product pitch or repo concept' },
            { step: '02', title: 'Synthesize', desc: 'AI crafts landing page & ad angles' },
            { step: '03', title: 'Measure', desc: 'Capture genuine waitlist & intent clicks' },
            { step: '04', title: 'Compute', desc: 'Calculate 95% Wilson Demand Score' },
            { step: '05', title: 'Valuate', desc: 'Model ARR & Flippa exit multiples' },
            { step: '06', title: 'Transact', desc: 'Connect with verified buyers' },
          ].map((item, idx) => (
            <div
              key={idx}
              className="group p-6 rounded-2xl border border-[#E8DFC8] bg-white hover:border-[#C59341] transition-all flex flex-col justify-between h-48 shadow-gallery-sm hover:shadow-gallery-elevated"
            >
              <span className="text-xs font-mono text-[#C59341] group-hover:text-[#8F6522] tracking-widest font-semibold transition-colors">
                {item.step}
              </span>
              <div>
                <div className="text-lg font-serif italic text-[#1C1A18] mb-1.5">{item.title}</div>
                <div className="text-xs text-[#7D756C] font-light leading-snug">{item.desc}</div>
              </div>
              <div className="w-8 h-0.5 bg-[#C59341] rounded-full opacity-40 group-hover:opacity-100 transition-opacity" />
            </div>
          ))}
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          SECTION 7: Final Invitation
         ───────────────────────────────────────────────────────────── */}
      <section className="relative z-10 py-32 px-6 sm:px-10 md:px-14 text-center max-w-4xl mx-auto border-t border-[#E8DFC8]">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[#E8DFC8] bg-white text-[11px] font-mono tracking-[0.2em] text-[#C59341] uppercase mb-6 shadow-sm">
          <Sparkles className="w-3.5 h-3.5 text-[#C59341]" />
          <span>The Sovereign Builder</span>
        </div>

        <h2 className="font-serif italic text-4xl sm:text-6xl md:text-7xl font-normal text-[#1C1A18] tracking-tight leading-[1.02]">
          Stop building in the dark.
        </h2>
        <p className="text-[#5C554B] text-base sm:text-lg md:text-xl mt-6 mb-10 max-w-xl mx-auto font-light leading-relaxed">
          Validate your vibe-coded application in 15 minutes before writing another line of production backend code.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link
            to="/onboarding"
            className="group inline-flex items-center gap-2.5 px-9 py-4 rounded-full btn-gold font-semibold text-base shadow-gallery-sm"
          >
            <span>Start AI Onboarding</span>
            <ArrowRight className="w-4 h-4 text-white group-hover:translate-x-1 transition-transform" />
          </Link>
          <Link
            to="/marketplace"
            className="inline-flex items-center gap-2 px-8 py-4 rounded-full btn-gallery-secondary font-medium text-base shadow-gallery-sm"
          >
            <span>Browse Acquisitions</span>
            <ArrowUpRight className="w-4 h-4 text-[#7D756C]" />
          </Link>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          CURATED GALLERY FOOTER
         ───────────────────────────────────────────────────────────── */}
      <footer className="relative z-10 py-12 px-6 sm:px-10 md:px-14 border-t border-[#E8DFC8] text-xs text-[#7D756C] bg-white/60">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="w-6 h-6 rounded-md border border-[#E8DFC8] bg-white flex items-center justify-center">
              <Cpu className="w-3 h-3 text-[#C59341]" />
            </div>
            <span>TractionLab © 2026. Human Imagination × Machine Intelligence.</span>
          </div>

          <div className="flex flex-wrap items-center gap-8 font-mono text-[11px] tracking-wider uppercase">
            <Link to="/studio?tab=market" className="hover:text-[#1C1A18] transition-colors">Global Intel</Link>
            <Link to="/marketplace" className="hover:text-[#1C1A18] transition-colors">Marketplace</Link>
            <Link to="/settings" className="hover:text-[#1C1A18] transition-colors">API Contract</Link>
            <Link to="/onboarding" className="hover:text-[#C59341] transition-colors">Get Started</Link>
          </div>
        </div>
      </footer>

    </div>
  );
};
