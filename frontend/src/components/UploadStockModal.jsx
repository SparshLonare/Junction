import { useRef, useState } from 'react';
import {
  X,
  Upload,
  FileSpreadsheet,
  Download,
  AlertTriangle,
  AlertCircle,
  Loader2,
  CheckCircle2,
  Lock,
} from 'lucide-react';
import { UPLOAD_ALLOWED_EXTENSIONS, UPLOAD_MAX_BYTES } from '../utils/format';

const SAMPLE_CSV = [
  'Name,Part No,Category,Qty,Condition,Price',
  'Bearing 6204 2RS,6204-2RS,Bearings,12,new,180',
  'V-Belt B-52,VB-B52,Belts,8,new,240',
  'Proximity Sensor M18 PNP,PRX-M18,Sensors,4,new,650',
  'Solenoid Valve 5/2 24V,SV-52-24V,Pneumatics,2,refurbished,1450',
  'Oil Seal 40x55x7,OS-40557,Seals,15,new,',
].join('\n');

function getExtension(filename) {
  const idx = filename.lastIndexOf('.');
  return idx >= 0 ? filename.slice(idx).toLowerCase() : '';
}

function validateFile(file) {
  if (!file) return 'Please choose a file to upload.';
  const ext = getExtension(file.name);
  if (!UPLOAD_ALLOWED_EXTENSIONS.includes(ext)) {
    return `Unsupported file type "${ext || 'unknown'}". Please upload a .xlsx, .xls, or .csv file.`;
  }
  if (file.size > UPLOAD_MAX_BYTES) {
    const mb = (file.size / (1024 * 1024)).toFixed(1);
    return `File is too large (${mb} MB). Maximum allowed size is 5 MB.`;
  }
  return '';
}

export function UploadStockModal({ open, onClose, onUpload }) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState(null);
  const [isPrivate, setIsPrivate] = useState(false);
  const inputRef = useRef(null);

  if (!open) return null;

  const resetAndClose = () => {
    if (uploading) return;
    setSelectedFile(null);
    setError('');
    setResult(null);
    setIsPrivate(false);
    onClose();
  };

  const handleFilePick = (file) => {
    setResult(null);
    const err = validateFile(file);
    if (err) {
      setSelectedFile(null);
      setError(err);
      return;
    }
    setError('');
    setSelectedFile(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) handleFilePick(file);
  };

  const handleDownloadSample = () => {
    const blob = new Blob([SAMPLE_CSV], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'partfinder-sample-stock.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const err = validateFile(selectedFile);
    if (err) {
      setError(err);
      return;
    }

    setUploading(true);
    setError('');
    try {
      const res = await onUpload(selectedFile, isPrivate ? 'blind' : 'public');
      setResult(res);
      setSelectedFile(null);
      if (inputRef.current) inputRef.current.value = '';
    } catch (uploadErr) {
      setError(uploadErr.message || 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !uploading) resetAndClose();
      }}
    >
      <div className="animate-modal-in max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-50 text-orange-600 ring-1 ring-orange-200">
              <FileSpreadsheet className="h-5 w-5" />
            </span>
            <div>
              <h2 id="upload-modal-title" className="text-base font-bold text-slate-900">
                Bulk Upload Inventory
              </h2>
              <p className="text-xs text-slate-500">Import parts from Excel (.xlsx, .xls) or CSV (max 5 MB).</p>
            </div>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            disabled={uploading}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {/* Upload Tips */}
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs text-amber-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div>
              <p className="font-semibold">Include a positive numeric Qty column</p>
              <p className="mt-0.5 leading-relaxed text-amber-800">
                Blank <strong>Qty</strong> cells default to <code className="rounded bg-amber-100 px-1 font-mono">1</code>; rows set to <code className="rounded bg-amber-100 px-1 font-mono">0</code> are hidden from buyer search results. Only the <strong>first worksheet</strong> of an Excel file is parsed (max 5,000 rows).
              </p>
            </div>
          </div>

          {/* Supported columns helper + sample CSV */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3">
            <div className="text-xs text-slate-600">
              <p className="font-semibold text-slate-800">Columns: Name, Part No, Category, Qty, Condition, Price</p>
              <p className="mt-0.5">
                Flexible aliases supported (e.g., <code className="font-mono">Item</code>, <code className="font-mono">SKU</code>, <code className="font-mono">Stock</code>, <code className="font-mono">Rate</code>). Blank price = &ldquo;Price on request&rdquo;.
              </p>
            </div>
            <button
              type="button"
              onClick={handleDownloadSample}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-xs transition hover:bg-slate-100"
            >
              <Download className="h-3.5 w-3.5 text-orange-600" />
              Download sample CSV
            </button>
          </div>

          {/* Whole-file Private (competitor-safe) toggle */}
          <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 transition hover:border-slate-300">
            <div className="min-w-0">
              <span className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                <Lock className="h-3.5 w-3.5 text-orange-600" />
                Private (competitor-safe) for all rows in this file
              </span>
              <p className="mt-0.5 text-[11px] text-slate-600">
                Marks every imported part as blind — hidden from public search and only invited via Blind Match.
              </p>
            </div>
            <input
              type="checkbox"
              checked={isPrivate}
              onChange={(e) => setIsPrivate(e.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-orange-600 focus:ring-orange-500"
            />
          </label>

          {/* Dropzone */}
          <div
            onDragEnter={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={(e) => {
              e.preventDefault();
              setDragActive(false);
            }}
            onDrop={handleDrop}
            onClick={() => inputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                inputRef.current?.click();
              }
            }}
            className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-8 text-center transition ${
              dragActive
                ? 'border-orange-500 bg-orange-50'
                : selectedFile
                  ? 'border-emerald-300 bg-emerald-50/50'
                  : 'border-slate-300 bg-slate-50/60 hover:border-slate-400 hover:bg-slate-50'
            }`}
          >
            <input
              ref={inputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFilePick(file);
              }}
            />
            {selectedFile ? (
              <>
                <FileSpreadsheet className="h-9 w-9 text-emerald-600" />
                <p className="mt-2 text-sm font-bold text-slate-900">{selectedFile.name}</p>
                <p className="mt-0.5 font-mono text-xs text-slate-500">
                  {(selectedFile.size / 1024).toFixed(1)} KB · Click to change file
                </p>
              </>
            ) : (
              <>
                <Upload className="h-9 w-9 text-slate-400" />
                <p className="mt-2 text-sm font-semibold text-slate-800">
                  Drop your spreadsheet here, or <span className="text-orange-600 underline">browse</span>
                </p>
                <p className="mt-1 text-xs text-slate-500">Supports .xlsx, .xls, .csv up to 5 MB</p>
              </>
            )}
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {result && (
            <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm text-emerald-900">
              <CheckCircle2 className="mt-0.5 h-4.5 w-4.5 shrink-0 text-emerald-600" />
              <div>
                <p className="font-bold">Import completed</p>
                <p className="mt-0.5 text-xs text-emerald-800">
                  Inserted <strong>{result.inserted}</strong> part{result.inserted === 1 ? '' : 's'}
                  {result.skipped > 0
                    ? `, skipped ${result.skipped} row${result.skipped === 1 ? '' : 's'} (missing part name).`
                    : ', 0 rows skipped.'}
                </p>
              </div>
            </div>
          )}

          <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={resetAndClose}
              disabled={uploading}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              {result ? 'Done' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={uploading || !selectedFile}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-orange-600 px-5 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-orange-700 disabled:opacity-50"
            >
              {uploading && <Loader2 className="h-4 w-4 animate-spin" />}
              Upload Stock
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
