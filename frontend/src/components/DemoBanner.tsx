import React, { useEffect, useState } from 'react';
import { isDemoModeActive, onDemoModeChange } from '../api/client';
import { AlertTriangle } from 'lucide-react';

export const DemoBanner: React.FC = () => {
  const [isDemo, setIsDemo] = useState(isDemoModeActive());

  useEffect(() => {
    return onDemoModeChange((active) => setIsDemo(active));
  }, []);

  if (!isDemo) return null;

  return (
    <div className="bg-[#FAF5ED] border-b-2 border-[#C59341] px-4 py-2 text-center text-xs text-[#8F6522] font-mono flex items-center justify-center gap-2 shadow-sm sticky top-0 z-50">
      <AlertTriangle className="w-4 h-4 text-[#C59341] shrink-0 animate-pulse" />
      <span>
        <strong className="font-bold">DEMO DATA:</strong> You are viewing offline sample data because the live backend is unreachable and VITE_ENABLE_DEMO_MODE is true.
      </span>
    </div>
  );
};
