import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { IMPACT_FACTORS, SAMPLE_IMPACT_MONTHLY } from '../data/demoData';
import { useNuvora } from '../context/NuvoraContext';

const CHART_COLORS = ['#10b981', '#b6e35c', '#5eead4', '#34d399', '#86efac', '#64746d'];

export const ImpactPage: React.FC = () => {
  const { stats, activities, navigateTo } = useNuvora();
  const [showSamplePreview, setShowSamplePreview] = useState(activities.length === 0);

  const actionDistribution = useMemo(() => {
    if (showSamplePreview) {
      return [
        { name: 'Upcycled', value: 6 },
        { name: 'Repaired', value: 5 },
        { name: 'Reused / Listed', value: 4 },
        { name: 'Donated', value: 3 },
        { name: 'Recycled', value: 3 },
      ];
    }
    return [
      { name: 'Upcycled', value: stats.transformedCount },
      { name: 'Repaired', value: stats.repairedCount },
      { name: 'Reused / Listed', value: stats.reusedCount + stats.listingsCount },
      { name: 'Donated', value: stats.donatedCount },
      { name: 'Recycled', value: stats.recycledCount },
    ].filter((d) => d.value > 0);
  }, [showSamplePreview, stats]);

  const materialBreakdown = useMemo(() => {
    if (showSamplePreview) {
      return [
        { name: 'Furniture', kg: 11.4 },
        { name: 'Wood', kg: 5.2 },
        { name: 'Fabric', kg: 2.1 },
        { name: 'Electronics', kg: 1.9 },
        { name: 'Glass', kg: 1.2 },
      ];
    }
    const totals: Record<string, number> = {};
    activities.forEach((a) => {
      if (a.weightKg > 0) {
        const key = a.material || 'Other';
        totals[key] = (totals[key] || 0) + a.weightKg;
      }
    });
    return Object.entries(totals).map(([name, kg]) => ({
      name,
      kg: Number(kg.toFixed(1)),
    }));
  }, [showSamplePreview, activities]);

  const monthlySeries = useMemo(() => {
    if (showSamplePreview) return SAMPLE_IMPACT_MONTHLY;
    const months = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const map: Record<string, { divertedKg: number; co2eKg: number }> = {};
    months.forEach((m) => (map[m] = { divertedKg: 0, co2eKg: 0 }));
    activities.forEach((a) => {
      const m = new Date(a.createdAt).toLocaleString('en-US', { month: 'short' });
      if (!map[m]) map[m] = { divertedKg: 0, co2eKg: 0 };
      map[m].divertedKg = Number((map[m].divertedKg + a.weightKg).toFixed(1));
      map[m].co2eKg = Number((map[m].co2eKg + a.co2eKg).toFixed(1));
    });
    return months.map((month) => ({ month, ...map[month] }));
  }, [showSamplePreview, activities]);

  const displayStats = showSamplePreview
    ? {
        analyzed: 14,
        reused: 9,
        repaired: 5,
        donated: 3,
        wasteKg: 21.8,
        co2eKg: 43.0,
        savedUsd: 265,
      }
    : {
        analyzed: stats.analyzedCount,
        reused: stats.reusedCount + stats.listingsCount,
        repaired: stats.repairedCount,
        donated: stats.donatedCount,
        wasteKg: stats.wasteDivertedKg,
        co2eKg: stats.co2eSavedKg,
        savedUsd: stats.moneySavedUsd,
      };

  return (
    <div className="max-w-6xl mx-auto px-6 lg:px-10 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <p className="text-xs font-medium text-emerald-300 mb-2">Environmental Impact Intelligence</p>
          <h1 className="font-display font-bold text-3xl text-white">
            Estimated resource savings and activity trends
          </h1>
          <p className="text-sm text-[#a2b2ab] mt-2 max-w-2xl">
            Figures below represent calculated estimates based on recorded activities and blended
            material factors—not independently audited carbon offsets.
          </p>
        </div>

        <div className="inline-flex rounded-lg p-1 bg-[#0d1713] border border-white/10 shrink-0 self-start">
          <button
            type="button"
            onClick={() => setShowSamplePreview(false)}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
              !showSamplePreview ? 'bg-emerald-500 text-[#050b09]' : 'text-[#a2b2ab] hover:text-white'
            }`}
          >
            My Activity ({activities.length})
          </button>
          <button
            type="button"
            onClick={() => setShowSamplePreview(true)}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
              showSamplePreview ? 'bg-emerald-500 text-[#050b09]' : 'text-[#a2b2ab] hover:text-white'
            }`}
          >
            Sample Preview
          </button>
        </div>
      </div>

      {showSamplePreview && (
        <p className="text-xs text-amber-200 bg-amber-500/10 border border-amber-400/25 rounded-xl px-4 py-3">
          Viewing labelled demonstration data so you can explore the charts. Switch to “My Activity”
          or log actions from the scanner, repair, or generator pages to track your own impact.
        </p>
      )}

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="nuvora-surface rounded-2xl p-5">
          <p className="text-xs text-[#8f9e97]">Estimated waste diverted</p>
          <p className="font-display font-bold text-3xl text-white tabular-nums mt-1">
            {displayStats.wasteKg} <span className="text-base font-normal text-[#8f9e97]">kg</span>
          </p>
        </div>
        <div className="nuvora-surface rounded-2xl p-5">
          <p className="text-xs text-[#8f9e97]">Est. CO2e avoided</p>
          <p className="font-display font-bold text-3xl text-emerald-300 tabular-nums mt-1">
            {displayStats.co2eKg} <span className="text-base font-normal text-[#8f9e97]">kg</span>
          </p>
        </div>
        <div className="nuvora-surface rounded-2xl p-5">
          <p className="text-xs text-[#8f9e97]">Est. money saved</p>
          <p className="font-display font-bold text-3xl text-white tabular-nums mt-1">
            ${displayStats.savedUsd}
          </p>
        </div>
        <div className="nuvora-surface rounded-2xl p-5">
          <p className="text-xs text-[#8f9e97]">Actions recorded</p>
          <p className="font-display font-bold text-3xl text-[#b6e35c] tabular-nums mt-1">
            {displayStats.analyzed + displayStats.reused + displayStats.repaired + displayStats.donated}
          </p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="nuvora-surface rounded-2xl p-6 space-y-4">
          <div>
            <h2 className="font-display font-semibold text-lg text-white">Monthly diversion trend</h2>
            <p className="text-xs text-[#8f9e97]">kg diverted vs. estimated kg CO2e avoided</p>
          </div>
          <div className="h-64 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="month" stroke="#768780" fontSize={12} />
                <YAxis stroke="#768780" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0d1713',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '10px',
                    fontSize: '12px',
                  }}
                />
                <Line type="monotone" dataKey="divertedKg" name="Diverted (kg)" stroke="#10b981" strokeWidth={2.5} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="co2eKg" name="Est. CO2e (kg)" stroke="#b6e35c" strokeWidth={2.5} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="nuvora-surface rounded-2xl p-6 space-y-4">
          <div>
            <h2 className="font-display font-semibold text-lg text-white">Material distribution (kg)</h2>
            <p className="text-xs text-[#8f9e97]">Estimated weight diverted by material category</p>
          </div>
          {materialBreakdown.length > 0 ? (
            <div className="h-64 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={materialBreakdown}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                  <XAxis dataKey="name" stroke="#768780" fontSize={12} />
                  <YAxis stroke="#768780" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0d1713',
                      border: '1px solid rgba(255,255,255,0.12)',
                      borderRadius: '10px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="kg" name="Weight (kg)" fill="#10b981" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-64 flex flex-col items-center justify-center text-center gap-3 text-sm text-[#8f9e97]">
              <p>No personal diversion weights recorded yet.</p>
              <button
                type="button"
                onClick={() => navigateTo('generator')}
                className="px-4 py-2 rounded-lg bg-emerald-500 text-[#050b09] text-xs font-semibold"
              >
                Log a transformation
              </button>
            </div>
          )}
        </div>

        <div className="nuvora-surface rounded-2xl p-6 lg:col-span-2 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          <div className="md:col-span-5">
            <h2 className="font-display font-semibold text-lg text-white mb-2">
              Circular action breakdown
            </h2>
            <p className="text-xs text-[#9fb0a8] leading-relaxed mb-4">
              How actions split between creative upcycling, direct repair, local reuse, donation,
              and clean recycling.
            </p>
            <div className="space-y-2">
              {actionDistribution.map((entry, idx) => (
                <div key={entry.name} className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-2 text-[#dce6e1]">
                    <span
                      className="w-2.5 h-2.5 rounded-sm"
                      style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                    />
                    {entry.name}
                  </span>
                  <span className="font-mono tabular-nums text-[#a2b2ab]">{entry.value}</span>
                </div>
              ))}
              {actionDistribution.length === 0 && (
                <p className="text-xs text-[#768780]">No actions logged yet.</p>
              )}
            </div>
          </div>
          <div className="md:col-span-7 h-56 w-full min-w-0">
            {actionDistribution.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={actionDistribution}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={56}
                    outerRadius={88}
                    paddingAngle={3}
                  >
                    {actionDistribution.map((entry, idx) => (
                      <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0d1713',
                      border: '1px solid rgba(255,255,255,0.12)',
                      borderRadius: '10px',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-[#768780]">
                Log your first sustainable action to populate this chart.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Transparent Methodology Table */}
      <div className="nuvora-surface rounded-2xl p-6 space-y-4 overflow-x-auto">
        <div>
          <h2 className="font-display font-semibold text-lg text-white">Calculation methodology</h2>
          <p className="text-xs text-[#8f9e97]">
            Estimates multiply self-reported or default item weight by illustrative embodied-impact factors.
          </p>
        </div>
        <table className="w-full text-left text-xs min-w-[540px]">
          <thead>
            <tr className="border-b border-white/10 text-[#8f9e97]">
              <th className="py-2.5 pr-4 font-medium">Material stream</th>
              <th className="py-2.5 pr-4 font-medium text-right">kg CO2e / kg</th>
              <th className="py-2.5 pr-4 font-medium text-right">Typical savings</th>
              <th className="py-2.5 font-medium">Basis</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/6 text-[#dce6e1]">
            {Object.values(IMPACT_FACTORS).slice(0, 7).map((row) => (
              <tr key={row.label}>
                <td className="py-2.5 pr-4 font-medium">{row.label}</td>
                <td className="py-2.5 pr-4 text-right font-mono tabular-nums text-emerald-300">
                  {row.co2ePerKg.toFixed(2)}
                </td>
                <td className="py-2.5 pr-4 text-right font-mono tabular-nums">
                  ${row.avgSavingsUsd}
                </td>
                <td className="py-2.5 text-[#8f9e97]">{row.notes}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
