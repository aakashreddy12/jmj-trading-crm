'use client';
// @ts-nocheck

import React, { useState, useEffect } from 'react';
import {
  Building2, Truck, Droplet, IndianRupee, Clock, AlertTriangle,
  CheckCircle2, FileDown, RefreshCw, LayoutDashboard, Database, LogOut, Lock, Plus, Edit2, Save, X, Inbox, Check, Archive, ChevronRight, Zap, BarChart3, BadgeIndianRupee, Activity, Menu
} from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Legend, Cell, PieChart, Pie } from 'recharts';

export default function MalkajgiriB2GCRM() {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  const [activeView, setActiveView] = useState('dashboard');
  const [pricePerLiter, setPricePerLiter] = useState(25);
  
  const [inventory, setInventory] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [invoices, setInvoices] = useState([]);
  const [municipalities, setMunicipalities] = useState([]);
  const [actionLoading, setActionLoading] = useState(false);
  
  const [activeInvoiceOrder, setActiveInvoiceOrder] = useState(null);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const totalAvailableStock = inventory.reduce((sum, item) => sum + Number(item.current_volume_liters), 0);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session) fetchUserProfile(session.user.id);
      else setAuthLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) fetchUserProfile(session.user.id);
      else {
        setProfile(null);
        setAuthLoading(false);
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  const fetchUserProfile = async (userId) => {
    const { data } = await supabase.from('profiles').select('*').eq('id', userId).single();
    if (data) {
      setProfile(data);
      fetchAllDashboardData(data.role, data.id);
    }
    setAuthLoading(false);
  };

  const fetchAllDashboardData = async (userRole, userId) => {
    const { data: invData } = await supabase.from('inventory').select('*').gt('current_volume_liters', 0).order('received_at', { ascending: true });
    if (invData) setInventory(invData);

    if (userRole === 'admin') {
      const { data: ordData } = await supabase.from('orders').select('*, profiles(municipality_name), invoices(*)').order('created_at', { ascending: false });
      if (ordData) setOrders(ordData);

      const { data: invcData } = await supabase.from('invoices').select('*, orders(profiles(municipality_name))');
      if (invcData) setInvoices(invcData);

      const { data: mData } = await supabase.from('profiles').select('id, municipality_name').eq('role', 'municipality');
      if (mData) setMunicipalities(mData);
    } else {
      const { data: ordData } = await supabase.from('orders').select('*, invoices(*)').eq('municipality_id', userId).order('created_at', { ascending: false });
      if (ordData) setOrders(ordData);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthLoading(true);
    setLoginError('');
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setLoginError(error.message);
    setAuthLoading(false);
  };

  const handleLogout = async () => await supabase.auth.signOut();

  const calculateDegradation = (dateString) => {
    const daysOld = Math.floor((new Date() - new Date(dateString)) / (1000 * 60 * 60 * 24));
    const currentStrength = daysOld > 10 ? Math.max(5.0, 10.0 - ((daysOld - 10) * 0.1)) : 10.0;
    return { daysOld, strength: currentStrength.toFixed(1) };
  };

  const handleDownloadInvoice = async (order) => {
    if (!order.invoices || order.invoices.length === 0) {
      alert("Invoice not yet generated.");
      return;
    }
    setIsGeneratingPdf(order.id);
    setActiveInvoiceOrder(order);
    setTimeout(async () => {
      const element = document.getElementById('invoice-capture');
      const canvas = await html2canvas(element, { scale: 2, useCORS: true });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`${order.invoices[0].invoice_number}.pdf`);
      setActiveInvoiceOrder(null);
      setIsGeneratingPdf(false);
    }, 500);
  };

  const handleMarkAsPaid = async (invoiceId) => {
    setActionLoading(true);
    await supabase.from('invoices').update({ is_paid: true, paid_at: new Date().toISOString() }).eq('id', invoiceId);
    fetchAllDashboardData(role, profile.id);
    setActionLoading(false);
  };

  if (authLoading) return <div className="min-h-screen bg-[#050505] flex items-center justify-center"><RefreshCw className="w-10 h-10 animate-spin text-indigo-500/50" /></div>;

  if (!session) {
    return (
      <div className="min-h-screen relative flex items-center justify-center p-4 bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-950 selection:bg-indigo-500/30 overflow-hidden font-sans">
        {/* Dynamic animated background orbs */}
        <div className="absolute top-1/4 left-1/3 w-[600px] h-[600px] rounded-full bg-gradient-to-r from-indigo-500/20 to-cyan-500/10 blur-[150px] animate-pulse pointer-events-none"></div>
        <div className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] rounded-full bg-gradient-to-r from-violet-500/20 to-indigo-500/10 blur-[150px] animate-pulse pointer-events-none" style={{animationDelay: '2.5s'}}></div>
        <div className="absolute -bottom-32 -right-32 w-[400px] h-[400px] rounded-full bg-gradient-to-r from-cyan-600/10 to-transparent blur-[100px] animate-pulse pointer-events-none" style={{animationDelay: '1s'}}></div>

        {/* Noise texture overlay */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_50%,rgba(99,102,241,0.05),rgba(0,0,0,0.3))] pointer-events-none"></div>

        <div className="w-full max-w-md bg-gradient-to-br from-white/8 to-white/3 backdrop-blur-2xl rounded-[3rem] shadow-[0_20px_60px_rgba(0,0,0,0.7)] border border-white/10 z-10 animate-in fade-in zoom-in-95 duration-1000 relative overflow-hidden group">
          {/* Top gradient border */}
          <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-indigo-300/50 to-transparent"></div>

          {/* Subtle inner glow */}
          <div className="absolute inset-0 rounded-[3rem] bg-gradient-to-br from-indigo-400/5 via-transparent to-cyan-400/5 pointer-events-none"></div>

          {/* Header section with enhanced styling */}
          <div className="p-10 text-center border-b border-white/5 relative z-10">
            <div className="w-24 h-24 bg-gradient-to-br from-indigo-400 via-violet-500 to-indigo-600 rounded-[2rem] flex items-center justify-center mx-auto mb-10 shadow-[0_20px_60px_rgba(99,102,241,0.5)] relative overflow-hidden">
              <div className="absolute inset-0 rounded-[2rem] bg-gradient-to-t from-white/30 to-white/10 backdrop-blur-sm"></div>
              <div className="absolute inset-0 rounded-[2rem] border border-white/20 animate-pulse"></div>
              <Droplet className="w-12 h-12 text-white relative z-10 drop-shadow-[0_0_10px_rgba(255,255,255,0.6)]" />
            </div>
            <h1 className="text-4xl font-black text-white tracking-tight leading-tight">JMJ <span className="block text-base font-bold text-indigo-200 mt-2 tracking-[0.15em]">Trading</span></h1>
            <p className="text-xs text-indigo-200/60 mt-4 font-semibold uppercase tracking-[0.25em] letter-spacing">Telangana State Logistics</p>
          </div>

          {/* Form section with enhanced fields */}
          <form onSubmit={handleLogin} className="p-10 space-y-8 relative z-10">
            {loginError && (
              <div className="p-4 bg-gradient-to-r from-rose-500/15 to-rose-500/5 text-rose-300 text-xs font-bold uppercase tracking-wider rounded-2xl border border-rose-400/30 flex items-center gap-3 shadow-[0_0_20px_rgba(244,63,94,0.1)]">
                <AlertTriangle className="w-5 h-5 flex-shrink-0 drop-shadow-[0_0_5px_rgba(244,63,94,0.5)]"/><span>{loginError}</span>
              </div>
            )}
            <div className="space-y-6">
              <div className="group">
                <label className="block text-[10px] font-bold text-zinc-300 uppercase tracking-widest mb-3 group-focus-within:text-indigo-300 transition-colors duration-300">Email Address</label>
                <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-2xl focus:ring-4 focus:ring-indigo-400/30 focus:border-indigo-400/60 outline-none transition-all duration-300 text-white placeholder:text-zinc-500 shadow-inner hover:border-white/15 font-medium"
                  placeholder="officer@telangana.gov.in" />
              </div>
              <div className="group">
                <label className="block text-[10px] font-bold text-zinc-300 uppercase tracking-widest mb-3 group-focus-within:text-indigo-300 transition-colors duration-300">Password</label>
                <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-2xl focus:ring-4 focus:ring-indigo-400/30 focus:border-indigo-400/60 outline-none transition-all duration-300 text-white placeholder:text-zinc-500 shadow-inner hover:border-white/15 font-medium"
                  placeholder="••••••••" />
              </div>
            </div>
            <button type="submit" disabled={authLoading}
              className="w-full bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-400 hover:to-indigo-500 text-white font-bold py-4 rounded-2xl shadow-[0_10px_40px_rgba(99,102,241,0.3)] hover:shadow-[0_15px_50px_rgba(99,102,241,0.5)] transition-all duration-300 active:scale-[0.98] flex items-center justify-center gap-3 group overflow-hidden relative">
              <div className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:animate-[shimmer_1.5s_infinite]"></div>
              {authLoading ? <RefreshCw className="w-5 h-5 animate-spin" /> : <><Lock className="w-5 h-5" /> <span>Sign In</span></>}
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (!profile) return <div className="min-h-screen bg-[#050505] flex items-center justify-center"><RefreshCw className="w-10 h-10 animate-spin text-indigo-500/50" /></div>;

  const role = profile.role;

  // --- VIEWS ---

  const DashboardOverview = () => {
    const pendingInvoicesTotal = invoices.filter(i => !i.is_paid).reduce((sum, inv) => sum + Number(inv.amount_inr), 0);

    return (
      <div className="space-y-10 animate-in slide-in-from-bottom-8 fade-in duration-1000 ease-out">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { label: 'Stock Available', value: `${totalAvailableStock.toLocaleString()}`, unit: 'L', icon: Droplet, color: 'from-indigo-500 to-indigo-600', glow: 'shadow-[0_0_40px_rgba(99,102,241,0.2)]', bg: 'bg-indigo-500/10', accent: 'text-indigo-300', border: 'border-indigo-500/30' },
            { label: 'Pending Orders', value: orders.filter(o => o.status === 'pending').length, unit: '', icon: Inbox, color: 'from-amber-500 to-orange-600', glow: 'shadow-[0_0_40px_rgba(251,191,36,0.2)]', bg: 'bg-amber-500/10', accent: 'text-amber-300', border: 'border-amber-500/30' },
            { label: 'Unpaid Amount', value: `₹${(pendingInvoicesTotal / 100000).toFixed(1)}`, unit: 'L', icon: IndianRupee, color: 'from-rose-500 to-red-600', glow: 'shadow-[0_0_40px_rgba(244,63,94,0.2)]', bg: 'bg-rose-500/10', accent: 'text-rose-300', border: 'border-rose-500/30' },
            { label: 'In Transit', value: orders.filter(o => o.status === 'in_transit' || o.status === 'loading').length, unit: '', icon: Truck, color: 'from-cyan-500 to-blue-600', glow: 'shadow-[0_0_40px_rgba(34,211,238,0.2)]', bg: 'bg-cyan-500/10', accent: 'text-cyan-300', border: 'border-cyan-500/30' },
          ].map((stat, i) => (
            <div key={i} className={`group bg-gradient-to-br from-white/8 to-white/3 backdrop-blur-2xl p-8 rounded-2xl border ${stat.border} hover:border-white/30 transition-all duration-500 relative overflow-hidden ${stat.glow} hover:shadow-[0_10px_50px_rgba(0,0,0,0.4)] hover:-translate-y-1`}>
              <div className={`absolute -right-12 -top-12 w-40 h-40 bg-gradient-to-br ${stat.color} rounded-full blur-[50px] opacity-20 group-hover:opacity-40 transition-opacity duration-700`}></div>
              <div className="flex flex-col h-full justify-between relative z-10">
                <div className="flex items-start justify-between mb-8">
                  <div className={`p-3.5 rounded-xl bg-gradient-to-br ${stat.color} shadow-[0_0_30px_rgba(0,0,0,0.3)]`}>
                    <stat.icon className="w-6 h-6 text-white drop-shadow-[0_0_8px_rgba(255,255,255,0.4)]" />
                  </div>
                  <div className={`w-1.5 h-1.5 rounded-full animate-pulse ${stat.accent}`}></div>
                </div>
                <div>
                  <div className="flex items-baseline gap-2 mb-3">
                    <h3 className="text-4xl font-black text-white tracking-tighter">{stat.value}</h3>
                    {stat.unit && <span className={`text-xs font-bold ${stat.accent} uppercase tracking-widest`}>{stat.unit}</span>}
                  </div>
                  <p className="text-zinc-400 text-xs font-bold uppercase tracking-[0.1em]">{stat.label}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Logistics Feed Card */}
          <div className="bg-gradient-to-br from-white/6 to-white/2 backdrop-blur-2xl rounded-2xl border border-white/10 flex flex-col overflow-hidden shadow-[0_10px_40px_rgba(0,0,0,0.4)] relative group">
            <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-cyan-400/40 to-transparent"></div>
            <div className="px-8 py-7 border-b border-white/5 flex justify-between items-center bg-gradient-to-r from-white/5 to-transparent">
              <h2 className="text-sm font-bold text-white uppercase tracking-widest flex items-center gap-3"><Zap className="w-5 h-5 text-cyan-400 animate-pulse"/> Active Orders</h2>
              <div className="w-2.5 h-2.5 bg-cyan-400 rounded-full animate-pulse"></div>
            </div>
            <div className="flex-1 overflow-auto p-6">
              <div className="space-y-3">
                {orders.length === 0 ? (
                  <div className="p-12 text-center text-zinc-500 text-xs font-bold uppercase tracking-wider">No active orders</div>
                ) : orders.slice(0, 5).map((order) => (
                  <div key={order.id} className="flex items-center justify-between p-4 rounded-xl bg-white/5 hover:bg-white/[0.08] border border-white/5 hover:border-white/15 transition-all group/item hover:shadow-[0_0_20px_rgba(34,211,238,0.1)]">
                    <div className="flex items-center gap-4">
                      <div className="w-2.5 h-2.5 rounded-full bg-cyan-400 group-hover/item:scale-150 transition-transform"></div>
                      <div>
                        <p className="text-sm font-bold text-white">{order.profiles?.municipality_name || 'Unknown'}</p>
                        <p className="text-xs text-zinc-400 font-medium mt-1">{Number(order.volume_requested_liters).toLocaleString()} L</p>
                      </div>
                    </div>
                    <span className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-widest border backdrop-blur-md transition-all ${
                      order.status === 'pending' ? 'bg-zinc-600/30 text-zinc-300 border-zinc-500/40 group-hover/item:shadow-[0_0_15px_rgba(160,174,192,0.2)]' :
                      order.status === 'delivered' ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 shadow-[0_0_15px_rgba(52,211,153,0.15)]' :
                      'bg-amber-500/20 text-amber-300 border-amber-500/40 shadow-[0_0_15px_rgba(251,191,36,0.15)]'
                    }`}>
                      {order.status.replace('_', ' ')}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Degradation Monitor Card */}
          <div className="bg-gradient-to-br from-white/6 to-white/2 backdrop-blur-2xl rounded-2xl border border-white/10 flex flex-col overflow-hidden shadow-[0_10px_40px_rgba(0,0,0,0.4)] relative group">
            <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-rose-400/40 to-transparent"></div>
            <div className="px-8 py-7 border-b border-white/5 flex justify-between items-center bg-gradient-to-r from-white/5 to-transparent">
              <h2 className="text-sm font-bold text-white uppercase tracking-widest flex items-center gap-3"><Activity className="w-5 h-5 text-rose-400 animate-pulse"/> Quality Monitor</h2>
              <div className="w-2.5 h-2.5 bg-rose-400 rounded-full animate-pulse"></div>
            </div>
            <div className="flex-1 overflow-auto p-6">
              <div className="space-y-3">
                {inventory.length === 0 ? (
                  <div className="p-12 text-center text-zinc-500 text-xs font-bold uppercase tracking-wider">No inventory</div>
                ) : inventory.slice(0, 5).map(item => {
                  const { daysOld, strength } = calculateDegradation(item.received_at);
                  const isWarning = daysOld > 20;
                  return (
                    <div key={item.id} className={`flex items-center justify-between p-4 rounded-xl border transition-all hover:shadow-[0_0_20px_rgba(0,0,0,0.3)] ${
                      isWarning ? 'bg-rose-500/10 border-rose-500/40 hover:bg-rose-500/15' : 'bg-white/5 border-white/5 hover:bg-white/[0.08] hover:border-white/15'
                    }`}>
                      <div className="flex items-center gap-4">
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center font-black text-xs transition-all ${isWarning ? 'bg-rose-500/30 text-rose-300 shadow-[0_0_15px_rgba(244,63,94,0.3)]' : 'bg-white/10 text-zinc-300'}`}>
                          {item.batch_number.split('-').pop()}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-white">{item.batch_number}</p>
                          <p className="text-xs text-zinc-400 font-medium mt-1">{daysOld} days old</p>
                        </div>
                      </div>
                      <div className="flex flex-col items-end">
                         <span className={`text-lg font-black tracking-tight transition-all ${isWarning ? 'text-rose-300 drop-shadow-[0_0_8px_rgba(244,63,94,0.6)]' : 'text-emerald-400 drop-shadow-[0_0_8px_rgba(52,211,153,0.3)]'}`}>
                           {strength}%
                         </span>
                         <span className="text-[9px] font-bold uppercase tracking-widest text-zinc-500 mt-1.5">Purity</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const ReportsView = () => {
    const volumeByMunicipality = orders.reduce((acc, order) => {
      const name = order.profiles?.municipality_name || 'Unknown';
      acc[name] = (acc[name] || 0) + Number(order.volume_requested_liters);
      return acc;
    }, {});
    const barData = Object.keys(volumeByMunicipality).map(key => ({ name: key.replace(' Municipality', ''), volume: volumeByMunicipality[key] })).slice(0, 7);

    const statusCounts = orders.reduce((acc, order) => {
      acc[order.status] = (acc[order.status] || 0) + 1;
      return acc;
    }, {});
    const pieData = Object.keys(statusCounts).map(key => ({ name: key.replace('_', ' ').toUpperCase(), value: statusCounts[key] }));
    const PIE_COLORS = ['#10b981', '#f59e0b', '#6366f1', '#6b7280'];

    const totalPaid = invoices.filter(i => i.is_paid).reduce((sum, i) => sum + Number(i.amount_inr), 0);
    const totalPending = invoices.filter(i => !i.is_paid).reduce((sum, i) => sum + Number(i.amount_inr), 0);
    const financeData = [
      { name: 'Collected Revenue', value: totalPaid, color: '#10b981' },
      { name: 'Pending Receivables', value: totalPending, color: '#f43f5e' }
    ];

    return (
      <div className="space-y-10 animate-in slide-in-from-bottom-8 fade-in duration-1000 ease-out">
        {/* Revenue Card */}
        <div className="bg-gradient-to-br from-white/8 to-white/2 backdrop-blur-2xl rounded-2xl border border-white/10 p-10 shadow-[0_10px_40px_rgba(0,0,0,0.4)] relative overflow-hidden group">
          <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-emerald-400/40 to-transparent"></div>
          <div className="absolute -right-20 -top-20 w-80 h-80 bg-emerald-500/10 rounded-full blur-[80px] opacity-30 group-hover:opacity-50 transition-opacity duration-700 pointer-events-none"></div>

          <div className="flex flex-col md:flex-row md:items-center justify-between mb-10 gap-6 relative z-10">
            <div>
              <h2 className="text-lg font-bold text-white uppercase tracking-widest flex items-center gap-3"><BadgeIndianRupee className="w-5 h-5 text-emerald-400"/> Revenue Analytics</h2>
              <p className="text-zinc-400 text-xs font-medium mt-2">Financial performance overview</p>
            </div>
            <div className="flex gap-6 bg-black/30 px-6 py-3 rounded-xl border border-white/5">
               <div className="flex items-center gap-3">
                 <div className="w-3.5 h-3.5 rounded-full bg-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.6)]"></div>
                 <div className="flex flex-col">
                   <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Collected</span>
                   <span className="text-lg font-black text-white mt-1">₹{(totalPaid / 100000).toFixed(1)}L</span>
                 </div>
               </div>
               <div className="w-px bg-white/10"></div>
               <div className="flex items-center gap-3">
                 <div className="w-3.5 h-3.5 rounded-full bg-rose-500 shadow-[0_0_15px_rgba(244,63,94,0.6)]"></div>
                 <div className="flex flex-col">
                   <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Pending</span>
                   <span className="text-lg font-black text-white mt-1">₹{(totalPending / 100000).toFixed(1)}L</span>
                 </div>
               </div>
            </div>
          </div>
          <div className="w-full relative z-10">
            <ResponsiveContainer width="100%" height={260} minWidth={0}>
              <PieChart>
                <Pie data={financeData} cx="50%" cy="50%" innerRadius={90} outerRadius={130} paddingAngle={6} dataKey="value" stroke="none">
                  {financeData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => `₹${(value / 100000).toFixed(1)}L`} contentStyle={{backgroundColor: '#1a1a2e', border: '1px solid #4a4a6a', borderRadius: '12px', color: '#fff'}} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Volume Chart */}
          <div className="bg-gradient-to-br from-white/8 to-white/2 backdrop-blur-2xl rounded-2xl border border-white/10 p-8 shadow-[0_10px_40px_rgba(0,0,0,0.4)] relative overflow-hidden">
            <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-indigo-400/40 to-transparent"></div>
            <h2 className="text-lg font-bold text-white uppercase tracking-widest flex items-center gap-3 mb-8"><BarChart3 className="w-5 h-5 text-indigo-400"/> Volume Distribution</h2>
            <div className="w-full">
              <ResponsiveContainer width="100%" height={320} minWidth={0}>
                <BarChart data={barData} margin={{ bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#333" vertical={false} />
                  <XAxis dataKey="name" stroke="#888" fontSize={11} tickLine={false} axisLine={false} angle={-45} textAnchor="end" height={80} />
                  <YAxis stroke="#888" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip cursor={{fill: 'rgba(99, 102, 241, 0.1)'}} contentStyle={{backgroundColor: '#1a1a2e', border: '1px solid #4a4a6a', borderRadius: '12px', color: '#fff'}} />
                  <Bar dataKey="volume" fill="#6366f1" radius={[8, 8, 0, 0]} isAnimationActive={true}>
                    {barData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={index % 2 === 0 ? '#6366f1' : '#818cf8'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Status Chart */}
          <div className="bg-gradient-to-br from-white/8 to-white/2 backdrop-blur-2xl rounded-2xl border border-white/10 p-8 shadow-[0_10px_40px_rgba(0,0,0,0.4)] relative overflow-hidden">
            <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-cyan-400/40 to-transparent"></div>
            <h2 className="text-lg font-bold text-white uppercase tracking-widest flex items-center gap-3 mb-8"><Activity className="w-5 h-5 text-cyan-400"/> Order Status</h2>
            <div className="w-full">
              <ResponsiveContainer width="100%" height={320} minWidth={0}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={80} outerRadius={120} paddingAngle={6} dataKey="value" stroke="none">
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{backgroundColor: '#1a1a2e', border: '1px solid #4a4a6a', borderRadius: '12px', color: '#fff'}} />
                  <Legend verticalAlign="bottom" height={36} iconType="circle" wrapperStyle={{fontSize: '12px', color: '#888'}}/>
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const ApprovalsView = () => {
    const pendingOrders = orders.filter(o => o.status === 'pending');

    const handleApproveAndDispatch = async (order) => {
      const requiredVolume = Number(order.volume_requested_liters);
      if (totalAvailableStock < requiredVolume) {
        alert("Insufficient stock to fulfill this request.");
        return;
      }
      setActionLoading(true);
      let remainingToFulfill = requiredVolume;
      let updates = [];
      for (let batch of inventory) {
        if (remainingToFulfill <= 0) break;
        let availableInBatch = Number(batch.current_volume_liters);
        if (availableInBatch > 0) {
          let deductAmount = Math.min(availableInBatch, remainingToFulfill);
          remainingToFulfill -= deductAmount;
          updates.push({ id: batch.id, new_volume: availableInBatch - deductAmount });
        }
      }
      for (let update of updates) await supabase.from('inventory').update({ current_volume_liters: update.new_volume }).eq('id', update.id);
      await supabase.from('orders').update({ status: 'in_transit' }).eq('id', order.id);
      await supabase.from('invoices').insert([{ order_id: order.id, invoice_number: `INV-${Math.floor(Date.now() / 1000)}`, amount_inr: requiredVolume * pricePerLiter, due_at: new Date(Date.now() + 30 * 86400000).toISOString() }]);
      fetchAllDashboardData(role, profile.id);
      setActionLoading(false);
    };

    return (
      <div className="space-y-8 animate-in slide-in-from-bottom-8 fade-in duration-1000 relative">
        <div className="bg-gradient-to-br from-white/8 to-white/2 backdrop-blur-2xl rounded-2xl border border-white/10 shadow-[0_10px_40px_rgba(0,0,0,0.4)] overflow-hidden relative group">
          <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-amber-400/40 to-transparent"></div>

          <div className="px-10 py-8 border-b border-white/10 bg-gradient-to-r from-white/5 to-transparent flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div>
              <h2 className="text-xl font-black text-white tracking-tight">Request Processing</h2>
              <p className="text-xs font-medium text-zinc-400 mt-2 uppercase tracking-wider">Validate & dispatch inventory allocation</p>
            </div>
            <div className="flex items-center gap-3 bg-black/40 px-5 py-3 border border-white/10 rounded-xl shadow-[0_0_20px_rgba(0,0,0,0.3)]">
              <Zap className="w-5 h-5 text-amber-400 animate-pulse"/>
              <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Unit Price</span>
              <div className="w-px h-5 bg-white/10 mx-3"></div>
              <span className="text-sm font-black text-emerald-400">₹</span>
              <input type="number" value={pricePerLiter} onChange={e => setPricePerLiter(Number(e.target.value))} className="w-16 outline-none font-black text-white bg-transparent text-center" />
              <span className="text-xs text-zinc-500 font-bold uppercase">/ L</span>
            </div>
          </div>

          <div className="p-8 overflow-auto max-h-[650px]">
            <div className="space-y-3 min-w-[900px]">
              <div className="grid grid-cols-12 gap-4 px-6 py-3 text-[9px] font-black text-zinc-500 uppercase tracking-[0.15em] border-b border-white/5 sticky top-0 bg-slate-950/50 backdrop-blur z-10">
                <div className="col-span-3">Municipality</div>
                <div className="col-span-2">Volume</div>
                <div className="col-span-2">Invoice</div>
                <div className="col-span-2">Stock</div>
                <div className="col-span-3 text-right">Action</div>
              </div>

              {pendingOrders.length === 0 ? (
                <div className="py-24 flex flex-col items-center justify-center text-zinc-600">
                  <Inbox className="w-14 h-14 mb-4 opacity-20"/>
                  <span className="text-xs font-bold uppercase tracking-widest">No pending requests</span>
                </div>
              ) : pendingOrders.map(order => {
                const requiredVol = Number(order.volume_requested_liters);
                const hasStock = totalAvailableStock >= requiredVol;
                return (
                  <div key={order.id} className="grid grid-cols-12 gap-4 items-center px-6 py-5 bg-white/5 border border-white/5 hover:border-white/15 hover:bg-white/[0.08] rounded-xl transition-all group/row shadow-[0_0_20px_rgba(0,0,0,0.1)]">
                    <div className="col-span-3 font-bold text-white text-sm">{order.profiles?.municipality_name}</div>
                    <div className="col-span-2">
                      <span className="inline-block px-3.5 py-2 bg-black/30 rounded-lg text-sm font-black text-indigo-300 border border-indigo-500/20 shadow-[0_0_15px_rgba(99,102,241,0.1)]">
                        {requiredVol.toLocaleString()} <span className="text-indigo-500 text-xs font-bold">L</span>
                      </span>
                    </div>
                    <div className="col-span-2 font-black text-emerald-400 text-base drop-shadow-[0_0_10px_rgba(52,211,153,0.4)]">₹ {(requiredVol * pricePerLiter / 100000).toFixed(2)}L</div>
                    <div className="col-span-2">
                      {hasStock ?
                        <span className="inline-flex items-center gap-1.5 text-emerald-300 font-bold text-[9px] uppercase tracking-widest bg-emerald-500/15 border border-emerald-500/40 px-3 py-2 rounded-lg shadow-[0_0_15px_rgba(52,211,153,0.15)]"><CheckCircle2 className="w-3.5 h-3.5" /> OK</span> :
                        <span className="inline-flex items-center gap-1.5 text-rose-300 font-bold text-[9px] uppercase tracking-widest bg-rose-500/15 border border-rose-500/40 px-3 py-2 rounded-lg shadow-[0_0_15px_rgba(244,63,94,0.15)]"><AlertTriangle className="w-3.5 h-3.5" /> Low</span>
                      }
                    </div>
                    <div className="col-span-3 flex justify-end">
                      <button onClick={() => handleApproveAndDispatch(order)} disabled={!hasStock || actionLoading} className={`px-6 py-2.5 rounded-lg font-bold text-xs uppercase tracking-widest transition-all flex items-center gap-2 active:scale-95 ${hasStock ? 'bg-gradient-to-r from-emerald-500 to-emerald-600 text-white shadow-[0_0_20px_rgba(52,211,153,0.3)] hover:shadow-[0_0_30px_rgba(52,211,153,0.5)] hover:-translate-y-0.5' : 'bg-white/10 text-zinc-500 cursor-not-allowed border border-white/5'}`}>
                        {actionLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <><Check className="w-4 h-4" /> <span>Approve</span></>}
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const DispatchBoardView = () => {
    const activeDispatchOrders = orders.filter(o => o.status === 'in_transit' || o.status === 'loading' || o.status === 'delivered');
    const [editingOrder, setEditingOrder] = useState(null);
    const [updateForm, setUpdateForm] = useState({ status: '', tanker_number: '', driver_name: '', driver_phone: '' });

    const handleUpdateOrder = async (e) => {
      e.preventDefault();
      setActionLoading(true);
      const { error } = await supabase.from('orders').update({ status: updateForm.status, tanker_number: updateForm.tanker_number, driver_name: updateForm.driver_name, driver_phone: updateForm.driver_phone }).eq('id', editingOrder.id);
      if (!error) { setEditingOrder(null); fetchAllDashboardData(role, profile.id); } 
      else alert(error.message);
      setActionLoading(false);
    };

    return (
      <div className="space-y-8 animate-in slide-in-from-bottom-8 fade-in duration-1000 relative">
        <div className="bg-gradient-to-br from-white/8 to-white/2 backdrop-blur-2xl rounded-2xl border border-white/10 shadow-[0_10px_40px_rgba(0,0,0,0.4)] overflow-hidden relative group">
          <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-cyan-400/40 to-transparent"></div>

          <div className="px-10 py-8 border-b border-white/10 bg-gradient-to-r from-white/5 to-transparent flex justify-between items-start">
            <div>
              <h2 className="text-xl font-black text-white tracking-tight">Fleet Operations</h2>
              <p className="text-xs font-medium text-zinc-400 mt-2 uppercase tracking-wider">Real-time dispatch & delivery management</p>
            </div>
          </div>
          <div className="p-8 overflow-auto max-h-[700px] custom-scrollbar">
            <div className="space-y-3 min-w-[1100px]">
              <div className="grid grid-cols-12 gap-4 px-6 py-3 text-[9px] font-black text-zinc-500 uppercase tracking-[0.15em] border-b border-white/5 sticky top-0 bg-slate-950/50 backdrop-blur z-10">
                <div className="col-span-2">Destination</div>
                <div className="col-span-3">Vehicle & Driver</div>
                <div className="col-span-2">Status</div>
                <div className="col-span-2">Payment</div>
                <div className="col-span-3 text-right">Options</div>
              </div>
              
              {activeDispatchOrders.length === 0 ? (
                <div className="py-24 flex flex-col items-center justify-center text-zinc-600">
                  <Truck className="w-14 h-14 mb-4 opacity-20"/>
                  <span className="text-xs font-bold uppercase tracking-widest">All fleets delivered</span>
                </div>
              ) : activeDispatchOrders.map(order => {
                const invoice = order.invoices?.[0];
                return (
                  <div key={order.id} className="grid grid-cols-12 gap-4 items-center px-6 py-5 bg-white/5 border border-white/5 hover:border-white/15 hover:bg-white/[0.08] rounded-xl transition-all shadow-[0_0_20px_rgba(0,0,0,0.1)]">
                    <div className="col-span-2 font-bold text-white text-sm">{order.profiles?.municipality_name}</div>
                    <div className="col-span-3">
                      {order.tanker_number ? (
                        <div className="flex flex-col gap-1.5">
                          <span className="font-black text-indigo-300 tracking-wider font-mono bg-indigo-500/20 px-3 py-1.5 rounded-lg w-max border border-indigo-500/30 text-sm shadow-[0_0_15px_rgba(99,102,241,0.2)]">{order.tanker_number}</span>
                          <span className="text-zinc-300 text-xs font-bold">{order.driver_name} <span className="text-zinc-600 mx-1.5">•</span> {order.driver_phone}</span>
                        </div>
                      ) : <span className="inline-flex items-center px-3 py-2 rounded-lg text-[9px] uppercase tracking-widest font-black bg-amber-500/15 text-amber-300 border border-amber-500/40 shadow-[0_0_15px_rgba(251,191,36,0.1)] animate-pulse">No Assignment</span>}
                    </div>
                    <div className="col-span-2">
                      <span className={`px-3 py-2 rounded-lg text-[9px] font-black uppercase tracking-widest border backdrop-blur-md inline-block ${
                        order.status === 'delivered' ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40 shadow-[0_0_15px_rgba(52,211,153,0.15)]' : 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40 shadow-[0_0_15px_rgba(34,211,238,0.15)]'
                      }`}>
                        {order.status.replace('_', ' ')}
                      </span>
                    </div>
                    <div className="col-span-2">
                      {invoice ? (
                        <div className="flex flex-col gap-1">
                          <span className="font-black text-emerald-400 text-base drop-shadow-[0_0_8px_rgba(52,211,153,0.3)]">₹{(Number(invoice.amount_inr) / 100000).toFixed(2)}L</span>
                          <span className={`text-[9px] font-black uppercase tracking-widest ${invoice.is_paid ? 'text-emerald-400' : 'text-rose-400'}`}>
                            {invoice.is_paid ? '✓ Paid' : '○ Pending'}
                          </span>
                        </div>
                      ) : <span className="text-xs text-zinc-600 font-bold uppercase tracking-widest">-</span>}
                    </div>
                    <div className="col-span-3 flex justify-end gap-2">
                      {invoice ? (
                        <>
                          <button onClick={() => handleDownloadInvoice(order)} disabled={isGeneratingPdf === order.id}
                            className="bg-white/10 border border-white/15 text-zinc-300 hover:border-indigo-500 hover:text-indigo-300 hover:bg-indigo-500/10 shadow-sm w-9 h-9 rounded-lg flex items-center justify-center transition-all active:scale-95">
                            {isGeneratingPdf === order.id ? <RefreshCw className="w-4 h-4 animate-spin"/> : <FileDown className="w-4 h-4" />}
                          </button>

                          {!invoice.is_paid && (
                            <button onClick={() => handleMarkAsPaid(invoice.id)} disabled={actionLoading}
                              className="bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 hover:bg-emerald-500 hover:text-white shadow-[0_0_15px_rgba(52,211,153,0.15)] px-3 py-2 rounded-lg text-[9px] font-bold uppercase tracking-widest transition-all active:scale-95 flex items-center gap-1.5">
                              {actionLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <><CheckCircle2 className="w-3.5 h-3.5" /> Paid</>}
                            </button>
                          )}
                        </>
                      ) : (
                        <button onClick={async () => {
                          await supabase.from('invoices').insert([{
                            order_id: order.id,
                            invoice_number: `INV-${Math.floor(Date.now() / 1000)}`,
                            amount_inr: Number(order.volume_requested_liters) * pricePerLiter
                          }]);
                          fetchAllDashboardData(role, profile.id);
                        }} className="bg-indigo-500/15 border border-indigo-500/40 text-indigo-300 px-3 py-2 rounded-lg text-[9px] font-bold uppercase tracking-widest hover:bg-indigo-500 hover:text-white transition-all active:scale-95">
                          Generate
                        </button>
                      )}

                      {order.status !== 'delivered' && (
                        <button onClick={() => { setEditingOrder(order); setUpdateForm({ status: order.status, tanker_number: order.tanker_number || '', driver_name: order.driver_name || '', driver_phone: order.driver_phone || '' }); }}
                          className="bg-white/10 text-white hover:bg-white/20 border border-white/10 hover:border-white/20 shadow-[0_0_15px_rgba(255,255,255,0.1)] px-3 py-2 rounded-lg font-bold text-[9px] uppercase tracking-widest transition-all active:scale-95 inline-flex items-center gap-1.5">
                          <Edit2 className="w-3.5 h-3.5" /> Edit
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        {editingOrder && (
          <div className="fixed inset-0 bg-black/70 backdrop-blur-md z-50 flex items-center justify-center p-4 animate-in fade-in duration-300">
            <div className="bg-gradient-to-br from-white/10 to-white/5 rounded-2xl shadow-[0_20px_80px_rgba(0,0,0,0.8)] border border-white/15 w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-400 ease-out relative">
              <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-indigo-400/50 to-transparent"></div>
              <div className="absolute -right-20 -top-20 w-60 h-60 bg-indigo-500/20 rounded-full blur-[60px] opacity-30 pointer-events-none"></div>

              <div className="px-8 py-7 flex justify-between items-center bg-gradient-to-r from-white/5 to-transparent border-b border-white/10 relative z-10">
                <div>
                  <h3 className="text-lg font-black text-white tracking-tight">Dispatch Configuration</h3>
                  <p className="text-[10px] font-bold text-indigo-300 mt-2 uppercase tracking-widest">{editingOrder.profiles?.municipality_name}</p>
                </div>
                <button onClick={() => setEditingOrder(null)} className="w-10 h-10 flex items-center justify-center rounded-lg bg-white/5 text-zinc-400 hover:bg-rose-500/15 hover:text-rose-300 hover:border-rose-500/30 border border-transparent transition-all"><X className="w-5 h-5" /></button>
              </div>
              <form onSubmit={handleUpdateOrder} className="p-8 space-y-6">
                <div className="group">
                  <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-3 group-focus-within:text-indigo-400 transition-colors">Transit Status</label>
                  <select value={updateForm.status} onChange={e => setUpdateForm({...updateForm, status: e.target.value})} className="w-full px-5 py-4 bg-black/40 border border-white/10 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500 font-bold text-white shadow-inner transition-all appearance-none">
                    <option value="in_transit" className="bg-zinc-900 text-white">In Transit (Active)</option>
                    <option value="delivered" className="bg-zinc-900 text-white">Completed / Delivered</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-6">
                  <div className="group">
                    <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-3 group-focus-within:text-indigo-400 transition-colors">Tanker Reg</label>
                    <input required type="text" value={updateForm.tanker_number} onChange={e => setUpdateForm({...updateForm, tanker_number: e.target.value.toUpperCase()})} className="w-full px-5 py-4 bg-black/40 border border-white/10 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500 uppercase font-mono font-bold text-white shadow-inner transition-all placeholder:text-zinc-700" placeholder="TS 08 XX" />
                  </div>
                  <div className="group">
                    <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-3 group-focus-within:text-indigo-400 transition-colors">Driver Comm</label>
                    <input required type="text" value={updateForm.driver_phone} onChange={e => setUpdateForm({...updateForm, driver_phone: e.target.value})} className="w-full px-5 py-4 bg-black/40 border border-white/10 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500 font-bold text-white shadow-inner transition-all placeholder:text-zinc-700" placeholder="9876543210" />
                  </div>
                </div>
                <div className="group">
                  <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-3 group-focus-within:text-indigo-400 transition-colors">Driver ID / Name</label>
                  <input required type="text" value={updateForm.driver_name} onChange={e => setUpdateForm({...updateForm, driver_name: e.target.value})} className="w-full px-5 py-4 bg-black/40 border border-white/10 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500 font-bold text-white shadow-inner transition-all placeholder:text-zinc-700" placeholder="Full Name" />
                </div>
                <div className="pt-6 flex space-x-4">
                  <button type="button" onClick={() => setEditingOrder(null)} className="flex-1 px-5 py-4 bg-transparent border border-white/10 text-zinc-400 rounded-2xl font-bold uppercase tracking-widest text-[10px] hover:bg-white/5 hover:text-white transition-all active:scale-95">Abort</button>
                  <button type="submit" disabled={actionLoading} className="flex-1 px-5 py-4 bg-white text-black rounded-2xl font-bold uppercase tracking-widest text-[10px] shadow-[0_0_20px_rgba(255,255,255,0.15)] hover:shadow-[0_0_30px_rgba(255,255,255,0.3)] transition-all flex items-center justify-center active:scale-95 group relative overflow-hidden">
                    <div className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-white/40 to-transparent -translate-x-full group-hover:animate-[shimmer_1.5s_infinite]"></div>
                    {actionLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <><Save className="w-4 h-4 mr-2" /> Commit Data</>}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  };

  const InventoryView = () => {
    const [newBatch, setNewBatch] = useState({ batch_number: '', volume: '' });

    const handleAddBatch = async (e) => {
      e.preventDefault();
      setActionLoading(true);
      const { error } = await supabase.from('inventory').insert([{ batch_number: newBatch.batch_number, initial_volume_liters: Number(newBatch.volume), current_volume_liters: Number(newBatch.volume), concentration_percentage: 10.0 }]);
      if (!error) { setNewBatch({ batch_number: '', volume: '' }); fetchAllDashboardData(role, profile.id); }
      else alert(error.message);
      setActionLoading(false);
    };

    return (
      <div className="space-y-8 animate-in slide-in-from-bottom-8 fade-in duration-1000 grid grid-cols-1 xl:grid-cols-3 gap-8">
        <div className="xl:col-span-1 bg-gradient-to-br from-white/8 to-white/2 backdrop-blur-2xl rounded-2xl border border-white/10 shadow-[0_10px_40px_rgba(0,0,0,0.4)] h-fit overflow-hidden relative group">
          <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-emerald-400/40 to-transparent"></div>
          <div className="absolute -right-16 -top-16 w-56 h-56 bg-emerald-500/15 rounded-full blur-[60px] opacity-30 group-hover:opacity-50 transition-opacity duration-700 pointer-events-none"></div>

          <div className="px-8 py-7 border-b border-white/10 bg-gradient-to-r from-white/5 to-transparent relative z-10">
            <h2 className="text-lg font-black text-white tracking-tight">New Shipment</h2>
            <p className="text-xs font-medium text-zinc-400 mt-2 uppercase tracking-wider">Register inventory batch</p>
          </div>
          <form onSubmit={handleAddBatch} className="p-8 space-y-7 relative z-10">
            <div className="group">
              <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-3 group-focus-within:text-emerald-400 transition-colors">Batch Reference</label>
              <input required type="text" value={newBatch.batch_number} onChange={e => setNewBatch({...newBatch, batch_number: e.target.value.toUpperCase()})} className="w-full px-5 py-4 bg-black/40 border border-white/10 rounded-2xl outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 uppercase font-mono font-bold text-white shadow-inner transition-all placeholder:text-zinc-700" placeholder="TS-B-001" />
            </div>
            <div className="group">
              <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-3 group-focus-within:text-emerald-400 transition-colors">Total Volume (L)</label>
              <div className="relative">
                <input required type="number" value={newBatch.volume} onChange={e => setNewBatch({...newBatch, volume: e.target.value})} className="w-full pl-5 pr-12 py-4 bg-black/40 border border-white/10 rounded-2xl outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 font-bold text-white shadow-inner transition-all placeholder:text-zinc-700" placeholder="10000" />
                <span className="absolute right-5 top-1/2 -translate-y-1/2 text-zinc-600 font-black">L</span>
              </div>
            </div>
            <button type="submit" disabled={actionLoading} className="w-full mt-4 px-5 py-4 bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 rounded-2xl font-bold uppercase tracking-widest text-[10px] shadow-[0_0_20px_rgba(52,211,153,0.1)] hover:bg-emerald-500 hover:text-white hover:shadow-[0_0_30px_rgba(52,211,153,0.4)] transition-all flex items-center justify-center active:scale-95 group">
              {actionLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <><Database className="w-4 h-4 mr-2 group-hover:animate-pulse" /> Initialize Inventory Block</>}
            </button>
          </form>
        </div>

        <div className="xl:col-span-2 bg-gradient-to-br from-white/8 to-white/2 backdrop-blur-2xl rounded-2xl border border-white/10 shadow-[0_10px_40px_rgba(0,0,0,0.4)] overflow-hidden flex flex-col relative">
          <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-cyan-400/40 to-transparent"></div>

          <div className="px-8 py-7 border-b border-white/10 bg-gradient-to-r from-white/5 to-transparent flex justify-between items-center">
            <div>
              <h2 className="text-lg font-black text-white tracking-tight">Stock Ledger</h2>
              <p className="text-xs font-medium text-zinc-400 mt-2 uppercase tracking-wider">Real-time inventory tracking</p>
            </div>
            <div className="w-2.5 h-2.5 bg-cyan-400 rounded-full shadow-[0_0_12px_rgba(34,211,238,0.8)] animate-pulse"></div>
          </div>
          <div className="flex-1 overflow-auto max-h-[600px] custom-scrollbar">
            <div className="space-y-3 min-w-[750px] p-6">
              <div className="grid grid-cols-12 gap-4 px-6 py-3 text-[9px] font-black text-zinc-500 uppercase tracking-[0.15em] border-b border-white/5 sticky top-0 bg-slate-950/50 backdrop-blur z-10">
                <div className="col-span-3">Batch ID</div>
                <div className="col-span-4">Volume Metrics</div>
                <div className="col-span-3">Age (Days)</div>
                <div className="col-span-2 text-right">Purity</div>
              </div>
              
              {inventory.length === 0 ? (
                <div className="py-24 flex flex-col items-center justify-center text-zinc-600">
                  <Database className="w-14 h-14 mb-4 opacity-20"/>
                  <span className="text-xs font-bold uppercase tracking-widest">No batches registered</span>
                </div>
              ) : inventory.map(item => {
                const { daysOld, strength } = calculateDegradation(item.received_at);
                const isWarning = daysOld > 20;
                const percentLeft = (Number(item.current_volume_liters) / Number(item.initial_volume_liters)) * 100;

                return (
                  <div key={item.id} className={`grid grid-cols-12 gap-4 items-center px-6 py-5 rounded-lg border transition-all shadow-[0_0_15px_rgba(0,0,0,0.1)] ${
                    isWarning ? 'bg-rose-500/10 border-rose-500/40 hover:bg-rose-500/15' : 'bg-white/5 border-white/5 hover:bg-white/[0.08] hover:border-white/15'
                  }`}>
                    <div className="col-span-3 font-mono font-bold text-white text-sm">{item.batch_number}</div>
                    <div className="col-span-4 pr-6">
                      <div className="flex flex-col gap-2.5">
                        <div className="flex justify-between items-end">
                          <span className="text-white font-black text-sm">{Number(item.current_volume_liters).toLocaleString()} L</span>
                          <span className="text-zinc-500 font-medium text-[10px] uppercase tracking-widest">/ {Number(item.initial_volume_liters).toLocaleString()} L</span>
                        </div>
                        <div className="w-full h-2 bg-black/40 rounded-full overflow-hidden border border-white/10">
                          <div className={`h-full rounded-full relative transition-all ${percentLeft < 20 ? 'bg-rose-500 shadow-[0_0_12px_rgba(244,63,94,0.5)]' : 'bg-indigo-500 shadow-[0_0_12px_rgba(99,102,241,0.5)]'}`} style={{width: `${percentLeft}%`}}>
                             <div className="absolute inset-0 bg-white/20 w-full animate-[shimmer_2s_infinite]"></div>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="col-span-3 text-zinc-400 font-mono text-sm font-bold">{daysOld} days</div>
                    <div className="col-span-2 flex justify-end">
                       <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest border backdrop-blur-md transition-all ${isWarning ? 'bg-rose-500/15 text-rose-300 border-rose-500/40 shadow-[0_0_15px_rgba(244,63,94,0.15)] animate-pulse' : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40 shadow-[0_0_15px_rgba(52,211,153,0.15)]'}`}>
                         {strength}% {isWarning && <AlertTriangle className="w-3.5 h-3.5"/>}
                       </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const MunicipalityDashboard = () => {
    const activeOrder = orders.find(o => o.status !== 'delivered' && o.status !== 'cancelled');
    const [requestVolume, setRequestVolume] = useState(5000);

    const handleRequest = async (e) => {
        e.preventDefault();
        setActionLoading(true);
        const { error } = await supabase.from('orders').insert([{ municipality_id: profile.id, volume_requested_liters: Number(requestVolume), status: 'pending' }]);
        if (!error) fetchAllDashboardData(role, profile.id);
        else alert(error.message);
        setActionLoading(false);
    };

    return (
      <div className="space-y-10 animate-in slide-in-from-bottom-8 fade-in duration-1000 max-w-5xl mx-auto mt-6">
        <div className="bg-gradient-to-br from-white/10 to-white/3 backdrop-blur-3xl p-16 rounded-3xl border border-white/15 shadow-[0_20px_80px_rgba(0,0,0,0.5)] text-center relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-cyan-500 via-indigo-500 to-emerald-500"></div>
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-gradient-to-r from-indigo-500/15 to-cyan-500/10 rounded-full blur-[120px] pointer-events-none"></div>

          <div className="inline-flex items-center justify-center w-28 h-28 bg-gradient-to-br from-indigo-400 to-indigo-600 rounded-3xl mb-10 shadow-[0_0_40px_rgba(99,102,241,0.4)] border border-indigo-300/30 relative z-10 overflow-hidden">
            <div className="absolute inset-0 bg-white/20 rounded-3xl"></div>
            <Droplet className="w-14 h-14 text-white drop-shadow-[0_0_12px_rgba(255,255,255,0.6)] relative z-10" />
          </div>
          <h2 className="text-5xl font-black text-white tracking-tight relative z-10 mb-3">{profile.municipality_name}</h2>
          <p className="text-sm font-bold text-indigo-200 mb-14 uppercase tracking-[0.2em] relative z-10">Official Chemical Procurement Portal</p>
          
          {!activeOrder ? (
            <form onSubmit={handleRequest} className="max-w-md mx-auto space-y-8 relative z-10">
              <div className="text-center bg-gradient-to-br from-white/8 to-white/3 p-12 rounded-2xl border border-white/15 shadow-[0_0_30px_rgba(0,0,0,0.2)] group transition-all hover:border-white/20">
                <label className="block text-[11px] font-bold text-zinc-300 uppercase tracking-widest mb-6 group-focus-within:text-indigo-300 transition-colors">Request Volume</label>
                <div className="relative flex items-center justify-center gap-6">
                  <input required type="number" min="500" step="100" value={requestVolume} onChange={e => setRequestVolume(e.target.value)}
                    className="bg-transparent border-b-2 border-white/20 focus:border-indigo-500 outline-none py-3 text-6xl font-black text-white transition-all text-center placeholder:text-zinc-800 w-40" />
                  <span className="text-2xl font-black text-zinc-500 uppercase">L</span>
                </div>
              </div>
              <button type="submit" disabled={actionLoading}
                className="w-full font-bold text-xs uppercase tracking-widest px-8 py-5 rounded-xl shadow-[0_15px_50px_rgba(99,102,241,0.3)] transition-all duration-300 flex items-center justify-center gap-3 bg-gradient-to-r from-indigo-500 to-indigo-600 text-white hover:from-indigo-400 hover:to-indigo-500 hover:shadow-[0_20px_60px_rgba(99,102,241,0.5)] active:scale-95 group relative overflow-hidden">
                <div className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:animate-[shimmer_1.5s_infinite]"></div>
                {actionLoading ? <RefreshCw className="w-5 h-5 animate-spin" /> : <><CheckCircle2 className="w-5 h-5" /> <span>Submit Request</span></>}
              </button>
            </form>
          ) : (
             <div className="bg-gradient-to-r from-amber-500/15 to-orange-500/10 border border-amber-500/40 text-amber-200 p-8 rounded-2xl font-bold uppercase tracking-widest text-xs flex items-center justify-center gap-4 shadow-[0_0_40px_rgba(251,191,36,0.15)] relative z-10">
                <Truck className="w-6 h-6 animate-bounce flex-shrink-0"/> Request being processed
             </div>
          )}
        </div>

        {activeOrder && (
          <div className="bg-gradient-to-br from-white/8 to-white/2 rounded-2xl border border-white/10 shadow-[0_10px_40px_rgba(0,0,0,0.4)] p-12 backdrop-blur-2xl relative overflow-hidden">
             <div className="absolute right-0 top-0 w-[300px] h-[300px] bg-emerald-500/5 rounded-full blur-[80px] pointer-events-none"></div>
            
            <h3 className="text-xl font-black text-white mb-16 flex flex-col md:flex-row items-start md:items-center justify-between">
              Active Logistics Pipeline 
              <span className="mt-4 md:mt-0 text-cyan-400 bg-cyan-500/10 border border-cyan-500/20 px-6 py-2 rounded-2xl text-xs uppercase tracking-widest shadow-[0_0_20px_rgba(34,211,238,0.1)]">{Number(activeOrder.volume_requested_liters).toLocaleString()} L Transiting</span>
            </h3>
            
            <div className="flex items-center justify-between relative px-4 md:px-10 z-10">
              <div className="absolute left-16 right-16 top-1/2 h-1 bg-white/5 rounded-full -z-10 -translate-y-1/2"></div>
              <div className={`absolute left-16 top-1/2 h-1 rounded-full -z-10 -translate-y-1/2 transition-all duration-1000 ease-out shadow-[0_0_10px_currentColor] ${
                activeOrder.status === 'pending' ? 'w-0' : (activeOrder.status === 'in_transit') ? 'w-1/2 bg-amber-400 text-amber-400' : 'w-[calc(100%-8rem)] bg-emerald-400 text-emerald-400'
              }`}></div>
              
              <div className="flex flex-col items-center">
                <div className="w-16 h-16 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/50 shadow-[0_0_30px_rgba(52,211,153,0.3)] z-10 relative backdrop-blur-md">
                  <CheckCircle2 className="w-7 h-7" />
                  <div className="absolute inset-0 rounded-2xl border border-emerald-400 animate-ping opacity-20"></div>
                </div>
                <span className="text-[10px] font-bold uppercase tracking-widest mt-6 text-white">Signal Sent</span>
              </div>

              <div className="flex flex-col items-center">
                <div className={`w-16 h-16 rounded-2xl flex items-center justify-center border z-10 transition-all duration-700 relative backdrop-blur-md ${
                  (activeOrder.status === 'in_transit') ? 'bg-amber-500/20 text-amber-400 border-amber-500/50 shadow-[0_0_30px_rgba(251,191,36,0.3)] scale-110' : 'bg-black/40 text-zinc-600 border-white/5'
                }`}>
                  <Truck className="w-7 h-7" />
                  {activeOrder.status === 'in_transit' && <div className="absolute inset-0 rounded-2xl border border-amber-400 animate-ping opacity-20"></div>}
                </div>
                <span className={`text-[10px] uppercase tracking-widest mt-6 ${activeOrder.status === 'in_transit' ? 'font-black text-amber-400' : 'font-bold text-zinc-600'}`}>Fleet Dispatched</span>
                {activeOrder.tanker_number && <span className="text-[10px] font-mono text-zinc-400 mt-2 bg-white/5 border border-white/10 px-3 py-1 rounded-lg">{activeOrder.tanker_number}</span>}
              </div>

              <div className="flex flex-col items-center">
                <div className="w-16 h-16 rounded-2xl bg-black/40 text-zinc-600 flex items-center justify-center border border-white/5 z-10 backdrop-blur-md">
                  <Building2 className="w-7 h-7" />
                </div>
                <span className="text-[10px] font-bold uppercase tracking-widest mt-6 text-zinc-600">Docked</span>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  const MunicipalityHistoryView = () => (
    <div className="space-y-8 animate-in slide-in-from-bottom-8 fade-in duration-1000 max-w-5xl mx-auto relative">
      <div className="bg-gradient-to-br from-white/8 to-white/2 backdrop-blur-2xl rounded-2xl border border-white/10 shadow-[0_10px_40px_rgba(0,0,0,0.4)] overflow-hidden flex flex-col h-[700px] relative z-10">
        <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-purple-400/40 to-transparent"></div>

        <div className="px-10 py-8 border-b border-white/10 bg-gradient-to-r from-white/5 to-transparent">
          <h2 className="text-lg font-black text-white flex items-center tracking-tight gap-3"><Archive className="w-5 h-5 text-purple-400"/> Delivery Archive</h2>
          <p className="text-xs font-medium text-zinc-400 mt-2 uppercase tracking-wider">Complete transaction history & documentation</p>
        </div>
        <div className="flex-1 overflow-auto custom-scrollbar p-8">
          <div className="space-y-3 min-w-[800px]">
            <div className="grid grid-cols-12 gap-4 px-6 py-3 text-[9px] font-black text-zinc-500 uppercase tracking-[0.15em] border-b border-white/5 sticky top-0 bg-slate-950/50 backdrop-blur z-10">
              <div className="col-span-3">Date</div>
              <div className="col-span-3">Volume</div>
              <div className="col-span-3">Status</div>
              <div className="col-span-3 text-right">Actions</div>
            </div>

            {orders.length === 0 ? (
              <div className="py-24 flex flex-col items-center justify-center text-zinc-600">
                <Archive className="w-14 h-14 mb-4 opacity-20"/>
                <span className="text-xs font-bold uppercase tracking-widest">No delivery records</span>
              </div>
            ) : orders.map(order => (
              <div key={order.id} className="grid grid-cols-12 gap-4 items-center px-6 py-5 bg-white/5 border border-white/5 hover:bg-white/[0.08] hover:border-white/15 rounded-lg transition-all shadow-[0_0_15px_rgba(0,0,0,0.1)]">
                <div className="col-span-3 font-mono font-bold text-white text-sm">{new Date(order.created_at).toLocaleDateString('en-IN')}</div>
                <div className="col-span-3 font-black text-emerald-400 text-base tracking-tight drop-shadow-[0_0_8px_rgba(52,211,153,0.3)]">{Number(order.volume_requested_liters).toLocaleString()} L</div>
                <div className="col-span-3">
                  <span className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest border backdrop-blur-md inline-block transition-all ${order.status === 'pending' ? 'bg-zinc-600/30 text-zinc-300 border-zinc-500/40' : order.status === 'delivered' ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40 shadow-[0_0_15px_rgba(52,211,153,0.15)]' : 'bg-amber-500/15 text-amber-300 border-amber-500/40'}`}>
                    {order.status.replace('_', ' ')}
                  </span>
                </div>
                <div className="col-span-3 flex justify-end">
                  {order.status === 'delivered' ? (
                    <button
                      onClick={() => handleDownloadInvoice(order)}
                      disabled={isGeneratingPdf === order.id}
                      className="flex items-center gap-2 px-4 py-2 bg-indigo-500/15 border border-indigo-500/40 rounded-lg font-bold text-[9px] uppercase tracking-widest text-indigo-300 hover:text-white hover:bg-indigo-500/30 hover:border-indigo-500/60 transition-all active:scale-95 shadow-[0_0_15px_rgba(99,102,241,0.15)]">
                      {isGeneratingPdf === order.id ? <RefreshCw className="w-3.5 h-3.5 animate-spin"/> : <FileDown className="w-3.5 h-3.5"/>}
                      <span>Invoice</span>
                    </button>
                  ) : <span className="text-zinc-500 uppercase tracking-widest text-[9px] font-bold flex items-center gap-1.5"><RefreshCw className="w-3 h-3 animate-spin"/> In Progress</span>}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  if (!session || !profile) return null;

  return (
    <div className="min-h-screen bg-[#050505] font-sans text-zinc-100 selection:bg-indigo-500/30 flex flex-col md:flex-row overflow-hidden">

      {/* Background ambient lighting */}
      <div className="fixed inset-0 z-0 pointer-events-none">
         <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-indigo-900/10 rounded-full blur-[120px]"></div>
         <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-emerald-900/10 rounded-full blur-[120px]"></div>
         <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-[0.03] mix-blend-overlay"></div>
      </div>

      {/* Mobile Menu Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-30 md:hidden" onClick={() => setMobileMenuOpen(false)}></div>
      )}

      {/* Premium Sidebar - Desktop & Mobile */}
      <aside className={`w-80 bg-gradient-to-br from-white/5 to-white/[0.02] backdrop-blur-3xl border border-white/10 rounded-[2.5rem] p-8 flex flex-col z-40 shadow-[0_20px_60px_rgba(0,0,0,0.6)] relative overflow-hidden group transition-all duration-300 ${
        mobileMenuOpen ? 'fixed inset-y-0 left-0 m-4 rounded-2xl' : 'hidden md:flex'
      } md:static md:m-6 md:mr-0 md:rounded-[2.5rem]`}>
        {/* Gradient border animation */}
        <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-indigo-400/60 to-transparent"></div>

        {/* Subtle background glow */}
        <div className="absolute top-1/2 right-0 w-96 h-96 bg-gradient-to-l from-indigo-500/5 to-transparent rounded-full blur-[80px] pointer-events-none -z-10"></div>

        {/* Brand section */}
        <div className="flex items-center gap-4 mb-14 relative z-10">
          <div className="w-14 h-14 bg-gradient-to-br from-indigo-400 to-indigo-600 flex items-center justify-center rounded-2xl shadow-[0_0_30px_rgba(99,102,241,0.4)] relative overflow-hidden">
            <div className="absolute inset-0 bg-white/10 rounded-2xl backdrop-blur-sm"></div>
            <Droplet className="w-7 h-7 text-white relative z-10 drop-shadow-[0_0_8px_rgba(255,255,255,0.5)]" />
          </div>
          <div>
            <h2 className="text-2xl font-black tracking-tight text-white">JMJ</h2>
            <p className="text-xs font-bold text-indigo-300 uppercase tracking-[0.1em] mt-1">Trading</p>
          </div>
        </div>

        {/* Navigation menu */}
        <nav className="space-y-3 flex-1 relative z-10">
          <div className="text-[9px] font-black text-zinc-500 uppercase tracking-[0.15em] px-4 mb-5">Navigation</div>

          <button onClick={() => setActiveView('dashboard')} className={`w-full flex items-center gap-4 px-5 py-3.5 rounded-xl font-bold text-xs uppercase tracking-widest transition-all duration-300 group-nav ${activeView === 'dashboard' ? 'bg-gradient-to-r from-indigo-500/25 to-indigo-400/10 text-white shadow-[0_0_20px_rgba(99,102,241,0.2)] border border-indigo-400/40' : 'text-zinc-400 hover:text-zinc-200 hover:bg-white/5 border border-transparent hover:border-white/5'}`}>
            <LayoutDashboard className={`w-5 h-5 flex-shrink-0 ${activeView === 'dashboard' ? 'text-indigo-300 drop-shadow-[0_0_8px_rgba(99,102,241,0.6)]' : 'text-zinc-500 group-hover:text-indigo-400 transition-colors'}`} />
            <span>Dashboard</span>
            {activeView === 'dashboard' && <div className="ml-auto w-2 h-2 rounded-full bg-indigo-400 shadow-[0_0_8px_rgba(99,102,241,0.8)]"></div>}
          </button>

          {role === 'admin' ? (
            <>
              <button onClick={() => setActiveView('reports')} className={`w-full flex items-center gap-4 px-5 py-3.5 rounded-xl font-bold text-xs uppercase tracking-widest transition-all duration-300 ${activeView === 'reports' ? 'bg-gradient-to-r from-indigo-500/25 to-indigo-400/10 text-white shadow-[0_0_20px_rgba(99,102,241,0.2)] border border-indigo-400/40' : 'text-zinc-400 hover:text-zinc-200 hover:bg-white/5 border border-transparent hover:border-white/5'}`}>
                <BarChart3 className={`w-5 h-5 flex-shrink-0 ${activeView === 'reports' ? 'text-indigo-300 drop-shadow-[0_0_8px_rgba(99,102,241,0.6)]' : 'text-zinc-500 group-hover:text-indigo-400 transition-colors'}`} />
                <span>Analytics</span>
                {activeView === 'reports' && <div className="ml-auto w-2 h-2 rounded-full bg-indigo-400 shadow-[0_0_8px_rgba(99,102,241,0.8)]"></div>}
              </button>

              <button onClick={() => setActiveView('approvals')} className={`w-full flex items-center gap-4 px-5 py-3.5 rounded-xl font-bold text-xs uppercase tracking-widest transition-all duration-300 ${activeView === 'approvals' ? 'bg-gradient-to-r from-indigo-500/25 to-indigo-400/10 text-white shadow-[0_0_20px_rgba(99,102,241,0.2)] border border-indigo-400/40' : 'text-zinc-400 hover:text-zinc-200 hover:bg-white/5 border border-transparent hover:border-white/5'}`}>
                <Inbox className={`w-5 h-5 flex-shrink-0 ${activeView === 'approvals' ? 'text-indigo-300 drop-shadow-[0_0_8px_rgba(99,102,241,0.6)]' : 'text-zinc-500 group-hover:text-indigo-400 transition-colors'}`} />
                <span>Approvals</span>
                {orders.filter(o => o.status === 'pending').length > 0 && (
                  <span className="ml-auto bg-gradient-to-r from-amber-500 to-orange-500 text-white text-[9px] font-black px-2.5 py-1 rounded-lg shadow-[0_0_15px_rgba(251,191,36,0.5)] scale-95">{orders.filter(o => o.status === 'pending').length}</span>
                )}
                {activeView === 'approvals' && <div className="ml-auto w-2 h-2 rounded-full bg-indigo-400 shadow-[0_0_8px_rgba(99,102,241,0.8)]"></div>}
              </button>

              <button onClick={() => setActiveView('dispatch')} className={`w-full flex items-center gap-4 px-5 py-3.5 rounded-xl font-bold text-xs uppercase tracking-widest transition-all duration-300 ${activeView === 'dispatch' ? 'bg-gradient-to-r from-indigo-500/25 to-indigo-400/10 text-white shadow-[0_0_20px_rgba(99,102,241,0.2)] border border-indigo-400/40' : 'text-zinc-400 hover:text-zinc-200 hover:bg-white/5 border border-transparent hover:border-white/5'}`}>
                <Truck className={`w-5 h-5 flex-shrink-0 ${activeView === 'dispatch' ? 'text-indigo-300 drop-shadow-[0_0_8px_rgba(99,102,241,0.6)]' : 'text-zinc-500 group-hover:text-indigo-400 transition-colors'}`} />
                <span>Fleet Dispatch</span>
                {activeView === 'dispatch' && <div className="ml-auto w-2 h-2 rounded-full bg-indigo-400 shadow-[0_0_8px_rgba(99,102,241,0.8)]"></div>}
              </button>

              <button onClick={() => setActiveView('inventory')} className={`w-full flex items-center gap-4 px-5 py-3.5 rounded-xl font-bold text-xs uppercase tracking-widest transition-all duration-300 ${activeView === 'inventory' ? 'bg-gradient-to-r from-indigo-500/25 to-indigo-400/10 text-white shadow-[0_0_20px_rgba(99,102,241,0.2)] border border-indigo-400/40' : 'text-zinc-400 hover:text-zinc-200 hover:bg-white/5 border border-transparent hover:border-white/5'}`}>
                <Database className={`w-5 h-5 flex-shrink-0 ${activeView === 'inventory' ? 'text-indigo-300 drop-shadow-[0_0_8px_rgba(99,102,241,0.6)]' : 'text-zinc-500 group-hover:text-indigo-400 transition-colors'}`} />
                <span>Inventory</span>
                {activeView === 'inventory' && <div className="ml-auto w-2 h-2 rounded-full bg-indigo-400 shadow-[0_0_8px_rgba(99,102,241,0.8)]"></div>}
              </button>
            </>
          ) : (
            <button onClick={() => setActiveView('history')} className={`w-full flex items-center gap-4 px-5 py-3.5 rounded-xl font-bold text-xs uppercase tracking-widest transition-all duration-300 ${activeView === 'history' ? 'bg-gradient-to-r from-indigo-500/25 to-indigo-400/10 text-white shadow-[0_0_20px_rgba(99,102,241,0.2)] border border-indigo-400/40' : 'text-zinc-400 hover:text-zinc-200 hover:bg-white/5 border border-transparent hover:border-white/5'}`}>
              <Archive className={`w-5 h-5 flex-shrink-0 ${activeView === 'history' ? 'text-indigo-300 drop-shadow-[0_0_8px_rgba(99,102,241,0.6)]' : 'text-zinc-500 group-hover:text-indigo-400 transition-colors'}`} />
              <span>Audit Vault</span>
              {activeView === 'history' && <div className="ml-auto w-2 h-2 rounded-full bg-indigo-400 shadow-[0_0_8px_rgba(99,102,241,0.8)]"></div>}
            </button>
          )}
        </nav>

        {/* User profile card */}
        <div className="mt-auto bg-gradient-to-br from-white/5 to-white/[0.02] p-5 rounded-2xl border border-white/10 shadow-[0_0_20px_rgba(0,0,0,0.3)] relative z-10 overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/10 to-transparent rounded-2xl pointer-events-none"></div>
          <div className="flex items-center gap-3 mb-4 relative z-10">
            <div className={`w-11 h-11 rounded-xl flex items-center justify-center font-black text-xs border shadow-[0_0_15px_currentColor] transition-all ${role === 'admin' ? 'bg-gradient-to-br from-indigo-500/30 to-indigo-600/20 text-indigo-300 border-indigo-400/40' : 'bg-gradient-to-br from-emerald-500/30 to-emerald-600/20 text-emerald-300 border-emerald-400/40'}`}>
              {role === 'admin' ? '⚙️' : '🏛️'}
            </div>
            <div className="flex flex-col truncate flex-1">
              <span className="font-bold text-white text-sm truncate">{profile.full_name}</span>
              <span className="text-zinc-400 text-[10px] uppercase tracking-widest font-bold truncate mt-0.5">{role === 'admin' ? 'System Admin' : 'Municipality'}</span>
            </div>
          </div>
          <button onClick={handleLogout} className="w-full flex items-center justify-center gap-2 text-[10px] font-bold text-zinc-300 uppercase tracking-widest hover:text-rose-300 transition-all duration-300 py-2.5 rounded-lg hover:bg-rose-500/10 active:scale-95 border border-transparent hover:border-rose-500/20 relative z-10">
            <LogOut className="w-4 h-4" /> <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto h-screen p-4 md:p-12 relative z-10 custom-scrollbar bg-gradient-to-b from-slate-950 via-slate-950 to-slate-900 w-full">
        {/* Ambient background */}
        <div className="fixed inset-0 z-0 pointer-events-none">
          <div className="absolute top-20 right-1/3 w-96 h-96 bg-indigo-600/5 rounded-full blur-[100px]"></div>
        </div>

        {/* Mobile Header with Menu Toggle */}
        <div className="md:hidden fixed top-4 left-4 right-4 z-50 flex items-center justify-between gap-4">
          <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="w-10 h-10 bg-gradient-to-br from-white/20 to-white/10 border border-white/15 rounded-lg flex items-center justify-center hover:bg-white/30 transition-all active:scale-95">
            <Menu className="w-5 h-5 text-white" />
          </button>
          <div className="flex-1 text-center">
            <h2 className="text-lg font-black text-white tracking-tight">JMJ Trading</h2>
          </div>
          <div className="w-10"></div>
        </div>

        <div className="max-w-[1400px] mx-auto pt-20 md:pt-6 relative z-10">

          {/* Premium Page Header */}
          <div className="mb-10 md:mb-16 animate-in slide-in-from-left-8 fade-in duration-700 flex flex-col md:flex-row md:items-end md:justify-between gap-6 md:gap-8">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-4">
                <div className="h-1 w-10 bg-gradient-to-r from-indigo-500 to-transparent rounded-full"></div>
                <span className="text-[10px] font-black text-indigo-400 uppercase tracking-[0.25em] letter-spacing">Live Interface</span>
              </div>
              <h1 className="text-4xl md:text-6xl font-black text-white tracking-tighter leading-tight mb-2">
                {activeView === 'dashboard' && (role === 'admin' ? 'Command Center' : 'Requisition Portal')}
                {activeView === 'reports' && 'Analytics & Insights'}
                {activeView === 'approvals' && 'Order Validations'}
                {activeView === 'dispatch' && 'Fleet Operations'}
                {activeView === 'inventory' && 'Stock Management'}
                {activeView === 'history' && 'Audit Archive'}
              </h1>
              <p className="text-zinc-400 text-xs md:text-sm font-medium tracking-wide">
                {activeView === 'dashboard' && 'Real-time logistics coordination'}
                {activeView === 'reports' && 'Comprehensive business intelligence'}
                {activeView === 'approvals' && 'Pending request processing'}
                {activeView === 'dispatch' && 'Active delivery tracking'}
                {activeView === 'inventory' && 'Dynamic stock visualization'}
                {activeView === 'history' && 'Complete transaction record'}
              </p>
            </div>

            {/* Status Indicator */}
            <div className="hidden md:flex items-center gap-3 bg-gradient-to-r from-emerald-500/10 to-emerald-500/5 backdrop-blur-md px-4 md:px-6 py-2.5 md:py-3.5 rounded-full border border-emerald-500/20 shadow-[0_0_20px_rgba(52,211,153,0.1)]">
               <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_10px_rgba(52,211,153,0.8)]"></div>
               <span className="text-xs font-bold text-emerald-300 tracking-widest uppercase">System Live</span>
            </div>
          </div>
          
          {/* View Routing */}
          <div className="pb-20">
            {activeView === 'dashboard' && (role === 'admin' ? <DashboardOverview /> : <MunicipalityDashboard />)}
            {activeView === 'reports' && <ReportsView />}
            {activeView === 'approvals' && <ApprovalsView />}
            {activeView === 'dispatch' && <DispatchBoardView />}
            {activeView === 'inventory' && <InventoryView />}
            {activeView === 'history' && <MunicipalityHistoryView />}
          </div>
          
        </div>
      </main>

      {/* --- HIDDEN PDF INVOICE RENDER CONTAINER (STRICT HEX COLORS FOR HTML2CANVAS) --- */}
      {activeInvoiceOrder && (
        <div className="fixed top-0 left-0 -z-[9999] opacity-0 pointer-events-none">
          <div id="invoice-capture" className="w-[800px] bg-[#ffffff] text-[#18181b] p-12 font-sans">
            
            {/* Invoice Header */}
            <div className="flex justify-between items-start border-b-2 border-[#e4e4e7] pb-8 mb-8">
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 bg-[#4f46e5] rounded-lg flex items-center justify-center">
                  <Droplet className="w-6 h-6 text-[#ffffff]" />
                </div>
                <div>
                  <h1 className="text-2xl font-black tracking-tight text-[#18181b]">JMJ Trading</h1>
                  <p className="text-sm font-bold text-[#71717a] uppercase tracking-widest mt-1">Authorized State Supplier</p>
                </div>
              </div>
              <div className="text-right">
                <h2 className="text-3xl font-black text-[#d4d4d8] tracking-tight uppercase">Invoice</h2>
                <p className="font-mono font-bold text-[#52525b] mt-2">{activeInvoiceOrder.invoices[0]?.invoice_number || 'PENDING'}</p>
              </div>
            </div>

            {/* Bill To & Details */}
            <div className="flex justify-between mb-12">
              <div>
                <p className="text-xs font-bold text-[#a1a1aa] uppercase tracking-widest mb-2">Billed To</p>
                <h3 className="text-xl font-bold text-[#18181b]">{activeInvoiceOrder.profiles?.municipality_name}</h3>
                <p className="text-sm text-[#71717a] mt-1">Telangana State Municipal Corporation</p>
              </div>
              <div className="text-right">
                <p className="text-xs font-bold text-[#a1a1aa] uppercase tracking-widest mb-2">Date of Issue</p>
                <p className="text-sm font-bold text-[#18181b]">{new Date(activeInvoiceOrder.invoices[0]?.issued_at).toLocaleDateString()}</p>
                <p className="text-xs font-bold text-[#a1a1aa] uppercase tracking-widest mt-4 mb-2">Delivery Vehicle</p>
                <p className="text-sm font-bold text-[#18181b]">{activeInvoiceOrder.tanker_number || 'N/A'}</p>
              </div>
            </div>

            {/* Line Items */}
            <table className="w-full text-left mb-12">
              <thead className="border-y-2 border-[#e4e4e7]">
                <tr>
                  <th className="py-4 text-xs font-bold text-[#71717a] uppercase tracking-widest">Description</th>
                  <th className="py-4 text-xs font-bold text-[#71717a] uppercase tracking-widest text-center">Qty (Liters)</th>
                  <th className="py-4 text-xs font-bold text-[#71717a] uppercase tracking-widest text-right">Unit Price</th>
                  <th className="py-4 text-xs font-bold text-[#71717a] uppercase tracking-widest text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="border-b border-[#e4e4e7]">
                <tr>
                  <td className="py-6">
                    <p className="font-bold text-[#18181b] text-lg">Sodium Hypochlorite Solution</p>
                    <p className="text-sm text-[#71717a] mt-1">Industrial Grade • Water Treatment Purifier</p>
                  </td>
                  <td className="py-6 text-center font-bold text-[#18181b]">{Number(activeInvoiceOrder.volume_requested_liters).toLocaleString()}</td>
                  <td className="py-6 text-right font-bold text-[#18181b]">₹{activeInvoiceOrder.invoices[0] ? (activeInvoiceOrder.invoices[0].amount_inr / activeInvoiceOrder.volume_requested_liters).toFixed(2) : '0'}</td>
                  <td className="py-6 text-right font-black text-[#4f46e5] text-xl">₹{Number(activeInvoiceOrder.invoices[0]?.amount_inr || 0).toLocaleString('en-IN')}</td>
                </tr>
              </tbody>
            </table>

            {/* Total */}
            <div className="flex justify-end mb-16">
              <div className="w-1/2">
                <div className="flex justify-between py-3">
                  <span className="font-bold text-[#71717a] uppercase tracking-widest text-sm">Subtotal</span>
                  <span className="font-bold text-[#18181b] text-lg">₹{Number(activeInvoiceOrder.invoices[0]?.amount_inr || 0).toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between py-4 border-t-4 border-[#18181b] mt-2">
                  <span className="font-black text-[#18181b] uppercase tracking-widest text-xl">Total Due</span>
                  <span className="font-black text-[#4f46e5] text-3xl">₹{Number(activeInvoiceOrder.invoices[0]?.amount_inr || 0).toLocaleString('en-IN')}</span>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="text-center pt-8 border-t border-[#e4e4e7] text-[#a1a1aa] text-xs font-bold uppercase tracking-widest">
              <p>This is a system-generated document. For queries, contact HQ.</p>
              <p className="mt-2 text-[#4f46e5]">jmjtrading.in</p>
            </div>
          </div>
        </div>
      )}

      {/* Custom Scrollbar CSS embedded for convenience */}
      <style dangerouslySetInnerHTML={{__html: `
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
          height: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(255, 255, 255, 0.02);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.1);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(255, 255, 255, 0.2);
        }
        @keyframes shimmer {
          100% { transform: translateX(100%); }
        }
      `}} />
    </div>
  );
}
