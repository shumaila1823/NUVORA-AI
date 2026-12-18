import React, { useState } from 'react';
import {
  Award,
  BarChart3,
  Bot,
  Compass,
  Home,
  LayoutDashboard,
  MapPin,
  Menu,
  ScanLine,
  Settings,
  ShoppingBag,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import { NuvoraLogo } from './NuvoraLogo';
import { useNuvora } from '../context/NuvoraContext';
import type { ViewId } from '../types/nuvora';

interface NavEntry {
  id: ViewId;
  label: string;
  group: 'Discover' | 'Exchange' | 'Track';
  icon: React.FC<{ className?: string }>;
}

const NAV_ITEMS: NavEntry[] = [
  { id: 'home', label: 'Home', group: 'Discover', icon: Home },
  { id: 'intelligence', label: 'Object Intelligence', group: 'Discover', icon: ScanLine },
  { id: 'generator', label: 'Second-Life Generator', group: 'Discover', icon: Sparkles },
  { id: 'repair', label: 'Repair Intelligence', group: 'Discover', icon: Wrench },
  { id: 'universe', label: 'Circular Universe', group: 'Discover', icon: Compass },
  { id: 'marketplace', label: 'Reuse Marketplace', group: 'Exchange', icon: ShoppingBag },
  { id: 'finder', label: 'Donation & Recycling', group: 'Exchange', icon: MapPin },
  { id: 'assistant', label: 'AI Assistant', group: 'Exchange', icon: Bot },
  { id: 'impact', label: 'Environmental Impact', group: 'Track', icon: BarChart3 },
  { id: 'rewards', label: 'Nuvora Rewards', group: 'Track', icon: Award },
  { id: 'dashboard', label: 'My Dashboard', group: 'Track', icon: LayoutDashboard },
  { id: 'profile', label: 'Profile & Settings', group: 'Track', icon: Settings },
];

const GROUPS: Array<NavEntry['group']> = ['Discover', 'Exchange', 'Track'];

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { activeView, navigateTo, user, profile, stats, signInWithGoogle } = useNuvora();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isHome = activeView === 'home';

  const handleNav = (id: ViewId) => {
    navigateTo(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#070d0b] text-[#f2f6f4] flex">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-r border-white/10 bg-[#09110e] sticky top-0 h-screen">
        <div className="h-16 px-5 flex items-center gap-3 border-b border-white/10">
          <button
            type="button"
            onClick={() => handleNav('home')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0"
          >
            <NuvoraLogo size={28} />
            <span className="font-display font-bold text-base tracking-tight text-white">
              NUVORA AI
            </span>
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Primary navigation">
          {GROUPS.map((group) => (
            <div key={group}>
              <p className="px-3 mb-2 text-[11px] font-medium text-[#768780] tracking-wide">
                {group}
              </p>
              <div className="space-y-0.5">
                {NAV_ITEMS.filter((i) => i.group === group).map((item) => {
                  const Icon = item.icon;
                  const active = activeView === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNav(item.id)}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors whitespace-nowrap shrink-0 text-left ${
                        active
                          ? 'bg-emerald-500/15 text-emerald-300 font-medium'
                          : 'text-[#a2b2ab] hover:text-white hover:bg-white/[0.04]'
                      }`}
                      aria-current={active ? 'page' : undefined}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="p-4 border-t border-white/10">
          <div className="text-xs text-[#8f9e97] flex items-center justify-between mb-2">
            <span className="truncate font-medium text-[#dce6e1]">
              {user ? profile.displayName : 'Guest mode'}
            </span>
            <span className="font-mono tabular-nums text-emerald-300">Lv.{stats.level}</span>
          </div>
          {!user ? (
            <button
              type="button"
              onClick={signInWithGoogle}
              className="w-full py-2 px-3 rounded-lg bg-white/6 hover:bg-white/12 border border-white/10 text-xs font-medium text-white transition-colors whitespace-nowrap"
            >
              Sign in with Google
            </button>
          ) : (
            <p className="text-[11px] text-[#768780] truncate">{stats.xp} XP · Cloud synced</p>
          )}
        </div>
      </aside>

      {/* Mobile slide-over navigation */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-[#09110e] border-r border-white/10 h-full flex flex-col">
            <div className="h-16 px-4 flex items-center justify-between border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <NuvoraLogo size={26} />
                <span className="font-display font-bold text-base text-white">NUVORA AI</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded-lg text-[#a2b2ab] hover:text-white"
                aria-label="Close navigation menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
              {GROUPS.map((group) => (
                <div key={group}>
                  <p className="px-3 mb-2 text-[11px] font-medium text-[#768780]">{group}</p>
                  <div className="space-y-0.5">
                    {NAV_ITEMS.filter((i) => i.group === group).map((item) => {
                      const Icon = item.icon;
                      const active = activeView === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleNav(item.id)}
                          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors text-left ${
                            active
                              ? 'bg-emerald-500/15 text-emerald-300 font-medium'
                              : 'text-[#a2b2ab] hover:text-white hover:bg-white/[0.04]'
                          }`}
                        >
                          <Icon className="w-4 h-4 shrink-0" />
                          <span className="truncate">{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </nav>
          </aside>
        </div>
      )}

      {/* Main viewport column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean 3-zone top bar */}
        <header className="h-16 sticky top-0 z-30 border-b border-white/10 bg-[#070d0b]/92 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-[#b8c5bf] hover:text-white hover:bg-white/5"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="lg:hidden font-display font-bold text-base text-white whitespace-nowrap shrink-0">
              NUVORA AI
            </span>
            <span className="hidden lg:inline text-sm text-[#a2b2ab] whitespace-nowrap truncate">
              {NAV_ITEMS.find((i) => i.id === activeView)?.label}
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-sm text-[#a2b2ab]">
            <button
              type="button"
              onClick={() => handleNav('intelligence')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Scanner
            </button>
            <button
              type="button"
              onClick={() => handleNav('generator')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Transform
            </button>
            <button
              type="button"
              onClick={() => handleNav('marketplace')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Marketplace
            </button>
            <button
              type="button"
              onClick={() => handleNav('universe')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Universe
            </button>
          </nav>

          <button
            type="button"
            onClick={() => handleNav(isHome ? 'intelligence' : 'dashboard')}
            className="px-4 py-2 rounded-lg bg-emerald-500 text-[#050b09] text-xs font-semibold hover:bg-emerald-400 transition-colors whitespace-nowrap shrink-0"
          >
            {isHome ? 'Discover Object' : 'My Dashboard'}
          </button>
        </header>

        <main className="flex-1 w-full">
          {children}
        </main>

        <footer className="border-t border-white/10 px-6 lg:px-8 py-6 text-xs text-[#768780] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <span>NUVORA AI · A New Life for Everything</span>
          <span>Environmental estimates are illustrative, not independently certified measurements.</span>
        </footer>
      </div>
    </div>
  );
};
