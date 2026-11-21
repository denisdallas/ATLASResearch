import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  BookmarkPlus,
  Cpu,
  FileImage,
  Loader2,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import { useAtlas } from '../state/AtlasContext';
import { analyzeAerialImage } from '../services/aiClient';
import type { AerialAnalysisResult } from '../types/atlas';
import { SectionHeader } from '../components/shared/SectionHeader';
import { Panel } from '../components/shared/Panel';
import { EmptyState } from '../components/shared/EmptyState';

interface UploadedImageState {
  name: string;
  mimeType: string;
  sizeBytes: number;
  width: number;
  height: number;
  previewUrl: string;
  base64Data: string;
}

const ACCEPTED_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);

export function AiResearchLabView() {
  const { aiStatus, refreshAiStatus, saveAiAnalysisRecord } = useAtlas();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [uploadedImage, setUploadedImage] = useState<UploadedImageState | null>(null);
  const [focusPrompt, setFocusPrompt] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [analysisResult, setAnalysisResult] = useState<{
    model: string;
    analyzedAt: string;
    data: AerialAnalysisResult;
  } | null>(null);
  const [savedFlag, setSavedFlag] = useState(false);

  const handleFile = (file: File) => {
    setErrorMessage(null);
    setAnalysisResult(null);
    setSavedFlag(false);

    if (!ACCEPTED_TYPES.has(file.type)) {
      setErrorMessage('Unsupported file format. Please upload a PNG, JPEG, or WebP aerial image.');
      return;
    }
    if (file.size > 7 * 1024 * 1024) {
      setErrorMessage('Image file exceeds the 7 MB limit for prototype analysis.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const commaIndex = dataUrl.indexOf(',');
      if (commaIndex === -1) {
        setErrorMessage('Could not read uploaded image file.');
        return;
      }
      const base64Data = dataUrl.slice(commaIndex + 1);

      const img = new Image();
      img.onload = () => {
        setUploadedImage({
          name: file.name,
          mimeType: file.type,
          sizeBytes: file.size,
          width: img.naturalWidth,
          height: img.naturalHeight,
          previewUrl: dataUrl,
          base64Data,
        });
      };
      img.onerror = () => {
        setErrorMessage('Uploaded file could not be decoded as a valid image.');
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleClearImage = () => {
    setUploadedImage(null);
    setAnalysisResult(null);
    setErrorMessage(null);
    setSavedFlag(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleAnalyze = async () => {
    if (!uploadedImage) return;
    setAnalyzing(true);
    setErrorMessage(null);
    setSavedFlag(false);

    try {
      const res = await analyzeAerialImage({
        imageBase64: uploadedImage.base64Data,
        mimeType: uploadedImage.mimeType,
        focusPrompt: focusPrompt.trim() || undefined,
      });

      const rawPayload = res as unknown as {
        model?: string;
        analyzedAt?: string;
        result?: unknown;
        data?: unknown;
      };
      const candidate = rawPayload?.result ?? rawPayload?.data;

      if (
        !candidate ||
        typeof candidate !== 'object' ||
        Array.isArray(candidate) ||
        typeof (candidate as { sceneSummary?: unknown }).sceneSummary !== 'string'
      ) {
        throw new Error(
          'Received an invalid or incomplete aerial analysis payload from the server.'
        );
      }

      const parsed = candidate as Partial<AerialAnalysisResult> & { sceneSummary: string };
      const normalizedData: AerialAnalysisResult = {
        sceneSummary: parsed.sceneSummary,
        detectedObjects: Array.isArray(parsed.detectedObjects) ? parsed.detectedObjects : [],
        environmentalObservations: Array.isArray(parsed.environmentalObservations)
          ? parsed.environmentalObservations
          : [],
        limitationsAndUncertainty: Array.isArray(parsed.limitationsAndUncertainty)
          ? parsed.limitationsAndUncertainty
          : [],
      };

      setAnalysisResult({
        model: rawPayload.model || aiStatus.model,
        analyzedAt: rawPayload.analyzedAt || new Date().toISOString(),
        data: normalizedData,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Aerial imagery analysis failed.';
      setErrorMessage(msg);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSaveToLibrary = () => {
    if (!uploadedImage || !analysisResult) return;
    saveAiAnalysisRecord({
      title: `Aerial Analysis · ${uploadedImage.name}`,
      imageName: uploadedImage.name,
      imageDimensions: `${uploadedImage.width} × ${uploadedImage.height} px`,
      model: analysisResult.model,
      focusPrompt: focusPrompt.trim(),
      analysis: analysisResult.data,
    });
    setSavedFlag(true);
  };

  return (
    <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <SectionHeader
        meta="AERIAL IMAGERY ANALYSIS WORKSPACE"
        title="AI Research Lab"
        description="Upload aerial, satellite, or drone imagery for structured terrain and object interpretation via server-side Google Gemini integration."
        actions={
          <button
            type="button"
            onClick={() => void refreshAiStatus()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded bg-[#131B28] hover:bg-[#1B2638] border border-[#243247] text-xs font-medium text-slate-300 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Verify API Status
          </button>
        }
      />

      {/* Honest Backend Integration Status Bar */}
      <div
        className={`rounded-md border px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs ${
          aiStatus.connected
            ? 'bg-[#0F1B2B] border-sky-500/35 text-slate-200'
            : 'bg-[#191612] border-amber-500/35 text-amber-100'
        }`}
      >
        <div className="flex items-start sm:items-center gap-2.5">
          <Cpu
            className={`w-4 h-4 shrink-0 mt-0.5 sm:mt-0 ${
              aiStatus.connected ? 'text-sky-400' : 'text-amber-300'
            }`}
          />
          <div>
            <span className="font-semibold">
              {aiStatus.connected
                ? `Gemini API Connected (${aiStatus.model})`
                : 'Gemini API Not Connected'}
            </span>
            <span className="text-slate-400 mx-2" aria-hidden="true">
              ·
            </span>
            <span className="text-slate-300">{aiStatus.message}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Image Upload, Preview & Analysis Controls */}
        <div className="lg:col-span-5 space-y-4">
          <Panel
            title="Aerial Image Input"
            subtitle="PNG, JPEG, or WebP up to 7 MB"
            action={
              uploadedImage ? (
                <button
                  type="button"
                  onClick={handleClearImage}
                  className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-rose-300 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Clear
                </button>
              ) : undefined
            }
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFile(file);
              }}
            />

            {!uploadedImage ? (
              <div
                role="button"
                tabIndex={0}
                onClick={() => fileInputRef.current?.click()}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  const file = e.dataTransfer.files?.[0];
                  if (file) handleFile(file);
                }}
                className={`border border-dashed rounded-md px-6 py-12 text-center cursor-pointer transition-colors ${
                  isDragging
                    ? 'border-sky-400 bg-sky-500/10'
                    : 'border-[#2A3950] hover:border-sky-500/50 bg-[#0D131D]'
                }`}
              >
                <Upload className="w-6 h-6 text-sky-400 mx-auto mb-3" />
                <p className="text-sm font-medium text-slate-200">
                  Select or drop aerial imagery
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  Click to browse local drone captures, orthomosaics, or overhead frames
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="bg-[#080B10] border border-[#1E293B] rounded overflow-hidden">
                  <img
                    src={uploadedImage.previewUrl}
                    alt={`Preview of ${uploadedImage.name}`}
                    className="w-full max-h-72 object-contain mx-auto"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-400">
                  <span className="text-slate-200 truncate max-w-[200px]">
                    {uploadedImage.name}
                  </span>
                  <span>
                    {uploadedImage.width} × {uploadedImage.height} px ·{' '}
                    {(uploadedImage.sizeBytes / 1024).toFixed(0)} KB
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full py-2 rounded bg-[#162233] hover:bg-[#1D2D44] border border-[#263750] text-xs font-medium text-slate-200 transition-colors"
                >
                  Replace Image
                </button>
              </div>
            )}

            <div className="mt-4 pt-4 border-t border-[#1B2536] space-y-3">
              <div>
                <label
                  htmlFor="ai-focus-prompt"
                  className="block text-xs font-medium text-slate-300 mb-1.5"
                >
                  Research Focus Prompt (Optional)
                </label>
                <textarea
                  id="ai-focus-prompt"
                  rows={2}
                  value={focusPrompt}
                  onChange={(e) => setFocusPrompt(e.target.value)}
                  placeholder="e.g., Identify road networks, vegetation boundaries, or roof structures."
                  className="w-full rounded bg-[#0B0E14] border border-[#233146] focus:border-sky-500 focus:outline-none px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 resize-none"
                />
              </div>

              <button
                type="button"
                disabled={!uploadedImage || analyzing}
                onClick={() => void handleAnalyze()}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-sky-600 hover:bg-sky-500 disabled:bg-[#1A2434] disabled:text-slate-500 text-slate-950 font-semibold text-xs transition-colors"
              >
                {analyzing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Analyzing Imagery...
                  </>
                ) : (
                  <>
                    <Cpu className="w-4 h-4" />
                    Analyze Aerial Image
                  </>
                )}
              </button>
            </div>
          </Panel>
        </div>

        {/* Right Column: Structured Analysis Results Panel */}
        <div className="lg:col-span-7">
          <Panel
            title="Analysis Results"
            subtitle="Structured Gemini output — zero fabricated or synthetic predictions"
            action={
              analysisResult ? (
                <button
                  type="button"
                  onClick={handleSaveToLibrary}
                  disabled={savedFlag}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#162233] hover:bg-[#1D2D44] disabled:opacity-60 border border-[#263750] text-xs font-medium text-sky-300 transition-colors"
                >
                  <BookmarkPlus className="w-3.5 h-3.5" />
                  {savedFlag ? 'Saved to Library' : 'Save to Library'}
                </button>
              ) : undefined
            }
          >
            {errorMessage && (
              <div className="mb-4 rounded border border-rose-500/40 bg-rose-950/35 px-4 py-3 flex items-start gap-3 text-xs text-rose-200">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-rose-100">Analysis Request Not Completed</p>
                  <p className="mt-1 leading-relaxed">{errorMessage}</p>
                </div>
              </div>
            )}

            {!analysisResult ? (
              <EmptyState
                icon={<FileImage className="w-5 h-5" />}
                title={
                  uploadedImage
                    ? 'Ready for analysis'
                    : 'No aerial image analyzed in this session'
                }
                description={
                  uploadedImage
                    ? 'Click "Analyze Aerial Image" to send the uploaded frame to the server-side Gemini endpoint. Results will only appear when a live model response is returned.'
                    : 'Upload a PNG, JPEG, or WebP aerial image on the left to inspect scene summary, detected objects, environmental observations, and uncertainty notes.'
                }
              />
            ) : (
              <div className="space-y-5 text-sm">
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-slate-400 pb-3 border-b border-[#1B2536]">
                  <span>Model: {analysisResult.model}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    Completed: {new Date(analysisResult.analyzedAt).toLocaleTimeString()}
                  </span>
                </div>

                {/* 1. Scene Summary */}
                <section>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-sky-400 mb-1.5">
                    Scene Summary
                  </h3>
                  <p className="text-sm text-slate-200 leading-relaxed bg-[#0D131D] border border-[#1B2536] rounded p-3.5">
                    {analysisResult.data.sceneSummary}
                  </p>
                </section>

                {/* 2. Detected Objects */}
                <section>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-sky-400 mb-2">
                    Detected Objects ({analysisResult.data.detectedObjects.length})
                  </h3>
                  {analysisResult.data.detectedObjects.length === 0 ? (
                    <p className="text-xs text-slate-400">
                      No discrete objects reported in model output.
                    </p>
                  ) : (
                    <div className="divide-y divide-[#1B2536] border border-[#1B2536] rounded bg-[#0D131D]">
                      {analysisResult.data.detectedObjects.map((obj, idx) => (
                        <div key={idx} className="p-3 flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                          <div>
                            <p className="text-xs font-semibold text-slate-100">{obj.label}</p>
                            <p className="text-xs text-slate-400 mt-0.5">{obj.confidenceNote}</p>
                          </div>
                          <span className="text-[11px] font-mono text-sky-300 shrink-0">
                            {obj.locationHint}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* 3. Environmental Observations */}
                <section>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-sky-400 mb-2">
                    Environmental Observations
                  </h3>
                  <ul className="space-y-1.5 bg-[#0D131D] border border-[#1B2536] rounded p-3.5 text-xs text-slate-300 list-disc list-inside">
                    {analysisResult.data.environmentalObservations.map((obs, idx) => (
                      <li key={idx} className="leading-relaxed">
                        {obs}
                      </li>
                    ))}
                  </ul>
                </section>

                {/* 4. Limitations and Uncertainty */}
                <section>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-amber-300 mb-2">
                    Limitations and Uncertainty
                  </h3>
                  <ul className="space-y-1.5 bg-[#12141A] border border-amber-500/25 rounded p-3.5 text-xs text-amber-100/90 list-disc list-inside">
                    {analysisResult.data.limitationsAndUncertainty.map((lim, idx) => (
                      <li key={idx} className="leading-relaxed">
                        {lim}
                      </li>
                    ))}
                  </ul>
                </section>
              </div>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}
