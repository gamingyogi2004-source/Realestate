import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard, Building2, MessageSquare, Users, Shield, ScrollText,
  Plus, Pencil, Trash2, Eye, EyeOff, Search, Menu, X, ArrowUpRight,
  CheckCircle2, AlertTriangle, ToggleLeft, ToggleRight, KeyRound,
} from 'lucide-react';
import { apiFetch, formatDate, formatPrice, titleCase } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/Toast';
import PropertyEditor from './PropertyEditor';

const TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, permission: 'analytics:read' },
  { id: 'properties', label: 'Properties', icon: Building2, permission: 'properties:read' },
  { id: 'inquiries', label: 'Inquiries', icon: MessageSquare, permission: 'inquiries:read' },
  { id: 'users', label: 'Users', icon: Users, permission: 'users:read' },
  { id: 'roles', label: 'Roles & Permissions', icon: Shield, permission: 'roles:read' },
  { id: 'audit', label: 'Audit Log', icon: ScrollText, permission: 'audit:read' },
];

export default function Dashboard() {
  const { user, can } = useAuth();
  const toast = useToast();
  const [tab, setTab] = useState('overview');
  const [sidebar, setSidebar] = useState(false);
  const [overview, setOverview] = useState(null);
  const [properties, setProperties] = useState([]);
  const [inquiries, setInquiries] = useState([]);
  const [users, setUsers] = useState([]);
  const [rolesData, setRolesData] = useState({ roles: [], permissions: [] });
  const [audit, setAudit] = useState([]);
  const [activity, setActivity] = useState({ events: [], inquiries: [] });
  const [loading, setLoading] = useState(true);
  const [editor, setEditor] = useState(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [newRole, setNewRole] = useState({ name: '', description: '' });
  const [newUser, setNewUser] = useState(null);

  const visibleTabs = TABS.filter((t) => can(t.permission));

  const loadAll = useCallback(async () => {
    setLoading(true);
    const tasks = [
      ['/api/admin/overview', setOverview],
      ['/api/admin/properties', (d) => setProperties(d.items)],
      ['/api/admin/activity', setActivity],
    ];
    if (can('inquiries:read')) tasks.push(['/api/inquiries', (d) => setInquiries(d.items)]);
    if (can('users:read')) tasks.push(['/api/admin/users', setUsers]);
    if (can('roles:read')) tasks.push(['/api/admin/roles', setRolesData]);
    if (can('audit:read')) tasks.push(['/api/admin/audit', (d) => setAudit(d.items)]);

    await Promise.all(tasks.map(async ([url, setter]) => {
      try { setter(await apiFetch(url)); } catch { /* ignore */ }
    }));
    setLoading(false);
  }, [can]);

  useEffect(() => { loadAll(); }, [loadAll]);

  const act = async (url, method, body, message) => {
    try {
      await apiFetch(url, { method, body });
      toast(message);
      loadAll();
    } catch (err) { toast(err.details?.[0]?.message || err.message, 'error'); }
  };

  const filteredProperties = properties.filter((p) => {
    const q = search.toLowerCase();
    return (statusFilter === 'all' || p.status === statusFilter)
      && (!q || `${p.title} ${p.city} ${p.slug}`.toLowerCase().includes(q));
  });

  const NavItems = () => (
    <div className="space-y-1">
      {visibleTabs.map((t) => {
        const Icon = t.icon;
        return (
          <button key={t.id} onClick={() => { setTab(t.id); setSidebar(false); }}
            className={`flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left text-sm transition ${tab === t.id ? 'bg-ink text-paper' : 'text-ink/70 hover:bg-ink/5 hover:text-ink'}`}>
            <Icon size={16} className={tab === t.id ? 'text-bronze-light' : 'text-bronze'} />
            <span className="flex-1">{t.label}</span>
            {t.id === 'inquiries' && inquiries.filter((i) => i.status === 'new').length > 0 && (
              <span className="rounded-full bg-bronze px-2 py-0.5 font-mono text-[9px] text-white">{inquiries.filter((i) => i.status === 'new').length}</span>
            )}
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="min-h-screen bg-canvas pt-16">
      <div className="mx-auto flex max-w-[1600px]">
        {/* SIDEBAR */}
        <aside className={`fixed inset-y-0 left-0 z-50 w-72 border-r border-line bg-paper p-6 pt-24 transition-transform duration-300 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${sidebar ? 'translate-x-0' : '-translate-x-full'}`}>
          <div className="mb-8 flex items-center justify-between">
            <div><p className="section-num">AURELIA</p><p className="display mt-1 text-2xl">Control Room</p></div>
            <button onClick={() => setSidebar(false)} className="lg:hidden"><X size={18} /></button>
          </div>
          <NavItems />
          <div className="mt-10 rounded-2xl bg-ink p-5 text-paper">
            <p className="label-micro !text-white/45">SIGNED IN AS</p>
            <p className="mt-2 text-sm font-medium">{user?.name}</p>
            <p className="font-mono text-[10px] uppercase tracking-widest text-bronze-light">{user?.role}</p>
            <Link to="/" className="mt-4 inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-white/60 hover:text-white">View site <ArrowUpRight size={12} /></Link>
          </div>
        </aside>

        {sidebar && <div className="fixed inset-0 z-40 bg-ink/40 lg:hidden" onClick={() => setSidebar(false)} />}

        {/* MAIN */}
        <main className="min-w-0 flex-1 px-5 py-8 sm:px-8 sm:py-10">
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button onClick={() => setSidebar(true)} className="rounded-xl border border-line bg-paper p-2.5 lg:hidden"><Menu size={18} /></button>
              <div>
                <p className="section-num">ADMINISTRATION · {titleCase(tab)}</p>
                <h1 className="display mt-1 text-4xl sm:text-5xl">{TABS.find((t) => t.id === tab)?.label}</h1>
              </div>
            </div>
            {tab === 'properties' && can('properties:create') && (
              <button onClick={() => setEditor({})} className="btn-dark !py-3"><Plus size={15} /> New residence</button>
            )}
          </div>

          {loading ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{[0,1,2,3].map((i) => <div key={i} className="h-32 animate-pulse rounded-3xl bg-ink/5" />)}</div>
          ) : (
            <>
              {/* OVERVIEW */}
              {tab === 'overview' && overview && (
                <div className="space-y-8">
                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {[
                      ['Residences', overview.stats.totalProperties, `${overview.stats.published} published`, Building2],
                      ['Inquiries', overview.stats.totalInquiries, `${overview.stats.newInquiries} awaiting response`, MessageSquare],
                      ['Total views', overview.stats.totalViews.toLocaleString(), 'across the collection', Eye],
                      ['Clients', overview.stats.totalUsers ?? '—', overview.stats.totalUsers === null ? 'restricted' : 'registered accounts', Users],
                    ].map(([label, value, sub, Icon]) => (
                      <div key={label} className="rounded-[24px] border border-line bg-paper p-6">
                        <div className="flex items-center justify-between"><span className="label-micro !text-[9px]">{label}</span><Icon size={16} className="text-bronze" /></div>
                        <p className="display mt-4 text-5xl">{value}</p>
                        <p className="mt-2 font-mono text-[10px] text-muted">{sub}</p>
                      </div>
                    ))}
                  </div>

                  <div className="grid gap-6 lg:grid-cols-12">
                    <div className="rounded-[24px] border border-line bg-paper p-7 lg:col-span-7">
                      <p className="label-micro">ACTIVITY · LAST 14 DAYS</p>
                      <div className="mt-8 flex h-48 items-end gap-2">
                        {(activity.events.length ? activity.events : [{ day: '—', count: 0 }]).map((e, i, arr) => {
                          const max = Math.max(1, ...arr.map((x) => x.count));
                          return (
                            <div key={e.day + i} className="group flex flex-1 flex-col items-center gap-2">
                              <div className="flex h-40 w-full items-end rounded-t-lg bg-canvas">
                                <div className="w-full rounded-t-lg bg-bronze/80 transition-all duration-500 group-hover:bg-bronze" style={{ height: `${Math.max(8, (e.count / max) * 100)}%` }} title={`${e.count} events`} />
                              </div>
                              <span className="font-mono text-[8px] text-muted">{e.day?.slice(5) || ''}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="rounded-[24px] border border-line bg-paper p-7 lg:col-span-5">
                      <p className="label-micro">RECENT AUDIT EVENTS</p>
                      <div className="mt-5 divide-y divide-line">
                        {overview.recentActivity.slice(0, 7).map((a) => (
                          <div key={a.id} className="flex items-start justify-between gap-3 py-3">
                            <div className="min-w-0">
                              <p className="truncate font-mono text-[10px] uppercase tracking-wider">{a.action}</p>
                              <p className="mt-0.5 truncate text-[11px] text-muted">{a.actor_email || 'System'}</p>
                            </div>
                            <span className={`shrink-0 font-mono text-[9px] ${a.status === 'failure' ? 'text-red-600' : 'text-bronze'}`}>{formatDate(a.created_at)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* PROPERTIES */}
              {tab === 'properties' && (
                <div className="rounded-[24px] border border-line bg-paper p-6">
                  <div className="mb-6 flex flex-wrap items-center gap-3">
                    <div className="relative flex-1 min-w-[200px]">
                      <Search size={15} className="absolute left-4 top-3.5 text-muted" />
                      <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search title, city, slug…" className="field !pl-10" />
                    </div>
                    <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="field !w-auto">
                      <option value="all">All statuses</option><option value="published">Published</option><option value="draft">Draft</option><option value="unpublished">Unpublished</option>
                    </select>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[820px] text-left text-sm">
                      <thead><tr className="border-b border-line font-mono text-[9px] uppercase tracking-[0.18em] text-muted">
                        <th className="pb-4">Residence</th><th className="pb-4">Type</th><th className="pb-4">Price</th><th className="pb-4">Status</th><th className="pb-4">Views</th><th className="pb-4 text-right">Actions</th>
                      </tr></thead>
                      <tbody className="divide-y divide-line">
                        {filteredProperties.map((p) => (
                          <tr key={p.id} className="hover:bg-canvas/60">
                            <td className="py-4 pr-4">
                              <div className="flex items-center gap-3">
                                <img src={p.images?.[0]} alt="" className="h-12 w-16 rounded-lg object-cover" />
                                <div><p className="font-medium">{p.title}</p><p className="font-mono text-[10px] text-muted">{p.city}{p.agent_name ? ` · ${p.agent_name}` : ''}</p></div>
                              </div>
                            </td>
                            <td className="py-4 capitalize text-xs text-muted">{p.property_type} · {p.listing_type}</td>
                            <td className="py-4 font-display text-xl">{formatPrice(p.price, p.listing_type)}</td>
                            <td className="py-4"><span className={`rounded-full px-2.5 py-1 font-mono text-[9px] uppercase tracking-wider ${p.status === 'published' ? 'bg-emerald-100 text-emerald-800' : p.status === 'draft' ? 'bg-amber-100 text-amber-800' : 'bg-ink/10 text-ink/70'}`}>{p.status}</span></td>
                            <td className="py-4 font-mono text-xs text-muted">{p.views}</td>
                            <td className="py-4">
                              <div className="flex items-center justify-end gap-1.5">
                                <Link to={`/properties/${p.slug}`} title="View" className="rounded-lg p-2 hover:bg-ink/5"><Eye size={15} /></Link>
                                {can('properties:update') && <button title="Edit" onClick={() => setEditor(p)} className="rounded-lg p-2 hover:bg-ink/5"><Pencil size={15} /></button>}
                                {can('properties:publish') && (
                                  <button title={p.status === 'published' ? 'Unpublish' : 'Publish'} onClick={() => act(`/api/admin/properties/${p.id}/status`, 'POST', { status: p.status === 'published' ? 'unpublished' : 'published' }, `Residence ${p.status === 'published' ? 'unpublished' : 'published'}`)} className="rounded-lg p-2 hover:bg-ink/5">
                                    {p.status === 'published' ? <EyeOff size={15} /> : <CheckCircle2 size={15} className="text-emerald-700" />}
                                  </button>
                                )}
                                {can('properties:delete') && <button title="Delete" onClick={() => { if (window.confirm(`Permanently delete ${p.title}?`)) act(`/api/admin/properties/${p.id}`, 'DELETE', undefined, 'Residence deleted'); }} className="rounded-lg p-2 text-red-700 hover:bg-red-50"><Trash2 size={15} /></button>}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {!filteredProperties.length && <p className="py-12 text-center text-sm text-muted">No residences found.</p>}
                  </div>
                </div>
              )}

              {/* INQUIRIES */}
              {tab === 'inquiries' && (
                <div className="rounded-[24px] border border-line bg-paper p-6">
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[820px] text-left text-sm">
                      <thead><tr className="border-b border-line font-mono text-[9px] uppercase tracking-[0.18em] text-muted">
                        <th className="pb-4">Property</th><th className="pb-4">Client</th><th className="pb-4">Message</th><th className="pb-4">Date</th><th className="pb-4">Status</th>
                      </tr></thead>
                      <tbody className="divide-y divide-line">
                        {inquiries.map((i) => (
                          <tr key={i.id}>
                            <td className="py-4 pr-4"><Link to={`/properties/${i.property_slug}`} className="font-medium hover:text-bronze">{i.property_title}</Link></td>
                            <td className="py-4 pr-4"><p className="text-xs font-medium">{i.name}</p><p className="text-[11px] text-muted">{i.email}</p></td>
                            <td className="max-w-xs py-4 pr-4 text-xs text-muted"><p className="line-clamp-2">{i.message}</p></td>
                            <td className="py-4 pr-4 font-mono text-[10px] text-muted">{formatDate(i.created_at)}</td>
                            <td className="py-4">
                              <select value={i.status} disabled={!can('inquiries:manage')}
                                onChange={(e) => act(`/api/inquiries/${i.id}/status`, 'PATCH', { status: e.target.value }, 'Inquiry status updated')}
                                className="rounded-full border border-line bg-canvas px-3 py-1.5 font-mono text-[10px] uppercase">
                                <option value="new">New</option><option value="contacted">Contacted</option><option value="closed">Closed</option>
                              </select>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {!inquiries.length && <p className="py-12 text-center text-sm text-muted">No inquiries yet.</p>}
                  </div>
                </div>
              )}

              {/* USERS */}
              {tab === 'users' && (
                <div className="rounded-[24px] border border-line bg-paper p-6">
                  <div className="mb-6 flex justify-end">{can('users:manage') && <button onClick={() => setNewUser({ name: '', email: '', password: '', roleId: rolesData.roles?.[2]?.id || rolesData.roles?.[0]?.id || '', phone: '' })} className="btn-dark !py-2.5"><Plus size={14} /> Add user</button>}</div>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[820px] text-left text-sm">
                      <thead><tr className="border-b border-line font-mono text-[9px] uppercase tracking-[0.18em] text-muted">
                        <th className="pb-4">User</th><th className="pb-4">Role</th><th className="pb-4">Status</th><th className="pb-4">Listings</th><th className="pb-4">Sessions</th><th className="pb-4">Joined</th><th className="pb-4 text-right">Actions</th>
                      </tr></thead>
                      <tbody className="divide-y divide-line">
                        {users.map((u) => (
                          <tr key={u.id}>
                            <td className="py-4 pr-4"><p className="font-medium">{u.name}</p><p className="text-[11px] text-muted">{u.email}</p></td>
                            <td className="py-4 pr-4">
                              {can('users:manage') ? (
                                <select value={u.role_id} onChange={(e) => act(`/api/admin/users/${u.id}`, 'PATCH', { roleId: Number(e.target.value) }, 'User role updated')} className="rounded-full border border-line bg-canvas px-3 py-1.5 font-mono text-[10px] uppercase">
                                  {(rolesData.roles || []).map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                                </select>
                              ) : <span className="font-mono text-[10px] uppercase">{u.role_name}</span>}
                            </td>
                            <td className="py-4 pr-4"><span className={`rounded-full px-2.5 py-1 font-mono text-[9px] uppercase ${u.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}`}>{u.is_active ? 'Active' : 'Disabled'}</span></td>
                            <td className="py-4 pr-4 font-mono text-xs">{u.property_count}</td>
                            <td className="py-4 pr-4 font-mono text-xs">{u.active_sessions}</td>
                            <td className="py-4 pr-4 font-mono text-[10px] text-muted">{formatDate(u.created_at)}</td>
                            <td className="py-4">
                              <div className="flex justify-end gap-1.5">
                                {can('users:manage') && (
                                  <>
                                    <button title={u.is_active ? 'Deactivate' : 'Activate'} onClick={() => act(`/api/admin/users/${u.id}`, 'PATCH', { isActive: !u.is_active }, 'User status updated')} className="rounded-lg p-2 hover:bg-ink/5">{u.is_active ? <ToggleRight size={18} className="text-emerald-700" /> : <ToggleLeft size={18} className="text-muted" />}</button>
                                    <button title="Delete user" onClick={() => { if (window.confirm(`Delete ${u.name}? This cannot be undone.`)) act(`/api/admin/users/${u.id}`, 'DELETE', undefined, 'User deleted'); }} className="rounded-lg p-2 text-red-700 hover:bg-red-50"><Trash2 size={15} /></button>
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* ROLES & PERMISSIONS */}
              {tab === 'roles' && (
                <div className="space-y-6">
                  {can('roles:manage') && (
                    <form onSubmit={async (e) => { e.preventDefault(); await act('/api/admin/roles', 'POST', newRole, 'Role created'); setNewRole({ name: '', description: '' }); }} className="flex flex-wrap items-end gap-3 rounded-[24px] border border-line bg-paper p-5">
                      <div className="flex-1 min-w-[180px]"><label className="label-micro mb-1.5 block">New role name</label><input required pattern="[a-z][a-z0-9_-]{1,39}" placeholder="e.g. reviewer" value={newRole.name} onChange={(e) => setNewRole({ ...newRole, name: e.target.value })} className="field" /></div>
                      <div className="flex-[2] min-w-[220px]"><label className="label-micro mb-1.5 block">Description</label><input value={newRole.description} onChange={(e) => setNewRole({ ...newRole, description: e.target.value })} placeholder="What can this role do?" className="field" /></div>
                      <button className="btn-dark !py-3"><Plus size={14} /> Create role</button>
                    </form>
                  )}
                  <div className="grid gap-6 xl:grid-cols-3">
                    {(rolesData.roles || []).map((r) => (
                      <div key={r.id} className="rounded-[24px] border border-line bg-paper p-6">
                        <div className="flex items-start justify-between">
                          <div><p className="font-mono text-[10px] uppercase tracking-widest text-bronze">{r.user_count} members</p><h3 className="display mt-1 text-3xl capitalize">{r.name.replace(/_/g, ' ')}</h3></div>
                          {r.is_system && <span className="rounded-full bg-ink/5 px-2.5 py-1 font-mono text-[9px] uppercase">System</span>}
                        </div>
                        <p className="mt-2 text-xs leading-relaxed text-muted">{r.description}</p>
                        <div className="mt-5 divide-y divide-line border-t border-line">
                          {(rolesData.permissions || []).map((perm) => {
                            const checked = r.permissionIds?.includes(perm.id);
                            return (
                              <label key={perm.id} className={`flex items-center justify-between gap-3 py-2.5 text-xs ${r.is_system || !can('roles:manage') ? 'cursor-default' : 'cursor-pointer'}`}>
                                <span><span className="font-mono text-[10px]">{perm.code}</span><span className="block text-[10px] text-muted">{perm.description}</span></span>
                                <input type="checkbox" checked={checked} disabled={r.is_system || !can('roles:manage')}
                                  onChange={(e) => {
                                    const next = e.target.checked ? [...(r.permissionIds || []), perm.id] : (r.permissionIds || []).filter((id) => id !== perm.id);
                                    act(`/api/admin/roles/${r.id}/permissions`, 'PUT', { permissionIds: next }, 'Permissions updated');
                                  }} className="h-4 w-4 shrink-0 accent-bronze" />
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* AUDIT */}
              {tab === 'audit' && (
                <div className="rounded-[24px] border border-line bg-paper p-6">
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[820px] text-left text-sm">
                      <thead><tr className="border-b border-line font-mono text-[9px] uppercase tracking-[0.18em] text-muted">
                        <th className="pb-4">Time</th><th className="pb-4">Actor</th><th className="pb-4">Action</th><th className="pb-4">Entity</th><th className="pb-4">Result</th><th className="pb-4">IP</th>
                      </tr></thead>
                      <tbody className="divide-y divide-line">
                        {audit.map((a) => (
                          <tr key={a.id} className="text-xs">
                            <td className="py-3 font-mono text-[10px] text-muted">{formatDate(a.created_at)}</td>
                            <td className="py-3">{a.actor_email || 'Anonymous'}</td>
                            <td className="py-3 font-mono text-[10px]">{a.action}</td>
                            <td className="py-3 font-mono text-[10px] text-muted">{a.entity_type} {a.entity_id ? `#${a.entity_id}` : ''}</td>
                            <td className="py-3"><span className={`inline-flex items-center gap-1 font-mono text-[9px] uppercase ${a.status === 'failure' ? 'text-red-700' : 'text-emerald-700'}`}>{a.status === 'failure' ? <AlertTriangle size={11} /> : <CheckCircle2 size={11} />}{a.status}</span></td>
                            <td className="py-3 font-mono text-[10px] text-muted">{a.ip_address}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {editor && <PropertyEditor property={editor.id ? editor : null} onClose={() => setEditor(null)} onSaved={() => { setEditor(null); loadAll(); }} />}

      {newUser && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-ink/60 backdrop-blur-sm" onClick={() => setNewUser(null)} />
          <form onSubmit={async (e) => {
            e.preventDefault();
            try { await apiFetch('/api/admin/users', { method: 'POST', body: newUser }); toast('User created'); setNewUser(null); loadAll(); }
            catch (err) { toast(err.details?.[0]?.message || err.message, 'error'); }
          }} className="relative w-full max-w-md rounded-[28px] bg-paper p-8 shadow-2xl space-y-4">
            <div className="flex items-center justify-between"><h3 className="display text-3xl">New team member</h3><button type="button" onClick={() => setNewUser(null)}><X size={18} /></button></div>
            <input required placeholder="Full name" value={newUser.name} onChange={(e) => setNewUser({ ...newUser, name: e.target.value })} className="field" />
            <input required type="email" placeholder="Email address" value={newUser.email} onChange={(e) => setNewUser({ ...newUser, email: e.target.value })} className="field" />
            <input required type="password" minLength={10} placeholder="Temporary password (10+ chars)" value={newUser.password} onChange={(e) => setNewUser({ ...newUser, password: e.target.value })} className="field" />
            <select value={newUser.roleId} onChange={(e) => setNewUser({ ...newUser, roleId: Number(e.target.value) })} className="field">
              {(rolesData.roles || []).map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select>
            <button className="btn-dark w-full !py-3"><KeyRound size={14} /> Create account</button>
          </form>
        </div>
      )}
    </div>
  );
}
