import { client } from './supabaseClient';
import type { Capability, CapabilityData, L1Capability, L2Capability, L3Capability } from '../types';

/**
 * Fetch hierarchical capabilities from Supabase via RPC. If Supabase isn't configured or returns
 * no data, this will return an empty array. The returned structure is flat (L1 contains L2s, etc.).
 */
export async function fetchCapabilities(year: number): Promise<Capability[]> {
  if (!client) {
    console.warn('Supabase client not configured. Returning empty capability list.');
    return [];
  }
  const { data, error } = await client.rpc('get_capability_health', { p_year: year });
  if (error) {
    console.error('Error calling Supabase RPC get_capability_health:', error.message);
    return [];
  }
  if (!data || data.length === 0) {
    console.warn('Supabase RPC returned no capabilities for year', year);
    return [];
  }
  // Build hierarchy from flat rows. Each row has capability_id, capability_level, capability_name,
  // capability_parent_id, state, status, spending, budget and potentially attribute fields.
  const map: Record<string, Capability> = {};
  (data as any[]).forEach((row: any) => {
    map[row.capability_id] = {
      id: row.capability_id.toString(),
      name: row.capability_name,
      level: parseInt(row.capability_level.replace('L', '')), // convert 'L1' to 1 etc.
      state: row.capability_state || 'Active',
      status: row.capability_status || 'Healthy',
      financials: {
        spending: row.spending || 0,
        budget: row.budget || 1,
      },
      attributes: {
        // Derive overlay attributes from row. These keys correspond to overlay IDs in config.json.
        staffNeeds: row.staff_needs ?? Math.round((row.spending || 0) / Math.max(row.budget || 1, 1) * 100),
        itTools: row.it_tools ?? 0,
        processDocumentation: row.process_documentation ?? 0,
        teamHealth: row.team_health ?? 0,
        resistanceLevel: row.resistance_level ?? 0,
        budgetAllocated: row.budget ?? 0,
        highRisks: row.high_risks ?? 0,
      },
      children: [],
      relatedObjectiveIds: row.related_objective_ids ?? [],
      relatedPolicyToolIds: row.related_policy_tool_ids ?? [],
    } as Capability;
  });

  const roots: Capability[] = [];
  Object.values(map).forEach(cap => {
    const parentId = (data as any[]).find((row: any) => row.capability_id.toString() === cap.id)?.capability_parent_id;
    if (parentId && map[parentId]) {
      map[parentId].children!.push(cap);
    } else if (cap.level === 1) {
      roots.push(cap);
    }
  });
  // Sort children and roots by numeric ID for consistent ordering
  const sortFn = (a: Capability, b: Capability) => parseFloat(a.id) - parseFloat(b.id);
  const sortRecursive = (node: Capability) => {
    if (node.children && node.children.length > 0) {
      node.children.sort(sortFn);
      node.children.forEach(sortRecursive);
    }
  };
  roots.sort(sortFn);
  roots.forEach(sortRecursive);
  return roots;
}

/**
 * Convert our flat capability hierarchy into the structure expected by the weather overlay.
 * The overlay expects an array of L1 objects containing L2s and L3s along with numeric attributes.
 */
export function toCapabilityData(capabilities: Capability[]): CapabilityData {
  return capabilities.map(l1 => {
    const convertL2 = (node: Capability): L2Capability => ({
      id: node.id,
      name: node.name,
      attributes: node.attributes || {},
      l3Capabilities: (node.children || []).map(l3 => ({
        id: l3.id,
        name: l3.name,
        attributes: l3.attributes || {},
      })),
    });
    return {
      id: l1.id,
      name: l1.name,
      attributes: l1.attributes || {},
      l2Capabilities: (l1.children || []).map(convertL2),
    };
  });
}