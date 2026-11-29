import React, { useState, useEffect, useMemo } from 'react';
import { api } from '../../api/client';
import { CountryDemand, AppGeoResult } from '../../types';
import { getCountryName, getCountryRegion } from '../../api/geoAdapter';
import { COUNTRY_GEO_POINTS, GLOBE_CONNECTIONS } from '../globe/earthGeometryData';
import { EarthGlobe3D } from '../globe/EarthGlobe3D';
import {
  Globe2,
  AlertCircle,
  Copy,
  Check,
  ExternalLink,
  Search,
  Filter,
  TrendingUp,
  Users,
  MousePointerClick,
  ArrowRight,
  ShieldCheck,
  RotateCcw,
} from 'lucide-react';
import { Link } from 'react-router-dom';

interface MarketIntelligenceViewProps {
  appId: string;
  appName?: string;
  perspective?: 'builder' | 'buyer';
}

function projectEquirectangular(lat: number, lon: number): [number, number] {
  const x = ((lon + 180) / 360) * 1000;
  const y = ((90 - lat) / 180) * 500;
  return [x, y];
}

export const MarketIntelligenceView: React.FC<MarketIntelligenceViewProps> = ({
  appId,
  appName = 'Application',
  perspective = 'builder',
}) => {
  const [geoData, setGeoData] = useState<AppGeoResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedCode, setSelectedCode] = useState<string>('US');
  const [hoveredCode, setHoveredCode] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'2d' | '3d'>('2d');
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (!appId) return;
    setLoading(true);
    api.getAppGeo(appId)
      .then((res) => {
        setGeoData(res);
        if (res.countries.length > 0) {
          setSelectedCode(res.countries[0].country);
        }
      })
      .catch((err) => {
        console.warn('Error loading geo data:', err);
        setGeoData({ appId, countries: [], total_countries: 0, total_geo_events: 0 } as any);
      })
      .finally(() => setLoading(false));
  }, [appId]);

  const countries = geoData?.countries || [];
  const totalGeoEvents = geoData?.total_geo_events || 0;

  const filteredCountries = useMemo(() => {
    return countries.filter(
      (c) =>
        c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.country.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [countries, searchQuery]);

  const selectedCountry = countries.find((c) => c.country === selectedCode) || countries[0];

  const handleCopyLink = () => {
    const url = `${window.location.origin}/l/${appId}`;
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  if (loading) {
    return (
      <div className="p-16 rounded-[28px] border border-[#E8DFC8] bg-white text-center shadow-gallery-sm space-y-3">
        <Globe2 className="w-8 h-8 text-[#C59341] animate-spin mx-auto" />
        <p className="text-xs font-mono text-[#7D756C]">Resolving geographic demand coordinates...</p>
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────
  // EMPTY STATE: If no geo events yet, explain how to get data
  // ─────────────────────────────────────────────────────────────
  if (countries.length === 0) {
    return (
      <div className="p-10 sm:p-14 rounded-[32px] border border-[#E8DFC8] bg-white shadow-gallery-sm text-center space-y-6 max-w-3xl mx-auto">
        <div className="w-16 h-16 rounded-2xl bg-[#FAF5ED] border border-[#C59341]/40 text-[#8F6522] flex items-center justify-center mx-auto shadow-sm">
          <Globe2 className="w-8 h-8 text-[#C59341]" />
        </div>

        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-mono uppercase bg-[#FAF5ED] text-[#8F6522] border border-[#C59341]/30 font-bold">
            NO GEOGRAPHIC TELEMETRY YET
          </div>
          <h2 className="text-2xl sm:text-3xl font-serif italic text-[#1C1A18] font-bold">
            Awaiting Global Traffic for {appName}
          </h2>
          <p className="text-xs sm:text-sm text-[#5C554B] max-w-lg mx-auto leading-relaxed font-light">
            When prospective buyers and users visit your public landing page, their country is securely resolved server-side from proxy headers (<span className="font-mono text-[#8F6522]">x-vercel-ip-country</span>). Zero IP addresses are stored.
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-[#FAF7F2] border border-[#E8DFC8] text-xs font-mono text-[#5C554B] space-y-2 text-left max-w-lg mx-auto">
          <div className="font-bold text-[#1C1A18] flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#2E7D52]" />
            <span>How to Collect Verified Geographic Signals:</span>
          </div>
          <div>1. Deploy marketing angles or share your public test URL.</div>
          <div>2. Every unique visitor view records country coordinates.</div>
          <div>3. Once traffic arrives, the interactive 3D globe and conversion density map will light up automatically.</div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            onClick={handleCopyLink}
            className="btn-gold px-6 py-2.5 rounded-full text-xs font-bold inline-flex items-center gap-2 shadow-gallery-sm"
          >
            {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedLink ? 'Link Copied!' : 'Copy Public Test Link'}</span>
          </button>
          <Link
            to={`/l/${appId}`}
            target="_blank"
            className="btn-gallery-secondary px-6 py-2.5 rounded-full text-xs font-bold inline-flex items-center gap-2 shadow-gallery-sm"
          >
            <span>Preview Test Page</span>
            <ExternalLink className="w-3.5 h-3.5 text-[#C59341]" />
          </Link>
        </div>
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────
  // POPULATED STATE: Interactive Map & Real Country Demand Data
  // ─────────────────────────────────────────────────────────────
  return (
    <div className="space-y-6">
      {/* Overview Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-white border border-[#E8DFC8] shadow-gallery-sm">
          <span className="text-[10px] font-mono uppercase text-[#7D756C] block mb-1">TERRITORIES REACHED</span>
          <span className="text-2xl font-bold font-display text-[#1C1A18]">{countries.length} Countries</span>
          <span className="text-[11px] text-[#7D756C] mt-0.5 block">Verified through edge proxy headers</span>
        </div>
        <div className="p-5 rounded-2xl bg-white border border-[#E8DFC8] shadow-gallery-sm">
          <span className="text-[10px] font-mono uppercase text-[#7D756C] block mb-1">TOTAL GEO EVENTS</span>
          <span className="text-2xl font-bold font-display text-[#1C1A18]">{totalGeoEvents} Interactions</span>
          <span className="text-[11px] text-[#7D756C] mt-0.5 block">Views, signups, and price clicks</span>
        </div>
        <div className="p-5 rounded-2xl bg-white border border-[#E8DFC8] shadow-gallery-sm">
          <span className="text-[10px] font-mono uppercase text-[#7D756C] block mb-1">TOP CONVERTING REGION</span>
          <span className="text-2xl font-bold font-display text-[#2E7D52]">
            {countries[0]?.name || 'Global'}
          </span>
          <span className="text-[11px] text-[#2E7D52] font-semibold mt-0.5 block">
            {countries[0]?.waitlist_rate}% Waitlist Conversion
          </span>
        </div>
      </div>

      {/* Mode & Search Controls */}
      <div className="p-4 rounded-2xl bg-white border border-[#E8DFC8] shadow-gallery-sm flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[#C59341] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search countries..."
            className="gallery-input w-full pl-9 pr-3 py-2 rounded-xl text-xs font-mono"
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setViewMode('2d')}
            className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold transition-all ${
              viewMode === '2d' ? 'bg-[#1C1A18] text-[#FAF7F2]' : 'text-[#7D756C] hover:text-[#1C1A18]'
            }`}
          >
            2D Projection
          </button>
          <button
            onClick={() => setViewMode('3d')}
            className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold transition-all ${
              viewMode === '3d' ? 'bg-[#1C1A18] text-[#FAF7F2]' : 'text-[#7D756C] hover:text-[#1C1A18]'
            }`}
          >
            3D Globe
          </button>
        </div>
      </div>

      {/* Visual Canvas (2D or 3D) */}
      <div className="p-6 rounded-[28px] border border-[#E8DFC8] bg-white shadow-gallery-sm relative overflow-hidden">
        {viewMode === '3d' ? (
          <div className="w-full h-96 relative">
            <EarthGlobe3D
              selectedCode={selectedCode}
              hoveredCode={hoveredCode}
              onSelectCountry={setSelectedCode}
              onHoverCountry={setHoveredCode}
              mode="tactical"
              autoRotate={true}
            />
          </div>
        ) : (
          <div className="w-full h-80 rounded-2xl bg-[#0B0F17] relative flex items-center justify-center overflow-hidden border border-[#E8DFC8]">
            <svg viewBox="0 0 1000 500" className="w-full h-full object-contain">
              {/* Country Markers from real data */}
              {countries.map((c) => {
                const geo = COUNTRY_GEO_POINTS[c.country];
                if (!geo) return null;
                const [x, y] = projectEquirectangular(geo.lat, geo.lon);
                const isSelected = c.country === selectedCode;
                const radius = Math.max(6, Math.min(22, 6 + c.views * 1.5));

                return (
                  <g
                    key={c.country}
                    className="cursor-pointer transition-transform hover:scale-125"
                    onClick={() => setSelectedCode(c.country)}
                  >
                    <circle
                      cx={x}
                      cy={y}
                      r={radius}
                      fill={isSelected ? '#C59341' : '#526647'}
                      fillOpacity={0.65}
                      stroke={isSelected ? '#FAF7F2' : '#C59341'}
                      strokeWidth={isSelected ? 2.5 : 1}
                    />
                    <text
                      x={x}
                      y={y - radius - 4}
                      fill="#FAF7F2"
                      fontSize="10"
                      textAnchor="middle"
                      fontFamily="monospace"
                    >
                      {c.country} ({c.views})
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        )}
      </div>

      {/* Measured Countries Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredCountries.map((c) => {
          const isSelected = c.country === selectedCode;
          return (
            <div
              key={c.country}
              onClick={() => setSelectedCode(c.country)}
              className={`p-5 rounded-2xl border cursor-pointer transition-all ${
                isSelected
                  ? 'border-2 border-[#C59341] bg-[#FAF5ED]/50 shadow-sm'
                  : 'border-[#E8DFC8] bg-white hover:border-[#C59341]/60 shadow-gallery-sm'
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-md bg-[#1C1A18] text-white flex items-center justify-center text-xs font-mono font-bold">
                    {c.country}
                  </span>
                  <span className="font-bold text-sm text-[#1C1A18]">{c.name}</span>
                </div>
                <span className="text-[10px] font-mono text-[#8F6522] font-semibold bg-[#FAF5ED] px-2 py-0.5 rounded border border-[#E8DFC8]">
                  {getCountryRegion(c.country)}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#E8DFC8] text-center font-mono text-xs">
                <div>
                  <span className="text-[9px] text-[#7D756C] block uppercase">VIEWS</span>
                  <span className="font-bold text-[#1C1A18]">{c.views}</span>
                </div>
                <div>
                  <span className="text-[9px] text-[#7D756C] block uppercase">SIGNUPS</span>
                  <span className="font-bold text-[#2E7D52]">{c.signups}</span>
                </div>
                <div>
                  <span className="text-[9px] text-[#7D756C] block uppercase">CONVERSION</span>
                  <span className="font-bold text-[#C59341]">{c.waitlist_rate}%</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
