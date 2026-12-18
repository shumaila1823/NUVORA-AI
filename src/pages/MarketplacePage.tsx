import React, { useMemo, useState } from 'react';
import { Heart, MapPin, Plus, Search, Send, X } from 'lucide-react';
import { useNuvora } from '../context/NuvoraContext';
import { MediaFrame } from '../components/MediaFrame';
import type { MarketplaceListing } from '../types/nuvora';

const MARKET_CATEGORIES = [
  'All',
  'Furniture',
  'Electronics',
  'Clothing',
  'Books',
  'Household products',
  'Plastic',
  'Metal',
  'Glass',
  'Decoration',
  'Other',
];

export const MarketplacePage: React.FC = () => {
  const {
    listings,
    favoriteListingIds,
    toggleFavoriteListing,
    createListing,
    inquiries,
    sendInquiry,
    isGuest,
  } = useNuvora();

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [locationFilter, setLocationFilter] = useState('');
  const [freeOnly, setFreeOnly] = useState(false);
  const [favoritesOnly, setFavoritesOnly] = useState(false);

  const [selected, setSelected] = useState<MarketplaceListing | null>(null);
  const [inquiryText, setInquiryText] = useState('');

  const [showCreate, setShowCreate] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newCat, setNewCat] = useState('Furniture');
  const [newCond, setNewCond] = useState('Good');
  const [newIsFree, setNewIsFree] = useState(false);
  const [newPrice, setNewPrice] = useState('25');
  const [newLoc, setNewLoc] = useState('');
  const [formErr, setFormErr] = useState('');

  const filtered = useMemo(() => {
    return listings.filter((item) => {
      if (category !== 'All' && item.category !== category) return false;
      if (freeOnly && !item.isFree) return false;
      if (favoritesOnly && !favoriteListingIds.includes(item.id)) return false;
      if (locationFilter.trim() && !item.location.toLowerCase().includes(locationFilter.toLowerCase())) {
        return false;
      }
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          item.title.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [listings, category, freeOnly, favoritesOnly, favoriteListingIds, locationFilter, search]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newTitle.trim().length < 2 || newDesc.trim().length < 4 || newLoc.trim().length < 2) {
      setFormErr('Please complete the title, description, and location.');
      return;
    }
    setFormErr('');
    await createListing({
      title: newTitle,
      description: newDesc,
      category: newCat,
      condition: newCond,
      isFree: newIsFree,
      priceUsd: newIsFree ? 0 : Number(newPrice || 0),
      location: newLoc,
    });
    setNewTitle('');
    setNewDesc('');
    setNewLoc('');
    setNewPrice('25');
    setNewIsFree(false);
    setShowCreate(false);
  };

  const handleSendInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !inquiryText.trim()) return;
    await sendInquiry(selected, inquiryText);
    setInquiryText('');
  };

  return (
    <div className="max-w-6xl mx-auto px-6 lg:px-10 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <p className="text-xs font-medium text-emerald-300 mb-2">NUVORA Reuse Marketplace</p>
          <h1 className="font-display font-bold text-3xl text-white">
            Find and share second-life items
          </h1>
          <p className="text-sm text-[#a2b2ab] mt-2 max-w-2xl">
            Browse community reuse items and post your own. Sample entries are clearly marked as
            demo listings; sign in with Google to persist public listings to Firestore.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-500 text-[#050b09] text-sm font-semibold hover:bg-emerald-400 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Create Listing
        </button>
      </div>

      {/* Filters toolbar */}
      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-[#768780] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search items, materials, or titles…"
              className="w-full rounded-lg bg-[#0b1511] border border-white/15 pl-10 pr-3.5 py-2.5 text-sm text-white placeholder:text-[#66756e] focus:border-emerald-400"
            />
          </div>
          <div className="md:col-span-3 relative">
            <MapPin className="w-4 h-4 text-[#768780] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              placeholder="Filter by city…"
              className="w-full rounded-lg bg-[#0b1511] border border-white/15 pl-10 pr-3.5 py-2.5 text-sm text-white placeholder:text-[#66756e] focus:border-emerald-400"
            />
          </div>
          <div className="md:col-span-4 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setFreeOnly((v) => !v)}
              className={`flex-1 py-2.5 px-3 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                freeOnly
                  ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                  : 'bg-[#0b1511] border-white/15 text-[#b8c5bf] hover:text-white'
              }`}
            >
              Free only
            </button>
            <button
              type="button"
              onClick={() => setFavoritesOnly((v) => !v)}
              className={`flex-1 py-2.5 px-3 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap inline-flex items-center justify-center gap-1.5 ${
                favoritesOnly
                  ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                  : 'bg-[#0b1511] border-white/15 text-[#b8c5bf] hover:text-white'
              }`}
            >
              <Heart className="w-3.5 h-3.5" />
              Saved ({favoriteListingIds.length})
            </button>
          </div>
        </div>

        {/* Category segmented buttons */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {MARKET_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                category === cat
                  ? 'bg-emerald-500 text-[#050b09]'
                  : 'bg-white/[0.04] text-[#a2b2ab] hover:text-white hover:bg-white/[0.08]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Listings Grid */}
      {filtered.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((item) => {
            const isFav = favoriteListingIds.includes(item.id);
            return (
              <article
                key={item.id}
                className="nuvora-surface rounded-2xl overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <button
                    type="button"
                    onClick={() => setSelected(item)}
                    className="w-full text-left block"
                  >
                    <MediaFrame
                      src={item.imageUrl}
                      alt={item.title}
                      aspectClass="aspect-[4/3]"
                      fallbackLabel={item.category}
                    />
                  </button>
                  <div className="p-5 space-y-2">
                    <p className="text-xs text-[#8f9e97]">
                      {item.category} · {item.condition}
                      {item.isDemo ? ' · Demo listing' : ''}
                    </p>
                    <button
                      type="button"
                      onClick={() => setSelected(item)}
                      className="text-left font-display font-semibold text-base text-white hover:text-emerald-300 transition-colors line-clamp-1"
                    >
                      {item.title}
                    </button>
                    <p className="text-xs text-[#9fb0a8] line-clamp-2 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </div>

                <div className="px-5 pb-5 pt-3 border-t border-white/8 flex items-center justify-between">
                  <div>
                    <div className="font-mono text-sm font-semibold text-emerald-300 tabular-nums">
                      {item.isFree ? 'Free' : `$${item.priceUsd}`}
                    </div>
                    <div className="text-[11px] text-[#768780]">{item.location}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleFavoriteListing(item.id)}
                      className={`p-2 rounded-lg border transition-colors ${
                        isFav
                          ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                          : 'bg-white/5 border-white/10 text-[#a2b2ab] hover:text-white'
                      }`}
                      aria-label={isFav ? 'Remove favorite' : 'Save listing'}
                    >
                      <Heart className="w-4 h-4" fill={isFav ? 'currentColor' : 'none'} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelected(item)}
                      className="px-3.5 py-2 rounded-lg bg-white/6 hover:bg-white/12 border border-white/10 text-xs font-medium text-white transition-colors whitespace-nowrap"
                    >
                      Details
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="nuvora-surface rounded-2xl p-12 text-center space-y-3">
          <p className="text-base font-medium text-white">No listings match your current filters</p>
          <p className="text-sm text-[#8f9e97]">
            Try clearing your search or switching back to all categories.
          </p>
        </div>
      )}

      {/* Listing Details & Safe Messaging Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto nuvora-surface rounded-2xl p-6 sm:p-7 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-[#8f9e97] mb-1">
                  {selected.category} · {selected.condition} · {selected.location}
                  {selected.isDemo ? ' · Demo listing' : ''}
                </p>
                <h2 className="font-display font-bold text-2xl text-white">{selected.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-2 rounded-lg text-[#a2b2ab] hover:text-white"
                aria-label="Close listing details"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <MediaFrame src={selected.imageUrl} alt={selected.title} aspectClass="aspect-[16/9]" className="rounded-xl" />

            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <span className="font-mono text-xl font-semibold text-emerald-300 tabular-nums">
                {selected.isFree ? 'Free for pickup' : `$${selected.priceUsd}`}
              </span>
              <span className="text-xs text-[#a2b2ab]">Posted by {selected.sellerDisplayName}</span>
            </div>

            <p className="text-sm text-[#dce6e1] leading-relaxed">{selected.description}</p>

            {/* Safe in-app inquiry workflow */}
            <div className="rounded-xl bg-[#09130f] border border-white/10 p-4 space-y-3">
              <h3 className="text-xs font-semibold text-white">Send a safe inquiry</h3>
              <p className="text-[11px] text-[#8f9e97]">
                {selected.isDemo
                  ? 'This is a demonstration listing. Messages stay inside your local session.'
                  : 'Messages are routed through NUVORA without exposing your email address.'}
              </p>

              {(inquiries[selected.id] || []).length > 0 && (
                <div className="space-y-2 py-2 border-t border-white/8">
                  {(inquiries[selected.id] || []).map((msg) => (
                    <div key={msg.id} className="text-xs bg-white/[0.04] rounded-lg p-2.5">
                      <span className="font-medium text-emerald-300">{msg.senderName}: </span>
                      <span className="text-[#dce6e1]">{msg.message}</span>
                    </div>
                  ))}
                </div>
              )}

              <form onSubmit={handleSendInquiry} className="flex gap-2">
                <input
                  type="text"
                  value={inquiryText}
                  onChange={(e) => setInquiryText(e.target.value)}
                  placeholder="Ask about availability or pickup window…"
                  className="flex-1 rounded-lg bg-[#070d0b] border border-white/15 px-3 py-2 text-xs text-white placeholder:text-[#66756e]"
                />
                <button
                  type="submit"
                  className="px-3.5 py-2 rounded-lg bg-emerald-500 text-[#050b09] text-xs font-semibold hover:bg-emerald-400 inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Send className="w-3.5 h-3.5" />
                  Send
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Create Listing Modal */}
      {showCreate && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleCreateSubmit}
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto nuvora-surface rounded-2xl p-6 sm:p-7 space-y-4"
          >
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-3">
              <div>
                <h2 className="font-display font-bold text-xl text-white">Create reuse listing</h2>
                <p className="text-xs text-[#8f9e97] mt-0.5">
                  {isGuest
                    ? 'Guest listings save locally in your browser.'
                    : 'Published listings are saved to Firestore without exposing private contact info.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="p-1.5 rounded-lg text-[#a2b2ab] hover:text-white"
                aria-label="Close create listing dialog"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label htmlFor="lst-title" className="block text-xs text-[#c5d2cc] mb-1">
                Item title
              </label>
              <input
                id="lst-title"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g., Restored wooden side table"
                className="w-full rounded-lg bg-[#08100d] border border-white/15 px-3.5 py-2.5 text-sm text-white"
              />
            </div>

            <div>
              <label htmlFor="lst-desc" className="block text-xs text-[#c5d2cc] mb-1">
                Description
              </label>
              <textarea
                id="lst-desc"
                rows={3}
                required
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="Describe material, dimensions, and visible wear."
                className="w-full rounded-lg bg-[#08100d] border border-white/15 px-3.5 py-2.5 text-sm text-white resize-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="lst-cat" className="block text-xs text-[#c5d2cc] mb-1">
                  Category
                </label>
                <select
                  id="lst-cat"
                  value={newCat}
                  onChange={(e) => setNewCat(e.target.value)}
                  className="w-full rounded-lg bg-[#08100d] border border-white/15 px-3 py-2.5 text-sm text-white"
                >
                  {MARKET_CATEGORIES.filter((c) => c !== 'All').map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="lst-cond" className="block text-xs text-[#c5d2cc] mb-1">
                  Condition
                </label>
                <select
                  id="lst-cond"
                  value={newCond}
                  onChange={(e) => setNewCond(e.target.value)}
                  className="w-full rounded-lg bg-[#08100d] border border-white/15 px-3 py-2.5 text-sm text-white"
                >
                  <option>Like new</option>
                  <option>Good</option>
                  <option>Upcycled</option>
                  <option>Restored</option>
                  <option>Needs repair</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 items-end">
              <div>
                <label htmlFor="lst-loc" className="block text-xs text-[#c5d2cc] mb-1">
                  City / Neighborhood
                </label>
                <input
                  id="lst-loc"
                  required
                  value={newLoc}
                  onChange={(e) => setNewLoc(e.target.value)}
                  placeholder="e.g., Portland, OR"
                  className="w-full rounded-lg bg-[#08100d] border border-white/15 px-3.5 py-2.5 text-sm text-white"
                />
              </div>
              <div>
                <label htmlFor="lst-price" className="block text-xs text-[#c5d2cc] mb-1">
                  Price (USD)
                </label>
                <input
                  id="lst-price"
                  type="number"
                  min={0}
                  max={100000}
                  disabled={newIsFree}
                  value={newIsFree ? '0' : newPrice}
                  onChange={(e) => setNewPrice(e.target.value)}
                  className="w-full rounded-lg bg-[#08100d] border border-white/15 px-3.5 py-2.5 text-sm text-white disabled:opacity-50"
                />
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-[#dce6e1] cursor-pointer">
              <input
                type="checkbox"
                checked={newIsFree}
                onChange={(e) => setNewIsFree(e.target.checked)}
                className="accent-emerald-500 rounded"
              />
              Offer this item for free
            </label>

            {formErr && <p className="text-xs text-red-300">{formErr}</p>}

            <div className="flex justify-end gap-2.5 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="px-4 py-2 rounded-lg border border-white/15 text-xs text-white hover:bg-white/5"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-emerald-500 text-[#050b09] text-xs font-semibold hover:bg-emerald-400"
              >
                Publish Listing
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
