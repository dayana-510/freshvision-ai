import React, { useMemo, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import {
  CONFUSION_MATRIX_COUNTS,
  CONFUSION_MATRIX_FAMILIES,
  DATASET_CLASSES,
  PYTHON_BLUEPRINTS,
  TRAINING_HISTORY,
} from '../data/curriculum';

export const TrainingView: React.FC = () => {
  const [hoveredEpoch, setHoveredEpoch] = useState<number | null>(null);
  const [hoveredCell, setHoveredCell] = useState<{ r: number; c: number } | null>(null);
  const [activeBlueprintId, setActiveBlueprintId] = useState(PYTHON_BLUEPRINTS[1].id);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const macroMetrics = useMemo(() => {
    const n = DATASET_CLASSES.length;
    const precision = DATASET_CLASSES.reduce((s, c) => s + c.precision, 0) / n;
    const recall = DATASET_CLASSES.reduce((s, c) => s + c.recall, 0) / n;
    const f1 = DATASET_CLASSES.reduce((s, c) => s + c.f1, 0) / n;
    return {
      valAcc: TRAINING_HISTORY[TRAINING_HISTORY.length - 1].valAcc * 100,
      precision,
      recall,
      f1,
    };
  }, []);

  const activeBlueprint = useMemo(
    () => PYTHON_BLUEPRINTS.find((b) => b.id === activeBlueprintId) ?? PYTHON_BLUEPRINTS[0],
    [activeBlueprintId]
  );

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(activeBlueprint.code);
      setCopiedId(activeBlueprint.id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Clipboard unavailable in some sandboxed contexts
    }
  };

  // SVG chart helper dimensions
  const chartW = 540;
  const chartH = 220;
  const pad = { top: 18, right: 16, bottom: 28, left: 42 };
  const plotW = chartW - pad.left - pad.right;
  const plotH = chartH - pad.top - pad.bottom;

  const xOf = (epoch: number) => pad.left + ((epoch - 1) / 24) * plotW;
  const yAcc = (acc: number) => pad.top + ((1 - acc) / 0.45) * plotH; // range [0.55, 1.00]
  const yLoss = (loss: number) => pad.top + (1 - Math.min(1.6, loss) / 1.6) * plotH;

  const accTrainPath = TRAINING_HISTORY.map((e, i) => `${i === 0 ? 'M' : 'L'} ${xOf(e.epoch).toFixed(1)} ${yAcc(e.trainAcc).toFixed(1)}`).join(' ');
  const accValPath = TRAINING_HISTORY.map((e, i) => `${i === 0 ? 'M' : 'L'} ${xOf(e.epoch).toFixed(1)} ${yAcc(e.valAcc).toFixed(1)}`).join(' ');
  const lossTrainPath = TRAINING_HISTORY.map((e, i) => `${i === 0 ? 'M' : 'L'} ${xOf(e.epoch).toFixed(1)} ${yLoss(e.trainLoss).toFixed(1)}`).join(' ');
  const lossValPath = TRAINING_HISTORY.map((e, i) => `${i === 0 ? 'M' : 'L'} ${xOf(e.epoch).toFixed(1)} ${yLoss(e.valLoss).toFixed(1)}`).join(' ');
  const stage2X = xOf(12.5);

  const activePoint = hoveredEpoch !== null ? TRAINING_HISTORY[hoveredEpoch - 1] : null;

  return (
    <div className="max-w-[1360px] mx-auto px-6 py-8 space-y-10">
      {/* Header */}
      <div className="pb-6 border-b border-slate-200">
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          Training Curves &amp; Model Evaluation
        </h1>
        <p className="text-sm text-slate-600 mt-1.5 max-w-3xl">
          Objective 3: EfficientNet-B0 two-stage training benchmark reference (frozen warmup epochs
          1–12, fine-tuning epochs 13–25), unseen test confusion matrix, per-class F1 scores, and
          reproducible TensorFlow/Keras Python blueprints.
        </p>
      </div>

      {/* Reference Benchmark KPI Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 border border-slate-200 rounded-lg divide-y md:divide-y-0 md:divide-x divide-slate-200 bg-white">
        <div className="p-5">
          <div className="text-xs text-slate-500">Validation Accuracy</div>
          <div className="font-mono tabular-nums text-2xl font-bold text-slate-900 mt-1">
            {macroMetrics.valAcc.toFixed(1)}%
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Epoch 25 · Reference benchmark</div>
        </div>
        <div className="p-5">
          <div className="text-xs text-slate-500">Macro F1-Score</div>
          <div className="font-mono tabular-nums text-2xl font-bold text-emerald-700 mt-1">
            {macroMetrics.f1.toFixed(1)}%
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Across all 20 classes</div>
        </div>
        <div className="p-5">
          <div className="text-xs text-slate-500">Macro Precision</div>
          <div className="font-mono tabular-nums text-2xl font-bold text-slate-900 mt-1">
            {macroMetrics.precision.toFixed(1)}%
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Weighted false-positive control</div>
        </div>
        <div className="p-5">
          <div className="text-xs text-slate-500">Macro Recall</div>
          <div className="font-mono tabular-nums text-2xl font-bold text-slate-900 mt-1">
            {macroMetrics.recall.toFixed(1)}%
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Spoiled produce sensitivity</div>
        </div>
      </div>

      {/* Dual SVG Charts */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            01. Two-Stage Training Progression
          </h2>
          <div className="flex items-center gap-5 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-4 h-[2px] bg-emerald-700 inline-block" /> Validation
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-4 h-[2px] bg-slate-400 border-t border-dashed border-slate-500 inline-block" /> Train
            </span>
            {activePoint && (
              <span className="font-mono tabular-nums text-slate-900">
                Ep {activePoint.epoch} (S{activePoint.stage}) · Val {(activePoint.valAcc * 100).toFixed(1)}% · Loss{' '}
                {activePoint.valLoss.toFixed(3)} · LR {activePoint.learningRate.toExponential(1)}
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Accuracy Chart */}
          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-semibold text-slate-900">Accuracy vs. Epoch</span>
              <span className="text-slate-500">Stage 2 unfreeze at epoch 13</span>
            </div>
            <svg viewBox={`0 0 ${chartW} ${chartH}`} className="w-full h-auto overflow-visible">
              {[0.6, 0.7, 0.8, 0.9, 1.0].map((tick) => (
                <g key={tick}>
                  <line
                    x1={pad.left}
                    x2={chartW - pad.right}
                    y1={yAcc(tick)}
                    y2={yAcc(tick)}
                    stroke="#e2e8f0"
                    strokeWidth="1"
                  />
                  <text
                    x={pad.left - 8}
                    y={yAcc(tick) + 3.5}
                    textAnchor="end"
                    fontSize="10"
                    fill="#64748b"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {Math.round(tick * 100)}%
                  </text>
                </g>
              ))}
              <line
                x1={stage2X}
                x2={stage2X}
                y1={pad.top}
                y2={chartH - pad.bottom}
                stroke="#94a3b8"
                strokeDasharray="4 4"
                strokeWidth="1"
              />
              <text x={stage2X + 5} y={pad.top + 10} fontSize="9.5" fill="#475569">
                Fine-tuning
              </text>
              <path d={accTrainPath} fill="none" stroke="#94a3b8" strokeWidth="1.75" strokeDasharray="4 3" />
              <path d={accValPath} fill="none" stroke="#047857" strokeWidth="2.25" />

              {activePoint && (
                <g>
                  <line
                    x1={xOf(activePoint.epoch)}
                    x2={xOf(activePoint.epoch)}
                    y1={pad.top}
                    y2={chartH - pad.bottom}
                    stroke="#047857"
                    strokeOpacity="0.35"
                  />
                  <circle cx={xOf(activePoint.epoch)} cy={yAcc(activePoint.valAcc)} r="4" fill="#047857" />
                </g>
              )}

              {[1, 5, 10, 13, 18, 25].map((ep) => (
                <text
                  key={ep}
                  x={xOf(ep)}
                  y={chartH - 8}
                  textAnchor="middle"
                  fontSize="10"
                  fill="#64748b"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {ep}
                </text>
              ))}

              {/* Hover targets */}
              {TRAINING_HISTORY.map((e) => (
                <rect
                  key={e.epoch}
                  x={xOf(e.epoch) - plotW / 48}
                  y={pad.top}
                  width={plotW / 24}
                  height={plotH}
                  fill="transparent"
                  onMouseEnter={() => setHoveredEpoch(e.epoch)}
                  onMouseLeave={() => setHoveredEpoch(null)}
                />
              ))}
            </svg>
          </div>

          {/* Loss Chart */}
          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-semibold text-slate-900">Categorical Cross-Entropy Loss</span>
              <span className="text-slate-500">Label smoothing = 0.05</span>
            </div>
            <svg viewBox={`0 0 ${chartW} ${chartH}`} className="w-full h-auto overflow-visible">
              {[0, 0.4, 0.8, 1.2, 1.6].map((tick) => (
                <g key={tick}>
                  <line
                    x1={pad.left}
                    x2={chartW - pad.right}
                    y1={yLoss(tick)}
                    y2={yLoss(tick)}
                    stroke="#e2e8f0"
                    strokeWidth="1"
                  />
                  <text
                    x={pad.left - 8}
                    y={yLoss(tick) + 3.5}
                    textAnchor="end"
                    fontSize="10"
                    fill="#64748b"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {tick.toFixed(1)}
                  </text>
                </g>
              ))}
              <line
                x1={stage2X}
                x2={stage2X}
                y1={pad.top}
                y2={chartH - pad.bottom}
                stroke="#94a3b8"
                strokeDasharray="4 4"
                strokeWidth="1"
              />
              <text x={stage2X + 5} y={pad.top + 10} fontSize="9.5" fill="#475569">
                Fine-tuning
              </text>
              <path d={lossTrainPath} fill="none" stroke="#94a3b8" strokeWidth="1.75" strokeDasharray="4 3" />
              <path d={lossValPath} fill="none" stroke="#0f172a" strokeWidth="2.25" />

              {activePoint && (
                <g>
                  <line
                    x1={xOf(activePoint.epoch)}
                    x2={xOf(activePoint.epoch)}
                    y1={pad.top}
                    y2={chartH - pad.bottom}
                    stroke="#0f172a"
                    strokeOpacity="0.3"
                  />
                  <circle cx={xOf(activePoint.epoch)} cy={yLoss(activePoint.valLoss)} r="4" fill="#0f172a" />
                </g>
              )}

              {[1, 5, 10, 13, 18, 25].map((ep) => (
                <text
                  key={ep}
                  x={xOf(ep)}
                  y={chartH - 8}
                  textAnchor="middle"
                  fontSize="10"
                  fill="#64748b"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {ep}
                </text>
              ))}

              {TRAINING_HISTORY.map((e) => (
                <rect
                  key={e.epoch}
                  x={xOf(e.epoch) - plotW / 48}
                  y={pad.top}
                  width={plotW / 24}
                  height={plotH}
                  fill="transparent"
                  onMouseEnter={() => setHoveredEpoch(e.epoch)}
                  onMouseLeave={() => setHoveredEpoch(null)}
                />
              ))}
            </svg>
          </div>
        </div>
      </section>

      {/* Confusion Matrix */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              02. Test-Set Confusion Matrix (Produce Family View)
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Rows show true class family, columns show predicted family (unseen test set, N = 2,078).
            </p>
          </div>
          {hoveredCell && (
            <div className="text-xs font-mono tabular-nums text-slate-900 bg-slate-100 border border-slate-200 rounded px-3 py-1.5">
              True: {CONFUSION_MATRIX_FAMILIES[hoveredCell.r]} → Pred:{' '}
              {CONFUSION_MATRIX_FAMILIES[hoveredCell.c]} ·{' '}
              {CONFUSION_MATRIX_COUNTS[hoveredCell.r][hoveredCell.c]} samples
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5 overflow-x-auto">
          <table className="border-collapse text-[11px] min-w-[640px] w-full">
            <thead>
              <tr>
                <th className="p-1.5 text-left text-slate-500 font-medium w-24">True \ Pred</th>
                {CONFUSION_MATRIX_FAMILIES.map((f) => (
                  <th key={f} className="p-1.5 text-center text-slate-600 font-medium whitespace-nowrap">
                    {f.split(' ')[0]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {CONFUSION_MATRIX_COUNTS.map((row, r) => {
                const rowSum = row.reduce((a, b) => a + b, 0);
                return (
                  <tr key={CONFUSION_MATRIX_FAMILIES[r]}>
                    <td className="p-1.5 pr-3 font-medium text-slate-700 whitespace-nowrap">
                      {CONFUSION_MATRIX_FAMILIES[r]}
                    </td>
                    {row.map((val, c) => {
                      const ratio = val / Math.max(1, rowSum);
                      const isDiag = r === c;
                      const bg = isDiag
                        ? `rgba(4, 120, 87, ${Math.max(0.18, Math.min(0.92, ratio))})`
                        : val > 0
                          ? `rgba(185, 28, 28, ${Math.min(0.55, 0.1 + ratio * 6)})`
                          : '#f8fafc';
                      const textColor = (isDiag && ratio > 0.5) || (!isDiag && ratio > 0.04) ? '#ffffff' : val > 0 ? '#0f172a' : '#cbd5e1';
                      return (
                        <td
                          key={c}
                          onMouseEnter={() => setHoveredCell({ r, c })}
                          onMouseLeave={() => setHoveredCell(null)}
                          className="p-0.5"
                        >
                          <div
                            style={{ backgroundColor: bg, color: textColor }}
                            className="h-9 flex items-center justify-center rounded-xs font-mono tabular-nums cursor-default transition-transform duration-100 hover:scale-[1.04]"
                          >
                            {val}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* TensorFlow / Keras Python Blueprint */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              03. TensorFlow / Keras Reference Implementation
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Copy-ready Python scripts corresponding to preprocessing, two-stage fine-tuning, and
              Grad-CAM extraction.
            </p>
          </div>
          <div className="flex items-center gap-1 p-0.5 bg-slate-100 border border-slate-200 rounded-md self-start">
            {PYTHON_BLUEPRINTS.map((bp) => (
              <button
                key={bp.id}
                type="button"
                onClick={() => setActiveBlueprintId(bp.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded cursor-pointer whitespace-nowrap ${
                  activeBlueprintId === bp.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {bp.title}
              </button>
            ))}
          </div>
        </div>

        <div className="border border-slate-200 rounded-lg overflow-hidden bg-slate-950">
          <div className="flex items-center justify-between px-4 py-2.5 bg-slate-900 border-b border-slate-800 text-xs">
            <span className="font-mono text-slate-300">{activeBlueprint.filename}</span>
            <button
              type="button"
              onClick={copyCode}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-slate-200 hover:text-white bg-slate-800 hover:bg-slate-700 rounded transition-colors cursor-pointer"
            >
              {copiedId === activeBlueprint.id ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Copy code
                </>
              )}
            </button>
          </div>
          <pre className="p-5 overflow-x-auto text-xs leading-relaxed text-slate-200 font-mono">
            <code>{activeBlueprint.code}</code>
          </pre>
        </div>
      </section>
    </div>
  );
};
