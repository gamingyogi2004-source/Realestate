import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Heart, ArrowUpRight, BedDouble, Bath, Maximize2, MapPin } from 'lucide-react';
import { formatPrice, titleCase } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';

export default function PropertyCard({ property, index = 0, compact = false }) {
  const { user } = useAuth();
  const [saved, setSaved] = useState(property.isFavorite || false);
  const [busy, setBusy] = useState(false);

  const toggleFavorite = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) { window.location.href = '/login'; return; }
    if (busy) return;
    setBusy(true);
    try {
      await apiFetch(`/api/favorites/${property.id}`, { method: saved ? 'DELETE' : 'POST' });
      setSaved(!saved);
    } catch { /* ignore */ } finally { setBusy(false); }
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.65, delay: Math.min(index * 0.07, 0.35), ease: [0.22, 1, 0.36, 1] }}
      className="group card-hover overflow-hidden rounded-[26px] bg-paper shadow-[0_2px_20px_rgba(23,22,20,0.04)]"
    >
      <Link to={`/properties/${property.slug}`} className="block">
        <div className={`relative overflow-hidden ${compact ? 'aspect-[4/3]' : 'aspect-[4/4.3] sm:aspect-[4/4]'}`}>
          <img
            src={property.images?.[0] || '/images/hero-architecture.jpg'}
            alt={property.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/45 via-transparent to-ink/10 opacity-70" />

          <div className="absolute left-4 top-4 flex flex-wrap gap-2">
            <span className="rounded-full glass px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.16em] text-ink">
              {titleCase(property.listing_type)}
            </span>
            {property.featured && (
              <span className="rounded-full bg-ink/85 px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.16em] text-paper backdrop-blur">
                Signature
              </span>
            )}
          </div>

          <button
            onClick={toggleFavorite}
            aria-label={saved ? 'Remove from saved' : 'Save residence'}
            className={`absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full transition-all duration-300 ${saved ? 'bg-bronze text-white' : 'glass text-ink hover:bg-white'}`}
          >
            <Heart size={15} fill={saved ? 'currentColor' : 'none'} />
          </button>

          <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between text-white">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/80">
                <MapPin size={10} className="mr-1 inline" />{property.neighborhood ? `${property.neighborhood}, ` : ''}{property.city}
              </p>
              <h3 className="display mt-1 text-3xl sm:text-[32px]">{property.title}</h3>
            </div>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/40 backdrop-blur transition-all duration-300 group-hover:border-white group-hover:bg-white group-hover:text-ink">
              <ArrowUpRight size={16} />
            </span>
          </div>
        </div>

        <div className="p-5 sm:p-6">
          <div className="flex items-baseline justify-between gap-3">
            <p className="font-display text-3xl tracking-editorial text-ink">{formatPrice(property.price, property.listing_type)}</p>
            <span className="label-micro !text-[9px]">{titleCase(property.property_type)}</span>
          </div>
          {!compact && <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted">{property.subtitle}</p>}
          <div className="mt-5 flex items-center gap-4 border-t border-line pt-4 font-mono text-[10px] text-ink/70">
            <span className="flex items-center gap-1.5"><BedDouble size={13} className="text-bronze" />{property.bedrooms}</span>
            <span className="flex items-center gap-1.5"><Bath size={13} className="text-bronze" />{property.bathrooms}</span>
            <span className="flex items-center gap-1.5"><Maximize2 size={13} className="text-bronze" />{property.areaSqm} m²</span>
          </div>
        </div>
      </Link>
    </motion.article>
  );
}
