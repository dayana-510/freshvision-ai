import React, { useEffect, useRef, useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import type { ColormapName, GradCamRegion, ViewportMode } from '../types/inspection';
import {
  buildHeatmapCanvas,
  colormapGradientCss,
  evaluateActivation,
  findNearestRegion,
} from '../utils/gradcam';

interface GradCamViewportProps {
  imageSrc: string | null;
  imageAlt: string;
  regions: GradCamRegion[];
  colormap: ColormapName;
  opacity: number;
  mode: ViewportMode;
  isAnalyzing: boolean;
  onColormapChange: (cmap: ColormapName) => void;
  onOpacityChange: (val: number) => void;
  onModeChange: (mode: ViewportMode) => void;
}

const VIEW_MODES: { id: ViewportMode; label: string }[] = [
  { id: 'overlay', label: 'Overlay' },
  { id: 'original', label: 'Original' },
  { id: 'heatmap', label: 'Heatmap' },
  { id: 'split', label: 'Side-by-Side' },
];

const COLORMAPS: { id: ColormapName; label: string }[] = [
  { id: 'jet', label: 'Jet' },
  { id: 'viridis', label: 'Viridis' },
  { id: 'inferno', label: 'Inferno' },
];

export const GradCamViewport: React.FC<GradCamViewportProps> = ({
  imageSrc,
  imageAlt,
  regions,
  colormap,
  opacity,
  mode,
  isAnalyzing,
  onColormapChange,
  onOpacityChange,
  onModeChange,
}) => {
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const splitCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [imgError, setImgError] = useState(false);
  const [naturalSize, setNaturalSize] = useState({ w: 800, h: 600 });
  const [probe, setProbe] = useState<{ nx: number; ny: number; alpha: number; label: string | null } | null>(null);

  useEffect(() => {
    setImgError(false);
  }, [imageSrc]);

  useEffect(() => {
    if (!imageSrc) return;
    const renderOn = (canvas: HTMLCanvasElement | null, transparentLow: boolean, alpha: number) => {
      if (!canvas) return;
      const w = naturalSize.w || 800;
      const h = naturalSize.h || 600;
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, w, h);
      if (regions.length > 0 && !isAnalyzing) {
        const hm = buildHeatmapCanvas(w, h, regions, colormap, alpha, transparentLow);
        ctx.drawImage(hm, 0, 0);
      }
    };

    if (mode === 'overlay') {
      renderOn(overlayCanvasRef.current, true, opacity);
    } else if (mode === 'heatmap') {
      renderOn(overlayCanvasRef.current, false, 1);
    } else if (mode === 'split') {
      renderOn(splitCanvasRef.current, true, opacity);
    }
  }, [imageSrc, regions, colormap, opacity, mode, naturalSize, isAnalyzing]);

  const handlePointerMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!regions.length || isAnalyzing) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    const alpha = evaluateActivation(nx, ny, regions);
    const nearest = findNearestRegion(nx, ny, regions);
    setProbe({ nx, ny, alpha, label: nearest?.label ?? null });
  };

  return (
    <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-200 bg-slate-50/70">
        <div className="flex items-center gap-1 p-0.5 bg-slate-200/70 rounded-md" role="tablist" aria-label="View mode">
          {VIEW_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={mode === m.id}
              onClick={() => onModeChange(m.id)}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === m.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1" aria-label="Colormap">
            {COLORMAPS.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => onColormapChange(c.id)}
                className={`px-2 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  colormap === c.id
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          <label className="hidden sm:flex items-center gap-2 text-xs text-slate-600">
            <span className="whitespace-nowrap">Opacity</span>
            <input
              type="range"
              min={0.15}
              max={0.95}
              step={0.05}
              value={opacity}
              onChange={(e) => onOpacityChange(Number(e.target.value))}
              className="lab-slider w-20"
              aria-label="Heatmap opacity"
            />
            <span className="font-mono tabular-nums text-slate-900 w-8 text-right">
              {Math.round(opacity * 100)}%
            </span>
          </label>
        </div>
      </div>

      {/* Stage */}
      <div className="relative bg-slate-100">
        {!imageSrc || imgError ? (
          <div className="aspect-[4/3] w-full flex flex-col items-center justify-center text-slate-400 px-6 text-center">
            <ImageIcon className="w-10 h-10 mb-3 stroke-[1.5]" />
            <p className="text-sm font-medium text-slate-600">No specimen loaded</p>
            <p className="text-xs text-slate-500 mt-1">
              Select a studio sample below or upload a JPEG, PNG, or WebP photograph.
            </p>
          </div>
        ) : mode === 'split' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
            <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
              <img
                src={imageSrc}
                alt={imageAlt}
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                onLoad={(e) =>
                  setNaturalSize({
                    w: e.currentTarget.naturalWidth || 800,
                    h: e.currentTarget.naturalHeight || 600,
                  })
                }
                className="w-full h-full object-cover"
              />
              <span className="absolute bottom-2.5 left-2.5 px-2 py-0.5 bg-slate-900/75 text-white text-[11px] font-medium rounded">
                Original
              </span>
            </div>
            <div
              className="relative aspect-[4/3] overflow-hidden bg-slate-100 cursor-crosshair"
              onMouseMove={handlePointerMove}
              onMouseLeave={() => setProbe(null)}
            >
              <img
                src={imageSrc}
                alt={`${imageAlt} with Grad-CAM heatmap`}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <canvas
                ref={splitCanvasRef}
                className="absolute inset-0 w-full h-full pointer-events-none"
              />
              <span className="absolute bottom-2.5 left-2.5 px-2 py-0.5 bg-slate-900/75 text-white text-[11px] font-medium rounded">
                Grad-CAM · {colormap.toUpperCase()}
              </span>
            </div>
          </div>
        ) : (
          <div
            className={`relative aspect-[4/3] w-full overflow-hidden bg-slate-100 ${
              regions.length > 0 && !isAnalyzing ? 'cursor-crosshair' : ''
            }`}
            onMouseMove={handlePointerMove}
            onMouseLeave={() => setProbe(null)}
          >
            <img
              src={imageSrc}
              alt={imageAlt}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              onLoad={(e) =>
                setNaturalSize({
                  w: e.currentTarget.naturalWidth || 800,
                  h: e.currentTarget.naturalHeight || 600,
                })
              }
              className={`w-full h-full object-cover transition-opacity duration-200 ${
                mode === 'heatmap' && regions.length > 0 && !isAnalyzing ? 'opacity-20' : 'opacity-100'
              }`}
            />

            {(mode === 'overlay' || mode === 'heatmap') && (
              <canvas
                ref={overlayCanvasRef}
                className="absolute inset-0 w-full h-full pointer-events-none"
              />
            )}

            {/* Analyzing scrim */}
            {isAnalyzing && (
              <div className="absolute inset-0 bg-white/65 backdrop-blur-[2px] flex flex-col items-center justify-center">
                <div className="w-8 h-8 border-2 border-emerald-700 border-t-transparent rounded-full animate-spin mb-3" />
                <p className="text-sm font-medium text-slate-900">Inspecting specimen surface</p>
                <p className="text-xs text-slate-600 mt-1">
                  Classifying produce type and mapping Grad-CAM attention regions…
                </p>
              </div>
            )}

            {/* Subtle region markers on overlay/heatmap */}
            {!isAnalyzing &&
              mode !== 'original' &&
              probe && (
                <div
                  className="pointer-events-none absolute w-4 h-4 -translate-x-1/2 -translate-y-1/2 border border-white rounded-full shadow-sm"
                  style={{ left: `${probe.nx * 100}%`, top: `${probe.ny * 100}%` }}
                />
              )}

            {/* Coordinate readout HUD when hovering */}
            {probe && !isAnalyzing && (
              <div className="pointer-events-none absolute top-3 left-3 bg-slate-900/85 text-white px-2.5 py-1.5 rounded text-[11px] font-mono tabular-nums space-y-0.5">
                <div>
                  x:{probe.nx.toFixed(2)} y:{probe.ny.toFixed(2)} · α:{probe.alpha.toFixed(2)}
                </div>
                {probe.label && (
                  <div className="font-sans text-slate-200 text-[11px]">{probe.label}</div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Color ramp legend */}
      <div className="px-4 py-2.5 border-t border-slate-200 bg-white flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600">
        <div className="flex items-center gap-3">
          <span className="font-medium text-slate-700">Activation</span>
          <span className="font-mono tabular-nums text-slate-500">0.00</span>
          <div
            className="w-36 h-2 rounded-sm border border-slate-200"
            style={{ background: colormapGradientCss(colormap) }}
            aria-hidden="true"
          />
          <span className="font-mono tabular-nums text-slate-500">1.00</span>
        </div>

        <div className="text-slate-500 tabular-nums">
          {regions.length > 0
            ? `${regions.length} attention region${regions.length === 1 ? '' : 's'} · Hover image to probe activation`
            : 'No heatmap generated yet'}
        </div>
      </div>
    </div>
  );
};
