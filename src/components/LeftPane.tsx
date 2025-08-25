import React from 'react';
import type { OverlayState } from '../types';
import overlaysConfig from '../config.json';

interface LeftPaneProps {
  overlays: OverlayState;
  onOverlayChange: (overlays: OverlayState) => void;
  selectedOverlayIds: string[];
  onSelectedOverlayIdsChange: (ids: string[]) => void;
}

/**
 * LeftPane renders the control panel for the heatmap. Users can toggle lifecycle states,
 * health statuses and choose which attribute overlays should influence the weather
 * heatmap. This component intentionally keeps the UI simple by using standard
 * inputs instead of fancy UI libraries.
 */
export default function LeftPane({ overlays, onOverlayChange, selectedOverlayIds, onSelectedOverlayIdsChange }: LeftPaneProps) {
  // Handler for toggling state checkboxes
  const toggleState = (key: keyof typeof overlays.state) => {
    const newState = { ...overlays.state, [key]: !overlays.state[key] };
    onOverlayChange({ ...overlays, state: newState });
  };

  // Handler for toggling health overlay statuses (Healthy/AtRisk/Distressed)
  const toggleHealth = (key: keyof typeof overlays.attributes.health) => {
    const newHealth = { ...overlays.attributes.health, [key]: !overlays.attributes.health[key] };
    onOverlayChange({ ...overlays, attributes: { ...overlays.attributes, health: newHealth } });
  };

  // Handler for toggling weather overlay attributes
  const toggleOverlayId = (id: string) => {
    if (selectedOverlayIds.includes(id)) {
      onSelectedOverlayIdsChange(selectedOverlayIds.filter(i => i !== id));
    } else {
      onSelectedOverlayIdsChange([...selectedOverlayIds, id]);
    }
  };

  return (
    <div className="p-4 h-full overflow-y-auto">
      <h2 className="font-headline text-lg font-semibold mb-4">Control Panel</h2>
      {/* State Filters */}
      <div className="mb-6">
        <h3 className="text-sm font-semibold mb-2">State</h3>
        {(['Planned','Developing','Active'] as const).map(state => (
          <label key={state} className="flex items-center space-x-2 text-sm mb-1">
            <input
              type="checkbox"
              checked={overlays.state[state]}
              onChange={() => toggleState(state)}
            />
            <span>{state}</span>
          </label>
        ))}
      </div>
      {/* Health Filters */}
      <div className="mb-6">
        <h3 className="text-sm font-semibold mb-2">Health</h3>
        {([
          ['Healthy','Healthy'],
          ['AtRisk','At Risk (A)'],
          ['Distressed','Distressed (R)'],
        ] as const).map(([key,label]) => (
          <label key={key} className="flex items-center space-x-2 text-sm mb-1">
            <input
              type="checkbox"
              checked={overlays.attributes.health[key as keyof typeof overlays.attributes.health]}
              onChange={() => toggleHealth(key as keyof typeof overlays.attributes.health)}
            />
            <span>{label}</span>
          </label>
        ))}
      </div>
      {/* Weather Overlay Filters */}
      <div className="mb-2">
        <h3 className="text-sm font-semibold mb-2">Heatmap Overlays</h3>
        <p className="text-xs text-muted mb-2">Select attribute(s) to influence the weather overlay.</p>
        {overlaysConfig.overlays.map(overlay => (
          <label key={overlay.id} className="flex items-center space-x-2 text-sm mb-1">
            <input
              type="checkbox"
              checked={selectedOverlayIds.includes(overlay.id)}
              onChange={() => toggleOverlayId(overlay.id)}
            />
            <span>{overlay.label}</span>
          </label>
        ))}
      </div>
    </div>
  );
}