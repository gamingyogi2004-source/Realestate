import React, { useState, useEffect } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, X, ArrowUpRight, LayoutDashboard, Heart, LogOut, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const links = [
  { to: '/properties', label: 'Collection' },
  { to: '/about', label: 'Philosophy' },
  { to: '/contact', label: 'Contact' },
];

export default function Navbar() {
  const { user, logout, hasRole } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleLogout = async () => {
    try { await logout(); } finally { setMenu(false); navigate('/'); }
  };

  return (
    <header className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${scrolled ? 'py-3' : 'py-5'}`}>
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8">
        <div className={`flex items-center justify-between rounded-full px-5 py-3 transition-all duration-500 sm:px-7 ${scrolled ? 'glass shadow-[0_8px_40px_rgba(23,22,20,0.08)]' : 'bg-transparent'}`}>
          <Link to="/" className="flex items-center gap-3" onClick={() => setOpen(false)}>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-ink font-display text-lg text-paper">A</span>
            <span className="font-display text-2xl tracking-editorial">Aurelia<span className="text-bronze">.</span></span>
            <span className="hidden font-mono text-[9px] uppercase tracking-[0.25em] text-muted lg:inline">Estates</span>
          </Link>

          <nav className="hidden items-center gap-9 md:flex">
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} className={({ isActive }) =>
                `text-xs uppercase tracking-[0.16em] transition-colors ${isActive ? 'text-bronze' : 'text-ink/75 hover:text-ink'}`}>
                {l.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            {user ? (
              <div className="relative">
                <button onClick={() => setMenu(!menu)} className="flex items-center gap-2 rounded-full border border-line bg-paper/80 py-1.5 pl-1.5 pr-4 text-xs font-medium text-ink transition hover:border-ink/40">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ink font-mono text-[10px] text-paper">
                    {user.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()}
                  </span>
                  <span className="max-w-[110px] truncate">{user.name.split(' ')[0]}</span>
                </button>
                <AnimatePresence>
                  {menu && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8, scale: 0.98 }}
                      transition={{ duration: 0.18 }}
                      className="absolute right-0 mt-3 w-60 rounded-2xl glass p-2 shadow-2xl"
                    >
                      <div className="border-b border-line/70 px-3 py-2.5">
                        <p className="truncate text-sm font-medium">{user.name}</p>
                        <p className="truncate font-mono text-[10px] uppercase tracking-wider text-muted">{user.role}</p>
                      </div>
                      <div className="py-1">
                        {hasRole('admin', 'agent') && (
                          <Link to="/dashboard" onClick={() => setMenu(false)} className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs hover:bg-ink/5">
                            <LayoutDashboard size={14} /> Dashboard
                          </Link>
                        )}
                        <Link to="/saved" onClick={() => setMenu(false)} className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs hover:bg-ink/5">
                          <Heart size={14} /> Saved residences
                        </Link>
                        <Link to="/account" onClick={() => setMenu(false)} className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs hover:bg-ink/5">
                          <User size={14} /> Account & security
                        </Link>
                        <button onClick={handleLogout} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs text-red-700 hover:bg-red-50">
                          <LogOut size={14} /> Sign out
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <>
                <Link to="/login" className="px-3 text-xs uppercase tracking-[0.14em] text-ink/75 transition hover:text-ink">Sign in</Link>
                <Link to="/register" className="btn-dark !py-2.5 !px-5">
                  Private access <ArrowUpRight size={13} />
                </Link>
              </>
            )}
          </div>

          <button className="md:hidden rounded-full p-2 text-ink" onClick={() => setOpen(!open)} aria-label="Toggle menu">
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.25 }} className="mx-4 mt-3 rounded-3xl glass p-6 shadow-2xl md:hidden"
          >
            <nav className="flex flex-col gap-1">
              {links.map((l) => (
                <Link key={l.to} to={l.to} onClick={() => setOpen(false)} className="rounded-xl px-3 py-3 font-display text-3xl tracking-editorial">{l.label}</Link>
              ))}
              {user && hasRole('admin', 'agent') && (
                <Link to="/dashboard" onClick={() => setOpen(false)} className="rounded-xl px-3 py-3 font-display text-3xl tracking-editorial">Dashboard</Link>
              )}
            </nav>
            <div className="mt-5 flex flex-col gap-2 border-t border-line pt-5">
              {user ? (
                <>
                  <p className="label-micro px-1">{user.name} · {user.role}</p>
                  <Link to="/saved" onClick={() => setOpen(false)} className="btn-outline">Saved residences</Link>
                  <Link to="/account" onClick={() => setOpen(false)} className="btn-outline">Account & security</Link>
                  <button onClick={() => { setOpen(false); handleLogout(); }} className="btn-dark">Sign out</button>
                </>
              ) : (
                <>
                  <Link to="/login" onClick={() => setOpen(false)} className="btn-outline">Sign in</Link>
                  <Link to="/register" onClick={() => setOpen(false)} className="btn-dark">Create account</Link>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
