import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="relative overflow-hidden bg-obsidian text-paper">
      <div className="pointer-events-none absolute -right-24 -top-32 h-96 w-96 rounded-full gradient-orb opacity-50 blur-3xl" />
      <div className="relative mx-auto max-w-[1440px] px-6 pb-10 pt-20 sm:px-10">
        <div className="grid gap-12 border-b border-white/10 pb-16 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <p className="section-num !text-bronze-light">AURELIA ESTATES · EST. 2019</p>
            <h2 className="display mt-5 text-5xl sm:text-6xl lg:text-7xl">
              A quieter way<br />to <em className="text-bronze-light">belong</em>.
            </h2>
            <p className="mt-6 max-w-md text-sm leading-relaxed text-paper/55">
              Curated architectural residences across Portugal. Private viewings, discreet advice, and a collection chosen for the way it makes you feel.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-8 lg:col-span-6 lg:grid-cols-3">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/40">Explore</p>
              <ul className="mt-5 space-y-3 text-sm text-paper/75">
                <li><Link to="/properties" className="hover:text-bronze-light">The Collection</Link></li>
                <li><Link to="/properties?listing=sale" className="hover:text-bronze-light">For Sale</Link></li>
                <li><Link to="/properties?listing=rent" className="hover:text-bronze-light">For Lease</Link></li>
                <li><Link to="/about" className="hover:text-bronze-light">Philosophy</Link></li>
              </ul>
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/40">Client</p>
              <ul className="mt-5 space-y-3 text-sm text-paper/75">
                <li><Link to="/account" className="hover:text-bronze-light">My account</Link></li>
                <li><Link to="/saved" className="hover:text-bronze-light">Saved homes</Link></li>
                <li><Link to="/contact" className="hover:text-bronze-light">Private enquiries</Link></li>
              </ul>
            </div>
            <div className="col-span-2 lg:col-span-1">
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/40">Atelier</p>
              <p className="mt-5 text-sm leading-relaxed text-paper/75">Rua da Prata 142<br />1100-415 Lisbon<br />Portugal</p>
              <a href="mailto:atelier@aurelia.estates" className="mt-4 inline-flex items-center gap-1 text-sm text-bronze-light hover:text-white">
                atelier@aurelia.estates <ArrowUpRight size={13} />
              </a>
            </div>
          </div>
        </div>
        <div className="flex flex-col gap-3 pt-8 font-mono text-[10px] uppercase tracking-[0.18em] text-white/35 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Aurelia Estates. All rights reserved.</p>
          <p>Architecture · Discretion · Craft</p>
        </div>
      </div>
    </footer>
  );
}
