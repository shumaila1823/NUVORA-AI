import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bookmark,
  Camera,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Trash2,
  Upload,
  Wrench,
} from 'lucide-react';
import { OBJECT_CATEGORIES, type ObjectAnalysis, type ObjectCategory } from '../types/nuvora';
import { SAMPLE_ANALYSES } from '../data/demoData';
import { useNuvora } from '../context/NuvoraContext';
import { postJson } from '../lib/api';

export const ObjectIntelligencePage: React.FC = () => {
  const {
    currentObject,
    setCurrentObject,
    saveObjectAnalysis,
    logActivity,
    navigateTo,
    notify,
  } = useNuvora();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  const [previewUrl, setPreviewUrl] = useState<string>(currentObject?.previewImageUrl || '');
  const [description, setDescription] = useState<string>('');
  const [categoryHint, setCategoryHint] = useState<ObjectCategory | ''>('');
  const [isDragging, setIsDragging] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string>('');

  const handleFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please select a valid image file (JPEG, PNG, WebP, or GIF).');
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      setErrorMsg('Image exceeds the 6 MB upload limit. Please pick a smaller image.');
      return;
    }
    setErrorMsg('');
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPreviewUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  const handleAnalyze = async () => {
    if (!previewUrl && description.trim().length < 3) {
      setErrorMsg('Upload an image or type a short description of the object first.');
      return;
    }
    setErrorMsg('');
    setScanning(true);

    try {
      // Only send data URLs to Gemini vision; if user picked a static sample URL, send description
      const isDataUrl = previewUrl.startsWith('data:image/');
      const res = await postJson<{ analysis?: Partial<ObjectAnalysis> }>('/api/analyze-object', {
        imageDataUrl: isDataUrl ? previewUrl : undefined,
        description: description.trim() || (!isDataUrl ? currentObject?.objectName : undefined),
        categoryHint: categoryHint || undefined,
      });

      if (!res.ok || !res.data) {
        setErrorMsg(res.error || 'Could not analyze the object right now.');
        return;
      }

      const raw = res.data.analysis || {};
      const result: ObjectAnalysis = {
        id: `scan-${Date.now()}`,
        objectName: String(raw.objectName || 'Analyzed object'),
        category: (raw.category || categoryHint || 'Other') as ObjectCategory,
        summary: String(raw.summary || ''),
        likelyMaterials: Array.isArray(raw.likelyMaterials) ? raw.likelyMaterials : [],
        visibleCondition: raw.visibleCondition || 'Unclear from photo',
        conditionNotes: String(raw.conditionNotes || ''),
        visibleDamage: Array.isArray(raw.visibleDamage) ? raw.visibleDamage : [],
        reusePotential: raw.reusePotential || 'Moderate',
        reusePotentialReason: String(raw.reusePotentialReason || ''),
        repairability: raw.repairability || 'Moderate skill',
        repairabilityNotes: String(raw.repairabilityNotes || ''),
        recommendedActions: Array.isArray(raw.recommendedActions) ? raw.recommendedActions : [],
        safetyConcerns: Array.isArray(raw.safetyConcerns) ? raw.safetyConcerns : [],
        recyclingGuidance: String(raw.recyclingGuidance || ''),
        estimatedWeightKg: Number(raw.estimatedWeightKg || 1),
        observationLimitNote: String(
          raw.observationLimitNote ||
            'Visual analysis only reflects visible surfaces and cannot confirm hidden internal faults.'
        ),
        previewImageUrl: previewUrl || undefined,
        source: 'gemini',
        analyzedAt: new Date().toISOString(),
      };

      setCurrentObject(result);
      await logActivity({
        actionType: 'analyze',
        title: `Analyzed: ${result.objectName}`,
        material: result.category,
        weightKg: 0,
        xpEarned: 25,
        verification: 'App-recorded',
      });
      notify('Object analysis complete.', 'success');
    } catch {
      setErrorMsg('Network error reaching the analysis server. Please try again.');
    } finally {
      setScanning(false);
    }
  };

  const loadSample = (sample: ObjectAnalysis) => {
    setErrorMsg('');
    setPreviewUrl(sample.previewImageUrl || '');
    setDescription(sample.summary);
    setCategoryHint(sample.category);
    setCurrentObject(sample);
    notify(`Loaded sample: ${sample.objectName}`, 'info');
  };

  return (
    <div className="max-w-6xl mx-auto px-6 lg:px-10 py-10 space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <p className="text-xs font-medium text-emerald-300 mb-2">Object Intelligence Studio</p>
          <h1 className="font-display font-bold text-3xl text-white">
            Identify materials and next-life paths
          </h1>
          <p className="text-sm text-[#a2b2ab] mt-2 max-w-2xl">
            Upload a photograph or describe an unwanted object. Analysis strictly describes visible
            features and never invents confidence percentages or hidden damage claims.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Input & Scanner Dropzone */}
        <div className="lg:col-span-5 space-y-5">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`relative rounded-2xl border overflow-hidden transition-colors ${
              isDragging
                ? 'border-emerald-400 bg-emerald-500/10'
                : 'border-dashed border-white/20 bg-[#0c1713]'
            }`}
          >
            {previewUrl ? (
              <div className="relative aspect-[4/3] w-full">
                <img
                  src={previewUrl}
                  alt="Object preview for analysis"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                {scanning && (
                  <div className="absolute inset-0 bg-[#050b09]/45 overflow-hidden">
                    <div className="scan-beam absolute left-0 right-0 h-1 bg-gradient-to-r from-transparent via-emerald-300 to-transparent shadow-[0_0_24px_6px_rgba(52,211,153,0.65)]" />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="px-4 py-2 rounded-lg bg-[#070d0b]/90 border border-emerald-400/40 text-xs font-medium text-emerald-200 inline-flex items-center gap-2">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Inspecting visible features…
                      </span>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="aspect-[4/3] flex flex-col items-center justify-center p-8 text-center">
                <Upload className="w-8 h-8 text-emerald-400/80 mb-3" />
                <p className="text-sm font-medium text-white mb-1">Drag and drop an object photo</p>
                <p className="text-xs text-[#8f9e97]">JPEG, PNG, WebP, or GIF · Max 6 MB</p>
              </div>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFile(f);
            }}
          />
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFile(f);
            }}
          />

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex-1 inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg bg-white/6 hover:bg-white/12 border border-white/10 text-xs font-medium text-white transition-colors whitespace-nowrap"
            >
              {previewUrl ? <RefreshCw className="w-3.5 h-3.5" /> : <Upload className="w-3.5 h-3.5" />}
              {previewUrl ? 'Replace photo' : 'Upload photo'}
            </button>
            <button
              type="button"
              onClick={() => cameraInputRef.current?.click()}
              className="flex-1 inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg bg-white/6 hover:bg-white/12 border border-white/10 text-xs font-medium text-white transition-colors whitespace-nowrap"
            >
              <Camera className="w-3.5 h-3.5" />
              Use camera
            </button>
            {previewUrl && (
              <button
                type="button"
                onClick={() => setPreviewUrl('')}
                className="px-3 py-2.5 rounded-lg bg-white/5 hover:bg-red-500/15 border border-white/10 text-[#a2b2ab] hover:text-red-300 transition-colors"
                aria-label="Remove image"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="space-y-4 nuvora-surface rounded-2xl p-5">
            <div>
              <label htmlFor="obj-category" className="block text-xs font-medium text-[#c5d2cc] mb-1.5">
                Category (optional)
              </label>
              <select
                id="obj-category"
                value={categoryHint}
                onChange={(e) => setCategoryHint(e.target.value as ObjectCategory | '')}
                className="w-full rounded-lg bg-[#08100d] border border-white/15 px-3.5 py-2.5 text-sm text-white focus:border-emerald-400"
              >
                <option value="">Auto-detect from photo or notes</option>
                {OBJECT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="obj-desc" className="block text-xs font-medium text-[#c5d2cc] mb-1.5">
                Optional description
              </label>
              <textarea
                id="obj-desc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g., Old wooden kitchen chair with a wobbly left leg and worn varnish"
                className="w-full rounded-lg bg-[#08100d] border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder:text-[#66756e] focus:border-emerald-400 resize-none"
              />
            </div>

            {errorMsg && (
              <p className="text-xs text-red-300 bg-red-500/10 border border-red-400/25 rounded-lg p-3">
                {errorMsg}
              </p>
            )}

            <button
              type="button"
              onClick={handleAnalyze}
              disabled={scanning}
              className="w-full py-3 rounded-lg bg-emerald-500 text-[#050b09] text-sm font-semibold hover:bg-emerald-400 disabled:opacity-60 transition-colors inline-flex items-center justify-center gap-2"
            >
              {scanning && <Loader2 className="w-4 h-4 animate-spin" />}
              {scanning ? 'Analyzing object…' : 'Analyze Object'}
            </button>
          </div>

          {/* 1-click sample objects */}
          <div className="space-y-2">
            <p className="text-xs text-[#8f9e97]">Quick sample objects (demonstration data)</p>
            <div className="flex flex-wrap gap-2">
              {SAMPLE_ANALYSES.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => loadSample(sample)}
                  className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-[#d6e1dc] transition-colors whitespace-nowrap"
                >
                  {sample.category}: {sample.objectName.split(' ').slice(0, 3).join(' ')}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Structured Analysis Output */}
        <div className="lg:col-span-7 space-y-6">
          {currentObject ? (
            <>
              <div className="nuvora-surface rounded-2xl p-6 sm:p-7 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-white/10 pb-5">
                  <div>
                    <p className="text-xs text-[#8f9e97] mb-1.5">
                      {currentObject.category} · {currentObject.source === 'sample' ? 'Sample demonstration' : 'AI vision analysis'}
                    </p>
                    <h2 className="font-display font-bold text-2xl text-white">
                      {currentObject.objectName}
                    </h2>
                    <p className="text-sm text-[#b8c5bf] mt-2 leading-relaxed">
                      {currentObject.summary}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => saveObjectAnalysis(currentObject)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/6 hover:bg-white/12 border border-white/12 text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0"
                  >
                    <Bookmark className="w-3.5 h-3.5" />
                    Save object
                  </button>
                </div>

                {/* Key assessment grid */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                  <div>
                    <p className="text-xs text-[#8f9e97] mb-1">Visible condition</p>
                    <p className="text-sm font-semibold text-white">{currentObject.visibleCondition}</p>
                    <p className="text-xs text-[#9fb0a8] mt-1 leading-relaxed">{currentObject.conditionNotes}</p>
                  </div>
                  <div>
                    <p className="text-xs text-[#8f9e97] mb-1">Reuse potential</p>
                    <p className="text-sm font-semibold text-emerald-300">{currentObject.reusePotential}</p>
                    <p className="text-xs text-[#9fb0a8] mt-1 leading-relaxed">{currentObject.reusePotentialReason}</p>
                  </div>
                  <div>
                    <p className="text-xs text-[#8f9e97] mb-1">Repairability</p>
                    <p className="text-sm font-semibold text-white">{currentObject.repairability}</p>
                    <p className="text-xs text-[#9fb0a8] mt-1 leading-relaxed">{currentObject.repairabilityNotes}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-5 border-t border-white/10">
                  <div>
                    <h3 className="text-xs font-medium text-[#c5d2cc] mb-2">Likely materials</h3>
                    <ul className="space-y-1.5 text-sm text-[#d6e1dc]">
                      {currentObject.likelyMaterials.map((mat) => (
                        <li key={mat} className="flex items-start gap-2">
                          <span className="text-emerald-400">·</span>
                          <span>{mat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h3 className="text-xs font-medium text-[#c5d2cc] mb-2">Visible wear / damage</h3>
                    <ul className="space-y-1.5 text-sm text-[#d6e1dc]">
                      {currentObject.visibleDamage.length > 0 ? (
                        currentObject.visibleDamage.map((d) => (
                          <li key={d} className="flex items-start gap-2">
                            <span className="text-[#b6e35c]">·</span>
                            <span>{d}</span>
                          </li>
                        ))
                      ) : (
                        <li className="text-[#8f9e97]">No significant visible damage noted.</li>
                      )}
                    </ul>
                  </div>
                </div>

                {/* Recommended next steps */}
                <div className="pt-5 border-t border-white/10">
                  <h3 className="text-xs font-medium text-[#c5d2cc] mb-3">Recommended next steps</h3>
                  <div className="space-y-2.5">
                    {currentObject.recommendedActions.map((act, idx) => (
                      <div
                        key={`${act.action}-${idx}`}
                        className="flex items-start gap-3 py-2.5 px-3.5 rounded-xl bg-white/[0.03] border border-white/8"
                      >
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        <div className="text-sm">
                          <span className="font-semibold text-white">{act.action}</span>
                          <span className="text-xs text-[#8f9e97] ml-2">· {act.priority}</span>
                          <p className="text-xs text-[#a2b2ab] mt-0.5">{act.reason}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Safety & Recycling */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-5 border-t border-white/10">
                  <div>
                    <h3 className="text-xs font-medium text-amber-300 inline-flex items-center gap-1.5 mb-2">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      Safety considerations
                    </h3>
                    <ul className="space-y-1.5 text-xs text-[#c8d5cf] leading-relaxed">
                      {currentObject.safetyConcerns.map((sc) => (
                        <li key={sc}>· {sc}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h3 className="text-xs font-medium text-[#c5d2cc] mb-2">Recycling guidance</h3>
                    <p className="text-xs text-[#a2b2ab] leading-relaxed">
                      {currentObject.recyclingGuidance}
                    </p>
                  </div>
                </div>

                <p className="text-[11px] text-[#768780] pt-4 border-t border-white/10">
                  Observation limit: {currentObject.observationLimitNote}
                </p>

                {/* Workflow progression actions */}
                <div className="flex flex-wrap gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => navigateTo('generator')}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-500 text-[#050b09] text-sm font-semibold hover:bg-emerald-400 transition-colors whitespace-nowrap"
                  >
                    What Could This Become?
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateTo('repair')}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white/6 hover:bg-white/12 border border-white/12 text-sm text-white transition-colors whitespace-nowrap"
                  >
                    <Wrench className="w-4 h-4 text-[#b6e35c]" />
                    Plan Repair
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateTo('assistant')}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white/6 hover:bg-white/12 border border-white/12 text-sm text-white transition-colors whitespace-nowrap"
                  >
                    Ask AI Assistant
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="nuvora-surface rounded-2xl p-12 text-center">
              <p className="text-base font-medium text-white mb-2">No object analyzed yet</p>
              <p className="text-sm text-[#8f9e97]">
                Upload a photo or select a sample entry on the left to inspect its materials and next-life opportunities.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
