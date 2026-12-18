import React from 'react';
import { ArrowRight, Trash2 } from 'lucide-react';
import { useNuvora } from '../context/NuvoraContext';

export const DashboardPage: React.FC = () => {
  const {
    profile,
    user,
    stats,
    savedObjects,
    removeSavedObject,
    savedTransformations,
    removeSavedTransformation,
    activities,
    unlockedBadgeIds,
    navigateTo,
    setCurrentObject,
  } = useNuvora();

  return (
    <div className="max-w-6xl mx-auto px-6 lg:px-10 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <p className="text-xs font-medium text-emerald-300 mb-1.5">
            {user ? 'Synced account dashboard' : 'Guest dashboard · Local storage'}
          </p>
          <h1 className="font-display font-bold text-3xl text-white">
            Welcome back, {profile.displayName}
          </h1>
          <p className="text-sm text-[#a2b2ab] mt-1">
            Level {stats.level} · {stats.xp} XP · {unlockedBadgeIds.length} badge
            {unlockedBadgeIds.length === 1 ? '' : 's'} unlocked
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigateTo('intelligence')}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-500 text-[#050b09] text-sm font-semibold hover:bg-emerald-400 transition-colors whitespace-nowrap shrink-0"
        >
          Scan New Object
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="nuvora-surface rounded-2xl p-5">
          <p className="text-xs text-[#8f9e97]">Objects analyzed</p>
          <p className="font-display font-bold text-3xl text-white tabular-nums mt-1">
            {stats.analyzedCount}
          </p>
        </div>
        <div className="nuvora-surface rounded-2xl p-5">
          <p className="text-xs text-[#8f9e97]">Transformations saved</p>
          <p className="font-display font-bold text-3xl text-white tabular-nums mt-1">
            {savedTransformations.length}
          </p>
        </div>
        <div className="nuvora-surface rounded-2xl p-5">
          <p className="text-xs text-[#8f9e97]">Est. waste diverted</p>
          <p className="font-display font-bold text-3xl text-emerald-300 tabular-nums mt-1">
            {stats.wasteDivertedKg} <span className="text-sm font-normal text-[#8f9e97]">kg</span>
          </p>
        </div>
        <div className="nuvora-surface rounded-2xl p-5">
          <p className="text-xs text-[#8f9e97]">Est. money saved</p>
          <p className="font-display font-bold text-3xl text-[#b6e35c] tabular-nums mt-1">
            ${stats.moneySavedUsd}
          </p>
        </div>
      </div>

      {/* Saved Objects & Saved Transformations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="nuvora-surface rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-semibold text-lg text-white">Saved objects</h2>
            <button
              type="button"
              onClick={() => navigateTo('intelligence')}
              className="text-xs text-emerald-300 hover:text-emerald-200"
            >
              Scan item
            </button>
          </div>
          {savedObjects.length > 0 ? (
            <div className="divide-y divide-white/8">
              {savedObjects.map((obj) => (
                <div key={obj.id} className="py-3 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setCurrentObject(obj);
                      navigateTo('intelligence');
                    }}
                    className="text-left min-w-0 flex-1"
                  >
                    <p className="text-sm font-medium text-white truncate">{obj.objectName}</p>
                    <p className="text-xs text-[#8f9e97]">
                      {obj.category} · {obj.visibleCondition}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => removeSavedObject(obj.id)}
                    className="p-1.5 text-[#768780] hover:text-red-300 transition-colors"
                    aria-label={`Delete ${obj.objectName}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-[#8f9e97] py-6 text-center">
              No saved objects yet. Save an analysis from Object Intelligence to return to it here.
            </p>
          )}
        </div>

        <div className="nuvora-surface rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-semibold text-lg text-white">Saved transformations</h2>
            <button
              type="button"
              onClick={() => navigateTo('generator')}
              className="text-xs text-emerald-300 hover:text-emerald-200"
            >
              Explore ideas
            </button>
          </div>
          {savedTransformations.length > 0 ? (
            <div className="divide-y divide-white/8">
              {savedTransformations.map((idea) => (
                <div key={idea.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-white truncate">{idea.title}</p>
                    <p className="text-xs text-[#8f9e97]">
                      {idea.difficulty} · {idea.completionTime} · {idea.estimatedCost}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeSavedTransformation(idea.id)}
                    className="p-1.5 text-[#768780] hover:text-red-300 transition-colors"
                    aria-label={`Remove ${idea.title}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-[#8f9e97] py-6 text-center">
              Bookmark any transformation concept in the Second-Life Generator to keep it handy.
            </p>
          )}
        </div>
      </div>

      {/* Recent Activities */}
      <div className="nuvora-surface rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-semibold text-lg text-white">Recent activity</h2>
          <button
            type="button"
            onClick={() => navigateTo('impact')}
            className="text-xs text-emerald-300 hover:text-emerald-200"
          >
            View full impact
          </button>
        </div>

        {activities.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[520px]">
              <thead>
                <tr className="border-b border-white/10 text-[#8f9e97]">
                  <th className="py-2.5 pr-4 font-medium">Action</th>
                  <th className="py-2.5 pr-4 font-medium">Type</th>
                  <th className="py-2.5 pr-4 font-medium">Verification</th>
                  <th className="py-2.5 pr-4 font-medium text-right">Est. kg</th>
                  <th className="py-2.5 font-medium text-right">XP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/6 text-[#dce6e1]">
                {activities.slice(0, 10).map((act) => (
                  <tr key={act.id}>
                    <td className="py-2.5 pr-4 font-medium">{act.title}</td>
                    <td className="py-2.5 pr-4 capitalize text-[#a2b2ab]">{act.actionType}</td>
                    <td className="py-2.5 pr-4 text-[#8f9e97]">{act.verification}</td>
                    <td className="py-2.5 pr-4 text-right font-mono tabular-nums">
                      {act.weightKg.toFixed(1)}
                    </td>
                    <td className="py-2.5 text-right font-mono tabular-nums text-emerald-300">
                      +{act.xpEarned}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-xs text-[#8f9e97] py-6 text-center">
            Your logged scans, repairs, donations, and transformations will appear here.
          </p>
        )}
      </div>
    </div>
  );
};
