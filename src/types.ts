// Type definitions for capability heatmap

export type HealthStatus = 'Healthy' | 'Struggling' | 'Distressed';
export type StateStatus = 'Planned' | 'Developing' | 'Active';

export interface Financials {
  spending: number;
  budget: number;
}

/**
 * Represents a capability node in the strategic portfolio hierarchy.
 * Each node may have any number of children. Levels correspond to L1, L2 or L3.
 */
export interface Capability {
  id: string;
  name: string;
  level: number;
  state: StateStatus;
  status: HealthStatus;
  financials: Financials;
  attributes?: Record<string, number>;
  children?: Capability[];
  relatedObjectiveIds?: number[];
  relatedPolicyToolIds?: number[];
}

/**
 * Overlay state controlling which filters are active. This mirrors the structure found
 * in josoor's interfaces to enable selective dimming by state, status and health attributes.
 */
export interface OverlayState {
  // toggles for each lifecycle state
  state: Record<StateStatus, boolean>;
  // toggles for each health status
  status: Record<HealthStatus, boolean>;
  // nested attributes for health overlays (gated by health statuses)
  attributes: {
    health: {
      Healthy: boolean;
      AtRisk: boolean;
      Distressed: boolean;
    };
  };
  // financial overlays
  financials: {
    budgetSpending: boolean;
  };
  // placeholders for strategic alignment and policy tools (not yet implemented)
  strategicAlignmentId?: number | null;
  policyToolsId?: number | null;
}

/**
 * Structure used by the weather overlay. Each L1 contains a list of L2s which in turn contain L3s.
 * Each node has an `attributes` property to hold numeric values for overlays like FTE, risk, etc.
 */
export interface L3Capability {
  id: string;
  name: string;
  attributes: Record<string, number>;
}

export interface L2Capability {
  id: string;
  name: string;
  attributes: Record<string, number>;
  l3Capabilities: L3Capability[];
}

export interface L1Capability {
  id: string;
  name: string;
  attributes: Record<string, number>;
  l2Capabilities: L2Capability[];
}

export type CapabilityData = L1Capability[];