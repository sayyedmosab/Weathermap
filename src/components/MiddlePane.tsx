import React from 'react';
import CapabilityNode from './CapabilityNode';
import type { Capability, OverlayState } from '../types';

interface MiddlePaneProps {
  overlays: OverlayState;
  data: Capability[] | null;
  isLoading: boolean;
  error: string | null;
}

/**
 * MiddlePane encapsulates the scrollable area where capability cards are displayed.
 * It mirrors the structure of josoor's middle pane and handles loading and error states.
 */
export default function MiddlePane({ overlays, data, isLoading, error }: MiddlePaneProps) {
  const renderContent = () => {
    if (isLoading) {
      // Render a few skeleton cards to hint loading
      return (
        <div className="space-y-4">
          <div className="h-24 w-full skeleton" />
          <div className="h-32 w-full skeleton" />
          <div className="h-28 w-full skeleton" />
        </div>
      );
    }
    if (error) {
      return (
        <div className="text-red-600 bg-red-100 dark:bg-red-900/20 p-4 rounded-md">
          <p className="font-semibold">Error Loading Heatmap</p>
          <p className="text-sm">{error}</p>
        </div>
      );
    }
    if (!data || data.length === 0) {
      return (
        <div className="flex h-full items-center justify-center text-muted">
          No data available. Click Fetch to load the heatmap.
        </div>
      );
    }
    return (
      <div className="space-y-2 pr-2">
        {data.map(node => (
          <CapabilityNode key={node.id} node={node} overlays={overlays} />
        ))}
      </div>
    );
  };
  return (
    <div className="h-full flex flex-col p-4">
      <h2 className="text-lg font-semibold mb-2">Capabilities Heatmap</h2>
      <div className="flex-1 overflow-y-auto pr-2">
        {renderContent()}
      </div>
    </div>
  );
}