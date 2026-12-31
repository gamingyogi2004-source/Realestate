import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, KeyRound, User, Heart, Mail, Clock, ExternalLink } from 'lucide-react';
import { apiFetch, formatDate, titleCase } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';

export default function Account() {
  const { user, refresh } = useAuth();
  const toast = useToast();
  const [profile, setProfile] = useState({ name: user?.name || '', phone: user?.phone || '' });
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '' });
  const [inquiries, setInquiries] = useState([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setProfile({ name: user?.name || '', phone: user?.phone || '' });
    apiFetch('/api/inquiries/mine').then((d) => setInquiries(d.items)).catch(() => {});
  }, [user?.id]);

  const saveProfile = async (e) => {
    e.preventDefault(); setBusy(true);
    try { await apiFetch('/api/auth/profile', { method: 'PATCH', body: profile }); await refresh(); toast('Profile updated'); }
    catch (err) { toast(err.message, 'error'); }
    finally { setBusy(false); }
  };

  const changePassword = async (e) => {
    e.preventDefault(); setBusy(true);
    try {
      await apiFetch('/api/auth/change-password', { method: 'POST', body: passwords });
      setPasswords({ currentPassword: '', newPassword: '' });
      toast('Password updated. Other sessions were signed out.');
    } catch (err) { toast(err.message, 'error'); }
    finally { setBusy(false); }
  };

  return (
    <div className="mx-auto max-w-[1200px] px-6 pb-24 pt-36 sm:px-10">
      <span className="section-num">PRIVATE ACCOUNT</span>
      <h1 className="display mt-3 text-6xl sm:text-7xl">Your <em className="text-bronze">profile</em></h1>
      <p className="mt-3 text-sm text-muted">Manage your details, security settings and viewing enquiries.</p>

      <div className="mt-12 grid gap-8 lg:grid-cols-12">
        <div className="space-y-8 lg:col-span-7">
          <section className="rounded-[28px] border border-line bg-paper p-7 sm:p-9">
            <div className="flex items-center gap-2 text-bronze"><User size={16} /><span className="label-micro !text-bronze">PERSONAL DETAILS</span></div>
            <form onSubmit={saveProfile} className="mt-6 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div><label className="label-micro mb-2 block">Full name</label><input required value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} className="field" /></div>
                <div><label className="label-micro mb-2 block">Phone</label><input value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} className="field" /></div>
              </div>
              <div><label className="label-micro mb-2 block">Email (verified)</label><input value={user?.email || ''} disabled className="field opacity-60" /></div>
              <button disabled={busy} className="btn-dark !py-3">Save changes</button>
            </form>
          </section>

          <section className="rounded-[28px] border border-line bg-paper p-7 sm:p-9">
            <div className="flex items-center gap-2 text-bronze"><KeyRound size={16} /><span className="label-micro !text-bronze">SECURITY</span></div>
            <form onSubmit={changePassword} className="mt-6 space-y-4">
              <input required type="password" value={passwords.currentPassword} onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })} placeholder="Current password" className="field" autoComplete="current-password" />
              <input required type="password" minLength={10} value={passwords.newPassword} onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })} placeholder="New password (10+ chars, upper, lower, number)" className="field" autoComplete="new-password" />
              <button disabled={busy} className="btn-outline !py-3">Update password</button>
            </form>
          </section>
        </div>

        <div className="space-y-8 lg:col-span-5">
          <section className="rounded-[28px] bg-ink p-7 text-paper sm:p-9">
            <ShieldCheck size={22} className="text-bronze-light" />
            <p className="label-micro mt-4 !text-white/50">YOUR ACCESS LEVEL</p>
            <p className="display mt-2 text-4xl capitalize">{user?.role}</p>
            <p className="mt-3 text-xs leading-relaxed text-white/60">Member since {formatDate(user?.createdAt)}</p>
            <div className="mt-5 flex flex-wrap gap-2">
              {(user?.permissions || []).slice(0, 6).map((p) => (
                <span key={p} className="rounded-full border border-white/20 px-2.5 py-1 font-mono text-[9px] text-white/70">{p}</span>
              ))}
            </div>
            {(user?.role === 'admin' || user?.role === 'agent') && (
              <Link to="/dashboard" className="btn-light mt-7 w-full">Open dashboard <ExternalLink size={14} /></Link>
            )}
            <Link to="/saved" className="btn-outline-light mt-3 w-full"><Heart size={14} /> Saved residences</Link>
          </section>

          <section className="rounded-[28px] border border-line bg-paper p-7">
            <div className="flex items-center gap-2 text-bronze"><Clock size={16} /><span className="label-micro !text-bronze">YOUR ENQUIRIES</span></div>
            {inquiries.length ? (
              <div className="mt-5 space-y-4">
                {inquiries.map((i) => (
                  <div key={i.id} className="border-b border-line pb-4 last:border-0 last:pb-0">
                    <div className="flex items-start justify-between gap-2">
                      <Link to={`/properties/${i.property_slug}`} className="text-sm font-medium hover:text-bronze">{i.property_title}</Link>
                      <span className="rounded-full bg-ink/5 px-2.5 py-1 font-mono text-[9px] uppercase">{titleCase(i.status)}</span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs text-muted">{i.message}</p>
                    <p className="mt-2 font-mono text-[9px] text-muted/80">{formatDate(i.created_at)}</p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-5">
                <p className="text-sm text-muted">No enquiries yet.</p>
                <Link to="/properties" className="mt-3 inline-flex items-center gap-1 text-xs text-bronze hover:underline"><Mail size={13} /> Browse the collection</Link>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
