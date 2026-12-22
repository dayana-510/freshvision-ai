import type { ColormapName, GradCamRegion } from '../types/inspection';

/**
 * Evaluate scientific colormap RGB [0..255] for normalized activation t in [0..1].
 */
export function sampleColormap(tRaw: number, cmap: ColormapName): [number, number, number] {
  const t = Math.max(0, Math.min(1, tRaw));

  if (cmap === 'viridis') {
    const stops: [number, number, number][] = [
      [68, 1, 84],
      [59, 82, 139],
      [33, 145, 140],
      [94, 201, 98],
      [253, 231, 37],
    ];
    return interpolateStops(t, stops);
  }

  if (cmap === 'inferno') {
    const stops: [number, number, number][] = [
      [0, 0, 4],
      [87, 16, 110],
      [188, 55, 84],
      [249, 142, 9],
      [252, 255, 164],
    ];
    return interpolateStops(t, stops);
  }

  // Default: Jet
  const r = Math.max(0, Math.min(1, 1.5 - Math.abs(4 * t - 3)));
  const g = Math.max(0, Math.min(1, 1.5 - Math.abs(4 * t - 2)));
  const b = Math.max(0, Math.min(1, 1.5 - Math.abs(4 * t - 1)));
  return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
}

function interpolateStops(t: number, stops: [number, number, number][]): [number, number, number] {
  const scaled = t * (stops.length - 1);
  const idx = Math.min(stops.length - 2, Math.floor(scaled));
  const frac = scaled - idx;
  const a = stops[idx];
  const b = stops[idx + 1];
  return [
    Math.round(a[0] + (b[0] - a[0]) * frac),
    Math.round(a[1] + (b[1] - a[1]) * frac),
    Math.round(a[2] + (b[2] - a[2]) * frac),
  ];
}

/**
 * Evaluate continuous normalized Grad-CAM activation field at (nx, ny) in [0..1].
 */
export function evaluateActivation(nx: number, ny: number, regions: GradCamRegion[]): number {
  if (!regions.length) return 0;
  let value = 0;
  for (const r of regions) {
    const dx = (nx - r.x) / Math.max(0.04, r.rx);
    const dy = (ny - r.y) / Math.max(0.04, r.ry);
    const distSq = dx * dx + dy * dy;
    if (distSq > 9) continue;
    const contrib = r.weight * Math.exp(-distSq * 1.15);
    // Smooth probabilistic union keeps overlapping hotspots clean without harsh clipping
    value = 1 - (1 - value) * (1 - Math.min(0.99, contrib));
  }
  return Math.max(0, Math.min(1, value));
}

export function findNearestRegion(nx: number, ny: number, regions: GradCamRegion[]): GradCamRegion | null {
  if (!regions.length) return null;
  let best: GradCamRegion | null = null;
  let bestScore = Infinity;
  for (const r of regions) {
    const dx = (nx - r.x) / Math.max(0.05, r.rx);
    const dy = (ny - r.y) / Math.max(0.05, r.ry);
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d < bestScore) {
      bestScore = d;
      best = r;
    }
  }
  return bestScore <= 2.2 ? best : null;
}

/**
 * Build an offscreen canvas containing the colorized Grad-CAM heatmap matching image dimensions.
 */
export function buildHeatmapCanvas(
  width: number,
  height: number,
  regions: GradCamRegion[],
  colormap: ColormapName,
  alphaScale = 1,
  transparentLow = true
): HTMLCanvasElement {
  const scaleW = Math.min(280, Math.max(120, Math.round(width / 3)));
  const scaleH = Math.max(90, Math.round((scaleW * height) / Math.max(1, width)));

  const lowRes = document.createElement('canvas');
  lowRes.width = scaleW;
  lowRes.height = scaleH;
  const lCtx = lowRes.getContext('2d')!;
  const imgData = lCtx.createImageData(scaleW, scaleH);
  const data = imgData.data;

  for (let py = 0; py < scaleH; py++) {
    const ny = (py + 0.5) / scaleH;
    for (let px = 0; px < scaleW; px++) {
      const nx = (px + 0.5) / scaleW;
      const act = evaluateActivation(nx, ny, regions);
      const [r, g, b] = sampleColormap(act, colormap);
      const idx = (py * scaleW + px) * 4;
      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
      const alphaFactor = transparentLow
        ? Math.pow(Math.max(0, (act - 0.06) / 0.94), 0.72) * alphaScale
        : alphaScale;
      data[idx + 3] = Math.round(Math.max(0, Math.min(1, alphaFactor)) * 255);
    }
  }

  lCtx.putImageData(imgData, 0, 0);

  const out = document.createElement('canvas');
  out.width = width;
  out.height = height;
  const oCtx = out.getContext('2d')!;
  oCtx.imageSmoothingEnabled = true;
  oCtx.imageSmoothingQuality = 'high';
  oCtx.drawImage(lowRes, 0, 0, width, height);
  return out;
}

/**
 * Render a composite JPEG DataURL (original image + Grad-CAM overlay) for PDF embedding.
 */
export function renderCompositeDataUrl(
  imageDataUrl: string,
  regions: GradCamRegion[],
  colormap: ColormapName,
  opacity = 0.58
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const w = Math.min(960, img.naturalWidth || 800);
      const h = Math.round((w * (img.naturalHeight || 600)) / (img.naturalWidth || 800));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0, w, h);
      const hm = buildHeatmapCanvas(w, h, regions, colormap, opacity, true);
      ctx.drawImage(hm, 0, 0);
      resolve(canvas.toDataURL('image/jpeg', 0.88));
    };
    img.onerror = () => reject(new Error('Failed to load image for Grad-CAM composite rendering.'));
    img.src = imageDataUrl;
  });
}

export function colormapGradientCss(cmap: ColormapName): string {
  const stops = [0, 0.25, 0.5, 0.75, 1].map((t) => {
    const [r, g, b] = sampleColormap(t, cmap);
    return `rgb(${r}, ${g}, ${b}) ${Math.round(t * 100)}%`;
  });
  return `linear-gradient(to right, ${stops.join(', ')})`;
}
