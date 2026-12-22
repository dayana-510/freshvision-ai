import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArchitectureView } from './components/ArchitectureView';
import { InspectorView } from './components/InspectorView';
import { ReportsView } from './components/ReportsView';
import { TopNav } from './components/TopNav';
import { TrainingView } from './components/TrainingView';
import { PRODUCE_SAMPLES } from './data/curriculum';
import type {
  ColormapName,
  InspectionRecord,
  InspectionResult,
  NavTab,
  ProduceSample,
  ViewportMode,
} from './types/inspection';

const STORAGE_KEY = 'freshvision_inspection_history_v1';
const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_FILE_BYTES = 10 * 1024 * 1024;
const MAX_STORED_RECORDS = 30;

function generateBatchCode(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  const tag = new Date().toISOString().slice(5, 10).replace('-', '');
  return `FV-${tag}-${num}`;
}

function loadHistory(): InspectionRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveHistory(records: InspectionRecord[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records.slice(0, MAX_STORED_RECORDS)));
  } catch {
    // Gracefully drop oldest thumbnails if localStorage quota is tight
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(records.slice(0, 10)));
    } catch {
      // Ignore storage quota failure
    }
  }
}

function resizeDataUrlForStorage(
  sourceUrl: string,
  maxEdge = 960
): Promise<{ dataUrl: string; width: number; height: number; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const origW = img.naturalWidth || 800;
      const origH = img.naturalHeight || 600;
      const scale = Math.min(1, maxEdge / Math.max(origW, origH));
      const w = Math.max(1, Math.round(origW * scale));
      const h = Math.max(1, Math.round(origH * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Could not initialize image canvas.'));
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.86);
      resolve({ dataUrl, width: origW, height: origH, mimeType: 'image/jpeg' });
    };
    img.onerror = () => reject(new Error('Unable to decode image file.'));
    img.src = sourceUrl;
  });
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read selected file.'));
    reader.readAsDataURL(file);
  });
}

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('inspector');
  const [history, setHistory] = useState<InspectionRecord[]>(() => loadHistory());

  const [currentImageSrc, setCurrentImageSrc] = useState<string | null>(PRODUCE_SAMPLES[1].src);
  const [currentFileName, setCurrentFileName] = useState<string>('sample_rotten_apple.jpg');
  const [currentRecord, setCurrentRecord] = useState<InspectionRecord | null>(() => {
    const saved = loadHistory();
    return saved.length > 0 ? saved[0] : null;
  });
  const [activeSampleId, setActiveSampleId] = useState<string | null>(PRODUCE_SAMPLES[1].id);
  const [currentSourceKind, setCurrentSourceKind] = useState<'upload' | 'sample' | 'camera'>('sample');

  const [colormap, setColormap] = useState<ColormapName>('jet');
  const [opacity, setOpacity] = useState<number>(0.6);
  const [viewportMode, setViewportMode] = useState<ViewportMode>('overlay');

  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const autoInspectedRef = useRef<boolean>(false);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 3200);
  }, []);

  useEffect(() => {
    saveHistory(history);
  }, [history]);

  const runInspection = useCallback(
    async (
      sourceUrl: string,
      fileName: string,
      sourceKind: 'upload' | 'sample' | 'camera',
      explicitMime?: string
    ) => {
      setErrorMessage(null);
      setIsAnalyzing(true);
      setCurrentImageSrc(sourceUrl);
      setCurrentFileName(fileName);
      setCurrentSourceKind(sourceKind);

      try {
        const prepared = await resizeDataUrlForStorage(sourceUrl, 960);
        const base64Data = prepared.dataUrl.split(',')[1];
        const mimeType = explicitMime && ALLOWED_MIME.has(explicitMime) ? explicitMime : prepared.mimeType;

        const response = await fetch('/api/inspect', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            imageBase64: base64Data,
            mimeType,
            fileName,
          }),
        });

        const payload = await response.json();

        if (!response.ok) {
          throw new Error(payload?.error || `Inspection request failed (HTTP ${response.status}).`);
        }

        const result = payload as InspectionResult;
        const record: InspectionRecord = {
          ...result,
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          batchCode: generateBatchCode(),
          fileName,
          imageWidth: prepared.width,
          imageHeight: prepared.height,
          imageDataUrl: prepared.dataUrl,
          sourceKind,
          inspectedAt: new Date().toISOString(),
          colormapUsed: colormap,
        };

        setCurrentRecord(record);
        if (record.isProduce) {
          setHistory((prev) => [record, ...prev].slice(0, MAX_STORED_RECORDS));
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to complete produce inspection.';
        setErrorMessage(msg);
      } finally {
        setIsAnalyzing(false);
      }
    },
    [colormap]
  );

  // Run an initial live inspection on the default specimen if history is empty
  useEffect(() => {
    if (autoInspectedRef.current) return;
    autoInspectedRef.current = true;
    if (history.length === 0) {
      const starter = PRODUCE_SAMPLES[1]; // Rotten Apple demonstrates rich Grad-CAM heatmap immediately
      void runInspection(starter.src, `${starter.id}.jpg`, 'sample');
    } else {
      setCurrentImageSrc(history[0].imageDataUrl);
      setCurrentFileName(history[0].fileName);
      setActiveSampleId(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelectSample = useCallback(
    (sample: ProduceSample) => {
      setActiveSampleId(sample.id);
      void runInspection(sample.src, `${sample.id}.jpg`, 'sample');
    },
    [runInspection]
  );

  const handleFileSelected = useCallback(
    async (file: File) => {
      setErrorMessage(null);
      if (!ALLOWED_MIME.has(file.type)) {
        setErrorMessage(
          `Unsupported file format "${file.type || 'unknown'}". Please upload a JPEG, PNG, or WebP image.`
        );
        return;
      }
      if (file.size > MAX_FILE_BYTES) {
        setErrorMessage('File exceeds the 10 MB inspection limit. Please upload a smaller image.');
        return;
      }
      try {
        const dataUrl = await readFileAsDataUrl(file);
        setActiveSampleId(null);
        setActiveTab('inspector');
        void runInspection(dataUrl, file.name, 'upload', file.type);
      } catch (err) {
        setErrorMessage(err instanceof Error ? err.message : 'Failed to read image file.');
      }
    },
    [runInspection]
  );

  const handleCameraCapture = useCallback(
    (dataUrl: string) => {
      setActiveSampleId(null);
      setActiveTab('inspector');
      const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      void runInspection(dataUrl, `camera-${stamp}.jpg`, 'camera', 'image/jpeg');
    },
    [runInspection]
  );

  const handleReanalyze = useCallback(() => {
    if (!currentImageSrc) return;
    void runInspection(currentImageSrc, currentFileName, currentSourceKind);
  }, [currentImageSrc, currentFileName, currentSourceKind, runInspection]);

  const handleOpenRecord = useCallback((record: InspectionRecord) => {
    setCurrentRecord(record);
    setCurrentImageSrc(record.imageDataUrl);
    setCurrentFileName(record.fileName);
    setColormap(record.colormapUsed || 'jet');
    setActiveSampleId(null);
    setActiveTab('inspector');
    setErrorMessage(null);
  }, []);

  const handleDeleteRecord = useCallback((id: string) => {
    setHistory((prev) => prev.filter((r) => r.id !== id));
    showToast('Removed record from inspection ledger.');
  }, [showToast]);

  const handleClearHistory = useCallback(() => {
    setHistory([]);
    showToast('Cleared inspection ledger.');
  }, [showToast]);

  const handleNewInspection = useCallback(() => {
    setActiveTab('inspector');
    window.setTimeout(() => fileInputRef.current?.click(), 40);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      <TopNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onNewInspection={handleNewInspection}
      />

      <main className="flex-1 bg-slate-50/40">
        {activeTab === 'inspector' && (
          <InspectorView
            currentImageSrc={currentImageSrc}
            currentFileName={currentFileName}
            currentRecord={currentRecord}
            isAnalyzing={isAnalyzing}
            errorMessage={errorMessage}
            colormap={colormap}
            opacity={opacity}
            viewportMode={viewportMode}
            activeSampleId={activeSampleId}
            fileInputRef={fileInputRef}
            onSelectSample={handleSelectSample}
            onFileSelected={handleFileSelected}
            onCameraCapture={handleCameraCapture}
            onReanalyze={handleReanalyze}
            onColormapChange={setColormap}
            onOpacityChange={setOpacity}
            onModeChange={setViewportMode}
            onClearError={() => setErrorMessage(null)}
            onNotify={showToast}
          />
        )}

        {activeTab === 'architecture' && <ArchitectureView />}
        {activeTab === 'training' && <TrainingView />}
        {activeTab === 'reports' && (
          <ReportsView
            history={history}
            onOpenRecord={handleOpenRecord}
            onDeleteRecord={handleDeleteRecord}
            onClearHistory={handleClearHistory}
            onNotify={showToast}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-[1360px] mx-auto px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>FreshVision AI · Produce Freshness &amp; Quality Inspection Workbench</span>
          <span>Live vision inference on uploaded imagery · Reference EfficientNet-B0 metrics in curriculum tabs</span>
        </div>
      </footer>

      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 bg-slate-900 text-white text-xs font-medium rounded-md shadow-lg"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
