import React, { useEffect, useRef } from 'react';
import type { CapabilityData } from '../types';

interface WeatherOverlayProps {
  data: CapabilityData;
  selectedOverlayIds: string[];
  containerRef: React.RefObject<HTMLDivElement>;
}

// Helper linear interpolation
const lerp = (a: number, b: number, t: number) => a + t * (b - a);

// Convert intensity (0-1) to a gradient between green -> yellow -> red
const calculateGradientColor = (t: number) => {
  const clamped = Math.max(0, Math.min(1, t));
  const green = { r: 0, g: 255, b: 0 };
  const yellow = { r: 255, g: 255, b: 0 };
  const red = { r: 255, g: 0, b: 0 };
  if (clamped < 0.5) {
    const scaled = clamped * 2;
    return {
      r: Math.round(lerp(green.r, yellow.r, scaled)),
      g: Math.round(lerp(green.g, yellow.g, scaled)),
      b: Math.round(lerp(green.b, yellow.b, scaled)),
    };
  } else {
    const scaled = (clamped - 0.5) * 2;
    return {
      r: Math.round(lerp(yellow.r, red.r, scaled)),
      g: Math.round(lerp(yellow.g, red.g, scaled)),
      b: Math.round(lerp(yellow.b, red.b, scaled)),
    };
  }
};

/**
 * WeatherOverlay draws a semi-transparent heatmap on a canvas positioned over
 * the capabilities grid. Each capability contributes a blurred “blob” whose
 * intensity is the average of selected overlay attributes on that capability.
 */
const WeatherOverlay: React.FC<WeatherOverlayProps> = ({ data, selectedOverlayIds, containerRef }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container || data.length === 0) return;
    // Skip drawing if no overlays selected
    if (selectedOverlayIds.length === 0) {
      const ctx = canvas.getContext('2d');
      if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }
    const rect = container.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;
    if (width === 0 || height === 0) return;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);
    // Offscreen canvas used to accumulate blur
    const offscreen = document.createElement('canvas');
    offscreen.width = width;
    offscreen.height = height;
    const offCtx = offscreen.getContext('2d');
    if (!offCtx) return;
    const padding = 16; // match the grid's padding
    const gap = 8;
    // Determine grid dimensions
    const maxL3 = Math.max(0, ...data.flatMap(l1 => l1.l2Capabilities.length > 0 ? l1.l2Capabilities.map(l2 => l2.l3Capabilities.length) : [0]));
    const totalCols = 2 + maxL3;
    const totalRows = data.reduce((sum, l1) => sum + Math.max(1, l1.l2Capabilities.length), 0);
    if (totalCols <= 2 || totalRows === 0) return;
    const cellWidth = (width - padding * 2 - (totalCols - 1) * gap) / totalCols;
    const cellHeight = (height - padding * 2 - (totalRows - 1) * gap) / totalRows;
    // Helper to compute intensity average for a capability's attributes
    const computeIntensity = (attrs: Record<string, number>) => {
      const sum = selectedOverlayIds.reduce((acc, key) => acc + (Number(attrs[key]) || 0), 0);
      const avg = selectedOverlayIds.length > 0 ? sum / selectedOverlayIds.length : 0;
      // Normalize assuming values up to 100
      return avg / 100;
    };
    let rowIndex = 0;
    data.forEach(l1 => {
      const rowSpan = Math.max(1, l1.l2Capabilities.length);
      const l1Height = rowSpan * cellHeight + (rowSpan - 1) * gap;
      const l1cx = padding + cellWidth / 2;
      const l1cy = padding + rowIndex * (cellHeight + gap) + l1Height / 2;
      const l1Radius = Math.max(cellWidth, l1Height) * 0.7;
      const l1Intensity = computeIntensity(l1.attributes);
      drawBlob(offCtx, l1cx, l1cy, l1Radius, l1Intensity);
      l1.l2Capabilities.forEach(l2 => {
        const l2cx = padding + (cellWidth + gap) + cellWidth / 2;
        const l2cy = padding + rowIndex * (cellHeight + gap) + cellHeight / 2;
        const l2Radius = Math.max(cellWidth, cellHeight) * 0.7;
        const l2Intensity = computeIntensity(l2.attributes);
        drawBlob(offCtx, l2cx, l2cy, l2Radius, l2Intensity);
        l2.l3Capabilities.forEach((l3, idx) => {
          const l3cx = padding + (2 + idx) * (cellWidth + gap) + cellWidth / 2;
          const l3cy = padding + rowIndex * (cellHeight + gap) + cellHeight / 2;
          const l3Radius = Math.max(cellWidth, cellHeight) * 0.7;
          const l3Intensity = computeIntensity(l3.attributes);
          drawBlob(offCtx, l3cx, l3cy, l3Radius, l3Intensity);
        });
        rowIndex++;
      });
      if (l1.l2Capabilities.length === 0) {
        rowIndex++;
      }
    });
    // Apply blur to simulate fog effect
    const blurAmount = Math.max(cellWidth, cellHeight) / 2.5;
    ctx.filter = `blur(${blurAmount}px)`;
    ctx.drawImage(offscreen, 0, 0);
    ctx.filter = 'none';
    // Map alpha channel to gradient colours
    const imgData = ctx.getImageData(0, 0, width, height);
    const pixels = imgData.data;
    for (let i = 0; i < pixels.length; i += 4) {
      const alpha = pixels[i + 3] / 255;
      if (alpha > 0.15) {
        const { r, g, b } = calculateGradientColor(alpha);
        pixels[i] = r;
        pixels[i + 1] = g;
        pixels[i + 2] = b;
        pixels[i + 3] = 230;
      } else {
        pixels[i + 3] = 0;
      }
    }
    ctx.putImageData(imgData, 0, 0);
  }, [data, selectedOverlayIds, containerRef]);

  // Draw a blurred circle representing a capability
  const drawBlob = (ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number, intensity: number) => {
    if (intensity <= 0.1) return;
    const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
    gradient.addColorStop(0, `rgba(0,0,0,${intensity * 0.8})`);
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();
  };
  return <canvas ref={canvasRef} className="absolute top-0 left-0 w-full h-full pointer-events-none" aria-hidden />;
};

export default React.memo(WeatherOverlay);