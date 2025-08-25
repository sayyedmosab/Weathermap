import React, { useState, useRef } from 'react';
import TopPane from './components/TopPane';
import LeftPane from './components/LeftPane';
import MiddlePane from './components/MiddlePane';
import WeatherOverlay from './components/WeatherOverlay';
import type { OverlayState, Capability } from './types';
import { fetchCapabilities, toCapabilityData } from './services/fetchData';

/**
 * The App component orchestrates the heatmap. It maintains state for overlays,
 * the selected year, data fetched from Supabase, and user-selected attribute
 * overlays for the weather heatmap. When the user clicks Fetch, the app calls
 * Supabase (if configured) to load data and renders it using nested cards.
 */
export default function App() {
  // Overlay state controlling which state/status filters are applied
  const [overlays, setOverlays] = useState<OverlayState>({
    state: { Planned: true, Developing: true, Active: true },
    status: { Healthy: false, Struggling: false, Distressed: false },
    attributes: {
      health: { Healthy: true, AtRisk: true, Distressed: true },
    },
    financials: { budgetSpending: false },
    strategicAlignmentId: null,
    policyToolsId: null,
  });
  // Year selection
  const [selectedYear, setSelectedYear] = useState<number>(2025);
  // Fetched capability hierarchy
  const [data, setData] = useState<Capability[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Selected attribute IDs for the weather overlay
  const [selectedOverlayIds, setSelectedOverlayIds] = useState<string[]>([]);
  // Reference to the middle pane container for overlay sizing
  const containerRef = useRef<HTMLDivElement>(null);

  const handleFetch = async () => {
    setLoading(true);
    setError(null);
    try {
      const capabilities = await fetchCapabilities(selectedYear);
      setData(capabilities);
    } catch (err: any) {
      setError(err.message || 'An unknown error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-screen">
      {/* Sidebar */}
      <div className="w-64 border-r bg-card">
        <LeftPane
          overlays={overlays}
          onOverlayChange={setOverlays}
          selectedOverlayIds={selectedOverlayIds}
          onSelectedOverlayIdsChange={setSelectedOverlayIds}
        />
      </div>
      {/* Main content */}
      <div className="flex-1 flex flex-col relative">
        <TopPane
          selectedYear={selectedYear}
          onYearChange={setSelectedYear}
          onFetch={handleFetch}
        />
        <div ref={containerRef} className="flex-1 relative overflow-hidden">
          {/* Weather overlay behind content */}
          {data && data.length > 0 && selectedOverlayIds.length > 0 && (
            <WeatherOverlay
              data={toCapabilityData(data)}
              selectedOverlayIds={selectedOverlayIds}
              containerRef={containerRef}
            />
          )}
          <MiddlePane overlays={overlays} data={data} isLoading={loading} error={error} />
        </div>
      </div>
    </div>
  );
}