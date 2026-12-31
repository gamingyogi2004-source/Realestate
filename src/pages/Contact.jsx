import React, { useState } from 'react';
import { Send, MapPin, Mail, Clock, CheckCircle2 } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useToast } from '../components/Toast';

export default function Contact() {
  const toast = useToast();
  const [form, setForm] = useState({ name: '', email: '', phone: '', message: '' });
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await apiFetch('/api/inquiries', { method: 'POST', body: { ...form, propertyId: 1, message: form.message } });
      setSent(true);
      toast('Your message has been received');
    } catch (err) { toast(err.message, 'error'); }
    finally { setBusy(false); }
  };

  return (
    <div className="mx-auto max-w-[1440px] px-6 pb-24 pt-36 sm:px-10">
      <div className="grid gap-14 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <span className="section-num">PRIVATE ADVISORY</span>
          <h1 className="display mt-4 text-6xl sm:text-7xl">Let's <em className="text-bronze">talk</em>.</h1>
          <p className="mt-6 max-w-md text-sm leading-relaxed text-muted">Whether you are searching for a coastal retreat, an urban penthouse, or discreet representation for a residence you own, our atelier is at your disposal.</p>
          <div className="mt-12 space-y-7">
            {[
              [MapPin, 'The Atelier', 'Rua da Prata 142, 1100-415 Lisbon, Portugal'],
              [Mail, 'Direct line', 'atelier@aurelia.estates'],
              [Clock, 'Hours', 'Monday – Saturday · 09:00 – 19:00 WET'],
            ].map(([Icon, title, value]) => (
              <div key={title} className="flex gap-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ink/5 text-bronze"><Icon size={17} /></span>
                <div><p className="label-micro !text-[9px]">{title}</p><p className="mt-1 text-sm">{value}</p></div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="relative overflow-hidden rounded-[30px] bg-paper p-8 sm:p-12 shadow-[0_10px_60px_rgba(23,22,20,0.05)]">
            <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full gradient-orb opacity-60 blur-2xl" />
            {sent ? (
              <div className="relative py-16 text-center">
                <CheckCircle2 size={36} className="mx-auto text-bronze" />
                <h2 className="display mt-5 text-5xl">Message received.</h2>
                <p className="mt-3 text-sm text-muted">An advisor will respond within one business day.</p>
                <button onClick={() => setSent(false)} className="btn-outline mt-8">Send another message</button>
              </div>
            ) : (
              <form onSubmit={submit} className="relative space-y-5">
                <div className="grid gap-5 sm:grid-cols-2">
                  <div><label className="label-micro mb-2 block">Full name</label><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="field" /></div>
                  <div><label className="label-micro mb-2 block">Email</label><input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="field" /></div>
                </div>
                <div><label className="label-micro mb-2 block">Phone</label><input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="field" /></div>
                <div><label className="label-micro mb-2 block">How can we help?</label><textarea required minLength={10} rows={6} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder="Tell us about the residence you are looking for, or the one you would like to represent…" className="field resize-none" /></div>
                <button disabled={busy} className="btn-dark !px-8 !py-3.5">{busy ? 'Sending…' : 'Send message'} <Send size={15} /></button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
