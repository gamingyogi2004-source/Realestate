import React, { useState } from 'react';
import { X, Plus, Trash2 } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { useToast } from '../../components/Toast';

const IMAGE_LIBRARY = [
  '/images/hero-architecture.jpg', '/images/villa-pool.jpg', '/images/villa-concrete.jpg',
  '/images/villa-minimal.jpg', '/images/house-glass.jpg', '/images/house-courtyard.jpg',
  '/images/house-alchemy.jpg', '/images/editorial-atelier.jpg', '/images/penthouse-fire.jpg',
  '/images/penthouse-windows.jpg', '/images/penthouse-deco.jpg', '/images/living-neutral.jpg',
  '/images/living-walnut.jpg', '/images/living-curve.jpg', '/images/kitchen-marble.jpg',
  '/images/kitchen-island.jpg', '/images/bedroom-nordic.jpg', '/images/bedroom-oak.jpg',
  '/images/bedroom-linen.jpg',
];

const AMENITY_OPTIONS = ['Infinity pool', 'Sea view', 'Private garden', 'Wine cellar', 'Smart home', 'Outdoor kitchen', 'Guest suite', 'Solar panels', 'Panoramic terrace', 'Private lift', 'Concierge', 'Fireplace', 'Climate control', 'Parking', 'Private pool', 'Sauna', 'Cinema room', 'Furnished', 'Courtyard garden', 'Underfloor heating'];

const empty = {
  title: '', subtitle: '', description: '', price: '', listingType: 'sale',
  propertyType: 'villa', status: 'draft', bedrooms: 3, bathrooms: 2, areaSqm: 200,
  yearBuilt: 2024, city: 'Lisbon', neighborhood: '', address: '', country: 'Portugal',
  images: ['/images/hero-architecture.jpg'], amenities: [], featured: false,
};

export default function PropertyEditor({ property, onClose, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState(property ? {
    ...property,
    price: String(property.price),
    yearBuilt: property.yearBuilt ?? '',
    images: property.images?.length ? property.images : ['/images/hero-architecture.jpg'],
    amenities: property.amenities || [],
  } : empty);
  const [busy, setBusy] = useState(false);
  const [customImage, setCustomImage] = useState('');

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const toggleAmenity = (a) => set('amenities', form.amenities.includes(a) ? form.amenities.filter((x) => x !== a) : [...form.amenities, a]);
  const toggleImage = (src) => set('images', form.images.includes(src) ? form.images.filter((x) => x !== src) : [...form.images, src].slice(0, 12));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    const payload = {
      ...form,
      price: Number(form.price),
      bedrooms: Number(form.bedrooms),
      bathrooms: Number(form.bathrooms),
      areaSqm: Number(form.areaSqm),
      yearBuilt: form.yearBuilt ? Number(form.yearBuilt) : null,
    };
    try {
      if (property) await apiFetch(`/api/admin/properties/${property.id}`, { method: 'PATCH', body: payload });
      else await apiFetch('/api/admin/properties', { method: 'POST', body: payload });
      toast(property ? 'Residence updated' : 'Residence created');
      onSaved();
    } catch (err) { toast(err.details?.[0]?.message || err.message, 'error'); }
    finally { setBusy(false); }
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-ink/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-[28px] bg-paper shadow-2xl">
        <div className="flex items-center justify-between border-b border-line px-7 py-5">
          <div><p className="section-num">PROPERTY EDITOR</p><h2 className="display mt-1 text-3xl">{property ? `Edit ${property.title}` : 'New residence'}</h2></div>
          <button onClick={onClose} className="rounded-full border border-line p-2 hover:bg-canvas"><X size={18} /></button>
        </div>

        <form onSubmit={submit} className="overflow-y-auto px-7 py-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2"><label className="label-micro mb-1.5 block">Title *</label><input required value={form.title} onChange={(e) => set('title', e.target.value)} className="field" /></div>
            <div className="sm:col-span-2"><label className="label-micro mb-1.5 block">Subtitle</label><input value={form.subtitle} onChange={(e) => set('subtitle', e.target.value)} className="field" /></div>
            <div className="sm:col-span-2"><label className="label-micro mb-1.5 block">Description * (min 20 chars)</label><textarea required minLength={20} rows={4} value={form.description} onChange={(e) => set('description', e.target.value)} className="field" /></div>
            <div><label className="label-micro mb-1.5 block">Price (€) *</label><input required type="number" min="0" value={form.price} onChange={(e) => set('price', e.target.value)} className="field" /></div>
            <div><label className="label-micro mb-1.5 block">Listing type</label><select value={form.listingType} onChange={(e) => set('listingType', e.target.value)} className="field"><option value="sale">For sale</option><option value="rent">For lease (monthly)</option></select></div>
            <div><label className="label-micro mb-1.5 block">Property type</label><select value={form.propertyType} onChange={(e) => set('propertyType', e.target.value)} className="field">{['villa', 'apartment', 'penthouse', 'townhouse', 'estate'].map((v) => <option key={v}>{v}</option>)}</select></div>
            <div><label className="label-micro mb-1.5 block">Status</label><select value={form.status} onChange={(e) => set('status', e.target.value)} className="field"><option value="draft">Draft</option><option value="published">Published</option><option value="unpublished">Unpublished</option></select></div>
            <div><label className="label-micro mb-1.5 block">Bedrooms</label><input type="number" min="0" value={form.bedrooms} onChange={(e) => set('bedrooms', e.target.value)} className="field" /></div>
            <div><label className="label-micro mb-1.5 block">Bathrooms</label><input type="number" min="0" value={form.bathrooms} onChange={(e) => set('bathrooms', e.target.value)} className="field" /></div>
            <div><label className="label-micro mb-1.5 block">Area (m²)</label><input type="number" min="0" value={form.areaSqm} onChange={(e) => set('areaSqm', e.target.value)} className="field" /></div>
            <div><label className="label-micro mb-1.5 block">Year built</label><input type="number" min="1600" max="2100" value={form.yearBuilt} onChange={(e) => set('yearBuilt', e.target.value)} className="field" /></div>
            <div><label className="label-micro mb-1.5 block">City *</label><input required value={form.city} onChange={(e) => set('city', e.target.value)} className="field" /></div>
            <div><label className="label-micro mb-1.5 block">Neighborhood</label><input value={form.neighborhood} onChange={(e) => set('neighborhood', e.target.value)} className="field" /></div>
            <div className="sm:col-span-2"><label className="label-micro mb-1.5 block">Address</label><input value={form.address} onChange={(e) => set('address', e.target.value)} className="field" /></div>
          </div>

          <div className="mt-7 border-t border-line pt-6">
            <p className="label-micro mb-3">IMAGES ({form.images.length} SELECTED · FIRST IS COVER)</p>
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
              {IMAGE_LIBRARY.map((src) => {
                const selected = form.images.includes(src);
                return (
                  <button type="button" key={src} onClick={() => toggleImage(src)} className={`relative aspect-square overflow-hidden rounded-xl border-2 transition ${selected ? 'border-bronze' : 'border-transparent opacity-60 hover:opacity-100'}`}>
                    <img src={src} alt="Choice" className="h-full w-full object-cover" />
                    {selected && <span className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-bronze font-mono text-[10px] text-white">{form.images.indexOf(src) + 1}</span>}
                  </button>
                );
              })}
            </div>
            <div className="mt-3 flex gap-2">
              <input value={customImage} onChange={(e) => setCustomImage(e.target.value)} placeholder="Or paste an https:// image URL" className="field" />
              <button type="button" onClick={() => { if (/^https:\/\//i.test(customImage)) { set('images', [...form.images, customImage].slice(0, 12)); setCustomImage(''); } }} className="btn-outline shrink-0 !px-4"><Plus size={14} /></button>
            </div>
          </div>

          <div className="mt-7 border-t border-line pt-6">
            <p className="label-micro mb-3">AMENITIES ({form.amenities.length})</p>
            <div className="flex flex-wrap gap-2">
              {AMENITY_OPTIONS.map((a) => {
                const selected = form.amenities.includes(a);
                return <button type="button" key={a} onClick={() => toggleAmenity(a)} className={`rounded-full border px-3 py-1.5 font-mono text-[10px] transition ${selected ? 'border-ink bg-ink text-paper' : 'border-line hover:border-ink'}`}>{a}</button>;
              })}
            </div>
          </div>

          <div className="mt-8 flex items-center justify-between border-t border-line pt-6">
            <label className="flex cursor-pointer items-center gap-2 text-xs"><input type="checkbox" checked={form.featured} onChange={(e) => set('featured', e.target.checked)} className="accent-bronze" /> Feature on homepage</label>
            <div className="flex gap-2">
              <button type="button" onClick={onClose} className="btn-outline">Cancel</button>
              <button disabled={busy} className="btn-dark !px-7">{busy ? 'Saving…' : property ? 'Save changes' : 'Create residence'}</button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
