import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, SlidersHorizontal, X, ArrowUpDown, MapPin, RotateCcw } from 'lucide-react';
import { apiFetch } from '../lib/api';
import PropertyCard from '../components/PropertyCard';

const PROPERTY_TYPES = ['all', 'villa', 'apartment', 'penthouse', 'townhouse', 'estate'];
const CITIES = ['all', 'Comporta', 'Lisbon', 'Lagos', 'Porto', 'Sintra', 'Cascais', 'Évora'];
const AMENITIES = ['Infinity pool', 'Sea view', 'Private garden', 'Wine cellar', 'Smart home', 'Fireplace', 'Concierge', 'Parking', 'Furnished'];
const SORTS = [
  ['newest', 'Newest'], ['price-asc', 'Price: low to high'], ['price-desc', 'Price: high to low'],
  ['popular', 'Most viewed'], ['area-desc', 'Largest area'],
];

const initial = (params) => ({
  q: params.get('q') || '',
  type: params.get('type') || 'all',
  listing: params.get('listing') || 'all',
  city: params.get('city') || 'all',
  minPrice: params.get('minPrice') || '',
  maxPrice: params.get('maxPrice') || '',
  bedrooms: params.get('bedrooms') || '',
  bathrooms: params.get('bathrooms') || '',
  amenity: params.get('amenity') || '',
  sort: params.get('sort') || 'newest',
  page: Number(params.get('page')) || 1,
});

export default function Properties() {
  const [params, setParams] = useSearchParams();
  const [filters, setFilters] = useState(() => initial(params));
  const [draft, setDraft] = useState(filters);
  const [data, setData] = useState({ items: [], pagination: { total: 0, pages: 1, page: 1 } });
  const [loading, setLoading] = useState(true);
  const [drawer, setDrawer] = useState(false);

  useEffect(() => { setFilters(initial(params)); setDraft(initial(params)); }, [params.toString()]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const query = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v !== '' && v !== null && v !== undefined && !(k === 'page' && v === 1)) query.set(k, v);
    });
    apiFetch(`/api/properties?${query.toString()}`)
      .then((res) => { if (active) setData(res); })
      .catch(() => {})
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [filters]);

  const apply = (patch, resetPage = true) => {
    const next = { ...filters, ...patch, ...(resetPage ? { page: 1 } : {}) };
    setFilters(next);
    const query = new URLSearchParams();
    Object.entries(next).forEach(([k, v]) => {
      if (v !== '' && v !== null && v !== undefined && !(k === 'page' && v === 1)) query.set(k, v);
    });
    setParams(query, { replace: true });
    setDrawer(false);
  };

  const activeCount = ['type', 'city', 'minPrice', 'maxPrice', 'bedrooms', 'bathrooms', 'amenity', 'q']
    .filter((k) => filters[k] && filters[k] !== 'all').length;

  const FilterFields = () => (
    <div className="space-y-7">
      <div>
        <label className="label-micro mb-2 block">Transaction</label>
        <div className="flex rounded-full border border-line bg-canvas p-1">
          {['all', 'sale', 'rent'].map((v) => (
            <button key={v} onClick={() => setDraft({ ...draft, listing: v })}
              className={`flex-1 rounded-full py-2 font-mono text-[10px] uppercase tracking-wider transition ${draft.listing === v ? 'bg-ink text-paper' : 'text-muted hover:text-ink'}`}>
              {v === 'all' ? 'All' : v === 'sale' ? 'For sale' : 'For lease'}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="label-micro mb-2 block">Property type</label>
        <div className="flex flex-wrap gap-2">
          {PROPERTY_TYPES.map((v) => (
            <button key={v} onClick={() => setDraft({ ...draft, type: v })}
              className={`rounded-full border px-3.5 py-2 font-mono text-[10px] uppercase tracking-wider transition ${draft.type === v ? 'border-ink bg-ink text-paper' : 'border-line text-ink/70 hover:border-ink'}`}>
              {v}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="label-micro mb-2 block">Location</label>
        <div className="relative">
          <MapPin size={14} className="absolute left-4 top-3.5 text-bronze" />
          <select value={draft.city} onChange={(e) => setDraft({ ...draft, city: e.target.value })} className="field !pl-10">
            {CITIES.map((c) => <option key={c} value={c}>{c === 'all' ? 'All locations' : c}</option>)}
          </select>
        </div>
      </div>

      <div>
        <label className="label-micro mb-2 block">Price range (€)</label>
        <div className="grid grid-cols-2 gap-3">
          <input type="number" min="0" placeholder="Min" value={draft.minPrice} onChange={(e) => setDraft({ ...draft, minPrice: e.target.value })} className="field" />
          <input type="number" min="0" placeholder="Max" value={draft.maxPrice} onChange={(e) => setDraft({ ...draft, maxPrice: e.target.value })} className="field" />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label-micro mb-2 block">Bedrooms</label>
          <select value={draft.bedrooms} onChange={(e) => setDraft({ ...draft, bedrooms: e.target.value })} className="field">
            <option value="">Any</option>{[2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n}+</option>)}
          </select>
        </div>
        <div>
          <label className="label-micro mb-2 block">Bathrooms</label>
          <select value={draft.bathrooms} onChange={(e) => setDraft({ ...draft, bathrooms: e.target.value })} className="field">
            <option value="">Any</option>{[2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}+</option>)}
          </select>
        </div>
      </div>

      <div>
        <label className="label-micro mb-2 block">Signature amenity</label>
        <select value={draft.amenity} onChange={(e) => setDraft({ ...draft, amenity: e.target.value })} className="field">
          <option value="">Any amenity</option>
          {AMENITIES.map((a) => <option key={a} value={a}>{a}</option>)}
        </select>
      </div>

      <div className="flex gap-2 pt-2">
        <button onClick={() => { setDraft(initial(new URLSearchParams())); apply(initial(new URLSearchParams())); }} className="btn-outline flex-1 !py-2.5">
          <RotateCcw size={13} /> Reset
        </button>
        <button onClick={() => apply(draft)} className="btn-dark flex-1 !py-2.5">Apply filters</button>
      </div>
    </div>
  );

  return (
    <div className="pt-32 pb-24">
      <div className="mx-auto max-w-[1440px] px-6 sm:px-10">
        {/* header */}
        <div className="flex flex-col justify-between gap-6 border-b border-line pb-10 lg:flex-row lg:items-end">
          <div>
            <span className="section-num">THE COLLECTION</span>
            <h1 className="display mt-4 text-6xl sm:text-7xl lg:text-[6rem]">Find your <em className="text-bronze">place</em>.</h1>
            <p className="mt-4 max-w-lg text-sm text-muted">Explore {data.pagination.total} curated architectural residences across Portugal.</p>
          </div>
          <form onSubmit={(e) => { e.preventDefault(); apply({ ...draft, q: draft.q }); }} className="glass flex w-full max-w-md items-center gap-3 rounded-full px-5 py-3">
            <Search size={16} className="text-bronze" />
            <input value={draft.q} onChange={(e) => setDraft({ ...draft, q: e.target.value })} placeholder="Search residences…" className="w-full bg-transparent text-sm focus:outline-none" />
            <button type="submit" className="font-mono text-[10px] uppercase tracking-widest text-bronze">Go</button>
          </form>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button onClick={() => setDrawer(true)} className="btn-outline !py-2.5 !px-4">
              <SlidersHorizontal size={14} /> Filters {activeCount > 0 && <span className="rounded-full bg-bronze px-1.5 py-0.5 font-mono text-[9px] text-white">{activeCount}</span>}
            </button>
            {filters.listing !== 'all' && <button onClick={() => apply({ listing: 'all' })} className="rounded-full bg-ink/5 px-3 py-2 font-mono text-[10px] uppercase tracking-wider">{filters.listing} <X size={11} className="inline" /></button>}
            {filters.city !== 'all' && <button onClick={() => apply({ city: 'all' })} className="rounded-full bg-ink/5 px-3 py-2 font-mono text-[10px] uppercase tracking-wider">{filters.city} <X size={11} className="inline" /></button>}
            {filters.type !== 'all' && <button onClick={() => apply({ type: 'all' })} className="rounded-full bg-ink/5 px-3 py-2 font-mono text-[10px] uppercase tracking-wider">{filters.type} <X size={11} className="inline" /></button>}
          </div>
          <div className="flex items-center gap-2">
            <ArrowUpDown size={14} className="text-muted" />
            <select value={filters.sort} onChange={(e) => apply({ sort: e.target.value })} className="rounded-full border border-line bg-paper px-4 py-2 font-mono text-[10px] uppercase tracking-wider focus:border-bronze focus:outline-none">
              {SORTS.map(([v, label]) => <option key={v} value={v}>{label}</option>)}
            </select>
          </div>
        </div>

        {/* desktop filter rail + results */}
        <div className="mt-10 grid gap-10 lg:grid-cols-12">
          <aside className="hidden lg:col-span-3 lg:block">
            <div className="sticky top-28 rounded-3xl border border-line bg-paper p-6">
              <div className="mb-6 flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-[0.2em]">Refine search</span>
                <SlidersHorizontal size={14} className="text-bronze" />
              </div>
              <FilterFields />
            </div>
          </aside>

          <div className="lg:col-span-9">
            {loading ? (
              <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="aspect-[4/4.3] animate-pulse rounded-[26px] bg-ink/5" />)}
              </div>
            ) : data.items.length ? (
              <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {data.items.map((p, i) => <PropertyCard key={p.id} property={p} index={i} />)}
              </div>
            ) : (
              <div className="rounded-[30px] border border-line bg-paper px-8 py-24 text-center">
                <p className="display text-4xl">No residences match your criteria.</p>
                <p className="mt-3 text-sm text-muted">Try broadening your search or clearing a filter.</p>
                <button onClick={() => apply(initial(new URLSearchParams()))} className="btn-dark mt-7">Clear all filters</button>
              </div>
            )}

            {data.pagination.pages > 1 && (
              <div className="mt-12 flex items-center justify-center gap-2">
                <button disabled={filters.page <= 1} onClick={() => apply({ page: filters.page - 1 }, false)} className="btn-outline !py-2 !px-4 disabled:opacity-30">Previous</button>
                {Array.from({ length: data.pagination.pages }, (_, i) => i + 1).map((n) => (
                  <button key={n} onClick={() => apply({ page: n }, false)} className={`h-9 w-9 rounded-full font-mono text-xs transition ${n === filters.page ? 'bg-ink text-paper' : 'border border-line hover:border-ink'}`}>{n}</button>
                ))}
                <button disabled={filters.page >= data.pagination.pages} onClick={() => apply({ page: filters.page + 1 }, false)} className="btn-outline !py-2 !px-4 disabled:opacity-30">Next</button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* mobile filter drawer */}
      <AnimatePresence>
        {drawer && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setDrawer(false)} className="fixed inset-0 z-50 bg-ink/50 backdrop-blur-sm lg:hidden" />
            <motion.div initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', damping: 30, stiffness: 280 }} className="fixed inset-y-0 right-0 z-50 w-full max-w-sm overflow-y-auto bg-canvas p-6 lg:hidden">
              <div className="mb-7 flex items-center justify-between">
                <h2 className="display text-3xl">Refine</h2>
                <button onClick={() => setDrawer(false)} className="rounded-full border border-line p-2"><X size={18} /></button>
              </div>
              <FilterFields />
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
