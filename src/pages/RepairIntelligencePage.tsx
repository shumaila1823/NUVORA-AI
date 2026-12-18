import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  ShieldAlert,
  Upload,
  Wrench,
} from 'lucide-react';
import { OBJECT_CATEGORIES, type RepairPlan } from '../types/nuvora';
import { useNuvora } from '../context/NuvoraContext';
import { postJson } from '../lib/api';

const SAMPLE_REPAIR_PLAN: RepairPlan = {
  itemSummary: 'Wobbly solid oak chair leg joint with aged dried glue (demonstration example).',
  visibleDamageAnalysis:
    'Gap observed between stretcher bar and rear stile where historical wood glue likely sheared. Wood fibers appear intact.',
  approaches: [
    {
      title: 'Clean & re-glue loose mortise joint',
      suitability: 'Best when wood tenons are unbroken and only adhesive failed.',
      difficulty: 'Beginner',
      estimatedCost: '$6–$14',
      estimatedTime: '45 min work + 12 hr clamp cure',
      tools: ['Bar clamp or ratchet strap', 'Rubber mallet', 'Scraper or chisel', 'Damp rag'],
      materials: ['PVA wood glue (interior/exterior rated)', '120-grit sandpaper', 'Wooden shims (optional)'],
      steps: [
        'Gently separate the loose joint with light mallet taps so surrounding tenons do not crack.',
        'Scrape dried brittle glue flakes from both mating surfaces until bare wood shows.',
        'Dry-fit the joint to verify tight alignment; add a thin veneer shim if overly loose.',
        'Apply an even coat of wood glue to both tenon and mortise walls.',
        'Clamp firmly across the rails for at least 12 hours, wiping squeeze-out with a damp rag immediately.',
      ],
    },
    {
      title: 'Concealed hardwood dowel reinforcement',
      suitability: 'Ideal for high-stress dining chairs carrying daily weight.',
      difficulty: 'Intermediate',
      estimatedCost: '$12–$24',
      estimatedTime: '2 hours',
      tools: ['Power drill', '8 mm brad-point bit', 'Bar clamps', 'Flush-trim saw'],
      materials: ['Fluted hardwood dowels', 'Wood glue', 'Wood oil'],
      steps: [
        'Re-glue the joint and align squarely under clamp pressure.',
        'Drill an angled blind pin hole from the inner non-visible corner.',
        'Insert a glued fluted dowel, tap home, trim flush after drying, and sand smooth.',
      ],
    },
  ],
  repairVsReplace: {
    estimatedRepairCost: '$6–$24',
    estimatedReplacementCost: '$120–$280 (comparable solid oak chair)',
    verdict: 'Strongly worth repairing',
    reasoning:
      'Solid hardwood frames typically outlast low-cost particleboard replacements by decades once joinery is re-glued cleanly.',
  },
  hazardWarnings: [
    'Use a dust mask when sanding unknown historical varnishes or paints.',
    'Do not attempt electrical, lithium-battery, or pressurized repairs without proper qualification.',
    'Verify joint stability manually before placing full seated weight on restored furniture.',
  ],
  safetyDisclaimer:
    'Photo- or text-based guidance cannot guarantee structural, electrical, or chemical safety. Inspect hardware physically and consult a qualified technician when in doubt.',
  source: 'sample',
};

export const RepairIntelligencePage: React.FC = () => {
  const { currentObject, logActivity, notify } = useNuvora();
  const fileRef = useRef<HTMLInputElement | null>(null);

  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [itemName, setItemName] = useState<string>(currentObject?.objectName || '');
  const [category, setCategory] = useState<string>(currentObject?.category || 'Furniture');
  const [damageDesc, setDamageDesc] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [plan, setPlan] = useState<RepairPlan>(SAMPLE_REPAIR_PLAN);

  const handleFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please upload a valid image file.');
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      setErrorMsg('Image must be under 6 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPreviewUrl(reader.result);
        setErrorMsg('');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDiagnose = async () => {
    if (damageDesc.trim().length < 3) {
      setErrorMsg('Please briefly describe the visible damage (e.g., loose leg, cracked handle, frayed cord).');
      return;
    }
    setErrorMsg('');
    setLoading(true);
    try {
      const res = await postJson<{ plan?: Partial<RepairPlan> }>('/api/repair-intelligence', {
        imageDataUrl: previewUrl.startsWith('data:image/') ? previewUrl : undefined,
        itemName: itemName.trim() || undefined,
        category,
        damageDescription: damageDesc.trim(),
      });
      if (!res.ok || !res.data?.plan) {
        setErrorMsg(res.error || 'Unable to generate repair plan.');
        return;
      }
      const p = res.data.plan;
      const safePlan: RepairPlan = {
        itemSummary: String(p.itemSummary || itemName.trim() || 'Damaged item'),
        visibleDamageAnalysis: String(p.visibleDamageAnalysis || damageDesc.trim()),
        approaches: Array.isArray(p.approaches)
          ? p.approaches.map((a) => ({
              title: String(a.title || 'Repair option'),
              suitability: String(a.suitability || ''),
              difficulty: a.difficulty || 'Intermediate',
              estimatedCost: String(a.estimatedCost || 'Varies'),
              estimatedTime: String(a.estimatedTime || '1–2 hours'),
              tools: Array.isArray(a.tools) ? a.tools : [],
              materials: Array.isArray(a.materials) ? a.materials : [],
              steps: Array.isArray(a.steps) ? a.steps : [],
            }))
          : [],
        repairVsReplace: {
          estimatedRepairCost: String(p.repairVsReplace?.estimatedRepairCost || 'Estimate unavailable'),
          estimatedReplacementCost: String(p.repairVsReplace?.estimatedReplacementCost || 'Varies by brand'),
          verdict: p.repairVsReplace?.verdict || 'Case-by-case',
          reasoning: String(p.repairVsReplace?.reasoning || 'Compare parts cost and item durability before repairing.'),
        },
        hazardWarnings: Array.isArray(p.hazardWarnings) ? p.hazardWarnings : [],
        safetyDisclaimer: String(
          p.safetyDisclaimer ||
            'Photo- or text-based guidance cannot guarantee structural, electrical, or chemical safety.'
        ),
        source: 'gemini',
      };
      setPlan(safePlan);
      notify('Repair plan ready.', 'success');
    } catch {
      setErrorMsg('Network error reaching the repair assistant.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogRepair = async () => {
    await logActivity({
      actionType: 'repair',
      title: `Repaired: ${itemName.trim() || 'Item'}`,
      material: category,
      weightKg: currentObject?.estimatedWeightKg || 2.5,
      xpEarned: 60,
      verification: 'Self-reported',
    });
  };

  return (
    <div className="max-w-6xl mx-auto px-6 lg:px-10 py-10 space-y-8">
      <div className="border-b border-white/10 pb-6">
        <p className="text-xs font-medium text-[#b6e35c] mb-2">NUVORA Repair Intelligence</p>
        <h1 className="font-display font-bold text-3xl text-white">
          Assess visible damage and fix with confidence
        </h1>
        <p className="text-sm text-[#a2b2ab] mt-2 max-w-2xl">
          Upload a damaged object photo and describe what happened. We compare repair vs. replacement
          trade-offs and flag electrical, chemical, battery, and structural safety precautions.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Form */}
        <div className="lg:col-span-5 nuvora-surface rounded-2xl p-6 space-y-5">
          <div>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFile(f);
              }}
            />
            {previewUrl ? (
              <div className="relative aspect-[4/3] rounded-xl overflow-hidden border border-white/10">
                <img
                  src={previewUrl}
                  alt="Damaged item uploaded for repair assessment"
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setPreviewUrl('')}
                  className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-md bg-[#070d0b]/85 border border-white/15 text-xs text-white"
                >
                  Remove
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="w-full aspect-[16/9] rounded-xl border border-dashed border-white/20 bg-[#08100d] hover:border-emerald-400/50 transition-colors flex flex-col items-center justify-center gap-2 text-[#9fb0a8]"
              >
                <Upload className="w-6 h-6 text-emerald-400" />
                <span className="text-xs font-medium text-white">Optional: Upload photo of damage</span>
                <span className="text-[11px]">JPEG, PNG, WebP · Max 6 MB</span>
              </button>
            )}
          </div>

          <div>
            <label htmlFor="repair-item" className="block text-xs font-medium text-[#c5d2cc] mb-1.5">
              Item name
            </label>
            <input
              id="repair-item"
              type="text"
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              placeholder="e.g., Wooden chair, ceramic mug, desk lamp"
              className="w-full rounded-lg bg-[#08100d] border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder:text-[#66756e] focus:border-emerald-400"
            />
          </div>

          <div>
            <label htmlFor="repair-cat" className="block text-xs font-medium text-[#c5d2cc] mb-1.5">
              Category
            </label>
            <select
              id="repair-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-lg bg-[#08100d] border border-white/15 px-3.5 py-2.5 text-sm text-white focus:border-emerald-400"
            >
              {OBJECT_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="repair-desc" className="block text-xs font-medium text-[#c5d2cc] mb-1.5">
              Describe the visible damage
            </label>
            <textarea
              id="repair-desc"
              rows={4}
              value={damageDesc}
              onChange={(e) => setDamageDesc(e.target.value)}
              placeholder="e.g., Right front leg wobbles where it joins the apron rail; glue looks dry and cracked."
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
            onClick={handleDiagnose}
            disabled={loading}
            className="w-full py-3 rounded-lg bg-emerald-500 text-[#050b09] text-sm font-semibold hover:bg-emerald-400 disabled:opacity-60 transition-colors inline-flex items-center justify-center gap-2"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wrench className="w-4 h-4" />}
            {loading ? 'Analyzing repair options…' : 'Generate Repair Plan'}
          </button>
        </div>

        {/* Output Plan */}
        <div className="lg:col-span-7 space-y-6">
          <div className="nuvora-surface rounded-2xl p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <p className="text-xs text-[#8f9e97] mb-1">
                  {plan.source === 'sample' ? 'Sample repair guide (demonstration)' : 'AI repair plan'}
                </p>
                <h2 className="font-display font-semibold text-xl text-white">
                  {plan.itemSummary}
                </h2>
              </div>
              <button
                type="button"
                onClick={handleLogRepair}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white/6 hover:bg-white/12 border border-white/12 text-xs font-medium text-white whitespace-nowrap"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                Log repair (+60 XP)
              </button>
            </div>

            <p className="text-sm text-[#c5d2cc] leading-relaxed">{plan.visibleDamageAnalysis}</p>

            {/* Repair vs Replace comparison */}
            <div className="rounded-xl bg-[#09130f] border border-white/10 p-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <p className="text-xs text-[#8f9e97]">Estimated repair</p>
                <p className="font-mono text-lg font-semibold text-emerald-300 tabular-nums mt-0.5">
                  {plan.repairVsReplace.estimatedRepairCost}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#8f9e97]">Replacement estimate</p>
                <p className="font-mono text-lg font-semibold text-white tabular-nums mt-0.5">
                  {plan.repairVsReplace.estimatedReplacementCost}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#8f9e97]">Recommendation</p>
                <p className="text-sm font-semibold text-[#b6e35c] mt-1">
                  {plan.repairVsReplace.verdict}
                </p>
              </div>
              <p className="sm:col-span-3 text-xs text-[#9fb0a8] pt-2 border-t border-white/8">
                {plan.repairVsReplace.reasoning}
              </p>
            </div>

            {/* Hazard warnings */}
            <div className="rounded-xl bg-amber-500/10 border border-amber-400/30 p-4 space-y-2">
              <p className="text-xs font-semibold text-amber-200 inline-flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4" />
                Safety warnings & limits
              </p>
              <ul className="space-y-1 text-xs text-amber-100/90 leading-relaxed">
                {plan.hazardWarnings.map((w) => (
                  <li key={w}>· {w}</li>
                ))}
              </ul>
              <p className="text-[11px] text-amber-200/75 pt-2 border-t border-amber-400/20">
                {plan.safetyDisclaimer}
              </p>
            </div>
          </div>

          {/* Repair Approaches */}
          <div className="space-y-4">
            {plan.approaches.map((ap, i) => (
              <div key={i} className="nuvora-surface rounded-2xl p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-xs text-[#8f9e97]">
                      Approach {i + 1} · {ap.difficulty} · {ap.estimatedTime} · {ap.estimatedCost}
                    </p>
                    <h3 className="font-display font-semibold text-lg text-white mt-0.5">
                      {ap.title}
                    </h3>
                  </div>
                </div>
                <p className="text-sm text-[#a2b2ab]">{ap.suitability}</p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <p className="font-medium text-[#c5d2cc] mb-1.5">Tools</p>
                    <ul className="space-y-1 text-[#dce6e1]">
                      {ap.tools.map((t) => (
                        <li key={t}>· {t}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="font-medium text-[#c5d2cc] mb-1.5">Materials</p>
                    <ul className="space-y-1 text-[#dce6e1]">
                      {ap.materials.map((m) => (
                        <li key={m}>· {m}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="pt-3 border-t border-white/10">
                  <p className="text-xs font-medium text-[#c5d2cc] mb-2">Step-by-step</p>
                  <ol className="space-y-2 text-sm text-[#dce6e1]">
                    {ap.steps.map((s, si) => (
                      <li key={si} className="flex items-start gap-2.5">
                        <span className="font-mono text-xs text-emerald-300 tabular-nums mt-0.5">
                          {si + 1}.
                        </span>
                        <span className="leading-relaxed">{s}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            ))}
          </div>

          <p className="text-[11px] text-[#768780] flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            Never attempt exposed mains wiring, swollen lithium batteries, or pressurized tank repairs at home.
          </p>
        </div>
      </div>
    </div>
  );
};
