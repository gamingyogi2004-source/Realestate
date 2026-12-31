import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { apiFetch } from '../lib/api';
import PropertyCard from '../components/PropertyCard';

export default function Saved() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    apiFetch('/api/favorites').then((d) => setItems(d.items)).catch(() => {}).finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-[1440px] px-6 pb-24 pt-36 sm:px-10">
      <span className="section-num">PRIVATE PORTFOLIO</span>
      <h1 className="display mt-3 text-6xl sm:text-7xl">Saved <em className="text-bronze">residences</em></h1>
      <p className="mt-3 text-sm text-muted">Your personal shortlist of homes worth returning to.</p>
      {loading ? <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{[0,1,2].map((i) => <div key={i} className="aspect-[4/4.3] animate-pulse rounded-[26px] bg-ink/5" />)}</div>
        : items.length ? (
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{items.map((p, i) => <PropertyCard key={p.id} property={{ ...p, isFavorite: true }} index={i} />)}</div>
        ) : (
          <div className="mt-14 rounded-[30px] border border-line bg-paper px-8 py-20 text-center">
            <Heart size={28} className="mx-auto text-bronze" />
            <p className="display mt-5 text-4xl">Your collection is empty.</p>
            <p className="mt-2 text-sm text-muted">Tap the heart on any residence to keep it here.</p>
            <Link to="/properties" className="btn-dark mt-7">Explore the collection</Link>
          </div>
        )}
    </div>
  );
}
