import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowUpRight, ArrowRight, Search, MapPin, SlidersHorizontal, Sparkles, ShieldCheck, Compass, Star } from 'lucide-react';
import { apiFetch } from '../lib/api';
import PropertyCard from '../components/PropertyCard';
import { Reveal } from '../components/Reveal';

const TABS = [
  { id: '01', title: 'Curated, not listed', body: 'Every residence is visited, photographed and reviewed by our architectural committee. Fewer doors, far better ones.', stat: '100%', statLabel: 'personally vetted homes', image: '/images/editorial-atelier.jpg' },
  { id: '02', title: 'Private by design', body: 'Discreet viewings, verified client identities and a single dedicated advisor from first enquiry to final signature.', stat: '48h', statLabel: 'average private viewing', image: '/images/house-courtyard.jpg' },
  { id: '03', title: 'Built to endure', body: 'We favour honest materials, considered orientation and timeless proportion over passing trends.', stat: '12yr', statLabel: 'client relationship average', image: '/images/kitchen-marble.jpg' },
];

export default function Home() {
  const [featured, setFeatured] = useState([]);
  const [tab, setTab] = useState(0);
  const [quickQuery, setQuickQuery] = useState('');

  useEffect(() => {
    apiFetch('/api/properties/featured').then((d) => setFeatured(d.items)).catch(() => {});
  }, []);

  const quickSearch = (e) => {
    e.preventDefault();
    window.location.href = `/properties${quickQuery.trim() ? `?q=${encodeURIComponent(quickQuery.trim())}` : ''}`;
  };

  return (
    <div className="overflow-hidden">
      {/* HERO */}
      <section className="relative min-h-[92vh] w-full pt-28">
        <div className="absolute inset-0">
          <img src="/images/hero-architecture.jpg" alt="Sculptural coastal residence" className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-obsidian/80 via-obsidian/35 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-obsidian/70 via-transparent to-obsidian/30" />
        </div>

        <div className="relative mx-auto flex min-h-[calc(92vh-7rem)] max-w-[1440px] flex-col justify-between px-6 pb-12 sm:px-10">
          <motion.div
            initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-3xl pt-8"
          >
            <div className="flex items-center gap-3 text-bronze-light">
              <span className="h-px w-10 bg-bronze-light" />
              <span className="font-mono text-[10px] uppercase tracking-[0.28em]">Portugal · Curated Residences</span>
            </div>
            <h1 className="display mt-7 text-[clamp(3.6rem,9vw,8.2rem)] text-paper">
              Architecture<br />for a <em className="text-bronze-light">quieter</em><br />life.
            </h1>
            <p className="mt-7 max-w-lg text-sm leading-relaxed text-paper/75 sm:text-base">
              A private collection of singular villas, penthouses and coastal retreats — chosen for their proportion, light and sense of place.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link to="/properties" className="btn-light !px-7 !py-3.5">Explore the collection <ArrowUpRight size={15} /></Link>
              <Link to="/about" className="btn-outline-light !px-7 !py-3.5">Our philosophy</Link>
            </div>
          </motion.div>

          {/* Floating quick-search glass bar */}
          <motion.form
            onSubmit={quickSearch}
            initial={{ opacity: 0, y: 26 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.35 }}
            className="glass mt-12 flex w-full max-w-4xl flex-col gap-3 rounded-3xl p-3 sm:flex-row sm:items-center sm:rounded-full sm:p-2"
          >
            <div className="flex flex-1 items-center gap-3 px-4 py-2">
              <Search size={17} className="shrink-0 text-bronze" />
              <input
                value={quickQuery}
                onChange={(e) => setQuickQuery(e.target.value)}
                placeholder="Search by city, neighbourhood or residence…"
                className="w-full bg-transparent text-sm text-ink placeholder:text-muted/70 focus:outline-none"
                aria-label="Search residences"
              />
            </div>
            <div className="hidden h-7 w-px bg-ink/15 sm:block" />
            <div className="flex items-center justify-between gap-3 px-4 py-1 sm:py-0">
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">10 signature homes</span>
              <button type="submit" className="btn-dark !rounded-full !px-6 !py-3">Search <ArrowRight size={14} /></button>
            </div>
          </motion.form>
        </div>
      </section>

      {/* MARQUEE BAND */}
      <div className="border-y border-line bg-paper py-5">
        <div className="flex overflow-hidden whitespace-nowrap">
          {[0, 1].map((dup) => (
            <div key={dup} className="flex shrink-0 animate-marquee items-center gap-12 pr-12">
              {['COMPORTA', 'LISBON', 'ALGARVE', 'PORTO', 'SINTRA', 'CASCAIS', 'ÉVORA'].map((city) => (
                <span key={city} className="flex items-center gap-12 font-mono text-[11px] uppercase tracking-[0.3em] text-ink/70">
                  {city} <span className="text-bronze">✳</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* STATS / PROOF — cooth & phenomenon inspired */}
      <section className="grain relative bg-canvas py-24 sm:py-32">
        <div className="mx-auto max-w-[1440px] px-6 sm:px-10">
          <div className="grid gap-12 lg:grid-cols-12 lg:items-end">
            <Reveal className="lg:col-span-5">
              <span className="section-num">01 / THE STANDARD</span>
              <h2 className="display mt-5 text-5xl sm:text-6xl lg:text-[4.6rem]">
                Proof, not<br /><em className="text-bronze">promises</em>.
              </h2>
            </Reveal>
            <div className="grid grid-cols-2 gap-x-8 gap-y-12 sm:grid-cols-4 lg:col-span-7">
              {[
                ['100%', 'Architecturally vetted'],
                ['48h', 'Private viewing average'],
                ['€28M+', 'Residences represented'],
                ['5.0', 'Client discretion rating'],
              ].map(([value, label], i) => (
                <Reveal key={value} delay={i * 0.08}>
                  <p className="display text-5xl text-ink sm:text-6xl">{value}</p>
                  <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.16em] text-muted">{label}</p>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* FEATURED COLLECTION */}
      <section className="bg-paper py-24 sm:py-32">
        <div className="mx-auto max-w-[1440px] px-6 sm:px-10">
          <Reveal className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
            <div>
              <span className="section-num">02 / SIGNATURE HOMES</span>
              <h2 className="display mt-5 text-5xl sm:text-6xl lg:text-[5rem]">
                The <em className="text-bronze">collection</em>
              </h2>
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-muted">
              A rotating selection of homes that embody our belief: the best architecture is felt before it is understood.
            </p>
          </Reveal>

          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((p, i) => <PropertyCard key={p.id} property={p} index={i} />)}
            {featured.length === 0 && [0, 1, 2].map((i) => (
              <div key={i} className="aspect-[4/4.3] animate-pulse rounded-[26px] bg-canvas" />
            ))}
          </div>

          <Reveal className="mt-14 flex justify-center">
            <Link to="/properties" className="btn-dark !px-8 !py-3.5">View all residences <ArrowUpRight size={15} /></Link>
          </Reveal>
        </div>
      </section>

      {/* EDITORIAL IMAGE SPLIT */}
      <section className="relative overflow-hidden bg-obsidian py-24 text-paper sm:py-32">
        <div className="pointer-events-none absolute -left-32 top-0 h-[500px] w-[500px] rounded-full gradient-orb opacity-40 blur-3xl" />
        <div className="relative mx-auto grid max-w-[1440px] items-center gap-14 px-6 sm:px-10 lg:grid-cols-12">
          <Reveal className="lg:col-span-5">
            <span className="section-num !text-bronze-light">03 / OUR APPROACH</span>
            <h2 className="display mt-5 text-5xl sm:text-6xl lg:text-[5rem]">
              Space, light<br />and <em className="text-bronze-light">restraint</em>.
            </h2>
            <p className="mt-7 max-w-md text-sm leading-relaxed text-paper/60">
              We represent homes designed to age gracefully. No noise, no excess — just honest materials, generous proportions and a deep connection to the landscape around them.
            </p>
            <div className="mt-10 grid grid-cols-2 gap-6 border-t border-white/10 pt-8">
              <div>
                <Compass size={20} className="text-bronze-light" />
                <p className="mt-3 text-sm font-medium">Site & orientation</p>
                <p className="mt-1 text-xs leading-relaxed text-paper/50">Studied for light, breeze and privacy.</p>
              </div>
              <div>
                <ShieldCheck size={20} className="text-bronze-light" />
                <p className="mt-3 text-sm font-medium">Verified provenance</p>
                <p className="mt-1 text-xs leading-relaxed text-paper/50">Legal, title and technical due diligence.</p>
              </div>
            </div>
            <Link to="/about" className="btn-outline-light mt-10 !px-7 !py-3.5">Read our philosophy <ArrowUpRight size={14} /></Link>
          </Reveal>
          <Reveal delay={0.12} className="lg:col-span-7">
            <div className="relative">
              <img src="/images/editorial-atelier.jpg" alt="Sculptural interior staircase" className="aspect-[4/4.6] w-full rounded-[30px] object-cover" />
              <div className="glass-dark absolute -bottom-6 -left-6 hidden rounded-2xl p-5 sm:block">
                <Star size={16} className="text-bronze-light" />
                <p className="display mt-2 text-2xl">“A home should feel inevitable.”</p>
                <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.2em] text-white/50">Aurelia Design Manifesto</p>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* INTERACTIVE TABBED SHOWCASE — phenomenon inspired */}
      <section className="bg-canvas py-24 sm:py-32">
        <div className="mx-auto max-w-[1440px] px-6 sm:px-10">
          <Reveal>
            <span className="section-num">04 / WHY AURELIA</span>
            <h2 className="display mt-5 max-w-3xl text-5xl sm:text-6xl lg:text-[5rem]">
              A considered way<br />to <em className="text-bronze">acquire</em> a home.
            </h2>
          </Reveal>

          <div className="mt-14 grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              {TABS.map((t, i) => (
                <button
                  key={t.id}
                  onClick={() => setTab(i)}
                  className={`group flex w-full items-start gap-5 border-t border-line py-6 text-left transition ${tab === i ? 'border-bronze' : 'hover:border-ink/40'}`}
                >
                  <span className={`font-mono text-xs tracking-widest ${tab === i ? 'text-bronze' : 'text-muted'}`}>{t.id}</span>
                  <div className="flex-1">
                    <p className={`font-display text-3xl tracking-editorial transition ${tab === i ? 'text-ink' : 'text-ink/50 group-hover:text-ink'}`}>{t.title}</p>
                    <AnimatePresence initial={false}>
                      {tab === i && (
                        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                          <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">{t.body}</p>
                          <div className="mt-5 flex items-baseline gap-3">
                            <span className="display text-4xl text-bronze">{t.stat}</span>
                            <span className="label-micro">{t.statLabel}</span>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                  <ArrowUpRight size={16} className={`mt-2 shrink-0 transition ${tab === i ? 'rotate-45 text-bronze' : 'text-muted'}`} />
                </button>
              ))}
              <div className="border-t border-line" />
            </div>

            <div className="lg:col-span-7">
              <div className="relative h-[460px] overflow-hidden rounded-[30px] sm:h-[560px]">
                <AnimatePresence mode="wait">
                  <motion.img
                    key={tab}
                    src={TABS[tab].image}
                    alt={TABS[tab].title}
                    initial={{ opacity: 0, scale: 1.05 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
                    transition={{ duration: 0.55 }}
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                </AnimatePresence>
                <div className="absolute bottom-5 left-5 right-5 flex items-center justify-between rounded-2xl glass px-5 py-4">
                  <div>
                    <p className="label-micro !text-[9px]">Now viewing</p>
                    <p className="display mt-1 text-2xl">{TABS[tab].title}</p>
                  </div>
                  <span className="font-mono text-xs text-bronze">{TABS[tab].id} / 03</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA BAND */}
      <section className="bg-bronze py-20 text-white">
        <div className="mx-auto flex max-w-[1440px] flex-col items-start justify-between gap-8 px-6 sm:px-10 lg:flex-row lg:items-center">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-white/70">BEGIN THE CONVERSATION</p>
            <h2 className="display mt-4 text-5xl sm:text-6xl">Your next chapter<br />starts with a viewing.</h2>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/contact" className="btn-dark !bg-ink !text-paper">Arrange a private viewing <ArrowUpRight size={15} /></Link>
            <Link to="/register" className="btn-outline-light">Join the private list</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
