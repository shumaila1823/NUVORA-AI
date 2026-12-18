import React, { Suspense, lazy, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { UNIVERSE_STAGES } from '../data/demoData';
import { useNuvora } from '../context/NuvoraContext';

const CircularUniverse3D = lazy(() =>
  import('../components/CircularUniverse3D').then((m) => ({ default: m.CircularUniverse3D }))
);

export const CircularUniversePage: React.FC = () => {
  const { navigateTo, profile } = useNuvora();
  const [selectedStageId, setSelectedStageId] = useState<string>(UNIVERSE_STAGES[0].id);

  const activeStage =
    UNIVERSE_STAGES.find((s) => s.id === selectedStageId) || UNIVERSE_STAGES[0];

  return (
    <div className="max-w-6xl mx-auto px-6 lg:px-10 py-10 space-y-8">
      <div className="border-b border-white/10 pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-emerald-300 mb-2">NUVORA Circular Universe</p>
          <h1 className="font-display font-bold text-3xl text-white">
            Seven interconnected stages of a second life
          </h1>
          <p className="text-sm text-[#a2b2ab] mt-2 max-w-2xl">
            Orbit the ecosystem core and select any stage node to trace how an unwanted object moves
            through discovery, repair, transformation, reuse, donation, and responsible recycling.
          </p>
        </div>
      </div>

      {/* Interactive 3D Canvas Viewport */}
      <Suspense
        fallback={
          <div className="w-full h-[500px] sm:h-[560px] rounded-2xl border border-white/10 bg-[#060d0a] flex items-center justify-center text-sm text-[#8f9e97]">
            Loading 3D Circular Universe…
          </div>
        }
      >
        <CircularUniverse3D
          selectedStageId={selectedStageId}
          onSelectStage={setSelectedStageId}
          reducedMotion={profile.reducedMotion}
        />
      </Suspense>

      {/* Active Stage Detail Card (below viewport, zero occlusion) */}
      <div className="nuvora-surface rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-mono text-emerald-300 tabular-nums">
            Stage {String(activeStage.index).padStart(2, '0')} of 07
          </p>
          <h2 className="font-display font-bold text-2xl text-white">
            {activeStage.title} — {activeStage.tagline}
          </h2>
          <p className="text-sm text-[#b8c5bf] leading-relaxed">{activeStage.description}</p>
          <p className="text-xs text-[#8f9e97] pt-1">
            Example journey step: {activeStage.exampleAction}
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigateTo(activeStage.targetView)}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-emerald-500 text-[#050b09] text-sm font-semibold hover:bg-emerald-400 transition-colors whitespace-nowrap shrink-0"
        >
          Open {activeStage.title} Tool
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Compact stage journey strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
        {UNIVERSE_STAGES.map((stage) => {
          const active = stage.id === selectedStageId;
          return (
            <button
              key={stage.id}
              type="button"
              onClick={() => setSelectedStageId(stage.id)}
              className={`text-left rounded-xl p-4 border transition-colors ${
                active
                  ? 'bg-emerald-500/12 border-emerald-400/50 text-white'
                  : 'bg-[#0b1511] border-white/10 text-[#a2b2ab] hover:text-white hover:border-white/20'
              }`}
            >
              <span className="font-mono text-[11px] text-emerald-300 tabular-nums">
                0{stage.index}
              </span>
              <div className="font-display font-semibold text-sm mt-1">{stage.title}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
