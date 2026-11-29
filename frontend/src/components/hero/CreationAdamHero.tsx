import React, { useRef, useState, useEffect } from 'react';
import { motion, useScroll, useTransform, useSpring } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Sparkles,
  Sliders,
  ChevronDown,
  Cpu,
  ArrowUpRight,
  TrendingUp,
  ShieldCheck,
  DollarSign,
  Layers,
  Globe2
} from 'lucide-react';
import creationBgFresco from '../../assets/creation-bg-fresco.jpg';
import creationRobotClean from '../../assets/creation-robot-clean.png';
import creationHumanClean from '../../assets/creation-human-clean.png';
import dollarCutoutClean from '../../assets/dollar-cutout-clean.png';

export const CreationAdamHero: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Track scroll through the pinned container
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end end'],
  });

  // Buttery-smooth spring interpolation
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 85,
    damping: 26,
    restDelta: 0.0002,
  });

  // -------------------------------------------------------------
  // CAMERA ZOOM: Keeps zoomed out naturally as requested
  // "It should be zoomed out."
  // -------------------------------------------------------------
  const sceneScale = useTransform(
    smoothProgress,
    [0, 0.45, 0.75, 1],
    [1.0, 1.04, 1.15, 1.25]
  );

  // Background blur on scroll, reverses back to sharp when scrolling up
  const bgBlur = useTransform(
    smoothProgress,
    [0, 0.15, 0.45, 0.72, 1],
    [0, 2, 8, 16, 22]
  );

  // Background artwork opacity during transition into main window
  const bgOpacity = useTransform(
    smoothProgress,
    [0, 0.65, 0.82, 0.96],
    [1, 0.95, 0.35, 0.04]
  );

  // -------------------------------------------------------------
  // FINGERS SEPARATION CHOREOGRAPHY:
  // "These two fingers should separate, then the dollar bill guy should come."
  // Starts together at scroll=0, cleanly separates to left and right
  // -------------------------------------------------------------
  const robotX = useTransform(
    smoothProgress,
    [0, 0.12, 0.48, 0.75, 1],
    ['0%', '-4%', '-26%', '-38%', '-55%']
  );

  const humanX = useTransform(
    smoothProgress,
    [0, 0.12, 0.48, 0.75, 1],
    ['0%', '4%', '26%', '38%', '55%']
  );

  // Spark between the fingertips: radiates when together, fades as they separate
  const sparkScale = useTransform(
    smoothProgress,
    [0, 0.15, 0.42, 0.6],
    [1, 1.5, 2.2, 0.5]
  );
  const sparkOpacity = useTransform(
    smoothProgress,
    [0, 0.18, 0.38, 0.52],
    [0.9, 1, 0.8, 0]
  );

  // -------------------------------------------------------------
  // DOLLAR BILL GUY EMERGENCE:
  // "then the dollar bill guy should come."
  // Rises up through the center opening between the separating fingers!
  // -------------------------------------------------------------
  const dollarOpacity = useTransform(
    smoothProgress,
    [0.26, 0.42, 0.68, 0.84],
    [0, 1, 1, 0]
  );
  const dollarScale = useTransform(
    smoothProgress,
    [0.26, 0.46, 0.68, 0.84],
    [0.55, 1.08, 1.0, 0.82]
  );
  const dollarY = useTransform(
    smoothProgress,
    [0.26, 0.46, 0.68, 0.84],
    [60, 0, -10, -50]
  );

  // -------------------------------------------------------------
  // KEYNOTE FLASH BURST
  // -------------------------------------------------------------
  const flashOpacity = useTransform(
    smoothProgress,
    [0.6, 0.7, 0.78, 0.86],
    [0, 0.96, 0.65, 0]
  );

  // -------------------------------------------------------------
  // STAGE 1 & 2 INTRO TEXT
  // -------------------------------------------------------------
  const introTextOpacity = useTransform(
    smoothProgress,
    [0, 0.14, 0.25],
    [1, 0.5, 0]
  );
  const introTextY = useTransform(smoothProgress, [0, 0.25], [0, -35]);

  // -------------------------------------------------------------
  // STAGE 5: REVEALED APPLE-STYLE MAIN PLATFORM WINDOW
  // -------------------------------------------------------------
  const revealedContentOpacity = useTransform(
    smoothProgress,
    [0.74, 0.86, 1],
    [0, 0.95, 1]
  );
  const revealedContentY = useTransform(
    smoothProgress,
    [0.74, 0.87, 1],
    [60, 10, 0]
  );
  const revealedContentScale = useTransform(
    smoothProgress,
    [0.74, 0.87, 1],
    [0.92, 0.98, 1]
  );

  const handleSkipAnimation = () => {
    if (containerRef.current) {
      const containerBottom =
        containerRef.current.offsetTop + containerRef.current.offsetHeight - window.innerHeight;
      window.scrollTo({
        top: containerBottom,
        behavior: 'smooth',
      });
    }
  };

  return (
    <div
      ref={containerRef}
      className="relative w-full"
      style={{ height: reducedMotion ? '100vh' : '360vh' }}
    >
      {/* Pinned Full-Screen Viewport Container */}
      <div className="sticky top-0 h-screen w-full overflow-hidden bg-[#FAF7F2] flex flex-col justify-between">

        {/* ---------------------------------------------------------
            FULL-BLEED SCREEN-COVERING FRESCO BACKGROUND
            Edge-to-edge covering with reversible Apple blur!
           --------------------------------------------------------- */}
        <motion.div
          className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none select-none z-0"
        >
          <motion.div
            className="absolute inset-0 w-full h-full"
            style={{
              opacity: reducedMotion ? 0.35 : bgOpacity,
              filter: reducedMotion
                ? 'none'
                : useTransform(bgBlur, (v) => `blur(${v}px) brightness(${1 + v * 0.003})`),
            }}
          >
            <img
              src={creationBgFresco}
              alt="Fresco Wallpaper"
              className="w-full h-full object-cover object-[center_42%]"
            />
          </motion.div>
        </motion.div>

        {/* ---------------------------------------------------------
            TOP LUXURY BAR
           --------------------------------------------------------- */}
        <header className="relative z-50 flex items-center justify-between px-6 sm:px-10 md:px-14 py-5 bg-white/40 backdrop-blur-md border-b border-[#E8DFC8]/60">
          <Link
            to="/"
            className="flex items-center gap-3 text-xs font-bold tracking-[0.25em] text-[#1C1A18] hover:text-[#C59341] transition-colors uppercase group"
          >
            <div className="w-8 h-8 rounded-lg border border-[#E8DFC8] bg-white flex items-center justify-center group-hover:border-[#C59341] transition-colors shadow-sm">
              <Cpu className="w-4 h-4 text-[#C59341]" />
            </div>
            <span className="font-display text-sm tracking-wider">
              Traction<span className="text-[#C59341]">Lab</span>
            </span>
            <span className="hidden sm:inline-flex px-2 py-0.5 rounded text-[9px] font-mono font-semibold badge-olive">
              PROVE DEMAND
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-[11px] font-semibold tracking-[0.2em] text-[#5C554B] uppercase">
            <a href="#features" className="hover:text-[#1C1A18] transition-colors">Philosophy</a>
            <a href="#how-it-works" className="hover:text-[#1C1A18] transition-colors">Process</a>
            <Link to="/marketplace" className="hover:text-[#1C1A18] transition-colors">Marketplace</Link>
            <Link to="/validator" className="hover:text-[#526647] text-[#526647] font-bold transition-colors">
              Validator Tester
            </Link>
            <Link to="/dashboard" className="hover:text-[#C59341] transition-colors">Workspace</Link>
          </nav>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setReducedMotion(!reducedMotion)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#E8DFC8] bg-white/80 backdrop-blur-sm text-[11px] font-mono text-[#7D756C] hover:text-[#1C1A18] hover:border-[#C59341] transition-all shadow-sm"
              title="Toggle scroll animation"
            >
              <Sliders className="w-3 h-3 text-[#C59341]" />
              <span className="hidden sm:inline">{reducedMotion ? 'Motion: Off' : '3D Motion: On'}</span>
            </button>

            {!reducedMotion && (
              <button
                onClick={handleSkipAnimation}
                className="hidden lg:flex items-center gap-1 text-[11px] font-mono uppercase tracking-wider text-[#7D756C] hover:text-[#C59341] transition-colors font-medium"
              >
                <span>Jump To Platform</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            )}

            <Link
              to="/onboarding"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full btn-gold text-xs font-bold shadow-gallery-sm"
            >
              <span>Validate App</span>
            </Link>
          </div>
        </header>

        {/* ---------------------------------------------------------
            MAIN ZOOMED-OUT STAGE:
            FINGERS SEPARATE, THEN DOLLAR BILL GUY COMES UP FRONT!
           --------------------------------------------------------- */}
        <div
          className="relative flex-1 w-full flex items-center justify-center overflow-hidden z-20"
          style={{ perspective: '1600px' }}
        >
          {/* Main Zoomed-Out Rig */}
          <motion.div
            className="relative w-full max-w-[1440px] h-[75vh] md:h-[84vh] flex items-center justify-center select-none"
            style={{
              scale: reducedMotion ? 1 : sceneScale,
              transformStyle: 'preserve-3d',
            }}
          >
            {/* ROBOT HALF (Moves left on scroll) - 100% Intact Fingertip! */}
            <motion.div
              className="absolute inset-0 flex items-center justify-center pointer-events-none"
              style={{
                x: reducedMotion ? '0%' : robotX,
              }}
            >
              <img
                src={creationRobotClean}
                alt="Robot Finger"
                className="w-full h-full object-contain filter drop-shadow-[0_20px_40px_rgba(28,26,24,0.22)]"
              />
            </motion.div>

            {/* HUMAN ADAM HALF (Moves right on scroll) - 100% Intact Fingertip! */}
            <motion.div
              className="absolute inset-0 flex items-center justify-center pointer-events-none"
              style={{
                x: reducedMotion ? '0%' : humanX,
              }}
            >
              <img
                src={creationHumanClean}
                alt="Adam Human Finger"
                className="w-full h-full object-contain filter drop-shadow-[0_20px_40px_rgba(28,26,24,0.22)]"
              />
            </motion.div>

            {/* Glowing Golden Spark (Separates & Fades as fingers pull apart) */}
            <motion.div
              className="absolute pointer-events-none flex items-center justify-center z-25"
              style={{
                left: '46.8%',
                top: '49.2%',
                transform: 'translate(-50%, -50%)',
                opacity: reducedMotion ? 0.9 : sparkOpacity,
                scale: reducedMotion ? 1.2 : sparkScale,
              }}
            >
              <div className="absolute w-44 h-44 rounded-full bg-radial from-[#FFE39B]/90 via-[#D4A359]/40 to-transparent blur-xl animate-pulse-subtle" />
              <svg className="w-32 h-32 animate-spin-slow opacity-90" viewBox="0 0 100 100" fill="none">
                <circle cx="50" cy="50" r="38" stroke="#D4A359" strokeWidth="1" strokeDasharray="4 6" opacity="0.8" />
                <circle cx="50" cy="50" r="22" stroke="#526647" strokeWidth="1.2" strokeDasharray="3 4" opacity="0.9" />
                <path d="M50 10 L50 22 M50 78 L50 90 M10 50 L22 50 M78 50 L90 50" stroke="#C59341" strokeWidth="1.5" />
                <circle cx="50" cy="22" r="2" fill="#526647" />
                <circle cx="50" cy="78" r="2" fill="#526647" />
                <circle cx="22" cy="50" r="2" fill="#C59341" />
                <circle cx="78" cy="50" r="2" fill="#C59341" />
              </svg>
              <div className="w-4 h-4 rounded-full bg-white shadow-[0_0_24px_10px_rgba(255,255,255,1),0_0_50px_20px_rgba(212,163,89,0.9)]" />
            </motion.div>
          </motion.div>

          {/* ---------------------------------------------------------
              DOLLAR BILL GUY COMES UP FRONT THROUGH THE SEPARATING OPENING!
              "These two fingers should separate, then the dollar bill guy should come."
             --------------------------------------------------------- */}
          <motion.div
            className="absolute inset-0 z-35 pointer-events-none flex flex-col items-center justify-center max-w-2xl mx-auto text-center px-4"
            style={{
              opacity: reducedMotion ? 0 : dollarOpacity,
              scale: reducedMotion ? 1 : dollarScale,
              y: reducedMotion ? 0 : dollarY,
            }}
          >
            {/* The Cutout Image with Glass Glow */}
            <div className="relative group flex items-center justify-center">
              <div className="absolute -inset-8 rounded-full bg-radial from-[#D4A359]/40 via-[#FCE8BD]/25 to-transparent blur-3xl opacity-95" />
              
              <img
                src={dollarCutoutClean}
                alt="Monetize Verified Intent - The Multiple Accelerator"
                className="relative max-h-[58vh] sm:max-h-[68vh] md:max-h-[75vh] object-contain filter drop-shadow-[0_35px_70px_rgba(0,0,0,0.4)]"
              />

              {/* Floating Holographic Badges */}
              <div className="absolute top-4 -right-2 sm:-right-8 px-4 py-2 rounded-full bg-[#1C1A18] text-[#FAF7F2] border-2 border-[#D4A359] text-xs font-mono font-extrabold tracking-widest shadow-2xl flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-[#D4A359]" />
                <span>8.4x MULTIPLE</span>
              </div>
              <div className="absolute bottom-16 -left-2 sm:-left-8 px-4 py-2 rounded-full bg-[#526647] text-white border-2 border-[#A4BD96] text-xs font-mono font-extrabold tracking-widest shadow-2xl flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-white" />
                <span>VERIFIED ARR</span>
              </div>
            </div>

            {/* Dynamic Glass Tagline Banner */}
            <div className="-mt-6 relative z-10 px-8 py-4 rounded-3xl glass-window-apple border border-[#E8DFC8] shadow-[0_20px_50px_rgba(42,39,36,0.18)] max-w-xl">
              <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-[#526647] font-extrabold">
                FROM PRE-REVENUE CODE TO INSTITUTIONAL CAPITAL
              </div>
              <h3 className="font-serif italic text-2xl sm:text-3xl text-[#1C1A18] mt-1 font-extrabold tracking-tight">
                Turn Verified Intent into Enterprise Multiples.
              </h3>
            </div>
          </motion.div>

          {/* ---------------------------------------------------------
              CINEMATIC WHITE/GOLD FLASH BURST
             --------------------------------------------------------- */}
          <motion.div
            className="absolute inset-0 pointer-events-none z-45 bg-radial from-white via-[#FFF9EC]/90 to-transparent"
            style={{
              opacity: reducedMotion ? 0 : flashOpacity,
            }}
          />

          {/* ---------------------------------------------------------
              STAGE 1 & 2 INTRO TEXT
             --------------------------------------------------------- */}
          <motion.div
            className="absolute inset-0 pointer-events-none flex flex-col items-center justify-between py-8 px-6 z-30"
            style={{
              opacity: reducedMotion ? 0 : introTextOpacity,
              y: reducedMotion ? 0 : introTextY,
            }}
          >
            {/* Top Eyebrow */}
            <div className="text-center pt-1">
              <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-[#E8DFC8] bg-white/85 backdrop-blur-md text-[11px] font-mono tracking-[0.25em] text-[#3F4F37] uppercase font-bold shadow-sm">
                <Sparkles className="w-3.5 h-3.5 text-[#C59341]" />
                <span>The Genesis of Human & Machine Synergy</span>
              </span>
            </div>

            {/* Bottom Invitation to Scroll */}
            <div className="flex flex-col items-center gap-2.5 pb-2 text-center bg-white/60 backdrop-blur-md px-8 py-4 rounded-3xl border border-[#E8DFC8]/80 shadow-sm">
              <h2 className="font-serif italic text-2xl sm:text-4xl text-[#1C1A18] tracking-tight font-bold">
                Human Imagination. Machine Intelligence.
              </h2>
              <p className="text-xs sm:text-sm text-[#5C554B] max-w-md font-medium leading-relaxed">
                Scroll down to separate intuition and artificial intelligence into a single creative horizon.
              </p>
              <div className="flex items-center gap-2 text-[11px] font-mono font-bold tracking-widest text-[#C59341] uppercase animate-bounce mt-1">
                <span>Scroll to separate & reveal</span>
                <ChevronDown className="w-4 h-4" />
              </div>
            </div>
          </motion.div>

          {/* ---------------------------------------------------------
              STAGE 5: REVEALED APPLE-STYLE MAIN PLATFORM WINDOW
             --------------------------------------------------------- */}
          <motion.div
            className="absolute inset-0 flex items-center justify-center px-4 sm:px-8 z-50 pointer-events-auto"
            style={{
              opacity: reducedMotion ? 1 : revealedContentOpacity,
              y: reducedMotion ? 0 : revealedContentY,
              scale: reducedMotion ? 1 : revealedContentScale,
            }}
          >
            {/* The Apple-style Glass Platform Window */}
            <div className="w-full max-w-4xl glass-window-apple rounded-3xl p-6 sm:p-10 text-center relative overflow-hidden shadow-[0_30px_80px_-20px_rgba(42,39,36,0.22)] border border-[#E8DFC8]">
              
              {/* Window Top Bar */}
              <div className="flex items-center justify-between border-b border-[#E8DFC8]/70 pb-4 mb-6">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-[#E57373]/80" />
                  <div className="w-3 h-3 rounded-full bg-[#FFB74D]/80" />
                  <div className="w-3 h-3 rounded-full bg-[#81C784]/80" />
                  <span className="text-[11px] font-mono text-[#7D756C] ml-2 font-semibold">
                    tractionlab.verified.platform / v2.6.4
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full badge-olive text-[10px] font-mono font-bold">
                    WILSON CI 95%
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#C59341]/15 text-[#8F6522] border border-[#C59341]/30 text-[10px] font-mono font-bold">
                    8.4x MULTIPLE
                  </span>
                </div>
              </div>

              {/* Main Headline */}
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-[#E8DFC8] bg-white/90 text-[11px] font-mono tracking-[0.2em] text-[#526647] uppercase mb-4 font-bold shadow-sm">
                <Sparkles className="w-3.5 h-3.5 text-[#C59341]" />
                <span>Empirical Demand & Valuation Engine</span>
              </div>

              <h1
                className="font-serif italic font-bold text-[#1C1A18] leading-[1.0] tracking-[-0.03em] max-w-3xl mx-auto"
                style={{ fontSize: 'clamp(36px, 5.5vw, 72px)' }}
              >
                Prove demand before you pitch.
              </h1>

              <p className="mt-4 text-sm sm:text-base text-[#4A453F] max-w-2xl font-normal leading-relaxed mx-auto">
                TractionLab extracts your product vision, creates ethical waitlists, runs 20 synthetic AI buyer personas, and calculates defensible valuation multiples in 15 minutes.
              </p>

              {/* Action Buttons */}
              <div className="mt-7 flex flex-wrap items-center gap-3.5 justify-center">
                <Link
                  to="/onboarding"
                  className="group inline-flex items-center gap-2 px-7 py-3 rounded-full btn-gold text-sm font-bold shadow-gallery-sm"
                >
                  <span>Validate Your App</span>
                  <ArrowRight className="w-4 h-4 text-white group-hover:translate-x-1 transition-transform" />
                </Link>

                <Link
                  to="/demand-score?tab=validation"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full btn-olive text-sm font-bold shadow-gallery-sm"
                >
                  <ShieldCheck className="w-4 h-4 text-white" />
                  <span>Validation Tester</span>
                </Link>

                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full btn-gallery-secondary text-sm font-bold shadow-gallery-sm"
                >
                  <span>Open Live Workspace</span>
                  <ArrowUpRight className="w-4 h-4 text-[#7D756C]" />
                </Link>
              </div>

              {/* Stat Highlights */}
              <div className="mt-8 grid grid-cols-2 sm:grid-cols-4 gap-3 w-full max-w-3xl mx-auto">
                {[
                  { label: 'Statistical Standard', val: '95% Wilson CI', icon: ShieldCheck, color: 'text-[#526647]' },
                  { label: 'Global Coverage', val: '180+ Countries', icon: Globe2, color: 'text-[#C59341]' },
                  { label: 'Synthetic Personas', val: '20 AI Evaluators', icon: Layers, color: 'text-[#526647]' },
                  { label: 'Valuation Multiple', val: '8.4x Flippa ARR', icon: TrendingUp, color: 'text-[#C59341]' },
                ].map((item, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-2xl bg-white/80 border border-[#E8DFC8] backdrop-blur-sm text-left shadow-sm"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[10px] font-mono uppercase tracking-wider text-[#7D756C] font-semibold">
                        {item.label}
                      </span>
                      <item.icon className={`w-3.5 h-3.5 ${item.color}`} />
                    </div>
                    <div className="text-sm font-extrabold text-[#1C1A18] font-display">
                      {item.val}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>

        {/* ---------------------------------------------------------
            BOTTOM EDITORIAL FOOTER BAR
           --------------------------------------------------------- */}
        <div className="relative z-30 px-6 sm:px-10 md:px-14 py-3.5 border-t border-[#E8DFC8]/70 flex items-center justify-between text-[11px] font-mono text-[#5C554B] bg-white/60 backdrop-blur-md">
          <div className="flex items-center gap-2 font-semibold">
            <span className="w-2.5 h-2.5 rounded-full bg-[#526647] animate-pulse" />
            <span>EXHIBITION N° 01 — THE CREATION OF DIGITAL INTELLECT</span>
          </div>
          <div className="hidden sm:flex items-center gap-6 font-semibold">
            <span className="text-[#3F4F37]">TRACTIONLAB LABS</span>
            <span className="text-[#C59341]">FLIPPA VALUATION MULTIPLES</span>
            <span>EST. 2026</span>
          </div>
        </div>

      </div>
    </div>
  );
};
