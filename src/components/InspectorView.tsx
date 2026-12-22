import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  RefreshCw,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import { PRODUCE_SAMPLES } from '../data/curriculum';
import type {
  ColormapName,
  InspectionRecord,
  ProduceSample,
  ViewportMode,
} from '../types/inspection';
import { downloadCsvReport, downloadSinglePdfReport } from '../utils/reports';
import { GradCamViewport } from './GradCamViewport';

interface InspectorViewProps {
  currentImageSrc: string | null;
  currentFileName: string;
  currentRecord: InspectionRecord | null;
  isAnalyzing: boolean;
  errorMessage: string | null;
  colormap: ColormapName;
  opacity: number;
  viewportMode: ViewportMode;
  activeSampleId: string | null;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  onSelectSample: (sample: ProduceSample) => void;
  onFileSelected: (file: File) => void;
  onCameraCapture: (dataUrl: string, width: number, height: number) => void;
  onReanalyze: () => void;
  onColormapChange: (cmap: ColormapName) => void;
  onOpacityChange: (val: number) => void;
  onModeChange: (mode: ViewportMode) => void;
  onClearError: () => void;
  onNotify: (msg: string) => void;
}

export const InspectorView: React.FC<InspectorViewProps> = ({
  currentImageSrc,
  currentFileName,
  currentRecord,
  isAnalyzing,
  errorMessage,
  colormap,
  opacity,
  viewportMode,
  activeSampleId,
  fileInputRef,
  onSelectSample,
  onFileSelected,
  onCameraCapture,
  onReanalyze,
  onColormapChange,
  onOpacityChange,
  onModeChange,
  onClearError,
  onNotify,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      onFileSelected(file);
    }
  };

  const handleExportPdf = async () => {
    if (!currentRecord) return;
    setIsExportingPdf(true);
    try {
      await downloadSinglePdfReport({ ...currentRecord, colormapUsed: colormap });
      onNotify(`Downloaded PDF report for ${currentRecord.batchCode}.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'PDF generation failed.');
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleExportCsv = () => {
    if (!currentRecord) return;
    downloadCsvReport(
      [{ ...currentRecord, colormapUsed: colormap }],
      `freshvision-${currentRecord.batchCode.toLowerCase()}.csv`
    );
    onNotify(`Downloaded CSV report for ${currentRecord.batchCode}.`);
  };

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraOpen(false);
    setCameraError(null);
  };

  const openCamera = async () => {
    setCameraError(null);
    setCameraOpen(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 960 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch {
      setCameraError('Camera access was unavailable or denied. Please upload a photo instead.');
    }
  };

  const captureFrame = () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    stopCamera();
    onCameraCapture(dataUrl, canvas.width, canvas.height);
  };

  const isFresh = currentRecord?.freshness === 'Fresh';
  const isRejected = currentRecord && !currentRecord.isProduce;

  return (
    <div className="max-w-[1360px] mx-auto px-6 py-8">
      {/* Compact Page Heading */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200 mb-7">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Produce Quality Inspection
          </h1>
          <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
            Identify fruit and vegetable types, classify Fresh or Rotten condition, inspect Grad-CAM
            attention regions, and export downloadable PDF or CSV quality reports.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={openCamera}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Camera className="w-4 h-4 text-slate-500" />
            Camera
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Upload className="w-4 h-4 text-slate-500" />
            Choose File
          </button>
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onFileSelected(file);
          e.target.value = '';
        }}
      />

      {/* Inline error banner */}
      {errorMessage && (
        <div
          role="alert"
          className="mb-6 flex items-start justify-between gap-4 px-4 py-3 bg-rose-50 border border-rose-200 rounded-md text-sm text-rose-800"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-700" />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={onClearError}
            className="text-rose-600 hover:text-rose-900 cursor-pointer"
            aria-label="Dismiss error"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Split Console */}
      <div
        className={`grid grid-cols-1 lg:grid-cols-12 gap-7 items-start ${
          isDragging ? 'ring-2 ring-emerald-700 ring-offset-4 rounded-lg' : ''
        }`}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
      >
        {/* Left Stage: Grad-CAM Viewport + Sample Strip */}
        <div className="lg:col-span-7 space-y-5">
          <GradCamViewport
            imageSrc={currentImageSrc}
            imageAlt={currentFileName}
            regions={currentRecord?.isProduce ? currentRecord.gradCamRegions : []}
            colormap={colormap}
            opacity={opacity}
            mode={viewportMode}
            isAnalyzing={isAnalyzing}
            onColormapChange={onColormapChange}
            onOpacityChange={onOpacityChange}
            onModeChange={onModeChange}
          />

          {/* Attention hotspots quick table */}
          {currentRecord?.isProduce && currentRecord.gradCamRegions.length > 0 && !isAnalyzing && (
            <div className="bg-slate-50/70 border border-slate-200 rounded-lg px-4 py-3">
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-xs font-semibold text-slate-700">
                  Grad-CAM Attention Hotspots
                </h2>
                <span className="text-xs text-slate-500 font-mono tabular-nums">
                  {currentFileName}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5">
                {currentRecord.gradCamRegions.map((region, idx) => (
                  <div
                    key={`${region.label}-${idx}`}
                    className="flex items-center justify-between text-xs py-1 border-b border-slate-200/70 last:border-b-0"
                  >
                    <span className="text-slate-700 truncate pr-2">{region.label}</span>
                    <span className="font-mono tabular-nums text-slate-500 shrink-0">
                      ({region.x.toFixed(2)}, {region.y.toFixed(2)}) · {Math.round(region.weight * 100)}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Sample Specimens Strip */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <h2 className="text-xs font-semibold text-slate-700">
                Studio Sample Specimens
              </h2>
              <span className="text-xs text-slate-500">
                Click any specimen to run live inspection · Or drag &amp; drop an image above
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {PRODUCE_SAMPLES.map((sample) => {
                const selected = activeSampleId === sample.id;
                return (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => onSelectSample(sample)}
                    disabled={isAnalyzing}
                    className={`group text-left rounded-md overflow-hidden border transition-colors cursor-pointer disabled:opacity-60 ${
                      selected
                        ? 'border-emerald-700 bg-emerald-50/40'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="aspect-[4/3] bg-slate-100 overflow-hidden">
                      <img
                        src={sample.src}
                        alt={sample.label}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                      />
                    </div>
                    <div className="px-2.5 py-2">
                      <div className="text-xs font-medium text-slate-900 truncate">
                        {sample.label}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {sample.expectedFreshness}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Classification Results & Report Actions */}
        <aside className="lg:col-span-5 bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
          {isAnalyzing ? (
            <div className="p-6 space-y-5 animate-pulse">
              <div className="h-4 w-28 bg-slate-200 rounded" />
              <div className="h-9 w-56 bg-slate-200 rounded" />
              <div className="h-20 w-full bg-slate-100 rounded" />
              <div className="space-y-2.5 pt-2">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-5 w-full bg-slate-100 rounded" />
                ))}
              </div>
              <div className="h-16 w-full bg-slate-100 rounded" />
            </div>
          ) : !currentRecord ? (
            <div className="p-8 text-center">
              <p className="font-display text-base font-semibold text-slate-900">
                Ready for inspection
              </p>
              <p className="text-sm text-slate-600 mt-1.5">
                Upload a fruit or vegetable photograph (JPEG, PNG, WebP up to 10 MB) or pick one
                of the studio specimens to generate freshness scores and Grad-CAM heatmaps.
              </p>
              <button
                type="button"
                onClick={() => onSelectSample(PRODUCE_SAMPLES[1])}
                className="mt-5 px-4 py-2 text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-md transition-colors cursor-pointer"
              >
                Inspect Rotten Apple Sample
              </button>
            </div>
          ) : isRejected ? (
            <div className="p-6 space-y-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <h2 className="font-display text-lg font-semibold text-slate-900">
                    Non-produce input detected
                  </h2>
                  <p className="text-sm text-slate-600 mt-1">
                    {currentRecord.rejectionReason ||
                      'The submitted image does not appear to contain a recognizable fruit or vegetable.'}
                  </p>
                </div>
              </div>
              <div className="text-xs text-slate-500 pt-2 border-t border-slate-100 tabular-nums">
                Input validation passed · {currentRecord.imageWidth}×{currentRecord.imageHeight} px ·{' '}
                {currentRecord.inferenceTimeMs} ms
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-2 text-sm font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors cursor-pointer"
              >
                Upload a produce image instead
              </button>
            </div>
          ) : (
            <>
              {/* Verdict Header */}
              <div className="p-6">
                <div className="flex items-center justify-between gap-3 text-xs text-slate-500 mb-2 tabular-nums">
                  <span>
                    Batch {currentRecord.batchCode} · {currentRecord.imageWidth}×
                    {currentRecord.imageHeight} px
                  </span>
                  <span>{currentRecord.inferenceTimeMs} ms</span>
                </div>

                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
                      {currentRecord.predictedClass}
                    </h2>
                    <div className="mt-1.5 flex items-center gap-2 text-sm font-medium">
                      {isFresh ? (
                        <span className="inline-flex items-center gap-1.5 text-emerald-700">
                          <CheckCircle2 className="w-4 h-4" />
                          Fresh
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-rose-700">
                          <XCircle className="w-4 h-4" />
                          Rotten
                        </span>
                      )}
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span className="text-slate-700">{currentRecord.qualityGrade}</span>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="font-mono tabular-nums text-3xl font-bold text-slate-900 leading-none">
                      {currentRecord.confidence.toFixed(1)}
                      <span className="text-sm font-normal text-slate-500 ml-0.5">%</span>
                    </div>
                    <div className="text-xs text-slate-500 mt-1">Confidence</div>
                  </div>
                </div>

                <p className="text-sm text-slate-600 mt-4 leading-relaxed">
                  {currentRecord.explanation}
                </p>

                <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-2 gap-4 text-xs">
                  <div>
                    <div className="text-slate-500">Shelf life estimate</div>
                    <div className="font-medium text-slate-900 mt-0.5">
                      {currentRecord.shelfLifeEstimate}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">Produce taxonomy</div>
                    <div className="font-medium text-slate-900 mt-0.5">
                      {currentRecord.produceType}
                    </div>
                  </div>
                </div>
              </div>

              {/* Class Probability Breakdown */}
              <div className="p-6">
                <h3 className="text-xs font-semibold text-slate-900 mb-3">
                  Class Probability Distribution
                </h3>
                <div className="space-y-2.5">
                  {currentRecord.classProbabilities.slice(0, 5).map((item, idx) => (
                    <div key={`${item.className}-${idx}`}>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className={idx === 0 ? 'font-medium text-slate-900' : 'text-slate-600'}>
                          {item.className}
                        </span>
                        <span className="font-mono tabular-nums text-slate-700">
                          {item.probability.toFixed(1)}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            idx === 0
                              ? isFresh
                                ? 'bg-emerald-700'
                                : 'bg-rose-700'
                              : 'bg-slate-400'
                          }`}
                          style={{ width: `${Math.max(1.5, Math.min(100, item.probability))}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Surface Observations */}
              <div className="p-6">
                <h3 className="text-xs font-semibold text-slate-900 mb-3">
                  Surface &amp; Defect Observations
                </h3>
                <div className="space-y-3">
                  {currentRecord.visualDefects.map((defect, idx) => (
                    <div key={`${defect.category}-${idx}`} className="text-xs">
                      <div className="flex items-center justify-between gap-2 mb-0.5">
                        <span className="font-medium text-slate-900">{defect.category}</span>
                        <span
                          className={`font-medium ${
                            defect.severity === 'High'
                              ? 'text-rose-700'
                              : defect.severity === 'Moderate'
                                ? 'text-amber-700'
                                : defect.severity === 'Low'
                                  ? 'text-slate-600'
                                  : 'text-emerald-700'
                          }`}
                        >
                          {defect.severity}
                        </span>
                      </div>
                      <p className="text-slate-600 leading-relaxed">{defect.observation}</p>
                    </div>
                  ))}
                </div>

                <div className="mt-5 p-3.5 bg-slate-50 border border-slate-200 rounded-md text-xs">
                  <div className="font-semibold text-slate-900 mb-1">Recommended Handling</div>
                  <p className="text-slate-600 leading-relaxed">
                    {currentRecord.storageRecommendation}
                  </p>
                </div>
              </div>

              {/* Report Export Actions */}
              <div className="p-5 bg-slate-50/70 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleExportPdf}
                  disabled={isExportingPdf}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                >
                  <Download className="w-4 h-4" />
                  {isExportingPdf ? 'Building PDF…' : 'Download PDF'}
                </button>
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-slate-800 bg-white border border-slate-200 hover:bg-slate-100 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <FileSpreadsheet className="w-4 h-4 text-slate-600" />
                  CSV
                </button>
                <button
                  type="button"
                  onClick={onReanalyze}
                  title="Re-run inspection"
                  className="inline-flex items-center justify-center p-2 text-slate-600 bg-white border border-slate-200 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                  aria-label="Re-run inspection"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>
            </>
          )}
        </aside>
      </div>

      {/* Camera Capture Modal */}
      {cameraOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-lg max-w-lg w-full overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
              <h3 className="font-display text-sm font-semibold text-slate-900">
                Capture Produce Specimen
              </h3>
              <button
                type="button"
                onClick={stopCamera}
                className="text-slate-500 hover:text-slate-900 cursor-pointer"
                aria-label="Close camera"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="bg-slate-950 aspect-[4/3] relative flex items-center justify-center">
              {cameraError ? (
                <p className="text-sm text-slate-300 px-6 text-center">{cameraError}</p>
              ) : (
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover"
                />
              )}
            </div>
            <div className="px-4 py-3 flex items-center justify-end gap-2 bg-slate-50 border-t border-slate-200">
              <button
                type="button"
                onClick={stopCamera}
                className="px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-200/70 rounded-md cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={Boolean(cameraError)}
                onClick={captureFrame}
                className="px-4 py-2 text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-md disabled:opacity-50 cursor-pointer"
              >
                Capture &amp; Inspect
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
