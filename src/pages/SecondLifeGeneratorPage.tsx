import React, { useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  Check,
  Eye,
  Loader2,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import { useNuvora } from '../context/NuvoraContext';
import { ConceptIllustration } from '../components/ConceptIllustration';
import { MediaFrame } from '../components/MediaFrame';
import { postJson } from '../lib/api';
import type { TransformationIdea } from '../types/nuvora';

export const SecondLifeGeneratorPage: React.FC = () => {
  const {
    currentObject,
    generatedIdeas,
    setGeneratedIdeas,
    savedTransformations,
    saveTransformation,
    logActivity,
    notify,
  } = useNuvora();

  const [customObjectInput, setCustomObjectInput] = useState('');
  const [generating, setGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [activeIdea, setActiveIdea] = useState<TransformationIdea | null>(null);
  const [visualizingIdea, setVisualizingIdea] = useState<TransformationIdea | null>(null);
  const [splitPercent, setSplitPercent] = useState(50);

  const handleGenerate = async () => {
    const targetName = customObjectInput.trim() || currentObject?.objectName;
    if (!targetName || targetName.length < 2) {
      setErrorMsg('Enter an object name or analyze one in Object Intelligence first.');
      return;
    }
    setErrorMsg('');
    setGenerating(true);

    try {
      const res = await postJson<{ ideas?: Array<Partial<TransformationIdea>> }>(
        '/api/generate-transformations',
        {
          objectName: targetName,
          category: customObjectInput.trim() ? undefined : currentObject?.category,
          likelyMaterials: customObjectInput.trim() ? undefined : currentObject?.likelyMaterials,
          conditionNotes: customObjectInput.trim() ? undefined : currentObject?.conditionNotes,
          imageDataUrl:
            !customObjectInput.trim() && currentObject?.previewImageUrl?.startsWith('data:image/')
              ? currentObject.previewImageUrl
              : undefined,
        }
      );
      if (!res.ok || !res.data) {
        setErrorMsg(res.error || 'Unable to generate transformation ideas right now.');
        return;
      }

      const ideas = Array.isArray(res.data.ideas) ? res.data.ideas : [];
      const mapped: TransformationIdea[] = ideas.map((idea: Partial<TransformationIdea>, idx: number) => ({
        id: String(idea.id || `idea-${Date.now()}-${idx}`),
        title: String(idea.title || 'Second-life concept'),
        sourceObject: targetName,
        description: String(idea.description || ''),
        requiredMaterials: Array.isArray(idea.requiredMaterials) ? idea.requiredMaterials : [],
        requiredTools: Array.isArray(idea.requiredTools) ? idea.requiredTools : [],
        estimatedCost: String(idea.estimatedCost || '$5–$20'),
        difficulty: (idea.difficulty || 'Beginner') as TransformationIdea['difficulty'],
        completionTime: String(idea.completionTime || '2 hours'),
        steps: Array.isArray(idea.steps) ? idea.steps : [],
        safetyPrecautions: Array.isArray(idea.safetyPrecautions) ? idea.safetyPrecautions : [],
        environmentalBenefit: String(idea.environmentalBenefit || 'Extends material lifespan.'),
        estimatedWasteDivertedKg: Number(idea.estimatedWasteDivertedKg || 1.5),
        diagramType: idea.diagramType || 'planter',
        source: 'gemini',
      }));

      if (mapped.length > 0) {
        setGeneratedIdeas(mapped);
        notify(`Generated ${mapped.length} new transformation ideas.`, 'success');
      } else {
        setErrorMsg('No ideas were returned. Please try refining your object description.');
      }
    } catch {
      setErrorMsg('Network error reaching the generator endpoint.');
    } finally {
      setGenerating(false);
    }
  };

  const handleMarkBuilt = async (idea: TransformationIdea) => {
    await logActivity({
      actionType: 'transform',
      title: `Transformed: ${idea.title}`,
      material: currentObject?.category || 'Other',
      weightKg: idea.estimatedWasteDivertedKg || 2.0,
      xpEarned: 75,
      verification: 'Self-reported',
    });
  };

  const isSaved = (idea: TransformationIdea) =>
    savedTransformations.some((t) => t.title === idea.title && t.sourceObject === idea.sourceObject);

  return (
    <div className="max-w-6xl mx-auto px-6 lg:px-10 py-10 space-y-8">
      {/* Header */}
      <div className="border-b border-white/10 pb-6 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div>
          <p className="text-xs font-medium text-emerald-300 mb-2">NUVORA Second-Life Generator</p>
          <h1 className="font-display font-bold text-3xl sm:text-4xl text-white">
            What Could This Become?
          </h1>
          <p className="text-sm text-[#a2b2ab] mt-2 max-w-2xl">
            {currentObject
              ? `Currently focused on: ${currentObject.objectName}. Generate fresh AI concepts or enter any item below.`
              : 'Enter an unwanted item below to generate five or more practical transformation blueprints.'}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 w-full lg:w-auto">
          <input
            type="text"
            value={customObjectInput}
            onChange={(e) => setCustomObjectInput(e.target.value)}
            placeholder={currentObject ? `Or try another item…` : 'e.g., Old plastic bottle'}
            className="flex-1 lg:w-64 rounded-lg bg-[#0b1511] border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder:text-[#66756e] focus:border-emerald-400"
          />
          <button
            type="button"
            onClick={handleGenerate}
            disabled={generating}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-500 text-[#050b09] text-sm font-semibold hover:bg-emerald-400 disabled:opacity-60 transition-colors whitespace-nowrap"
          >
            {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            {generating ? 'Generating…' : 'Generate Ideas'}
          </button>
        </div>
      </div>

      {errorMsg && (
        <p className="text-sm text-red-300 bg-red-500/10 border border-red-400/25 rounded-xl p-4">
          {errorMsg}
        </p>
      )}

      {/* Grid of Transformation Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {generatedIdeas.map((idea) => {
          const saved = isSaved(idea);
          return (
            <article
              key={idea.id}
              className="nuvora-surface rounded-2xl overflow-hidden flex flex-col justify-between"
            >
              <div>
                {idea.conceptImageUrl ? (
                  <MediaFrame
                    src={idea.conceptImageUrl}
                    alt={idea.title}
                    aspectClass="aspect-[4/3]"
                  />
                ) : (
                  <ConceptIllustration
                    type={idea.diagramType}
                    title={idea.title}
                    className="aspect-[4/3] w-full"
                  />
                )}

                <div className="p-5 space-y-2.5">
                  <p className="text-xs text-[#8f9e97]">
                    {idea.difficulty} · {idea.completionTime} · {idea.estimatedCost}
                  </p>
                  <h2 className="font-display font-semibold text-lg text-white leading-snug">
                    {idea.title}
                  </h2>
                  <p className="text-sm text-[#a2b2ab] leading-relaxed line-clamp-3">
                    {idea.description}
                  </p>
                  <p className="text-xs text-emerald-300/85 pt-1">
                    {idea.source === 'sample' ? 'Sample blueprint' : 'Generated concept'} · Est.{' '}
                    <span className="font-mono tabular-nums">{idea.estimatedWasteDivertedKg}</span> kg diverted
                  </p>
                </div>
              </div>

              <div className="px-5 pb-5 pt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setActiveIdea(idea)}
                  className="flex-1 py-2 px-3 rounded-lg bg-emerald-500 text-[#050b09] text-xs font-semibold hover:bg-emerald-400 transition-colors whitespace-nowrap"
                >
                  Explore Steps
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSplitPercent(50);
                    setVisualizingIdea(idea);
                  }}
                  className="py-2 px-3 rounded-lg bg-white/6 hover:bg-white/12 border border-white/10 text-xs text-white transition-colors inline-flex items-center gap-1 whitespace-nowrap"
                  aria-label={`Visualize ${idea.title}`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  Visualize
                </button>
                <button
                  type="button"
                  onClick={() => saveTransformation(idea)}
                  className={`p-2 rounded-lg border transition-colors ${
                    saved
                      ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                      : 'bg-white/5 border-white/10 text-[#a2b2ab] hover:text-white'
                  }`}
                  aria-label={saved ? 'Transformation saved' : `Save ${idea.title}`}
                >
                  {saved ? <Check className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Step-by-step Detail Modal */}
      {activeIdea && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75"
          role="dialog"
          aria-modal="true"
          aria-labelledby="idea-modal-title"
        >
          <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto nuvora-surface rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <p className="text-xs text-emerald-300 mb-1">
                  {activeIdea.difficulty} · {activeIdea.completionTime} · {activeIdea.estimatedCost}
                </p>
                <h2 id="idea-modal-title" className="font-display font-bold text-2xl text-white">
                  {activeIdea.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveIdea(null)}
                className="p-2 rounded-lg text-[#a2b2ab] hover:text-white hover:bg-white/5"
                aria-label="Close instructions"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-[#c5d2cc] leading-relaxed">{activeIdea.description}</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <h3 className="text-xs font-medium text-[#8f9e97] mb-2">Required materials</h3>
                <ul className="space-y-1.5 text-sm text-white">
                  {activeIdea.requiredMaterials.map((m) => (
                    <li key={m}>· {m}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="text-xs font-medium text-[#8f9e97] mb-2 inline-flex items-center gap-1.5">
                  <Wrench className="w-3.5 h-3.5" />
                  Required tools
                </h3>
                <ul className="space-y-1.5 text-sm text-white">
                  {activeIdea.requiredTools.map((t) => (
                    <li key={t}>· {t}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-medium text-[#8f9e97] mb-3">Step-by-step instructions</h3>
              <ol className="space-y-2.5 text-sm text-[#dce6e1]">
                {activeIdea.steps.map((step, i) => (
                  <li key={i} className="flex items-start gap-3">
                    <span className="font-mono text-xs text-emerald-300 tabular-nums mt-0.5">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <span className="leading-relaxed">{step}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="rounded-xl bg-amber-500/10 border border-amber-400/25 p-4 space-y-1.5">
              <p className="text-xs font-semibold text-amber-200 inline-flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5" />
                Safety precautions
              </p>
              <ul className="text-xs text-amber-100/90 space-y-1">
                {activeIdea.safetyPrecautions.map((s) => (
                  <li key={s}>· {s}</li>
                ))}
              </ul>
            </div>

            <div className="text-xs text-[#9fb0a8]">
              Estimated benefit: {activeIdea.environmentalBenefit}
            </div>

            <div className="flex flex-wrap gap-3 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => handleMarkBuilt(activeIdea)}
                className="px-5 py-2.5 rounded-lg bg-emerald-500 text-[#050b09] text-sm font-semibold hover:bg-emerald-400 transition-colors"
              >
                Log Completed Creation (+75 XP)
              </button>
              <button
                type="button"
                onClick={() => saveTransformation(activeIdea)}
                className="px-4 py-2.5 rounded-lg bg-white/6 hover:bg-white/12 border border-white/12 text-sm text-white transition-colors"
              >
                Save Blueprint
              </button>
            </div>
          </div>
        </div>
      )}

      {/* "Visualize My New Creation" Before / After Concept Preview */}
      {visualizingIdea && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl nuvora-surface rounded-2xl p-6 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-emerald-300 mb-1">
                  Visualize My New Creation · Labelled concept illustration
                </p>
                <h2 className="font-display font-bold text-xl text-white">
                  {visualizingIdea.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setVisualizingIdea(null)}
                className="p-2 rounded-lg text-[#a2b2ab] hover:text-white"
                aria-label="Close concept preview"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Interactive before/after comparison slider */}
            <div className="relative aspect-[16/10] rounded-xl overflow-hidden border border-white/10 bg-[#08120e] select-none">
              {/* After layer */}
              <div className="absolute inset-0">
                {visualizingIdea.conceptImageUrl ? (
                  <img
                    src={visualizingIdea.conceptImageUrl}
                    alt={`After concept: ${visualizingIdea.title}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <ConceptIllustration
                    type={visualizingIdea.diagramType}
                    title={visualizingIdea.title}
                    className="w-full h-full"
                  />
                )}
                <span className="absolute bottom-3 right-3 text-[11px] font-medium px-2.5 py-1 rounded bg-[#070d0b]/85 text-emerald-300 border border-white/10">
                  After concept
                </span>
              </div>

              {/* Before layer clipped cleanly without distorting image aspect ratio */}
              <div
                className="absolute inset-0 overflow-hidden"
                style={{ clipPath: `inset(0 ${100 - splitPercent}% 0 0)` }}
              >
                {currentObject?.previewImageUrl ? (
                  <img
                    src={currentObject.previewImageUrl}
                    alt="Original object before transformation"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover grayscale contrast-90"
                  />
                ) : (
                  <div className="w-full h-full bg-[#121c18] flex items-center justify-center p-6 text-center text-sm text-[#a2b2ab]">
                    Original item: {visualizingIdea.sourceObject}
                  </div>
                )}
                <span className="absolute bottom-3 left-3 text-[11px] font-medium px-2.5 py-1 rounded bg-[#070d0b]/85 text-[#dce6e1] border border-white/10 whitespace-nowrap">
                  Before
                </span>
              </div>
              <div
                className="absolute top-0 bottom-0 w-0.5 bg-emerald-400 pointer-events-none"
                style={{ left: `${splitPercent}%` }}
                aria-hidden="true"
              />
            </div>

            <div className="flex items-center gap-4">
              <span className="text-xs text-[#8f9e97] whitespace-nowrap">Compare</span>
              <input
                type="range"
                min={5}
                max={95}
                value={splitPercent}
                onChange={(e) => setSplitPercent(Number(e.target.value))}
                className="flex-1 accent-emerald-500"
                aria-label="Before and after comparison slider"
              />
              <span className="font-mono text-xs text-[#c5d2cc] tabular-nums w-10 text-right">
                {splitPercent}%
              </span>
            </div>

            <p className="text-xs text-[#8f9e97]">
              Note: This view renders a clearly labelled concept illustration alongside your source
              item. Final results vary based on material condition and craftsmanship.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
