import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Play,
  Search,
  Trash2,
  XCircle,
} from 'lucide-react';
import type { InspectionRecord } from '../types/inspection';
import { buildHeatmapCanvas } from '../utils/gradcam';
import {
  buildCsvContent,
  downloadBatchPdfReport,
  downloadCsvReport,
  downloadSinglePdfReport,
} from '../utils/reports';

interface ReportsViewProps {
  history: InspectionRecord[];
  onOpenRecord: (record: InspectionRecord) => void;
  onDeleteRecord: (id: string) => void;
  onClearHistory: () => void;
  onNotify: (msg: string) => void;
}

interface ValidationCheckResult {
  id: string;
  name: string;
  objective: string;
  status: 'idle' | 'running' | 'pass' | 'fail';
  detail: string;
}

const INITIAL_CHECKS: ValidationCheckResult[] = [
  {
    id: 'health',
    name: 'Inspection API Health',
    objective: 'Server route & model configuration availability',
    status: 'idle',
    detail: 'Not executed yet.',
  },
  {
    id: 'mime_guard',
    name: 'Invalid MIME Rejection',
    objective: 'Rejects unsupported file formats with HTTP 400',
    status: 'idle',
    detail: 'Not executed yet.',
  },
  {
    id: 'empty_guard',
    name: 'Empty / Corrupt Payload Rejection',
    objective: 'Rejects blank or truncated image payloads gracefully',
    status: 'idle',
    detail: 'Not executed yet.',
  },
  {
    id: 'gradcam_engine',
    name: 'Grad-CAM Canvas Synthesis',
    objective: 'Generates valid Jet/Viridis/Inferno heatmap layers',
    status: 'idle',
    detail: 'Not executed yet.',
  },
  {
    id: 'csv_export',
    name: 'CSV Report Serializer',
    objective: 'RFC-4180 escapes fields with quotes and commas',
    status: 'idle',
    detail: 'Not executed yet.',
  },
  {
    id: 'non_produce',
    name: 'Non-Produce Input Guardrail',
    objective: 'Detects and rejects blank non-produce canvas frames',
    status: 'idle',
    detail: 'Not executed yet.',
  },
];

export const ReportsView: React.FC<ReportsViewProps> = ({
  history,
  onOpenRecord,
  onDeleteRecord,
  onClearHistory,
  onNotify,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'Fresh' | 'Rotten'>('all');
  const [confirmClear, setConfirmClear] = useState(false);
  const [checks, setChecks] = useState<ValidationCheckResult[]>(INITIAL_CHECKS);
  const [isRunningSuite, setIsRunningSuite] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return history.filter((r) => {
      if (statusFilter !== 'all' && r.freshness !== statusFilter) return false;
      if (!q) return true;
      return (
        r.predictedClass.toLowerCase().includes(q) ||
        r.batchCode.toLowerCase().includes(q) ||
        r.fileName.toLowerCase().includes(q) ||
        r.produceType.toLowerCase().includes(q)
      );
    });
  }, [history, search, statusFilter]);

  const summary = useMemo(() => {
    const total = history.length;
    const fresh = history.filter((r) => r.freshness === 'Fresh').length;
    const rotten = total - fresh;
    const avgConf = total ? history.reduce((s, r) => s + r.confidence, 0) / total : 0;
    return { total, fresh, rotten, avgConf };
  }, [history]);

  const updateCheck = (id: string, patch: Partial<ValidationCheckResult>) => {
    setChecks((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  };

  const runValidationSuite = async () => {
    setIsRunningSuite(true);
    setChecks(INITIAL_CHECKS.map((c) => ({ ...c, status: 'running', detail: 'Running…' })));

    // 1. Health check
    try {
      const res = await fetch('/api/health');
      const data = await res.json();
      if (res.ok && data.ok) {
        updateCheck('health', {
          status: data.hasApiKey ? 'pass' : 'fail',
          detail: data.hasApiKey
            ? 'Server reachable · GEMINI_API_KEY configured.'
            : 'Server reachable, but GEMINI_API_KEY is missing in Settings > Secrets.',
        });
      } else {
        updateCheck('health', { status: 'fail', detail: `Unexpected HTTP ${res.status}` });
      }
    } catch (err) {
      updateCheck('health', { status: 'fail', detail: err instanceof Error ? err.message : 'Network error' });
    }

    // 2. Invalid MIME guard
    try {
      const res = await fetch('/api/inspect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mimeType: 'application/pdf',
          imageBase64: 'A'.repeat(120),
          fileName: 'invalid.pdf',
        }),
      });
      const data = await res.json();
      updateCheck('mime_guard', {
        status: res.status === 400 ? 'pass' : 'fail',
        detail: res.status === 400 ? `HTTP 400 returned: "${data.error}"` : `Expected 400, got ${res.status}`,
      });
    } catch (err) {
      updateCheck('mime_guard', { status: 'fail', detail: err instanceof Error ? err.message : 'Request failed' });
    }

    // 3. Empty payload guard
    try {
      const res = await fetch('/api/inspect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mimeType: 'image/jpeg', imageBase64: 'short', fileName: 'empty.jpg' }),
      });
      const data = await res.json();
      updateCheck('empty_guard', {
        status: res.status === 400 ? 'pass' : 'fail',
        detail: res.status === 400 ? `HTTP 400 returned: "${data.error}"` : `Expected 400, got ${res.status}`,
      });
    } catch (err) {
      updateCheck('empty_guard', { status: 'fail', detail: err instanceof Error ? err.message : 'Request failed' });
    }

    // 4. Grad-CAM canvas synthesis
    try {
      const canvas = buildHeatmapCanvas(
        180,
        135,
        [{ x: 0.5, y: 0.5, rx: 0.2, ry: 0.2, weight: 0.9, label: 'Test hotspot' }],
        'viridis',
        0.7,
        true
      );
      const px = canvas.getContext('2d')!.getImageData(90, 67, 1, 1).data;
      const ok = px[3] > 100;
      updateCheck('gradcam_engine', {
        status: ok ? 'pass' : 'fail',
        detail: ok
          ? `Center RGBA (${px[0]}, ${px[1]}, ${px[2]}, ${px[3]}) synthesized cleanly.`
          : 'Heatmap alpha channel returned zero.',
      });
    } catch (err) {
      updateCheck('gradcam_engine', { status: 'fail', detail: err instanceof Error ? err.message : 'Canvas failed' });
    }

    // 5. CSV serializer check
    try {
      const sampleCsv = buildCsvContent([
        {
          id: 't1',
          batchCode: 'TEST-01',
          fileName: 'apple, fresh.jpg',
          imageWidth: 800,
          imageHeight: 600,
          imageDataUrl: '',
          sourceKind: 'sample',
          inspectedAt: new Date().toISOString(),
          colormapUsed: 'jet',
          isProduce: true,
          produceType: 'Apple',
          predictedClass: 'Fresh Apple',
          freshness: 'Fresh',
          confidence: 98.4,
          qualityGrade: 'Grade A',
          shelfLifeEstimate: '7 days',
          storageRecommendation: 'Store at "2–4°C", low humidity.',
          explanation: 'Intact skin.',
          visualDefects: [],
          classProbabilities: [],
          gradCamRegions: [],
          inferenceTimeMs: 420,
        },
      ]);
      const escapedOk = sampleCsv.includes('"apple, fresh.jpg"') && sampleCsv.includes('""2–4°C""');
      updateCheck('csv_export', {
        status: escapedOk ? 'pass' : 'fail',
        detail: escapedOk
          ? `Verified ${sampleCsv.split('\r\n').length} rows with RFC-4180 quote/comma escaping.`
          : 'CSV escaping did not match expected output.',
      });
    } catch (err) {
      updateCheck('csv_export', { status: 'fail', detail: err instanceof Error ? err.message : 'Serializer error' });
    }

    // 6. Live non-produce guardrail test using a synthetic plain gray image
    try {
      const c = document.createElement('canvas');
      c.width = 224;
      c.height = 224;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(0, 0, 224, 224);
      ctx.fillStyle = '#1e293b';
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText('TEST DOC 404', 40, 118);
      const dataUrl = c.toDataURL('image/png');
      const base64 = dataUrl.split(',')[1];

      const res = await fetch('/api/inspect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mimeType: 'image/png', imageBase64: base64, fileName: 'non-produce-test.png' }),
      });
      const data = await res.json();
      if (!res.ok) {
        updateCheck('non_produce', { status: 'fail', detail: data.error || `HTTP ${res.status}` });
      } else if (data.isProduce === false) {
        updateCheck('non_produce', {
          status: 'pass',
          detail: `Correctly rejected non-produce frame: "${data.rejectionReason || 'No produce detected'}"`,
        });
      } else {
        updateCheck('non_produce', {
          status: 'fail',
          detail: `Unexpectedly classified test graphic as "${data.predictedClass}".`,
        });
      }
    } catch (err) {
      updateCheck('non_produce', { status: 'fail', detail: err instanceof Error ? err.message : 'Test error' });
    }

    setIsRunningSuite(false);
    onNotify('Completed end-to-end validation suite.');
  };

  return (
    <div className="max-w-[1360px] mx-auto px-6 py-8 space-y-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Inspection Ledger &amp; System Validation
          </h1>
          <p className="text-sm text-slate-600 mt-1.5 max-w-3xl">
            Objectives 4 &amp; 5: Review saved produce inspection records, export batch PDF or CSV
            quality reports, and run live end-to-end reliability checks.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={!filtered.length}
            onClick={() => {
              downloadBatchPdfReport(filtered);
              onNotify(`Exported batch PDF with ${filtered.length} record(s).`);
            }}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-md disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            Batch PDF
          </button>
          <button
            type="button"
            disabled={!filtered.length}
            onClick={() => {
              downloadCsvReport(filtered);
              onNotify(`Exported CSV ledger with ${filtered.length} record(s).`);
            }}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-800 bg-white border border-slate-200 hover:bg-slate-50 rounded-md disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            <FileSpreadsheet className="w-4 h-4 text-slate-600" />
            Batch CSV
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 border border-slate-200 rounded-lg divide-y md:divide-y-0 md:divide-x divide-slate-200 bg-white">
        <div className="p-5">
          <div className="text-xs text-slate-500">Inspected Specimens</div>
          <div className="font-mono tabular-nums text-2xl font-bold text-slate-900 mt-1">
            {summary.total}
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-slate-500">Classified Fresh</div>
          <div className="font-mono tabular-nums text-2xl font-bold text-emerald-700 mt-1">
            {summary.fresh}
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-slate-500">Classified Rotten</div>
          <div className="font-mono tabular-nums text-2xl font-bold text-rose-700 mt-1">
            {summary.rotten}
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-slate-500">Mean Confidence</div>
          <div className="font-mono tabular-nums text-2xl font-bold text-slate-900 mt-1">
            {summary.total ? `${summary.avgConf.toFixed(1)}%` : '—'}
          </div>
        </div>
      </div>

      {/* Saved Inspection Table */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search batch, specimen, or filename…"
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
            />
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1 p-0.5 bg-slate-100 border border-slate-200 rounded-md">
              {(['all', 'Fresh', 'Rotten'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setStatusFilter(f)}
                  className={`px-3 py-1 text-xs font-medium rounded cursor-pointer whitespace-nowrap ${
                    statusFilter === f
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {f === 'all' ? 'All' : f}
                </button>
              ))}
            </div>

            {history.length > 0 && (
              confirmClear ? (
                <div className="flex items-center gap-1.5 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      onClearHistory();
                      setConfirmClear(false);
                    }}
                    className="px-2.5 py-1.5 bg-rose-700 text-white rounded font-medium cursor-pointer"
                  >
                    Confirm Clear
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="px-2.5 py-1.5 text-slate-600 hover:bg-slate-100 rounded cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="text-xs text-slate-500 hover:text-rose-700 cursor-pointer whitespace-nowrap"
                >
                  Clear All
                </button>
              )
            )}
          </div>
        </div>

        <div className="border border-slate-200 rounded-lg bg-white overflow-x-auto">
          {filtered.length === 0 ? (
            <div className="py-12 px-6 text-center">
              <p className="text-sm font-medium text-slate-700">
                {history.length === 0
                  ? 'No inspections logged yet'
                  : 'No inspection records match your current filter'}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {history.length === 0
                  ? 'Inspect a sample specimen or upload a photo in the Inspector tab to populate this ledger.'
                  : 'Try clearing the search term or selecting All statuses.'}
              </p>
            </div>
          ) : (
            <table className="w-full text-left text-xs border-collapse min-w-[760px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                  <th className="py-2.5 px-4">Specimen</th>
                  <th className="py-2.5 px-4">Batch</th>
                  <th className="py-2.5 px-4">Timestamp</th>
                  <th className="py-2.5 px-4">Classification</th>
                  <th className="py-2.5 px-4 text-right">Confidence</th>
                  <th className="py-2.5 px-4">Grade</th>
                  <th className="py-2.5 px-4">Shelf Life</th>
                  <th className="py-2.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((record) => (
                  <tr key={record.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-2.5 px-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={record.imageDataUrl}
                          alt={record.predictedClass}
                          referrerPolicy="no-referrer"
                          className="w-10 h-8 rounded object-cover border border-slate-200 bg-slate-100 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="font-medium text-slate-900 truncate max-w-[160px]">
                            {record.predictedClass}
                          </div>
                          <div className="text-[11px] text-slate-500 truncate max-w-[160px]">
                            {record.fileName}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 px-4 font-mono tabular-nums text-slate-700">
                      {record.batchCode}
                    </td>
                    <td className="py-2.5 px-4 font-mono tabular-nums text-slate-500 whitespace-nowrap">
                      {new Date(record.inspectedAt).toLocaleString()}
                    </td>
                    <td
                      className={`py-2.5 px-4 font-medium whitespace-nowrap ${
                        record.freshness === 'Fresh' ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {record.freshness}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                      {record.confidence.toFixed(1)}%
                    </td>
                    <td className="py-2.5 px-4 text-slate-700 whitespace-nowrap">
                      {record.qualityGrade}
                    </td>
                    <td className="py-2.5 px-4 text-slate-600 max-w-[160px] truncate">
                      {record.shelfLifeEstimate}
                    </td>
                    <td className="py-2.5 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => onOpenRecord(record)}
                          title="Open in Inspector"
                          className="p-1.5 text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 rounded cursor-pointer"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => downloadSinglePdfReport(record)}
                          title="Download PDF"
                          className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteRecord(record.id)}
                          title="Delete entry"
                          className="p-1.5 text-slate-400 hover:text-rose-700 hover:bg-rose-50 rounded cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {/* End-to-End Validation Test Runner */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              End-to-End Validation Suite
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Execute live verification checks covering upload guardrails, non-produce rejection,
              Grad-CAM rendering, and CSV report serialization.
            </p>
          </div>
          <button
            type="button"
            disabled={isRunningSuite}
            onClick={runValidationSuite}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-md disabled:opacity-60 cursor-pointer whitespace-nowrap self-start"
          >
            <Play className="w-3.5 h-3.5" />
            {isRunningSuite ? 'Running Checks…' : 'Run Validation Suite'}
          </button>
        </div>

        <div className="border border-slate-200 rounded-lg divide-y divide-slate-200 bg-white">
          {checks.map((check) => (
            <div
              key={check.id}
              className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="text-sm font-medium text-slate-900">{check.name}</div>
                <div className="text-xs text-slate-500 mt-0.5">{check.objective}</div>
              </div>
              <div className="flex items-center gap-3 sm:text-right shrink-0">
                <span className="text-xs text-slate-600 max-w-[360px] truncate sm:whitespace-normal">
                  {check.detail}
                </span>
                {check.status === 'pass' ? (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 w-16 justify-end">
                    <CheckCircle2 className="w-4 h-4" />
                    Pass
                  </span>
                ) : check.status === 'fail' ? (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-rose-700 w-16 justify-end">
                    <XCircle className="w-4 h-4" />
                    Fail
                  </span>
                ) : check.status === 'running' ? (
                  <span className="text-xs text-slate-500 font-medium w-16 text-right">
                    Testing…
                  </span>
                ) : (
                  <span className="text-xs text-slate-400 w-16 text-right">Pending</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
