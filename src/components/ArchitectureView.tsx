import React, { useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import {
  DATASET_CLASSES,
  EFFICIENTNET_B0_STAGES,
  PRODUCE_SAMPLES,
} from '../data/curriculum';
import type { PreprocessingParams } from '../types/inspection';

const DEFAULT_PREPROC: PreprocessingParams = {
  targetSize: 224,
  normalization: 'efficientnet',
  rotationDeg: 0,
  brightness: 100,
  contrast: 100,
  flipHorizontal: false,
};

export const ArchitectureView: React.FC = () => {
  const [trainingStage, setTrainingStage] = useState<1 | 2>(1);
  const [selectedStageId, setSelectedStageId] = useState<string>('mbconv_6_7');
  const [datasetFilter, setDatasetFilter] = useState<'all' | 'Fresh' | 'Rotten' | 'Fruit' | 'Vegetable'>('all');

  // Preprocessing & Augmentation simulator state
  const [preproc, setPreproc] = useState<PreprocessingParams>(DEFAULT_PREPROC);
  const [simSampleIdx, setSimSampleIdx] = useState(0);
  const [tensorStats, setTensorStats] = useState<{ mean: string; min: string; max: string }>({
    mean: '164.2',
    min: '12.0',
    max: '249.0',
  });
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const selectedStage = useMemo(
    () => EFFICIENTNET_B0_STAGES.find((s) => s.id === selectedStageId) ?? EFFICIENTNET_B0_STAGES[0],
    [selectedStageId]
  );

  const totalParams = useMemo(
    () => EFFICIENTNET_B0_STAGES.reduce((sum, s) => sum + s.totalParams, 0),
    []
  );

  const trainableParams = useMemo(
    () =>
      EFFICIENTNET_B0_STAGES.reduce((sum, s) => {
        const isTrainable = trainingStage === 1 ? s.stage1Trainable : s.stage2Trainable;
        return sum + (isTrainable ? s.totalParams : 0);
      }, 0),
    [trainingStage]
  );

  const filteredClasses = useMemo(() => {
    return DATASET_CLASSES.filter((c) => {
      if (datasetFilter === 'all') return true;
      if (datasetFilter === 'Fresh' || datasetFilter === 'Rotten') return c.freshness === datasetFilter;
      return c.category === datasetFilter;
    });
  }, [datasetFilter]);

  const datasetTotals = useMemo(() => {
    return DATASET_CLASSES.reduce(
      (acc, c) => ({
        train: acc.train + c.trainCount,
        val: acc.val + c.valCount,
        test: acc.test + c.testCount,
      }),
      { train: 0, val: 0, test: 0 }
    );
  }, []);

  // Render live preprocessing transform canvas
  useEffect(() => {
    const sample = PRODUCE_SAMPLES[simSampleIdx];
    const canvas = canvasRef.current;
    if (!canvas || !sample) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const size = preproc.targetSize;
      canvas.width = size;
      canvas.height = size;
      ctx.save();
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(0, 0, size, size);
      ctx.translate(size / 2, size / 2);
      ctx.rotate((preproc.rotationDeg * Math.PI) / 180);
      if (preproc.flipHorizontal) {
        ctx.scale(-1, 1);
      }
      ctx.filter = `brightness(${preproc.brightness}%) contrast(${preproc.contrast}%)`;
      const scale = Math.max(size / img.naturalWidth, size / img.naturalHeight);
      const drawW = img.naturalWidth * scale;
      const drawH = img.naturalHeight * scale;
      ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();

      // Compute normalized tensor summary stats across sampled pixels
      try {
        const px = ctx.getImageData(0, 0, size, size).data;
        let sum = 0;
        let min = Infinity;
        let max = -Infinity;
        let count = 0;
        for (let i = 0; i < px.length; i += 16) {
          for (let c = 0; c < 3; c++) {
            let v = px[i + c];
            if (preproc.normalization === 'zero_one') v = v / 255;
            else if (preproc.normalization === 'minus_one_one') v = v / 127.5 - 1;
            sum += v;
            if (v < min) min = v;
            if (v > max) max = v;
            count++;
          }
        }
        const dp = preproc.normalization === 'efficientnet' ? 1 : 3;
        setTensorStats({
          mean: (sum / count).toFixed(dp),
          min: min.toFixed(dp),
          max: max.toFixed(dp),
        });
      } catch {
        // Ignore if tainted
      }
    };
    img.src = sample.src;
  }, [preproc, simSampleIdx]);

  return (
    <div className="max-w-[1360px] mx-auto px-6 py-8 space-y-10">
      {/* Header */}
      <div className="pb-6 border-b border-slate-200">
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          Model Architecture &amp; Preprocessing Lab
        </h1>
        <p className="text-sm text-slate-600 mt-1.5 max-w-3xl">
          Objectives 1 &amp; 2: Explore the 20-class produce freshness dataset, test live image
          preprocessing and augmentation transforms, and inspect EfficientNet-B0 transfer learning
          layer freezing across Stage 1 and Stage 2.
        </p>
      </div>

      {/* Section 1: EfficientNet-B0 Transfer Learning Diagram */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              01. EfficientNet-B0 Transfer Learning Pipeline
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Select any block to inspect tensor shape, parameter budget, and Grad-CAM tap layer.
            </p>
          </div>

          <div className="flex items-center gap-1 p-0.5 bg-slate-100 border border-slate-200 rounded-md self-start">
            <button
              type="button"
              onClick={() => setTrainingStage(1)}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                trainingStage === 1 ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Stage 1: Frozen Backbone
            </button>
            <button
              type="button"
              onClick={() => setTrainingStage(2)}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                trainingStage === 2 ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Stage 2: Fine-Tuning
            </button>
          </div>
        </div>

        {/* Summary Numbers */}
        <div className="grid grid-cols-2 sm:grid-cols-4 border border-slate-200 rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-slate-200 bg-white">
          <div className="p-4">
            <div className="text-xs text-slate-500">Total parameters</div>
            <div className="font-mono tabular-nums text-xl font-semibold text-slate-900 mt-1">
              {(totalParams / 1e6).toFixed(2)}M
            </div>
          </div>
          <div className="p-4">
            <div className="text-xs text-slate-500">
              Trainable (Stage {trainingStage})
            </div>
            <div className="font-mono tabular-nums text-xl font-semibold text-emerald-700 mt-1">
              {(trainableParams / 1e6).toFixed(2)}M
            </div>
          </div>
          <div className="p-4">
            <div className="text-xs text-slate-500">Input resolution</div>
            <div className="font-mono tabular-nums text-xl font-semibold text-slate-900 mt-1">
              224×224×3
            </div>
          </div>
          <div className="p-4">
            <div className="text-xs text-slate-500">Output classes</div>
            <div className="font-mono tabular-nums text-xl font-semibold text-slate-900 mt-1">
              20
            </div>
          </div>
        </div>

        {/* Stage Grid + Detail Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 border border-slate-200 rounded-lg divide-y divide-slate-200 bg-white overflow-hidden">
            {EFFICIENTNET_B0_STAGES.map((stage) => {
              const isTrainable = trainingStage === 1 ? stage.stage1Trainable : stage.stage2Trainable;
              const isSelected = stage.id === selectedStage.id;
              return (
                <button
                  key={stage.id}
                  type="button"
                  onClick={() => setSelectedStageId(stage.id)}
                  className={`w-full text-left px-4 py-3 flex items-center justify-between gap-4 transition-colors cursor-pointer ${
                    isSelected ? 'bg-emerald-50/60' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-slate-900 truncate">
                        {stage.name}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                      {stage.outputShape} · {stage.stageGroup}
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div
                      className={`text-xs font-medium ${
                        isTrainable ? 'text-emerald-700' : 'text-slate-500'
                      }`}
                    >
                      {isTrainable ? 'Trainable' : 'Frozen'}
                    </div>
                    <div className="text-xs font-mono tabular-nums text-slate-500 mt-0.5">
                      {stage.totalParams.toLocaleString()} params
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-lg p-6 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="text-xs text-slate-500">
                {selectedStage.stageGroup} ·{' '}
                {(trainingStage === 1
                  ? selectedStage.stage1Trainable
                  : selectedStage.stage2Trainable)
                  ? 'Trainable in Stage ' + trainingStage
                  : 'Frozen in Stage ' + trainingStage}
              </div>
              <h3 className="font-display text-xl font-bold text-slate-900">
                {selectedStage.name}
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">{selectedStage.purpose}</p>

              <div className="pt-4 border-t border-slate-200 space-y-2.5 text-xs">
                <div className="flex justify-between gap-4">
                  <span className="text-slate-500">Output tensor shape</span>
                  <span className="font-mono tabular-nums text-slate-900">
                    {selectedStage.outputShape}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-slate-500">Layer parameters</span>
                  <span className="font-mono tabular-nums text-slate-900">
                    {selectedStage.totalParams.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-slate-500">Key operation</span>
                  <span className="text-slate-900 text-right max-w-[60%]">
                    {selectedStage.operation}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-200 text-xs text-slate-600">
              {trainingStage === 1
                ? 'Stage 1 trains only the custom classification head (lr = 1e-3) to preserve pretrained ImageNet edge and texture representations.'
                : 'Stage 2 unfreezes the top 30 convolutional layers (lr = 3e-5) while holding BatchNormalization statistics fixed to prevent overfitting.'}
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Interactive Image Preprocessing & Augmentation Simulator */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              02. Image Preprocessing &amp; Augmentation Simulator
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Adjust resize dimensions, normalization range, and augmentations to preview tensor
              input fed into EfficientNet-B0.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setPreproc(DEFAULT_PREPROC)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 bg-white border border-slate-200 rounded-lg p-6">
          <div className="lg:col-span-5 space-y-4">
            {/* Specimen chooser */}
            <div>
              <label className="text-xs font-medium text-slate-700 block mb-1.5">
                Specimen source
              </label>
              <div className="grid grid-cols-5 gap-2">
                {PRODUCE_SAMPLES.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSimSampleIdx(idx)}
                    className={`aspect-square rounded overflow-hidden border transition-colors cursor-pointer ${
                      simSampleIdx === idx ? 'border-emerald-700 ring-1 ring-emerald-700' : 'border-slate-200'
                    }`}
                    title={s.label}
                  >
                    <img
                      src={s.src}
                      alt={s.label}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            </div>

            {/* Resize selector */}
            <div className="flex items-center justify-between gap-4">
              <span className="text-xs font-medium text-slate-700">Target resize</span>
              <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-md">
                {([224, 256, 300] as const).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setPreproc((p) => ({ ...p, targetSize: sz }))}
                    className={`px-2.5 py-1 text-xs font-mono tabular-nums rounded cursor-pointer ${
                      preproc.targetSize === sz
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {sz}²
                  </button>
                ))}
              </div>
            </div>

            {/* Normalization */}
            <div>
              <label className="text-xs font-medium text-slate-700 block mb-1.5">
                Normalization scaling
              </label>
              <select
                value={preproc.normalization}
                onChange={(e) =>
                  setPreproc((p) => ({
                    ...p,
                    normalization: e.target.value as PreprocessingParams['normalization'],
                  }))
                }
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-md text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
              >
                <option value="efficientnet">EfficientNet built-in [0, 255]</option>
                <option value="zero_one">Standard rescale [0.0, 1.0]</option>
                <option value="minus_one_one">Zero-centered [-1.0, 1.0]</option>
              </select>
            </div>

            {/* Sliders */}
            <div className="space-y-3 pt-1">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-700">Rotation</span>
                  <span className="font-mono tabular-nums text-slate-900">{preproc.rotationDeg}°</span>
                </div>
                <input
                  type="range"
                  min={-25}
                  max={25}
                  value={preproc.rotationDeg}
                  onChange={(e) => setPreproc((p) => ({ ...p, rotationDeg: Number(e.target.value) }))}
                  className="lab-slider w-full"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-700">Brightness</span>
                  <span className="font-mono tabular-nums text-slate-900">{preproc.brightness}%</span>
                </div>
                <input
                  type="range"
                  min={60}
                  max={140}
                  value={preproc.brightness}
                  onChange={(e) => setPreproc((p) => ({ ...p, brightness: Number(e.target.value) }))}
                  className="lab-slider w-full"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-700">Contrast</span>
                  <span className="font-mono tabular-nums text-slate-900">{preproc.contrast}%</span>
                </div>
                <input
                  type="range"
                  min={60}
                  max={150}
                  value={preproc.contrast}
                  onChange={(e) => setPreproc((p) => ({ ...p, contrast: Number(e.target.value) }))}
                  className="lab-slider w-full"
                />
              </div>
            </div>

            <label className="flex items-center gap-2.5 text-xs text-slate-700 pt-1 cursor-pointer">
              <input
                type="checkbox"
                checked={preproc.flipHorizontal}
                onChange={(e) => setPreproc((p) => ({ ...p, flipHorizontal: e.target.checked }))}
                className="accent-emerald-700 w-4 h-4 rounded"
              />
              Apply horizontal flip augmentation
            </label>
          </div>

          <div className="lg:col-span-7 flex flex-col sm:flex-row items-center gap-6 justify-center bg-slate-50 border border-slate-200 rounded-md p-6">
            <div className="border border-slate-300 bg-white p-1.5 rounded">
              <canvas
                ref={canvasRef}
                className="w-[224px] h-[224px] sm:w-[256px] sm:h-[256px] block rounded-xs"
              />
            </div>

            <div className="space-y-3 text-xs w-full max-w-[240px]">
              <div className="font-semibold text-slate-900">Output Tensor Summary</div>
              <div className="space-y-2 border-t border-slate-200 pt-2.5">
                <div className="flex justify-between">
                  <span className="text-slate-500">Batch tensor shape</span>
                  <span className="font-mono tabular-nums text-slate-900">
                    (32, {preproc.targetSize}, {preproc.targetSize}, 3)
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Channel mean</span>
                  <span className="font-mono tabular-nums text-slate-900">{tensorStats.mean}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Min value</span>
                  <span className="font-mono tabular-nums text-slate-900">{tensorStats.min}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Max value</span>
                  <span className="font-mono tabular-nums text-slate-900">{tensorStats.max}</span>
                </div>
              </div>
              <p className="text-slate-500 leading-relaxed pt-2 border-t border-slate-200">
                Keras <span className="font-mono">EfficientNetB0</span> includes an internal
                Rescaling layer; keep pixel intensities in <span className="font-mono">[0, 255]</span>{' '}
                to avoid double normalization.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: 20-Class Produce Dataset Taxonomy */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              03. 20-Class Produce Dataset Taxonomy
            </h2>
            <p className="text-sm text-slate-600 mt-0.5 tabular-nums">
              Reference curriculum split · Train: {datasetTotals.train.toLocaleString()} · Validation:{' '}
              {datasetTotals.val.toLocaleString()} · Test: {datasetTotals.test.toLocaleString()} images
            </p>
          </div>

          <div className="flex items-center gap-1 p-0.5 bg-slate-100 border border-slate-200 rounded-md self-start overflow-x-auto">
            {(['all', 'Fresh', 'Rotten', 'Fruit', 'Vegetable'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setDatasetFilter(f)}
                className={`px-2.5 py-1 text-xs font-medium rounded cursor-pointer whitespace-nowrap ${
                  datasetFilter === f
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {f === 'all' ? 'All (20)' : f}
              </button>
            ))}
          </div>
        </div>

        <div className="border border-slate-200 rounded-lg overflow-x-auto bg-white">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                <th className="py-2.5 px-4 w-12">ID</th>
                <th className="py-2.5 px-4">Class Label</th>
                <th className="py-2.5 px-4">Category</th>
                <th className="py-2.5 px-4">Condition</th>
                <th className="py-2.5 px-4 text-right">Train</th>
                <th className="py-2.5 px-4 text-right">Val</th>
                <th className="py-2.5 px-4 text-right">Test</th>
                <th className="py-2.5 px-4">Visual Indicators</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredClasses.map((entry) => (
                <tr key={entry.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-2.5 px-4 font-mono tabular-nums text-slate-500">
                    {String(entry.index).padStart(2, '0')}
                  </td>
                  <td className="py-2.5 px-4 font-medium text-slate-900 whitespace-nowrap">
                    {entry.label}
                  </td>
                  <td className="py-2.5 px-4 text-slate-600">{entry.category}</td>
                  <td
                    className={`py-2.5 px-4 font-medium ${
                      entry.freshness === 'Fresh' ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    {entry.freshness}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700">
                    {entry.trainCount}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700">
                    {entry.valCount}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700">
                    {entry.testCount}
                  </td>
                  <td className="py-2.5 px-4 text-slate-600">{entry.keyIndicators}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
