import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Compass, ShieldCheck, Sparkles, Gem } from 'lucide-react';
import { Reveal } from '../components/Reveal';

const PRINCIPLES = [
  ['01', 'Architectural integrity', 'We look for proportion, material honesty and light. A home should be as considered as the landscape it sits in.'],
  ['02', 'Radical discretion', 'Private viewings, verified identities and absolute confidentiality for every client and seller.'],
  ['03', 'Enduring value', 'We favour timeless design and sound provenance over speculative trends.'],
  ['04', 'Personal advisory', 'One dedicated advisor, from the first conversation through legal completion and beyond.'],
];

export default function About() {
  return (
    <div>
      <section className="relative flex min-h-[72vh] items-end overflow-hidden pt-36 pb-16">
        <img src="/images/house-courtyard.jpg" alt="Modern courtyard residence" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-obsidian/85 via-obsidian/30 to-obsidian/40" />
        <div className="relative mx-auto w-full max-w-[1440px] px-6 text-paper sm:px-10">
          <p className="font-mono text-[10px] uppercase tracking-[0.28em] text-bronze-light">OUR PHILOSOPHY</p>
          <h1 className="display mt-5 max-w-4xl text-6xl sm:text-8xl">We don't sell property.<br />We <em className="text-bronze-light">curate places</em> to live.</h1>
        </div>
      </section>

      <section className="bg-canvas py-24 sm:py-32">
        <div className="mx-auto grid max-w-[1440px] gap-14 px-6 sm:px-10 lg:grid-cols-12">
          <Reveal className="lg:col-span-5">
            <span className="section-num">01 / THE IDEA</span>
            <h2 className="display mt-5 text-5xl sm:text-6xl">Fewer doors.<br /><em className="text-bronze">Better</em> homes.</h2>
          </Reveal>
          <Reveal delay={0.1} className="space-y-5 text-[15px] leading-[1.85] text-ink/75 lg:col-span-7">
            <p>Aurelia Estates began with a simple observation: the most remarkable homes rarely look like listings. They are designed for a specific way of living — a particular angle of morning light, a courtyard that holds the evening breeze, a material palette that grows more beautiful with time.</p>
            <p>We built a practice around finding those homes and introducing them to the people who will love them. Every residence in our collection is visited in person, photographed without artifice, and documented with the care usually reserved for architecture monographs.</p>
            <p>The result is a smaller catalogue, a slower process, and a far higher probability that the home you choose feels, from the first moment, like it was always meant to be yours.</p>
          </Reveal>
        </div>
      </section>

      <section className="bg-paper py-24 sm:py-32">
        <div className="mx-auto max-w-[1440px] px-6 sm:px-10">
          <span className="section-num">02 / OUR PRINCIPLES</span>
          <div className="mt-12 grid gap-6 sm:grid-cols-2">
            {PRINCIPLES.map(([num, title, body], i) => (
              <Reveal key={num} delay={i * 0.06}>
                <div className="h-full rounded-[28px] border border-line bg-canvas p-8 sm:p-10">
                  <span className="font-mono text-xs text-bronze">{num}</span>
                  <h3 className="display mt-5 text-4xl">{title}</h3>
                  <p className="mt-4 text-sm leading-relaxed text-muted">{body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-obsidian py-24 text-paper">
        <div className="mx-auto max-w-[1440px] px-6 sm:px-10">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
            <Reveal className="lg:col-span-6">
              <span className="section-num !text-bronze-light">03 / BY THE NUMBERS</span>
              <h2 className="display mt-5 text-5xl sm:text-6xl">Measured in <em className="text-bronze-light">trust</em>.</h2>
              <p className="mt-6 max-w-md text-sm leading-relaxed text-paper/60">Our work is measured less in volume than in the long relationships that follow each acquisition.</p>
              <Link to="/contact" className="btn-light mt-9">Speak with an advisor <ArrowUpRight size={15} /></Link>
            </Reveal>
            <div className="grid grid-cols-2 gap-8 lg:col-span-6">
              {[['100%', 'Vetted in person'], ['12+', 'Years of practice'], ['€28M+', 'Represented'], ['5.0', 'Client rating']].map(([n, l]) => (
                <div key={n} className="border-t border-white/15 pt-5"><p className="display text-5xl text-bronze-light sm:text-6xl">{n}</p><p className="mt-2 label-micro !text-white/45">{l}</p></div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
