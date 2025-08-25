import React from 'react';

interface TopPaneProps {
  selectedYear: number;
  onYearChange: (year: number) => void;
  onFetch: () => void;
}

/**
 * TopPane provides a header for the heatmap view along with year selection
 * and a button to fetch capability data. This mirrors the layout seen in
 * josoor where the user must press "Fetch" to populate the heatmap.
 */
export default function TopPane({ selectedYear, onYearChange, onFetch }: TopPaneProps) {
  return (
    <div className="border-b p-4 flex items-center justify-between bg-background">
      <h1 className="text-lg font-semibold">Strategic Portfolio Management</h1>
      <div className="flex items-center space-x-4">
        <select
          className="border rounded px-2 py-1 text-sm bg-card"
          value={selectedYear}
          onChange={(e) => onYearChange(parseInt(e.target.value))}
        >
          {/* Provide a few recent years */}
          {[2024, 2025, 2026].map(year => (
            <option key={year} value={year}>{year}</option>
          ))}
        </select>
        <button
          onClick={onFetch}
          className="bg-blue-600 text-white text-sm px-4 py-1 rounded hover:bg-blue-700"
        >
          Fetch
        </button>
      </div>
    </div>
  );
}