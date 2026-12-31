import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowUpRight, BedDouble, Bath, Maximize2, Calendar, MapPin, Heart, Check, Send, ShieldCheck } from 'lucide-react';
import { apiFetch, formatPrice, titleCase, formatDate } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import PropertyCard from '../components/PropertyCard';

export default function PropertyDetail() {
  const { slug } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState(0);
  const [saved, setSaved] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', phone: '', message: '' });
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    setLoading(true);
    apiFetch(`/api/properties/${encodeURIComponent(slug)}`)
      .then((d) => { setData(d); setActiveImage(0); setSaved(d.isFavorite); })
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [slug]);

  useEffect(() => {
    if (user) setForm((f) => ({ ...f, name: f.name || user.name, email: f.email || user.email, phone: f.phone || user.phone || '' }));
  }, [user]);

  const toggleFavorite = async () => {
    if (!user) { toast('Sign in to save residences', 'error'); return; }
    try {
      await apiFetch(`/api/favorites/${data.property.id}`, { method: saved ? 'DELETE' : 'POST' });
      setSaved(!saved);
      toast(saved ? 'Removed from saved residences' : 'Saved to your collection');
    } catch (e) { toast(e.message, 'error'); }
  };

  const submitInquiry = async (e) => {
    e.preventDefault();
    setSending(true);
    try {
      await apiFetch('/api/inquiries', {
        method: 'POST',
        body: { ...form, propertyId: data.property.id, message: form.message || `I would like to arrange a private viewing of ${data.property.title}.` },
      });
      setSent(true);
      toast('Inquiry sent. An advisor will be in touch shortly.');
    } catch (err) { toast(err.message, 'error'); }
    finally { setSending(false); }
  };

  if (loading) return <div className="flex min-h-[70vh] items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-2 border-line border-t-bronze" /></div>;
  if (!data) return (
    <div className="mx-auto max-w-2xl px-6 py-40 text-center">
      <p className="display text-5xl">Residence not found.</p>
      <Link to="/properties" className="btn-dark mt-8">Back to collection</Link>
    </div>
  );

  const p = data.property;
  const images = p.images?.length ? p.images : ['/images/hero-architecture.jpg'];

  return (
    <div className="pt-28 pb-24">
      <div className="mx-auto max-w-[1440px] px-6 sm:px-10">
        <Link to="/properties" className="mb-7 inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-muted transition hover:text-ink">
          <ArrowLeft size={14} /> Back to collection
        </Link>

        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="section-num">{titleCase(p.listing_type)} · {titleCase(p.property_type)} · {p.city}</p>
            <h1 className="display mt-3 text-6xl sm:text-7xl lg:text-[6rem]">{p.title}</h1>
            <p className="mt-3 flex items-center gap-1.5 text-sm text-muted"><MapPin size={14} className="text-bronze" />{p.neighborhood ? `${p.neighborhood}, ` : ''}{p.city}, {p.country}</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="label-micro !text-[9px]">Offered at</p>
              <p className="display mt-1 text-4xl sm:text-5xl">{formatPrice(p.price, p.listing_type)}</p>
            </div>
            <button onClick={toggleFavorite} className={`flex h-12 w-12 items-center justify-center rounded-full border transition ${saved ? 'border-bronze bg-bronze text-white' : 'border-line bg-paper hover:border-ink'}`}>
              <Heart size={18} fill={saved ? 'currentColor' : 'none'} />
            </button>
          </div>
        </div>

        {/* GALLERY */}
        <div className="mt-10 grid gap-3 lg:grid-cols-12">
          <div className="relative overflow-hidden rounded-[28px] lg:col-span-8">
            <motion.img key={activeImage} src={images[activeImage]} alt={p.title} initial={{ opacity: 0.6, scale: 1.02 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.45 }} className="aspect-[16/10] w-full object-cover" />
            <span className="absolute bottom-5 right-5 rounded-full glass px-3.5 py-1.5 font-mono text-[10px]">{activeImage + 1} / {images.length}</span>
          </div>
          <div className="grid grid-cols-2 gap-3 lg:col-span-4 lg:grid-cols-1">
            {images.slice(1, 5).map((src, i) => (
              <button key={src + i} onClick={() => setActiveImage(i + 1)} className={`relative overflow-hidden rounded-2xl transition ${activeImage === i + 1 ? 'ring-2 ring-bronze' : ''}`}>
                <img src={src} alt={`${p.title} detail ${i + 2}`} className="h-full w-full object-cover transition duration-500 hover:scale-105" />
              </button>
            ))}
          </div>
        </div>

        <div className="mt-10 grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <div className="grid grid-cols-2 gap-4 rounded-3xl border border-line bg-paper p-6 sm:grid-cols-4">
              {[
                [BedDouble, p.bedrooms, 'Bedrooms'], [Bath, p.bathrooms, 'Bathrooms'],
                [Maximize2, `${p.areaSqm} m²`, 'Interior area'], [Calendar, p.yearBuilt || '—', 'Year built'],
              ].map(([Icon, val, label]) => (
                <div key={label} className="flex items-center gap-3">
                  <Icon size={18} className="text-bronze" />
                  <div><p className="font-display text-2xl">{val}</p><p className="label-micro !text-[9px]">{label}</p></div>
                </div>
              ))}
            </div>

            <div className="mt-12">
              <span className="section-num">01 / THE RESIDENCE</span>
              <h2 className="display mt-4 text-4xl sm:text-5xl">{p.subtitle}</h2>
              <p className="mt-6 whitespace-pre-line text-[15px] leading-[1.85] text-ink/75">{p.description}</p>
            </div>

            {p.amenities?.length > 0 && (
              <div className="mt-14 border-t border-line pt-10">
                <span className="section-num">02 / AMENITIES & FEATURES</span>
                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  {p.amenities.map((a) => (
                    <div key={a} className="flex items-center gap-3 rounded-2xl bg-paper px-4 py-3 text-sm">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-bronze/15 text-bronze"><Check size={13} /></span>
                      {a}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {p.address && (
              <div className="mt-14 border-t border-line pt-10">
                <span className="section-num">03 / LOCATION</span>
                <p className="mt-4 flex items-center gap-2 text-base"><MapPin size={16} className="text-bronze" />{p.address}, {p.neighborhood}, {p.city}</p>
                <p className="mt-2 text-xs text-muted">Exact address is shared upon confirmation of a private viewing.</p>
              </div>
            )}
          </div>

          {/* INQUIRY SIDEBAR */}
          <aside className="lg:col-span-4">
            <div className="sticky top-28 rounded-[28px] border border-line bg-paper p-7 shadow-[0_10px_50px_rgba(23,22,20,0.05)]">
              <div className="flex items-center gap-2 text-bronze"><ShieldCheck size={16} /><span className="label-micro !text-bronze">Private enquiry</span></div>
              <h3 className="display mt-3 text-4xl">Arrange a viewing</h3>
              <p className="mt-2 text-xs leading-relaxed text-muted">Share your details and a dedicated advisor will respond within one business day.</p>

              {sent ? (
                <div className="mt-8 rounded-2xl bg-ink p-6 text-paper">
                  <p className="display text-3xl">Thank you.</p>
                  <p className="mt-2 text-xs leading-relaxed text-paper/70">Your enquiry has been received. We will be in touch shortly to arrange your private viewing.</p>
                </div>
              ) : (
                <form onSubmit={submitInquiry} className="mt-7 space-y-4">
                  <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Full name" className="field" />
                  <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="Email address" className="field" />
                  <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="Phone (optional)" className="field" />
                  <textarea required minLength={10} rows={4} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder={`I would like to arrange a private viewing of ${p.title}…`} className="field resize-none" />
                  <button disabled={sending} type="submit" className="btn-dark w-full !py-3.5">
                    {sending ? 'Sending…' : 'Send enquiry'} <Send size={14} />
                  </button>
                  <p className="text-center font-mono text-[9px] uppercase tracking-widest text-muted">Encrypted · Never shared with third parties</p>
                </form>
              )}

              {p.agent_name && (
                <div className="mt-7 border-t border-line pt-6">
                  <p className="label-micro !text-[9px]">Your advisor</p>
                  <p className="mt-1 font-display text-2xl">{p.agent_name}</p>
                </div>
              )}
              <p className="mt-4 font-mono text-[9px] uppercase tracking-widest text-muted">Listed {formatDate(p.created_at)} · Ref. AE-{String(p.id).padStart(4, '0')}</p>
            </div>
          </aside>
        </div>

        {data.similar?.length > 0 && (
          <section className="mt-24 border-t border-line pt-16">
            <div className="flex items-end justify-between gap-6">
              <div><span className="section-num">CONTINUE EXPLORING</span><h2 className="display mt-3 text-5xl">You may also <em className="text-bronze">admire</em></h2></div>
              <Link to="/properties" className="hidden items-center gap-1 font-mono text-[10px] uppercase tracking-widest hover:text-bronze sm:flex">All residences <ArrowUpRight size={13} /></Link>
            </div>
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {data.similar.map((s, i) => <PropertyCard key={s.id} property={s} index={i} />)}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
