import React, { useEffect, useState } from 'react';
import { LogOut, Trash2 } from 'lucide-react';
import { useNuvora } from '../context/NuvoraContext';

export const ProfileSettingsPage: React.FC = () => {
  const {
    user,
    profile,
    updateProfilePrefs,
    signInWithGoogle,
    signOutUser,
    clearGuestData,
    aiConfigured,
  } = useNuvora();

  const [displayName, setDisplayName] = useState(profile.displayName);
  const [bio, setBio] = useState(profile.bio);
  const [locationLabel, setLocationLabel] = useState(profile.locationLabel);
  const [reducedMotion, setReducedMotion] = useState(profile.reducedMotion);

  useEffect(() => {
    setDisplayName(profile.displayName);
    setBio(profile.bio);
    setLocationLabel(profile.locationLabel);
    setReducedMotion(profile.reducedMotion);
  }, [profile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateProfilePrefs({
      displayName: displayName.trim() || 'Explorer',
      bio: bio.trim(),
      locationLabel: locationLabel.trim(),
      reducedMotion,
    });
  };

  return (
    <div className="max-w-3xl mx-auto px-6 lg:px-10 py-10 space-y-8">
      <div className="border-b border-white/10 pb-6">
        <p className="text-xs font-medium text-emerald-300 mb-2">Profile & Settings</p>
        <h1 className="font-display font-bold text-3xl text-white">
          Account and workspace preferences
        </h1>
      </div>

      {/* Auth panel */}
      <div className="nuvora-surface rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-white">
            {user ? `Signed in as ${user.email}` : 'Guest mode active'}
          </p>
          <p className="text-xs text-[#9fb0a8] mt-1">
            {user
              ? 'Your saved objects, transformations, activities, and listings sync privately with Firebase Firestore.'
              : 'Your data is stored locally in this browser. Sign in with Google to sync across sessions.'}
          </p>
        </div>

        {user ? (
          <button
            type="button"
            onClick={signOutUser}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white/6 hover:bg-white/12 border border-white/15 text-xs font-medium text-white whitespace-nowrap shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign out
          </button>
        ) : (
          <button
            type="button"
            onClick={signInWithGoogle}
            className="px-5 py-2.5 rounded-lg bg-emerald-500 text-[#050b09] text-xs font-semibold hover:bg-emerald-400 transition-colors whitespace-nowrap shrink-0"
          >
            Sign in with Google
          </button>
        )}
      </div>

      {/* Preferences form */}
      <form onSubmit={handleSave} className="nuvora-surface rounded-2xl p-6 space-y-5">
        <h2 className="font-display font-semibold text-lg text-white">Profile details</h2>

        <div>
          <label htmlFor="pref-name" className="block text-xs font-medium text-[#c5d2cc] mb-1.5">
            Display name
          </label>
          <input
            id="pref-name"
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            maxLength={80}
            className="w-full rounded-lg bg-[#08100d] border border-white/15 px-3.5 py-2.5 text-sm text-white"
          />
        </div>

        <div>
          <label htmlFor="pref-bio" className="block text-xs font-medium text-[#c5d2cc] mb-1.5">
            Short bio
          </label>
          <textarea
            id="pref-bio"
            rows={3}
            maxLength={320}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="w-full rounded-lg bg-[#08100d] border border-white/15 px-3.5 py-2.5 text-sm text-white resize-none"
          />
        </div>

        <div>
          <label htmlFor="pref-loc" className="block text-xs font-medium text-[#c5d2cc] mb-1.5">
            Default city (optional, non-public)
          </label>
          <input
            id="pref-loc"
            type="text"
            maxLength={120}
            value={locationLabel}
            onChange={(e) => setLocationLabel(e.target.value)}
            placeholder="e.g., Seattle, WA"
            className="w-full rounded-lg bg-[#08100d] border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder:text-[#66756e]"
          />
        </div>

        <label className="flex items-start gap-3 pt-2 cursor-pointer">
          <input
            type="checkbox"
            checked={reducedMotion}
            onChange={(e) => setReducedMotion(e.target.checked)}
            className="mt-1 accent-emerald-500"
          />
          <div>
            <span className="text-sm font-medium text-white block">Reduce 3D motion</span>
            <span className="text-xs text-[#8f9e97]">
              Pauses ambient floating animations in the Hero and Circular Universe scenes.
            </span>
          </div>
        </label>

        <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
          <button
            type="submit"
            className="px-5 py-2.5 rounded-lg bg-emerald-500 text-[#050b09] text-sm font-semibold hover:bg-emerald-400 transition-colors"
          >
            Save Preferences
          </button>

          {!user && (
            <button
              type="button"
              onClick={clearGuestData}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs text-red-300 hover:bg-red-500/10 border border-red-400/25 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear guest data
            </button>
          )}
        </div>
      </form>

      <div className="text-xs text-[#768780] space-y-1 px-1">
        <p>
          Server AI integration:{' '}
          <span className="text-[#b8c5bf]">
            {aiConfigured === null
              ? 'Checking…'
              : aiConfigured
              ? 'Ready for live Gemini analysis'
              : 'Demo mode (server API key not detected)'}
          </span>
        </p>
        <p>
          Privacy note: Marketplace inquiries never expose your email address, and photos uploaded
          for analysis are sent over server-side requests without retaining personal profiles in the
          prompt.
        </p>
      </div>
    </div>
  );
};
