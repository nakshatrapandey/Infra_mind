'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
    LayoutDashboard, Ticket, Building2, Settings, LogOut,
    Search, Eye, CheckCircle2, Clock4, AlertTriangle,
    RefreshCw, ChevronDown, Bell, TrendingUp, Users, X,
    Shield, Sun, Moon, Download, Trash2, User, Zap,
} from 'lucide-react';
import { useTheme } from 'next-themes';
import { useAuth } from '@/context/AuthContext';
import { auth, db } from '@/lib/firebase';
import { signOut } from 'firebase/auth';
import { collection, query, where, getDocs, updateDoc, doc } from 'firebase/firestore';
import { useRouter } from 'next/navigation';

// ─── TYPES ──────────────────────────────────────────────────
type Status = 'Open' | 'In Progress' | 'Resolved' | 'Escalated' | 'Closed';
type Priority = 'High' | 'Medium' | 'Low';

interface TicketItem {
    _id: string; category: string; department: string; priority: Priority;
    description: string; created_at: string; status: Status; image_url: string; user_id: string;
}

// ─── MOCK DATA ───────────────────────────────────────────────
const MOCK_TICKETS: TicketItem[] = [];

const DEPARTMENTS = ['Electrical', 'Civil', 'Housekeeping', 'IT', 'Grounds'];

// ─── HELPERS ────────────────────────────────────────────────
const priorityConfig: Record<Priority, { bg: string; text: string; dot: string }> = {
    High: { bg: 'bg-red-50 dark:bg-red-900/20', text: 'text-red-600 dark:text-red-400', dot: 'bg-red-500' },
    Medium: { bg: 'bg-amber-50 dark:bg-amber-900/20', text: 'text-amber-600 dark:text-amber-400', dot: 'bg-amber-500' },
    Low: { bg: 'bg-green-50 dark:bg-green-900/20', text: 'text-green-600 dark:text-green-400', dot: 'bg-green-500' },
};

const statusConfig: Record<Status, { bg: string; text: string }> = {
    Open: { bg: 'bg-blue-50 dark:bg-blue-900/20', text: 'text-blue-600 dark:text-blue-400' },
    'In Progress': { bg: 'bg-amber-50 dark:bg-amber-900/20', text: 'text-amber-600 dark:text-amber-400' },
    Resolved: { bg: 'bg-green-50 dark:bg-green-900/20', text: 'text-green-600 dark:text-green-400' },
    Escalated: { bg: 'bg-red-50 dark:bg-red-900/20', text: 'text-red-600 dark:text-red-400' },
    Closed: { bg: 'bg-gray-50 dark:bg-gray-900/20', text: 'text-gray-600 dark:text-gray-400' },
};

const relativeTime = (iso: string) => {
    if (!iso) return 'Unknown';
    const diff = (Date.now() - new Date(iso).getTime()) / 1000;
    if (diff < 60) return 'just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    return `${Math.floor(diff / 3600)}h ago`;
};

function PriorityBadge({ priority }: { priority: Priority }) {
    const c = priorityConfig[priority] || priorityConfig['Medium'];
    return <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${c.bg} ${c.text}`}><span className={`w-1.5 h-1.5 rounded-full ${c.dot}`} />{priority}</span>;
}

function StatusBadge({ status }: { status: Status }) {
    const c = statusConfig[status] || statusConfig['Open'];
    return <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold ${c.bg} ${c.text}`}>{status}</span>;
}


// ─── TICKET MODAL ────────────────────────────────────────────
function TicketModal({ ticket, onClose, onUpdate }: { ticket: TicketItem; onClose: () => void; onUpdate: (id: string, status: Status, notes: string) => void }) {
    const [status, setStatus] = useState<Status>(ticket.status);
    const [notes, setNotes] = useState('');

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <div className="bg-white dark:bg-[#0F1629] border border-gray-100 dark:border-white/10 rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                <div className="flex items-center justify-between p-6 border-b border-gray-100 dark:border-white/10">
                    <div>
                        <h2 className="text-lg font-bold text-[#0F172A] dark:text-white">Ticket {ticket._id.slice(-6)}</h2>
                        <p className="text-sm text-[#94A3B8]">{ticket.category} · {ticket.department}</p>
                    </div>
                    <button onClick={onClose} className="p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-white/10 text-[#94A3B8] cursor-pointer"><X className="w-5 h-5" /></button>
                </div>
                <div className="p-6 space-y-5">
                    {ticket.image_url && (
                        <div className="w-full aspect-video rounded-2xl overflow-hidden bg-gray-100 dark:bg-gray-800">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={ticket.image_url} alt="Issue" className="w-full h-full object-contain" />
                        </div>
                    )}
                    <div className="bg-blue-50/60 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-500/20 rounded-2xl p-5">
                        <p className="text-xs font-semibold text-[#0369A1] dark:text-[#38bdf8] uppercase tracking-wider mb-3">🤖 AI Classification</p>
                        <div className="grid grid-cols-3 gap-4">
                            <div><p className="text-xs text-[#94A3B8] mb-1">Category</p><p className="text-sm font-semibold text-[#0F172A] dark:text-white">{ticket.category}</p></div>
                            <div><p className="text-xs text-[#94A3B8] mb-1">Department</p><p className="text-sm font-semibold text-[#0F172A] dark:text-white">{ticket.department}</p></div>
                            <div><p className="text-xs text-[#94A3B8] mb-1">Priority</p><PriorityBadge priority={ticket.priority} /></div>
                        </div>
                    </div>
                    <div>
                        <p className="text-xs font-semibold text-[#94A3B8] uppercase tracking-wider mb-2">Description</p>
                        <p className="text-sm text-[#334155] dark:text-[#CBD5E1] leading-relaxed">{ticket.description}</p>
                    </div>
                    <div className="grid grid-cols-2 gap-4 text-xs text-[#94A3B8]">
                        <p>Submitted: <span className="text-[#334155] dark:text-[#CBD5E1] font-medium">{new Date(ticket.created_at).toLocaleString()}</span></p>
                        <p>User: <span className="font-mono text-[#334155] dark:text-[#CBD5E1]">{ticket.user_id}</span></p>
                    </div>
                    <div className="border-t border-gray-100 dark:border-white/10 pt-5 space-y-4">
                        <div>
                            <label className="text-xs font-semibold text-[#94A3B8] uppercase tracking-wider block mb-2">Update Status</label>
                            <select value={status} onChange={e => setStatus(e.target.value as Status)}
                                className="w-full bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl px-4 py-2.5 text-sm text-[#0F172A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0369A1]/30 cursor-pointer">
                                <option value="Open">Open</option>
                                <option value="In Progress">In Progress</option>
                                <option value="Resolved">Resolved</option>
                            </select>
                        </div>
                        <div>
                            <label className="text-xs font-semibold text-[#94A3B8] uppercase tracking-wider block mb-2">Admin Notes (optional)</label>
                            <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={3}
                                placeholder="Add notes for the maintenance team..."
                                className="w-full bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl px-4 py-3 text-sm text-[#0F172A] dark:text-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#0369A1]/30 resize-none" />
                        </div>
                        <div className="flex gap-3">
                            <button onClick={() => { onUpdate(ticket._id, status, notes); onClose(); }}
                                className="flex-1 bg-gradient-to-r from-[#0369A1] to-[#0ea5e9] text-white font-semibold py-3 rounded-xl shadow-[0_4px_12px_rgba(3,105,161,0.25)] hover:shadow-[0_6px_20px_rgba(3,105,161,0.4)] cursor-pointer text-sm transition-all">
                                Update Ticket
                            </button>
                            <button onClick={onClose} className="px-6 py-3 rounded-xl border border-gray-200 dark:border-white/10 text-[#334155] dark:text-[#94A3B8] hover:bg-gray-50 dark:hover:bg-white/5 transition-colors cursor-pointer text-sm">
                                Cancel
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

// ─── OVERVIEW ────────────────────────────────────────────────
function OverviewPage({ tickets }: { tickets: TicketItem[] }) {
    const open = tickets.filter(t => t.status === 'Open').length;
    const inProgress = tickets.filter(t => t.status === 'In Progress').length;
    const resolved = tickets.filter(t => t.status === 'Resolved').length;

    const stats = [
        { label: 'Total Tickets', value: tickets.length, icon: <Ticket className="w-5 h-5" />, light: 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400' },
        { label: 'Open', value: open, icon: <Bell className="w-5 h-5" />, light: 'bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400' },
        { label: 'In Progress', value: inProgress, icon: <Clock4 className="w-5 h-5" />, light: 'bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400' },
        { label: 'Resolved', value: resolved, icon: <CheckCircle2 className="w-5 h-5" />, light: 'bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400' },
    ];

    const deptLoad = DEPARTMENTS.map(d => ({
        name: d, open: tickets.filter(t => t.department === d && t.status !== 'Resolved').length, total: tickets.filter(t => t.department === d).length,
    })).sort((a, b) => b.open - a.open);

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
                {stats.map((s, i) => (
                    <div key={i} className="bg-white dark:bg-white/5 border border-gray-100 dark:border-white/10 rounded-2xl p-5 flex items-center gap-4 shadow-sm hover:shadow-md transition-shadow">
                        <div className={`p-3 rounded-xl ${s.light}`}>{s.icon}</div>
                        <div><p className="text-2xl font-bold text-[#0F172A] dark:text-white">{s.value}</p><p className="text-xs text-[#94A3B8]">{s.label}</p></div>
                    </div>
                ))}
            </div>
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                <div className="bg-white dark:bg-white/5 border border-gray-100 dark:border-white/10 rounded-2xl p-5 shadow-sm">
                    <h3 className="font-bold text-[#0F172A] dark:text-white mb-4 flex items-center gap-2"><TrendingUp className="w-4 h-4 text-[#0369A1] dark:text-[#38bdf8]" />Recent Submissions</h3>
                    <div className="space-y-3">
                        {tickets.slice(0, 5).map(t => (
                            <div key={t._id} className="flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 dark:hover:bg-white/5 transition-colors">
                                <div className="flex-1 min-w-0"><p className="text-sm font-medium text-[#0F172A] dark:text-white truncate">{t.category}</p><p className="text-xs text-[#94A3B8] truncate">{t.description}</p></div>
                                <div className="shrink-0 flex flex-col items-end gap-1"><PriorityBadge priority={t.priority} /><span className="text-xs text-[#94A3B8]">{relativeTime(t.created_at)}</span></div>
                            </div>
                        ))}
                    </div>
                </div>
                <div className="bg-white dark:bg-white/5 border border-gray-100 dark:border-white/10 rounded-2xl p-5 shadow-sm">
                    <h3 className="font-bold text-[#0F172A] dark:text-white mb-4 flex items-center gap-2"><Users className="w-4 h-4 text-[#0369A1] dark:text-[#38bdf8]" />Department Workload</h3>
                    <div className="space-y-3">
                        {deptLoad.map(d => (
                            <div key={d.name}>
                                <div className="flex items-center justify-between mb-1">
                                    <span className="text-sm font-medium text-[#0F172A] dark:text-white">{d.name}</span>
                                    <span className="text-xs text-[#94A3B8]">{d.open} open / {d.total} total</span>
                                </div>
                                <div className="w-full h-2 bg-gray-100 dark:bg-white/10 rounded-full overflow-hidden">
                                    <div className="h-full bg-gradient-to-r from-[#0369A1] to-[#0ea5e9] rounded-full" style={{ width: d.total ? `${(d.open / d.total) * 100}%` : '0%' }} />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
            <div className="bg-white dark:bg-white/5 border border-gray-100 dark:border-white/10 rounded-2xl p-5 shadow-sm flex flex-wrap items-center gap-4">
                <p className="text-sm font-semibold text-[#0F172A] dark:text-white">Priority Breakdown</p>
                {(['High', 'Medium', 'Low'] as Priority[]).map(p => {
                    const count = tickets.filter(t => t.priority === p).length;
                    const c = priorityConfig[p];
                    return <span key={p} className={`px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 ${c.bg} ${c.text}`}><span className={`w-2 h-2 rounded-full ${c.dot}`} />{count} {p}</span>;
                })}
                <div className="flex-1 min-w-32 h-2.5 bg-gray-100 dark:bg-white/10 rounded-full overflow-hidden flex">
                    {(['High', 'Medium', 'Low'] as Priority[]).map(p => {
                        const pct = tickets.length ? (tickets.filter(t => t.priority === p).length / tickets.length) * 100 : 0;
                        const colors = { High: 'bg-red-500', Medium: 'bg-amber-400', Low: 'bg-green-500' };
                        return <div key={p} className={`h-full ${colors[p]}`} style={{ width: `${pct}%` }} />;
                    })}
                </div>
            </div>
        </div>
    );
}

// ─── ALL TICKETS ─────────────────────────────────────────────
function AllTicketsPage({ tickets, onView, deptFilter }: { tickets: TicketItem[]; onView: (t: TicketItem) => void; deptFilter: string }) {
    const [search, setSearch] = useState('');
    const [filterStatus, setFilterStatus] = useState<string>('All');
    const [filterPriority, setFilterPriority] = useState<string>('All');
    const [filterDept, setFilterDept] = useState<string>(deptFilter);

    const filtered = tickets.filter(t => {
        const matchSearch = t._id.toLowerCase().includes(search.toLowerCase()) || t.description.toLowerCase().includes(search.toLowerCase()) || t.category.toLowerCase().includes(search.toLowerCase());
        const matchStatus = filterStatus === 'All' || t.status === filterStatus;
        const matchPriority = filterPriority === 'All' || t.priority === filterPriority;
        const matchDept = filterDept === 'All' || t.department === filterDept;
        return matchSearch && matchStatus && matchPriority && matchDept;
    });

    const SelectFilter = ({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: string[] }) => (
        <div className="relative">
            <select value={value} onChange={e => onChange(e.target.value)}
                className="appearance-none bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl pl-3 pr-8 py-2 text-sm text-[#334155] dark:text-[#CBD5E1] focus:outline-none cursor-pointer">
                <option value="All">{label}: All</option>
                {options.map(o => <option key={o} value={o}>{o}</option>)}
            </select>
            <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#94A3B8] pointer-events-none" />
        </div>
    );

    return (
        <div className="space-y-5">
            <div className="bg-white dark:bg-white/5 border border-gray-100 dark:border-white/10 rounded-2xl p-4 flex flex-wrap items-center gap-3 shadow-sm">
                <div className="relative flex-1 min-w-48">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#94A3B8]" />
                    <input type="text" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search tickets..."
                        className="w-full bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl pl-9 pr-4 py-2 text-sm text-[#0F172A] dark:text-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#0369A1]/20" />
                </div>
                <SelectFilter label="Status" value={filterStatus} onChange={setFilterStatus} options={['Open', 'In Progress', 'Resolved']} />
                <SelectFilter label="Priority" value={filterPriority} onChange={setFilterPriority} options={['High', 'Medium', 'Low']} />
                <SelectFilter label="Dept" value={filterDept} onChange={setFilterDept} options={DEPARTMENTS} />
                <span className="text-xs text-[#94A3B8] ml-auto">{filtered.length} tickets</span>
            </div>
            <div className="bg-white dark:bg-white/5 border border-gray-100 dark:border-white/10 rounded-2xl shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="border-b border-gray-100 dark:border-white/10 text-left">
                                {['Ticket', 'Category / Dept', 'Priority', 'Description', 'Status', 'Time', ''].map(h => (
                                    <th key={h} className="px-5 py-3.5 text-xs font-semibold text-[#94A3B8] uppercase tracking-wider">{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50 dark:divide-white/5">
                            {filtered.length === 0
                                ? <tr><td colSpan={7} className="text-center py-16 text-[#94A3B8]">No tickets match your filters.</td></tr>
                                : filtered.map(t => (
                                    <tr key={t._id} className="hover:bg-gray-50/60 dark:hover:bg-white/5 transition-colors">
                                        <td className="px-5 py-4">
                                            <div className="flex items-center gap-3">
                                                <span className="font-mono text-xs font-semibold text-[#0369A1] dark:text-[#38bdf8]">{t._id.slice(-6)}</span>
                                            </div>
                                        </td>
                                        <td className="px-5 py-4"><p className="font-medium text-[#0F172A] dark:text-white">{t.category}</p><p className="text-xs text-[#94A3B8]">{t.department}</p></td>
                                        <td className="px-5 py-4"><PriorityBadge priority={t.priority} /></td>
                                        <td className="px-5 py-4 max-w-56"><p className="text-[#334155] dark:text-[#CBD5E1] line-clamp-2 text-xs leading-relaxed">{t.description}</p></td>
                                        <td className="px-5 py-4"><StatusBadge status={t.status} /></td>
                                        <td className="px-5 py-4 text-xs text-[#94A3B8] whitespace-nowrap">{relativeTime(t.created_at)}</td>
                                        <td className="px-5 py-4">
                                            <button onClick={() => onView(t)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-900/20 text-[#0369A1] dark:text-[#38bdf8] text-xs font-semibold hover:bg-blue-100 dark:hover:bg-blue-900/40 transition-colors cursor-pointer">
                                                <Eye className="w-3.5 h-3.5" /> View
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}

// ─── DEPARTMENTS ─────────────────────────────────────────────
function DepartmentsPage({ tickets, onFilterDept }: { tickets: TicketItem[]; onFilterDept: (dept: string) => void }) {
    const deptColors: Record<string, string> = { Electrical: 'from-yellow-500 to-orange-500', Civil: 'from-blue-500 to-cyan-500', Housekeeping: 'from-green-500 to-emerald-500', IT: 'from-violet-500 to-purple-500', Grounds: 'from-lime-500 to-green-500' };
    return (
        <div className="grid grid-cols-2 xl:grid-cols-3 gap-5">
            {DEPARTMENTS.map(dept => {
                const dt = tickets.filter(t => t.department === dept);
                const open = dt.filter(t => t.status === 'Open').length;
                const inProg = dt.filter(t => t.status === 'In Progress').length;
                const resolved = dt.filter(t => t.status === 'Resolved').length;
                const high = dt.filter(t => t.priority === 'High').length;
                return (
                    <div key={dept} onClick={() => onFilterDept(dept)}
                        className="bg-white dark:bg-white/5 border border-gray-100 dark:border-white/10 rounded-2xl p-6 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer group">
                        <div className={`inline-flex p-3 rounded-xl bg-gradient-to-br ${deptColors[dept]} text-white shadow-md mb-5 group-hover:scale-110 transition-transform`}>
                            <Building2 className="w-6 h-6" />
                        </div>
                        <h3 className="text-base font-bold text-[#0F172A] dark:text-white mb-4">{dept}</h3>
                        <div className="grid grid-cols-3 gap-2 text-center">
                            {[['Open', open, 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400'], ['Active', inProg, 'bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400'], ['Done', resolved, 'bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400']].map(([label, count, cls]) => (
                                <div key={label as string} className={`rounded-xl p-2 ${cls as string}`}>
                                    <p className="text-lg font-bold">{count as number}</p>
                                    <p className="text-xs opacity-70">{label as string}</p>
                                </div>
                            ))}
                        </div>
                        {high > 0 && <div className="mt-3 flex items-center gap-1.5 text-xs text-red-500 font-medium"><AlertTriangle className="w-3.5 h-3.5" />{high} High Priority</div>}
                    </div>
                );
            })}
        </div>
    );
}

// ─── SUBSCRIPTIONS ──────────────────────────────────────────
function SubscriptionsPage() {
    const plans = [
        {
            name: 'Free',
            price: '₹0',
            period: '/mo',
            features: ['50 complaints / mo', 'Basic AI classification', 'Email support', '7-day ticket history'],
            colors: 'from-slate-400 to-slate-600',
            button: 'Current Plan',
            current: true
        },
        {
            name: 'Pro',
            price: '₹999',
            period: '/mo',
            features: ['Unlimited complaints', 'Advanced AI Engine', '24/7 Priority support', 'Full analytics history', 'Custom SLA configs'],
            colors: 'from-[#0369A1] to-[#0ea5e9]',
            button: 'Upgrade to Pro',
            popular: true
        },
        {
            name: 'Enterprise',
            price: '₹4,999',
            period: '/mo',
            features: ['Multi-campus support', 'Dedicated AI clusters', 'On-premise deployment', 'API access (Webhooks)', 'White-label interface'],
            colors: 'from-[#6366f1] to-[#8b5cf6]',
            button: 'Contact Sales'
        }
    ];

    return (
        <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {plans.map((plan, i) => (
                    <div key={plan.name} className={`relative bg-white dark:bg-white/5 border rounded-3xl p-8 flex flex-col transition-all overflow-hidden ${plan.popular ? 'border-[#0369A1] dark:border-[#38bdf8] shadow-xl md:scale-105 z-10' : 'border-gray-100 dark:border-white/10 shadow-sm'}`}>
                        {plan.popular && (
                            <div className="absolute top-0 right-0">
                                <div className="bg-[#0369A1] text-[10px] font-bold uppercase tracking-widest text-white px-4 py-1.5 rounded-bl-xl">
                                    Most Popular
                                </div>
                            </div>
                        )}
                        <div className={`w-12 h-12 rounded-2xl mb-6 bg-gradient-to-br ${plan.colors} flex items-center justify-center text-white shadow-lg`}>
                            <Zap className="w-6 h-6" />
                        </div>
                        <h3 className="text-xl font-bold text-[#0F172A] dark:text-white mb-1">{plan.name}</h3>
                        <div className="flex items-baseline gap-1 mb-8">
                            <span className="text-3xl font-black text-[#0F172A] dark:text-white tracking-tight">{plan.price}</span>
                            <span className="text-sm text-[#94A3B8] font-medium">{plan.period}</span>
                        </div>
                        <div className="space-y-4 mb-10 flex-1">
                            {plan.features.map(f => (
                                <div key={f} className="flex items-center gap-3 text-sm text-[#334155] dark:text-[#CBD5E1]">
                                    <CheckCircle2 className="w-4 h-4 text-[#0369A1] dark:text-[#38bdf8] shrink-0" />
                                    <span>{f}</span>
                                </div>
                            ))}
                        </div>
                        <button disabled={plan.current} className={`w-full py-3.5 rounded-xl font-semibold text-sm transition-all cursor-pointer ${plan.current ? 'bg-gray-100 dark:bg-white/10 text-gray-400 cursor-default' : plan.popular ? 'bg-gradient-to-r from-[#0369A1] to-[#0ea5e9] text-white shadow-[0_4px_12px_rgba(3,105,161,0.25)] hover:shadow-[0_6px_20px_rgba(3,105,161,0.4)]' : 'border border-gray-200 dark:border-white/10 text-[#334155] dark:text-[#94A3B8] hover:bg-gray-50 dark:hover:bg-white/5'}`}>
                            {plan.button}
                        </button>
                    </div>
                ))}
            </div>
            <div className="bg-[#f0f9ff]/50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-500/20 rounded-2xl p-6 flex flex-col md:flex-row items-center justify-between gap-6 shadow-sm">
                <div className="flex items-center gap-4 text-center md:text-left">
                    <div className="p-3 rounded-xl bg-white dark:bg-white/5 border border-blue-100 dark:border-white/10 shadow-sm text-[#0369A1] dark:text-[#38bdf8]">
                        <Shield className="w-6 h-6" />
                    </div>
                    <div>
                        <h4 className="text-sm font-bold text-[#0F172A] dark:text-white mb-0.5">Secure Razorpay Integration</h4>
                        <p className="text-xs text-[#94A3B8]">Payments are secured by 256-bit SSL encryption.</p>
                    </div>
                </div>
                <div className="flex items-center gap-6 opacity-40 grayscale select-none">
                    <span className="text-[10px] font-bold tracking-widest text-[#94A3B8] uppercase">UPI · CARDS · NETBANKING</span>
                </div>
            </div>
        </div>
    );
}

// ─── SETTINGS ────────────────────────────────────────────────
function SettingsPage() {
    const { user } = useAuth();
    const adminEmail = user?.email || 'admin@msrit.edu';
    const { theme, setTheme } = useTheme();
    const [notifications, setNotifications] = useState({ email: true, highPriority: true, resolved: false });
    const [autoAssign, setAutoAssign] = useState(true);
    const [slaHours, setSlaHours] = useState({ High: 4, Medium: 24, Low: 72 });
    const [saved, setSaved] = useState(false);

    // Team Invite State
    const [inviteEmail, setInviteEmail] = useState('');
    const [inviteStatus, setInviteStatus] = useState('');
    const [isInviting, setIsInviting] = useState(false);

    const handleInviteAdmin = async () => {
        if (!inviteEmail) return;
        setIsInviting(true);
        setInviteStatus('Locating user...');
        try {
            const q = query(collection(db, 'users'), where("email", "==", inviteEmail));
            const querySnapshot = await getDocs(q);
            if (querySnapshot.empty) {
                setInviteStatus("User not found. They must register first.");
            } else {
                querySnapshot.forEach(async (docSnap) => {
                    await updateDoc(doc(db, 'users', docSnap.id), { role: 'admin' });
                });
                setInviteStatus("Success! User promoted to Admin.");
                setInviteEmail('');
            }
        } catch (err) {
            console.error(err);
            setInviteStatus("Error promoting user.");
        }
        setIsInviting(false);
        setTimeout(() => setInviteStatus(''), 4000);
    };

    const handleSave = () => {
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
        // TODO: POST /api/admin/settings
    };

    const Toggle = ({ value, onChange, id }: { value: boolean; onChange: () => void; id: string }) => (
        <button id={id} onClick={onChange} className={`relative inline-flex h-6 w-11 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none ${value ? 'bg-[#0369A1]' : 'bg-gray-200 dark:bg-gray-700'}`}>
            <span className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-md transition-transform duration-200 ${value ? 'translate-x-5' : 'translate-x-0'}`} />
        </button>
    );

    const cards = [
        {
            title: 'Team Management', icon: <Users className="w-5 h-5" />, content: (
                <div className="space-y-4">
                    <div>
                        <p className="text-sm font-medium text-[#0F172A] dark:text-white">Invite Administrator</p>
                        <p className="text-xs text-[#94A3B8] mb-3">Elevate an existing user's role to Administrator. Users must create an account first.</p>
                        <div className="flex gap-2">
                            <input
                                type="email"
                                value={inviteEmail}
                                onChange={(e) => setInviteEmail(e.target.value)}
                                placeholder="colleague@university.edu"
                                className="flex-1 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl px-4 py-2 text-sm text-[#0F172A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0369A1]/20"
                            />
                            <button
                                onClick={handleInviteAdmin}
                                disabled={!inviteEmail || isInviting}
                                className="px-5 py-2 bg-[#0369A1] hover:bg-[#0284c7] text-white rounded-xl text-sm font-medium transition-colors disabled:opacity-50 cursor-pointer"
                            >
                                {isInviting ? 'Inviting...' : 'Promote'}
                            </button>
                        </div>
                        {inviteStatus && (
                            <p className={`text-xs mt-2 font-medium ${inviteStatus.includes('Error') || inviteStatus.includes('not found') ? 'text-red-500' : 'text-green-500'}`}>
                                {inviteStatus}
                            </p>
                        )}
                    </div>
                </div>
            )
        },
        {
            title: 'Admin Profile', icon: <User className="w-5 h-5" />, content: (
                <div className="space-y-3">
                    <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-white/5 rounded-xl">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#0369A1] to-[#0ea5e9] flex items-center justify-center text-white font-bold text-sm">{adminEmail.charAt(0).toUpperCase()}</div>
                        <div><p className="text-sm font-semibold text-[#0F172A] dark:text-white">Administrator</p><p className="text-xs text-[#94A3B8]">{adminEmail}</p></div>
                    </div>
                </div>
            ),
        },
        {
            title: 'Appearance', icon: theme === 'dark' ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />, content: (
                <div className="flex items-center justify-between">
                    <div>
                        <p className="text-sm font-medium text-[#0F172A] dark:text-white">Dark Mode</p>
                        <p className="text-xs text-[#94A3B8]">Toggle between light and dark theme</p>
                    </div>
                    <Toggle id="dark-mode" value={theme === 'dark'} onChange={() => setTheme(theme === 'dark' ? 'light' : 'dark')} />
                </div>
            ),
        },
        {
            title: 'Notifications', icon: <Bell className="w-5 h-5" />, content: (
                <div className="space-y-4">
                    {[
                        { label: 'Email alerts for new tickets', sub: 'Get an email whenever a ticket is submitted', key: 'email' },
                        { label: 'High Priority alerts only', sub: 'Only notify for tickets marked High Priority', key: 'highPriority' },
                        { label: 'Resolved ticket summary', sub: 'Daily digest of resolved tickets', key: 'resolved' },
                    ].map(item => (
                        <div key={item.key} className="flex items-center justify-between">
                            <div><p className="text-sm font-medium text-[#0F172A] dark:text-white">{item.label}</p><p className="text-xs text-[#94A3B8]">{item.sub}</p></div>
                            <Toggle id={item.key} value={notifications[item.key as keyof typeof notifications]} onChange={() => setNotifications(n => ({ ...n, [item.key]: !n[item.key as keyof typeof notifications] }))} />
                        </div>
                    ))}
                </div>
            ),
        },
        {
            title: 'SLA Targets (hours)', icon: <Clock4 className="w-5 h-5" />, content: (
                <div className="space-y-3">
                    <p className="text-xs text-[#94A3B8]">Set the maximum hours allowed to resolve tickets by priority.</p>
                    {(['High', 'Medium', 'Low'] as Priority[]).map(p => {
                        const c = priorityConfig[p];
                        return (
                            <div key={p} className="flex items-center gap-3">
                                <span className={`w-24 text-xs font-semibold px-2.5 py-1 rounded-full flex items-center gap-1.5 ${c.bg} ${c.text}`}><span className={`w-1.5 h-1.5 rounded-full ${c.dot}`} />{p}</span>
                                <input type="number" min={1} value={slaHours[p]} onChange={e => setSlaHours(s => ({ ...s, [p]: parseInt(e.target.value) }))}
                                    className="w-24 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-lg px-3 py-1.5 text-sm text-[#0F172A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0369A1]/20" />
                                <span className="text-xs text-[#94A3B8]">hours</span>
                            </div>
                        );
                    })}
                </div>
            ),
        },
        {
            title: 'Auto-Assignment', icon: <Shield className="w-5 h-5" />, content: (
                <div className="flex items-center justify-between">
                    <div>
                        <p className="text-sm font-medium text-[#0F172A] dark:text-white">AI Auto-Assignment</p>
                        <p className="text-xs text-[#94A3B8]">Automatically route tickets to the correct department using AI classification</p>
                    </div>
                    <Toggle id="auto-assign" value={autoAssign} onChange={() => setAutoAssign(v => !v)} />
                </div>
            ),
        },
        {
            title: 'Data & Export', icon: <Download className="w-5 h-5" />, content: (
                <div className="space-y-3">
                    <p className="text-xs text-[#94A3B8]">Export your ticket data for reporting or backup purposes.</p>
                    <div className="flex gap-3">
                        <button onClick={() => alert('CSV export coming soon! Connect to Person 2\'s backend.')}
                            className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-white/10 text-sm font-medium text-[#334155] dark:text-[#CBD5E1] hover:bg-gray-50 dark:hover:bg-white/5 transition-colors cursor-pointer">
                            <Download className="w-4 h-4" /> Export CSV
                        </button>
                        <button onClick={() => { if (window.confirm('Clear ALL resolved tickets? This cannot be undone.')) alert('Backend not connected yet.'); }}
                            className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-red-100 dark:border-red-500/20 text-sm font-medium text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors cursor-pointer">
                            <Trash2 className="w-4 h-4" /> Clear Resolved
                        </button>
                    </div>
                </div>
            ),
        },
    ];

    return (
        <div className="space-y-4 max-w-3xl">
            {cards.map((card, i) => (
                <div key={i} className="bg-white dark:bg-white/5 border border-gray-100 dark:border-white/10 rounded-2xl shadow-sm overflow-hidden">
                    <div className="flex items-center gap-3 px-6 py-4 border-b border-gray-100 dark:border-white/10">
                        <div className="text-[#0369A1] dark:text-[#38bdf8]">{card.icon}</div>
                        <h3 className="font-bold text-[#0F172A] dark:text-white text-sm">{card.title}</h3>
                    </div>
                    <div className="px-6 py-5">{card.content}</div>
                </div>
            ))}
            <button onClick={handleSave}
                className={`flex items-center gap-2 px-6 py-3 rounded-xl font-semibold text-sm transition-all cursor-pointer shadow-[0_4px_12px_rgba(3,105,161,0.25)] ${saved ? 'bg-green-500 text-white' : 'bg-gradient-to-r from-[#0369A1] to-[#0ea5e9] text-white hover:shadow-[0_6px_20px_rgba(3,105,161,0.4)]'}`}>
                {saved ? <><CheckCircle2 className="w-4 h-4" />Saved!</> : 'Save Preferences'}
            </button>
        </div>
    );
}

// ─── MAIN DASHBOARD ──────────────────────────────────────────
export default function AdminDashboard() {
    const { user, role, loading } = useAuth();
    const router = useRouter();
    const [tickets, setTickets] = useState<TicketItem[]>([]);
    const [activePage, setActivePage] = useState<'overview' | 'tickets' | 'departments' | 'subscriptions' | 'settings'>('overview');
    const [selectedTicket, setSelectedTicket] = useState<TicketItem | null>(null);
    const [deptFilter, setDeptFilter] = useState('All');

    useEffect(() => {
        if (!loading) {
            if (!user) {
                router.push('/login');
            } else if (role !== 'admin') {
                router.push('/');
            }
        }
    }, [user, role, loading, router]);

    useEffect(() => {
        fetch('http://localhost:8000/api/complaints')
            .then(res => res.json())
            .then(data => {
                if (data && data.data) setTickets(data.data);
            })
            .catch(err => console.error("Error fetching tickets:", err));
    }, []);

    if (loading || !user || role !== 'admin') {
        return (
            <div className="flex h-screen items-center justify-center bg-gray-50 dark:bg-[#0F172A]">
                <RefreshCw className="w-8 h-8 animate-spin text-[#0369A1]" />
            </div>
        );
    }

    const navItems = [
        { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
        { id: 'tickets', label: 'All Tickets', icon: <Ticket className="w-4 h-4" />, badge: tickets.filter(t => t.status === 'Open').length },
        { id: 'departments', label: 'Departments', icon: <Building2 className="w-4 h-4" /> },
        { id: 'subscriptions', label: 'Subscriptions', icon: <Zap className="w-4 h-4" /> },
        { id: 'settings', label: 'Settings', icon: <Settings className="w-4 h-4" /> },
    ] as const;

    const handleUpdateTicket = async (id: string, status: Status, notes: string) => {
        try {
            const res = await fetch(`http://localhost:8000/api/admin/complaints/${id}/status`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status })
            });
            if (res.ok) {
                setTickets(prev => prev.map(t => t._id === id ? { ...t, status } : t));
                console.log('Updated ticket:', id, status, notes);
            }
        } catch (error) {
            console.error('Error updating ticket status:', error);
        }
    };

    const handleDeptFilter = (dept: string) => { setDeptFilter(dept); setActivePage('tickets'); };

    const pageTitle: Record<string, string> = { overview: 'Overview', tickets: 'All Tickets', departments: 'Departments', settings: 'Settings' };

    return (
        <div className="flex h-screen bg-[#F8FAFC] dark:bg-[#060D1F] overflow-hidden">
            {/* SIDEBAR */}
            <aside className="w-60 shrink-0 flex flex-col bg-white dark:bg-[#0A0F1E] border-r border-gray-100 dark:border-white/10 shadow-sm">
                <div className="flex items-center gap-3 px-5 py-5 border-b border-gray-100 dark:border-white/10">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/logo.png" alt="InfraMind Logo" className="h-[74px] w-auto object-contain" />
                </div>
                <nav className="flex-1 px-3 py-4 space-y-1">
                    {navItems.map(item => (
                        <button key={item.id} onClick={() => setActivePage(item.id as typeof activePage)}
                            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer ${activePage === item.id ? 'bg-blue-50 dark:bg-blue-900/30 text-[#0369A1] dark:text-[#38bdf8]' : 'text-[#334155] dark:text-[#94A3B8] hover:bg-gray-50 dark:hover:bg-white/5 hover:text-[#0F172A] dark:hover:text-white'}`}>
                            {item.icon}
                            <span className="flex-1 text-left">{item.label}</span>
                            {'badge' in item && item.badge > 0 && (
                                <span className="px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 text-xs font-bold">{item.badge}</span>
                            )}
                        </button>
                    ))}
                </nav>
                <div className="px-3 py-4 border-t border-gray-100 dark:border-white/10 space-y-1">
                    <div className="flex items-center gap-3 px-3 py-2.5">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#0369A1] to-[#0ea5e9] flex items-center justify-center text-white text-xs font-bold shrink-0">
                            {user?.displayName?.charAt(0).toUpperCase() || 'A'}
                        </div>
                        <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#0F172A] dark:text-white truncate">{user?.displayName || 'Admin'}</p>
                            <p className="text-xs text-[#94A3B8] truncate">{user?.email || 'admin@msrit.edu'}</p>
                        </div>
                    </div>
                    <button onClick={async () => { await signOut(auth); router.push('/'); }} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors cursor-pointer">
                        <LogOut className="w-4 h-4" /> Logout
                    </button>
                </div>
            </aside>

            {/* MAIN */}
            <div className="flex-1 flex flex-col overflow-hidden">
                <header className="flex items-center justify-between px-8 py-4 bg-white dark:bg-[#0A0F1E] border-b border-gray-100 dark:border-white/10 shadow-sm shrink-0">
                    <div>
                        <h1 className="text-xl font-bold text-[#0F172A] dark:text-white">{pageTitle[activePage]}</h1>
                        <p className="text-xs text-[#94A3B8] mt-0.5">MSRIT Campus · {new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
                    </div>
                    <button onClick={() => window.location.reload()}
                        className="flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 dark:border-white/10 bg-white dark:bg-white/5 text-sm font-medium text-[#334155] dark:text-[#94A3B8] hover:bg-gray-50 dark:hover:bg-white/10 transition-colors cursor-pointer">
                        <RefreshCw className="w-4 h-4" /> Refresh
                    </button>
                </header>
                <main className="flex-1 overflow-y-auto p-6 sm:p-8">
                    {activePage === 'overview' && <OverviewPage tickets={tickets} />}
                    {activePage === 'tickets' && <AllTicketsPage tickets={tickets} onView={setSelectedTicket} deptFilter={deptFilter} />}
                    {activePage === 'departments' && <DepartmentsPage tickets={tickets} onFilterDept={handleDeptFilter} />}
                    {activePage === 'subscriptions' && <SubscriptionsPage />}
                    {activePage === 'settings' && <SettingsPage />}
                </main>
            </div>

            {selectedTicket && <TicketModal ticket={selectedTicket} onClose={() => setSelectedTicket(null)} onUpdate={handleUpdateTicket} />}
        </div>
    );
}
