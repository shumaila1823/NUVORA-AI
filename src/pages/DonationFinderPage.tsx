import React, { useMemo, useState } from 'react';
import { ExternalLink, LocateFixed, MapPin, Search } from 'lucide-react';
import { DEMO_DONATION_PLACES } from '../data/demoData';
import { useNuvora } from '../context/NuvoraContext';

const FACILITY_TYPES = [
  'All',
  'Donation centre',
  'Recycling facility',
  'Repair workshop',
  'Second-hand store',
  'Reuse community',
  'Collection centre',
];

export const DonationFinderPage: React.FC = () => {
  const { notify, logActivity } = useNuvora();
  const [locationQuery, setLocationQuery] = useState('');
  const [selectedType, setSelectedType] = useState('All');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);

  const handleUseLocation = () => {
    if (!navigator.geolocation) {
      notify('Geolocation is not supported in this browser. Enter your city manually.', 'info');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocationQuery(`${pos.coords.latitude.toFixed(3)}, ${pos.coords.longitude.toFixed(3)}`);
        setLocating(false);
        notify('Location captured to build external map search links.', 'success');
      },
      () => {
        setLocating(false);
        notify('Location permission declined. You can type a city name manually.', 'info');
      },
      { timeout: 8000 }
    );
  };

  const filtered = useMemo(() => {
    return DEMO_DONATION_PLACES.filter((place) =>
      selectedType === 'All' ? true : place.category === selectedType
    );
  }, [selectedType]);

  const buildExternalMapUrl = (queryTerm: string) => {
    const locSuffix = coords
      ? `${coords.lat},${coords.lng}`
      : locationQuery.trim()
      ? `near ${locationQuery.trim()}`
      : '';
    const q = encodeURIComponent(`${queryTerm} ${locSuffix}`.trim());
    return `https://www.openstreetmap.org/search?query=${q}`;
  };

  return (
    <div className="max-w-6xl mx-auto px-6 lg:px-10 py-10 space-y-8">
      <div className="border-b border-white/10 pb-6">
        <p className="text-xs font-medium text-emerald-300 mb-2">Smart Donation & Recycling Finder</p>
        <h1 className="font-display font-bold text-3xl text-white">
          Locate local drop-offs and repair workshops
        </h1>
        <p className="text-sm text-[#a2b2ab] mt-2 max-w-2xl">
          Enter your city or share approximate coordinates to open live OpenStreetMap searches.
          Directory cards below are clearly marked example templates so we never fabricate real
          facilities or distances.
        </p>
      </div>

      {/* Search & permission controls */}
      <div className="nuvora-surface rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#768780] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={locationQuery}
              onChange={(e) => setLocationQuery(e.target.value)}
              placeholder="Enter city, neighborhood, or postal code…"
              className="w-full rounded-lg bg-[#08100d] border border-white/15 pl-10 pr-3.5 py-2.5 text-sm text-white placeholder:text-[#66756e] focus:border-emerald-400"
            />
          </div>
          <button
            type="button"
            onClick={handleUseLocation}
            disabled={locating}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-white/6 hover:bg-white/12 border border-white/15 text-sm text-white whitespace-nowrap transition-colors"
          >
            <LocateFixed className="w-4 h-4 text-emerald-300" />
            {locating ? 'Locating…' : 'Use my location'}
          </button>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {FACILITY_TYPES.map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setSelectedType(type)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                selectedType === type
                  ? 'bg-emerald-500 text-[#050b09]'
                  : 'bg-white/[0.04] text-[#a2b2ab] hover:text-white hover:bg-white/[0.08]'
              }`}
            >
              {type}
            </button>
          ))}
        </div>
      </div>

      {/* Directory templates */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((place) => (
          <article key={place.id} className="nuvora-surface rounded-2xl p-6 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div>
                <p className="text-xs text-emerald-300 mb-1">
                  {place.category} · Demo template
                </p>
                <h2 className="font-display font-semibold text-lg text-white leading-snug">
                  {place.name}
                </h2>
              </div>

              <div className="text-xs text-[#9fb0a8] space-y-1">
                <p className="inline-flex items-start gap-1.5">
                  <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#768780]" />
                  <span>{locationQuery.trim() ? `Search target: ${locationQuery}` : place.address}</span>
                </p>
                <p>{place.hours}</p>
                <p>{place.contact}</p>
              </div>

              <div className="pt-2 border-t border-white/8">
                <p className="text-[11px] text-[#768780] mb-1.5">Common accepted streams</p>
                <p className="text-xs text-[#dce6e1] leading-relaxed">
                  {place.services.join(' · ')}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <a
                href={buildExternalMapUrl(place.category)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-emerald-500 text-[#050b09] text-xs font-semibold hover:bg-emerald-400 transition-colors whitespace-nowrap"
              >
                Open Map Search
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <button
                type="button"
                onClick={() =>
                  logActivity({
                    actionType: place.category === 'Recycling facility' ? 'recycle' : 'donate',
                    title: `Logged ${place.category.toLowerCase()} drop-off`,
                    material: 'Household objects',
                    weightKg: 3.0,
                    xpEarned: 50,
                    verification: 'Self-reported',
                  })
                }
                className="py-2 px-3 rounded-lg bg-white/6 hover:bg-white/12 border border-white/12 text-xs text-white transition-colors whitespace-nowrap"
              >
                Log drop-off
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
