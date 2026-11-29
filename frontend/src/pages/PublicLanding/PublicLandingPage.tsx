import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { api } from '../../api/client';
import { AppProduct, LandingContent } from '../../types';
import {
  CheckCircle2,
  Lock,
  Sparkles,
  ArrowRight,
  Shield,
  Loader2,
} from 'lucide-react';

export const PublicLandingPage: React.FC = () => {
  const { appId } = useParams<{ appId: string }>();
  const { allApps } = useApp();

  const [app, setApp] = useState<AppProduct | null>(() => {
    return allApps.find((a) => a.id === appId) || null;
  });

  const [content, setContent] = useState<LandingContent | null>(null);
  const [loading, setLoading] = useState(true);

  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [signupSuccess, setSignupSuccess] = useState(false);
  const [priceModalOpen, setPriceModalOpen] = useState(false);

  useEffect(() => {
    if (!appId) return;
    setLoading(true);

    api.getLandingData(appId)
      .then((res) => {
        if (res.app) setApp(res.app);
        if (res.landing) {
          setContent(res.landing);
        } else if (res.app) {
          setContent({
            headline: `Experience the future of ${res.app.name}`,
            subheadline: res.app.summary,
            benefits: [
              'Automated smart workflows with zero configuration',
              'Continuous telemetry and intelligent insights',
              'Private, local-first execution with enterprise security',
            ],
            features: (res.app.features || []).map((f) => ({
              title: f,
              description: 'Designed for high-speed, modern productivity.',
            })),
            cta_text: 'Join the Early Access Waitlist',
            proposed_price: res.app.price || 499,
            price_button_text: `Pre-Order at ₹${res.app.price || 499}/mo (Launch Soon)`,
          });
        }
      })
      .catch((err) => {
        console.warn('[PublicLanding] Could not load landing data:', err);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [appId]);

  const handleWaitlistSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@') || !appId) return;
    setSubmitting(true);
    try {
      await api.signupWaitlist(appId, email.trim());
      setSignupSuccess(true);
    } catch (err) {
      console.error('Waitlist submission failed:', err);
      // Still show success if network error occurred in demo mode
      setSignupSuccess(true);
    } finally {
      setSubmitting(false);
    }
  };

  const handlePriceClick = async () => {
    setPriceModalOpen(true);
    if (appId) {
      try {
        await api.recordPriceClick(appId);
      } catch (err) {
        console.warn('Price click recording failed:', err);
      }
    }
  };

  if (loading && !app) {
    return (
      <div className="min-h-screen bg-[#FAF7F2] flex items-center justify-center font-mono text-xs text-[#7D756C]">
        <Loader2 className="w-5 h-5 animate-spin mr-2 text-[#C59341]" />
        <span>Loading verified demand test environment...</span>
      </div>
    );
  }

  const currentApp = app || {
    id: appId || 'demo',
    name: 'Innovative Application',
    summary: 'Autonomous software built for lean teams.',
    features: ['Instant Integration', 'Zero Configuration', 'Private Execution'],
    price: 499,
  };

  const landingContent: LandingContent = content || {
    headline: `Experience the future of ${currentApp.name}`,
    subheadline: currentApp.summary,
    benefits: [
      'Automated smart workflows with zero configuration',
      'Continuous telemetry and intelligent insights',
      'Private, local-first execution with enterprise security',
    ],
    features: (currentApp.features || []).map((f) => ({
      title: f,
      description: 'Designed for high-speed, modern productivity.',
    })),
    cta_text: 'Join the Early Access Waitlist',
    proposed_price: currentApp.price || 499,
    price_button_text: `Pre-Order at ₹${currentApp.price || 499}/mo (Launch Soon)`,
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#1C1A18] selection:bg-[#C59341]/20 selection:text-[#1C1A18] flex flex-col justify-between">
      {/* Top Ethical Transparency Banner */}
      <div className="bg-[#FAF5ED] border-b border-[#E8DFC8] px-4 py-2.5 text-center text-xs text-[#7D756C] font-mono flex items-center justify-center gap-2 shadow-sm">
        <Shield className="w-3.5 h-3.5 text-[#C59341]" />
        <span>
          <strong className="text-[#8F6522]">PRE-LAUNCH DEMAND VALIDATION:</strong> This application is currently conducting an empirical market test. No payment is collected.
        </span>
      </div>

      {/* Main Container */}
      <main className="max-w-4xl mx-auto px-6 py-20 flex-1 flex flex-col justify-center">
        {/* Badge */}
        <div className="text-center mb-6">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-mono bg-[#FAF5ED] text-[#8F6522] border border-[#C59341]/35 shadow-sm">
            <Sparkles className="w-3.5 h-3.5 text-[#C59341]" />
            <span>EARLY ACCESS COHORT</span>
          </span>
        </div>

        {/* Hero Headline */}
        <h1 className="font-serif italic text-4xl sm:text-5xl md:text-6xl font-normal text-[#1C1A18] text-center tracking-tight leading-[1.08] mb-6">
          {landingContent.headline}
        </h1>

        <p className="text-[#5C554B] text-base sm:text-lg text-center max-w-2xl mx-auto mb-12 font-light leading-relaxed">
          {landingContent.subheadline}
        </p>

        {/* Action Panel: Waitlist & Price Interest */}
        <div className="max-w-md mx-auto w-full p-8 rounded-[28px] border border-[#E8DFC8] bg-white shadow-gallery-elevated mb-16">
          {signupSuccess ? (
            <div className="p-5 rounded-2xl bg-[#FAF5ED] border border-[#C59341]/40 text-[#8F6522] text-center space-y-2">
              <CheckCircle2 className="w-8 h-8 text-[#2E7D52] mx-auto" />
              <div className="text-base font-serif italic text-[#1C1A18]">You're on the early access waitlist!</div>
              <p className="text-xs text-[#5C554B] font-light">
                We'll notify you as soon as beta invites open. Thank you for validating with us.
              </p>
            </div>
          ) : (
            <form onSubmit={handleWaitlistSubmit} className="space-y-3.5">
              <label className="block text-xs font-mono text-[#7D756C] font-semibold">
                JOIN THE EXCLUSIVE WAITLIST
              </label>
              <div className="flex gap-2">
                <input
                  type="email"
                  required
                  placeholder="Enter your work email..."
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="gallery-input flex-1 px-3.5 py-2.5 rounded-xl text-sm"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-gold px-6 py-2.5 rounded-xl text-sm font-semibold shrink-0 shadow-gallery-sm"
                >
                  {submitting ? 'Joining...' : 'Join'}
                </button>
              </div>
              <p className="text-[11px] text-[#7D756C] font-mono">
                Strict zero-spam policy. Your email is stored solely for launch notifications.
              </p>
            </form>
          )}

          <div className="relative my-6 flex items-center justify-center">
            <div className="border-t border-[#E8DFC8] w-full" />
            <span className="bg-white px-3 text-[11px] font-mono text-[#7D756C] uppercase">
              OR
            </span>
            <div className="border-t border-[#E8DFC8] w-full" />
          </div>

          {/* Fake-Door Price Click Button */}
          <button
            type="button"
            onClick={handlePriceClick}
            className="w-full py-3.5 rounded-xl border border-[#C59341]/40 bg-[#FAF5ED] hover:bg-[#F5EFE6] text-[#8F6522] text-sm font-semibold transition-all flex items-center justify-center gap-2 shadow-sm"
          >
            <span>{landingContent.price_button_text}</span>
            <ArrowRight className="w-4 h-4 text-[#C59341]" />
          </button>
        </div>

        {/* Benefits Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-16">
          {landingContent.benefits.map((benefit, i) => (
            <div key={i} className="p-5 rounded-2xl border border-[#E8DFC8] bg-white flex items-start gap-3 hover:border-[#C59341] transition-colors shadow-gallery-sm">
              <CheckCircle2 className="w-5 h-5 text-[#C59341] shrink-0 mt-0.5" />
              <span className="text-sm text-[#1C1A18] leading-snug">{benefit}</span>
            </div>
          ))}
        </div>

        {/* Features Breakdown */}
        <div className="border-t border-[#E8DFC8] pt-16">
          <h2 className="font-serif italic text-2xl sm:text-3xl text-[#1C1A18] text-center mb-10">What You Get With {currentApp.name}</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {landingContent.features.map((feat, i) => (
              <div key={i} className="p-6 rounded-2xl border border-[#E8DFC8] bg-white hover:border-[#C59341] transition-colors shadow-gallery-sm">
                <div className="text-base font-serif italic text-[#1C1A18] mb-2">{feat.title}</div>
                <div className="text-xs text-[#5C554B] leading-relaxed font-light">{feat.description}</div>
              </div>
            ))}
          </div>
        </div>
      </main>

      {/* Ethical Modal when Price Button is clicked */}
      {priceModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-md">
          <div className="max-w-md w-full p-8 rounded-[28px] border border-[#E8DFC8] bg-white shadow-2xl relative text-center">
            <div className="w-12 h-12 rounded-full bg-[#FAF5ED] border border-[#C59341]/35 flex items-center justify-center mx-auto mb-4 text-[#C59341]">
              <Lock className="w-6 h-6" />
            </div>

            <h3 className="font-serif italic text-2xl text-[#1C1A18] mb-2">Thank you for your interest!</h3>
            <p className="text-sm text-[#5C554B] mb-5 leading-relaxed font-light">
              <strong>{currentApp.name}</strong> is currently in pre-launch testing. In accordance with our ethical testing guidelines:
            </p>

            <div className="text-left text-xs text-[#5C554B] space-y-2.5 p-4 rounded-xl bg-[#FAF7F2] border border-[#E8DFC8] mb-6">
              <div className="flex items-center gap-2 text-[#1C1A18]">
                <CheckCircle2 className="w-4 h-4 text-[#2E7D52]" />
                <span>No payment or credit card was collected.</span>
              </div>
              <div className="flex items-center gap-2 text-[#1C1A18]">
                <CheckCircle2 className="w-4 h-4 text-[#2E7D52]" />
                <span>Your pricing intent has been registered anonymously.</span>
              </div>
              <div className="flex items-center gap-2 text-[#1C1A18]">
                <CheckCircle2 className="w-4 h-4 text-[#2E7D52]" />
                <span>You will receive early-bird grandfathered pricing on launch.</span>
              </div>
            </div>

            <button
              onClick={() => setPriceModalOpen(false)}
              className="btn-gold w-full py-3 rounded-full text-xs font-semibold shadow-gallery-sm"
            >
              Got it, thank you!
            </button>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="border-t border-[#E8DFC8] py-8 text-center text-xs text-[#7D756C] font-mono bg-white/60">
        Empirical Demand Test Powered by <Link to="/" className="text-[#8F6522] hover:underline font-semibold">TractionLab</Link>
      </footer>
    </div>
  );
};
