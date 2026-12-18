import React from 'react';
import { Award, CheckCircle2, Trophy } from 'lucide-react';
import { motion } from 'framer-motion';
import { DAILY_MISSIONS, REWARD_BADGES, SAMPLE_LEADERBOARD } from '../data/demoData';
import { useNuvora } from '../context/NuvoraContext';

export const RewardsPage: React.FC = () => {
  const { stats, unlockedBadgeIds, activities, logActivity, profile } = useNuvora();

  const xpIntoLevel = stats.xp % 200;
  const levelProgressPct = Math.min(100, Math.round((xpIntoLevel / 200) * 100));
  const todayKey = new Date().toISOString().slice(0, 10);

  const isMissionClaimed = (missionId: string) =>
    activities.some((a) => a.dedupeKey === `${missionId}-${todayKey}`);

  return (
    <div className="max-w-6xl mx-auto px-6 lg:px-10 py-10 space-y-8">
      <div className="border-b border-white/10 pb-6">
        <p className="text-xs font-medium text-emerald-300 mb-2">NUVORA Rewards</p>
        <h1 className="font-display font-bold text-3xl text-white">
          Progress, badges, and daily missions
        </h1>
        <p className="text-sm text-[#a2b2ab] mt-2 max-w-2xl">
          Earn XP for recorded reuse, repair, donation, transformation, and sorting actions.
          Duplicate mission claims are blocked per day. Self-reported entries are labelled clearly.
        </p>
      </div>

      {/* XP & Level overview */}
      <div className="nuvora-surface rounded-2xl p-6 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1">
          <p className="text-xs text-[#8f9e97]">Current level</p>
          <div className="font-display font-bold text-4xl text-white tabular-nums">
            Level {stats.level}
          </div>
          <p className="text-sm text-emerald-300 font-mono tabular-nums">
            {stats.xp} total XP · {200 - xpIntoLevel} XP to Level {stats.level + 1}
          </p>
        </div>

        <div className="flex-1 max-w-md space-y-2">
          <div className="flex justify-between text-xs text-[#a2b2ab]">
            <span>Level progress</span>
            <span className="font-mono tabular-nums">{levelProgressPct}%</span>
          </div>
          <div className="h-3 rounded-full bg-white/8 overflow-hidden">
            <motion.div
              className="h-full bg-gradient-to-r from-emerald-500 to-[#b6e35c]"
              initial={{ width: 0 }}
              animate={{ width: `${levelProgressPct}%` }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Daily missions */}
        <div className="lg:col-span-6 space-y-4">
          <h2 className="font-display font-semibold text-xl text-white">Daily missions</h2>
          <div className="space-y-3">
            {DAILY_MISSIONS.map((mission) => {
              const claimed = isMissionClaimed(mission.id);
              return (
                <div
                  key={mission.id}
                  className="nuvora-surface rounded-xl p-5 flex items-center justify-between gap-4"
                >
                  <div>
                    <p className="text-sm font-medium text-white">{mission.title}</p>
                    <p className="text-xs text-[#8f9e97] mt-0.5">
                      +{mission.xp} XP · {mission.verification}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={claimed}
                    onClick={() =>
                      logActivity({
                        actionType: mission.actionType,
                        title: `Mission: ${mission.title}`,
                        material: 'Other',
                        weightKg: 0.5,
                        xpEarned: mission.xp,
                        verification: mission.verification,
                        dedupeKey: `${mission.id}-${todayKey}`,
                      })
                    }
                    className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                      claimed
                        ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/30 cursor-default'
                        : 'bg-emerald-500 text-[#050b09] hover:bg-emerald-400'
                    }`}
                  >
                    {claimed ? 'Claimed' : 'Complete'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Community Leaderboard (labelled sample entries) */}
        <div className="lg:col-span-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-semibold text-xl text-white inline-flex items-center gap-2">
              <Trophy className="w-5 h-5 text-[#b6e35c]" />
              Community leaderboard
            </h2>
            <span className="text-xs text-[#8f9e97]">Sample preview</span>
          </div>
          <div className="nuvora-surface rounded-2xl overflow-hidden divide-y divide-white/8">
            {SAMPLE_LEADERBOARD.map((entry) => (
              <div key={entry.rank} className="px-5 py-3.5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs text-[#8f9e97] tabular-nums w-5">
                    #{entry.rank}
                  </span>
                  <div>
                    <p className="text-sm font-medium text-white">{entry.name}</p>
                    <p className="text-[11px] text-[#768780]">{entry.itemsDiverted} items logged</p>
                  </div>
                </div>
                <span className="font-mono text-sm text-emerald-300 tabular-nums">
                  {entry.xp} XP
                </span>
              </div>
            ))}
            <div className="px-5 py-3.5 flex items-center justify-between gap-4 bg-emerald-500/[0.08]">
              <div className="flex items-center gap-3">
                <span className="font-mono text-xs text-emerald-300 w-5">You</span>
                <div>
                  <p className="text-sm font-medium text-white">{profile.displayName}</p>
                  <p className="text-[11px] text-[#9fb0a8]">Your personal progress</p>
                </div>
              </div>
              <span className="font-mono text-sm font-semibold text-white tabular-nums">
                {stats.xp} XP
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Achievement Badges */}
      <div className="space-y-4">
        <h2 className="font-display font-semibold text-xl text-white">Achievement badges</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {REWARD_BADGES.map((badge) => {
            const unlocked = unlockedBadgeIds.includes(badge.id);
            return (
              <motion.div
                key={badge.id}
                whileHover={{ y: -2 }}
                className={`rounded-2xl p-5 border flex flex-col justify-between gap-3 ${
                  unlocked
                    ? 'bg-emerald-500/12 border-emerald-400/40'
                    : 'bg-[#0b1511] border-white/10 opacity-75'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    {unlocked ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                    ) : (
                      <Award className="w-5 h-5 text-[#66756e]" />
                    )}
                    <span className="font-mono text-[11px] text-[#8f9e97] tabular-nums">
                      +{badge.xpBonus} XP
                    </span>
                  </div>
                  <h3 className="font-display font-semibold text-base text-white">{badge.title}</h3>
                  <p className="text-xs text-[#9fb0a8] mt-1 leading-relaxed">{badge.description}</p>
                </div>
                <p className="text-[11px] text-emerald-300/90 pt-2 border-t border-white/8">
                  {unlocked ? 'Unlocked' : badge.requirementText}
                </p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
