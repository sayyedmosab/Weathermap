import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import clsx from 'clsx';
import type { Capability, OverlayState } from '../types';

interface CapabilityNodeProps {
  node: Capability;
  overlays: OverlayState;
}

/**
 * CapabilityNode renders an individual capability card. It applies border colours
 * and background shades based on the active overlay filters. When nested,
 * children are rendered recursively inside the card.
 */
export default function CapabilityNode({ node, overlays }: CapabilityNodeProps) {
  // Determine if any state or status filters are active
  const isAnyStateActive = Object.values(overlays.state).some(v => v);
  const isAnyStatusActive = Object.values(overlays.status).some(v => v);
  const isAnyHealthActive = Object.values(overlays.attributes.health).some(v => v);

  // Compute dimmed state: when strategic alignment or policy tools filters are set and this node doesn't match
  const isDimmed = () => {
    if (overlays.strategicAlignmentId && !node.relatedObjectiveIds?.includes(overlays.strategicAlignmentId)) {
      return true;
    }
    if (overlays.policyToolsId && !node.relatedPolicyToolIds?.includes(overlays.policyToolsId)) {
      return true;
    }
    return false;
  };

  // Border colour based on state overlay
  const stateBorder = () => {
    if (!isAnyStateActive) return 'border-border';
    if (overlays.state[node.state]) {
      switch (node.state) {
        case 'Planned':
          return 'border-orange-500';
        case 'Developing':
          return 'border-blue-500';
        case 'Active':
          return 'border-green-500';
      }
    }
    return 'border-border opacity-40';
  };

  // Background shade based on status overlay
  const statusBackground = () => {
    if (!isAnyStatusActive) return 'bg-card';
    if (overlays.status[node.status]) {
      switch (node.status) {
        case 'Healthy':
          return 'bg-green-500/20';
        case 'Struggling':
          return 'bg-yellow-500/20';
        case 'Distressed':
          return 'bg-red-500/20';
      }
    }
    return 'bg-card opacity-40';
  };

  // Left strip to indicate health overlays if selected
  const healthStrip = () => {
    if (!isAnyHealthActive) return '';
    switch (node.status) {
      case 'Healthy':
        return overlays.attributes.health.Healthy ? 'border-l-4 border-l-green-500' : '';
      case 'Struggling':
        return overlays.attributes.health.AtRisk ? 'border-l-4 border-l-yellow-500' : '';
      case 'Distressed':
        return overlays.attributes.health.Distressed ? 'border-l-4 border-l-red-500' : '';
      default:
        return '';
    }
  };

  // Spending ratio for financial overlay
  const spendingRatio = node.financials.budget > 0 ? node.financials.spending / node.financials.budget : 0;
  const getFinancialBarColor = () => {
    if (!overlays.financials.budgetSpending) return 'bg-transparent';
    if (spendingRatio > 0.9) return 'bg-red-500/50';
    if (spendingRatio > 0.7) return 'bg-yellow-500/50';
    return 'bg-green-500/50';
  };

  const formatCurrency = (amount: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', notation: 'compact' }).format(amount);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className={clsx(
        'm-1 p-2 flex flex-col rounded-md border-2 transition-all duration-300 cursor-pointer hover:shadow-md hover:scale-[1.02]',
        statusBackground(),
        stateBorder(),
        healthStrip(),
        isDimmed() && 'opacity-30',
        node.level === 2 && 'border-dashed',
        node.level === 3 && 'border-dotted'
      )}
    >
      {/* Title */}
      <div className="flex-grow">
        <h3 className="text-xs font-semibold mb-1">
          {node.id}: {node.name}
        </h3>
        {/* Financial bar */}
        {overlays.financials.budgetSpending && (
          <div className="mt-1 text-xs">
            <div className="relative h-2 w-full rounded-full bg-muted">
              <div className={clsx('absolute h-2 rounded-full', getFinancialBarColor())} style={{ width: `${(spendingRatio * 100).toFixed(0)}%` }} />
            </div>
            <div className="mt-1 flex justify-between">
              <span>{formatCurrency(node.financials.spending)}</span>
              <span>{formatCurrency(node.financials.budget)}</span>
            </div>
          </div>
        )}
      </div>
      {/* Children */}
      {node.children && node.children.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-2 border-t border-border/20 pt-2">
          <AnimatePresence>
            {node.children.map(child => (
              <div key={child.id} className="min-w-[150px] flex-1">
                <CapabilityNode node={child} overlays={overlays} />
              </div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </motion.div>
  );
}