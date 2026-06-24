'use client';
// @ts-nocheck

import React, { useState, useEffect } from 'react';
import { 
  Building2, Truck, Droplet, IndianRupee, Clock, AlertTriangle, 
  CheckCircle2, FileDown, RefreshCw, LayoutDashboard, Database, LogOut, Lock, Plus, Edit2, Save, X, Inbox, Check, Archive, ChevronRight, Zap, BarChart3, BadgeIndianRupee, Activity 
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
  
  const [inventory, setInventory] = useState([]);
  const [orders, setOrders] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [municipalities, setMunicipalities] = useState([]);
  const [actionLoading, setActionLoading] = useState(false);
  
  const [activeInvoiceOrder, setActiveInvoiceOrder] = useState(null);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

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
      <div className="min-h-screen relative flex items-center justify-center p-4 bg-[#030303] selection:bg-indigo-500/30 overflow-hidden font-sans">
        <div className="absolute top-[10%] left-[20%] w-[600px] h-[600px] rounded-full bg-indigo-600/10 blur-[150px] animate-pulse pointer-events-none"></div>
        <div className="absolute bottom-[10%] right-[20%] w-[500px] h-[500px] rounded-full bg-emerald-600/10 blur-[150px] animate-pulse pointer-events-none" style={{animationDelay: '2s'}}></div>
        
        <div className="w-full max-w-md bg-white/[0.02] backdrop-blur-3xl rounded-[2.5rem] shadow-[0_8px_32px_rgba(0,0,0,0.5)] border border-white/5 z-10 animate-in fade-in zoom-in-95 duration-700 relative overflow-hidden">
          <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-indigo-500/50 to-transparent"></div>
          <div className="p-12 text-center border-b border-white/5 relative">
            <div className="w-20 h-20 bg-gradient-to-br from-indigo-500 to-violet-700 rounded-3xl flex items-center justify-center mx-auto mb-8 shadow-[0_0_40px_rgba(99,102,241,0.4)] relative">
              <div className="absolute inset-0 bg-white/20 rounded-3xl backdrop-blur-md border border-white/20"></div>
              <Droplet className="w-10 h-10 text-white relative z-10" />
            </div>
            <h1 className="text-3xl font-black text-white tracking-tight">JMJ <span className="text-zinc-500 font-light">Trading</span></h1>
            <p className="text-xs text-indigo-300/70 mt-3 font-semibold uppercase tracking-[0.2em]">State Procurement Portal</p>
          </div>

          <form onSubmit={handleLogin} className="p-12 space-y-8 bg-black/20">
            {loginError && (
              <div className="p-4 bg-rose-500/10 text-rose-400 text-xs font-bold uppercase tracking-wider rounded-2xl border border-rose-500/20 flex items-center">
                <AlertTriangle className="w-4 h-4 mr-3 flex-shrink-0"/>{loginError}
              </div>
            )}
            <div className="space-y-6">
              <div className="group">
                <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-3 group-focus-within:text-indigo-400 transition-colors">Official Email</label>
                <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} 
                  className="w-full px-5 py-4 bg-white/5 border border-white/10 rounded-2xl focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all text-white placeholder:text-zinc-600 shadow-inner font-medium" 
                  placeholder="officer@telangana.gov.in" />
              </div>
              <div className="group">
                <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-3 group-focus-within:text-indigo-400 transition-colors">Password</label>
                <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} 
                  className="w-full px-5 py-4 bg-white/5 border border-white/10 rounded-2xl focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all text-white placeholder:text-zinc-600 shadow-inner font-medium" 
                  placeholder="••••••••" />
              </div>
            </div>
            <button type="submit" disabled={authLoading} 
              className="w-full bg-white text-black hover:bg-zinc-200 font-bold py-4 rounded-2xl shadow-[0_0_30px_rgba(255,255,255,0.1)] transition-all duration-300 active:scale-[0.98] flex items-center justify-center space-x-3 group overflow-hidden relative">
              <div className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-white/40 to-transparent -translate-x-full group-hover:animate-[shimmer_1.5s_infinite]"></div>
              {authLoading ? <RefreshCw className="w-5 h-5 animate-spin" /> : <><Lock className="w-4 h-4 text-zinc-600" /> <span>Initialize Uplink</span></>}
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
      <div className="space-y-8 animate-in slide-in-from-bottom-8 fade-in duration-1000 ease-out">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { label: 'Total Stock Available', value: `${totalAvailableStock.toLocaleString()} L`, icon: Droplet, color: 'text-indigo-400', glow: 'shadow-[0_0_30px_rgba(99,102,241,0.15)]', bg: 'bg-indigo-500/10' },
            { label: 'Pending Requests', value: orders.filter(o => o.status === 'pending').length, icon: Inbox, color: 'text-amber-400', glow: 'shadow-[0_0_30px_rgba(251,191,36,0.15)]', bg: 'bg-amber-500/10' },
            { label: 'Unpaid Invoices', value: `₹ ${pendingInvoicesTotal.toLocaleString('en-IN')}`, icon: IndianRupee, color: 'text-rose-400', glow: 'shadow-[0_0_30px_rgba(244,63,94,0.15)]', bg: 'bg-rose-500/10' },
            { label: 'Active Deliveries', value: orders.filter(o => o.status === 'in_transit' || o.status === 'loading').length, icon: Truck, color: 'text-cyan-400', glow: 'shadow-[0_0_30px_rgba(34,211,238,0.15)]', bg: 'bg-cyan-500/10' },
          ].map((stat, i) => (
            <div key={i} className={`group bg-white/[0.02] backdrop-blur-xl p-8 rounded-3xl border border-white/5 hover:border-white/10 hover:bg-white/[0.04] transition-all duration-500 ease-out relative overflow-hidden ${stat.glow} hover:-translate-y-1`}>
              <div className={`absolute -right-10 -top-10 w-32 h-32 ${stat.bg} rounded-full blur-[40px] group-hover:scale-150 transition-transform duration-700 ease-out`}></div>
              <div className="flex flex-col h-full justify-between relative z-10">
                <div className="flex justify-between items-start mb-6">
                  <div className={`p-3 rounded-2xl bg-black/40 border border-white/5 shadow-inner`}>
                    <stat.icon className={`w-5 h-5 ${stat.color}`} />
                  </div>
                </div>
                <div>
                  <h3 className="text-3xl font-black text-white tracking-tight">{stat.value}</h3>
                  <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mt-2">{stat.label}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-white/[0.02] backdrop-blur-xl rounded-3xl border border-white/5 flex flex-col overflow-hidden shadow-[0_8px_32px_rgba(0,0,0,0.3)]">
            <div className="px-8 py-6 border-b border-white/5 flex justify-between items-center bg-black/20">
              <h2 className="text-sm font-bold text-white uppercase tracking-widest flex items-center"><Zap className="w-4 h-4 mr-3 text-cyan-400"/> Logistics Feed</h2>
            </div>
            <div className="flex-1 overflow-auto p-4">
              <div className="space-y-2">
                {orders.length === 0 ? <div className="p-8 text-center text-zinc-600 text-xs font-bold uppercase tracking-wider">No active orders</div> : orders.slice(0, 5).map((order) => (
                  <div key={order.id} className="flex items-center justify-between p-4 rounded-2xl bg-white/[0.02] hover:bg-white/[0.05] border border-transparent hover:border-white/10 transition-all group">
                    <div className="flex items-center space-x-4">
                      <div className="w-2 h-2 rounded-full bg-zinc-700 group-hover:bg-cyan-400 transition-colors"></div>
                      <div>
                        <p className="text-sm font-bold text-zinc-200">{order.profiles?.municipality_name || 'Unknown'}</p>
                        <p className="text-xs text-zinc-500 font-medium mt-1">{Number(order.volume_requested_liters).toLocaleString()} L</p>
                      </div>
                    </div>
                    <span className={`px-3 py-1.5 rounded-xl text-[10px] font-bold uppercase tracking-widest border backdrop-blur-md ${
                      order.status === 'pending' ? 'bg-zinc-500/10 text-zinc-400 border-zinc-500/20' : 
                      order.status === 'delivered' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 shadow-[0_0_15px_rgba(52,211,153,0.1)]' : 
                      'bg-amber-500/10 text-amber-400 border-amber-500/20 shadow-[0_0_15px_rgba(251,191,36,0.1)]'
                    }`}>
                      {order.status.replace('_', ' ')}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-white/[0.02] backdrop-blur-xl rounded-3xl border border-white/5 flex flex-col overflow-hidden shadow-[0_8px_32px_rgba(0,0,0,0.3)] relative">
            <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-rose-500/20 to-transparent"></div>
            <div className="px-8 py-6 border-b border-white/5 flex justify-between items-center bg-black/20">
              <h2 className="text-sm font-bold text-white uppercase tracking-widest flex items-center"><Activity className="w-4 h-4 mr-3 text-rose-500"/> Degradation Monitor</h2>
            </div>
            <div className="flex-1 overflow-auto p-4">
              <div className="space-y-2">
                {inventory.length === 0 ? <div className="p-8 text-center text-zinc-600 text-xs font-bold uppercase tracking-wider">No inventory</div> : inventory.slice(0, 5).map(item => {
                  const { daysOld, strength } = calculateDegradation(item.received_at);
                  const isWarning = daysOld > 20;
                  return (
                    <div key={item.id} className={`flex items-center justify-between p-4 rounded-2xl border transition-all ${
                      isWarning ? 'bg-rose-500/5 border-rose-500/20 hover:bg-rose-500/10' : 'bg-white/[0.02] border-transparent hover:border-white/10 hover:bg-white/[0.05]'
                    }`}>
                      <div className="flex items-center space-x-4">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-xs ${isWarning ? 'bg-rose-500/20 text-rose-400' : 'bg-white/5 text-zinc-400'}`}>
                          {item.batch_number.split('-').pop()}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-zinc-200">{item.batch_number}</p>
                          <p className="text-xs text-zinc-500 font-medium mt-1">Age: {daysOld} days</p>
                        </div>
                      </div>
                      <div className={`flex flex-col items-end`}>
                         <span className={`text-lg font-black tracking-tight ${isWarning ? 'text-rose-400 drop-shadow-[0_0_8px_rgba(244,63,94,0.5)]' : 'text-emerald-400'}`}>
                           {strength}%
                         </span>
                         <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-600 mt-1">Purity</span>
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
      <div className="space-y-8 animate-in slide-in-from-bottom-8 fade-in duration-1000 ease-out">
        <div className="bg-white/[0.02] backdrop-blur-xl rounded-3xl border border-white/5 p-8 shadow-[0_8px_32px_rgba(0,0,0,0.3)] relative">
          <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 space-y-4 md:space-y-0">
            <h2 className="text-sm font-bold text-white uppercase tracking-widest flex items-center"><BadgeIndianRupee className="w-4 h-4 mr-3 text-emerald-400"/> Revenue Lifecycle</h2>
            <div className="flex space-x-6 text-sm">
               <div className="flex items-center"><div className="w-3 h-3 rounded-full bg-[#10b981] mr-2 shadow-[0_0_10px_#10b981]"></div><span className="text-zinc-300 font-bold">₹{totalPaid.toLocaleString('en-IN')} Collected</span></div>
               <div className="flex items-center"><div className="w-3 h-3 rounded-full bg-[#f43f5e] mr-2 shadow-[0_0_10px_#f43f5e]"></div><span className="text-zinc-300 font-bold">₹{totalPending.toLocaleString('en-IN')} Pending</span></div>
            </div>
          </div>
          <div className="w-full">
            <ResponsiveContainer width="100%" height={250} minWidth={0}>
              <PieChart>
                <Pie data={financeData} cx="50%" cy="50%" innerRadius={80} outerRadius={110} paddingAngle={5} dataKey="value" stroke="none">
                  {financeData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => `₹${value.toLocaleString('en-IN')}`} contentStyle={{backgroundColor: '#000', border: '1px solid #333', borderRadius: '12px'}} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-white/[0.02] backdrop-blur-xl rounded-3xl border border-white/5 p-8 shadow-[0_8px_32px_rgba(0,0,0,0.3)] relative">
            <h2 className="text-sm font-bold text-white uppercase tracking-widest flex items-center mb-8"><BarChart3 className="w-4 h-4 mr-3 text-indigo-400"/> Volume by Municipality</h2>
            <div className="w-full">
              <ResponsiveContainer width="100%" height={300} minWidth={0}>
                <BarChart data={barData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#333" vertical={false} />
                  <XAxis dataKey="name" stroke="#888" fontSize={10} tickLine={false} axisLine={false} />
                  <YAxis stroke="#888" fontSize={10} tickLine={false} axisLine={false} />
                  <Tooltip cursor={{fill: '#222'}} contentStyle={{backgroundColor: '#000', border: '1px solid #333', borderRadius: '12px'}} />
                  <Bar dataKey="volume" fill="#6366f1" radius={[4, 4, 0, 0]}>
                    {barData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={index % 2 === 0 ? '#6366f1' : '#818cf8'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white/[0.02] backdrop-blur-xl rounded-3xl border border-white/5 p-8 shadow-[0_8px_32px_rgba(0,0,0,0.3)] relative">
            <h2 className="text-sm font-bold text-white uppercase tracking-widest flex items-center mb-8"><Activity className="w-4 h-4 mr-3 text-emerald-400"/> Global Order Status</h2>
            <div className="w-full">
              <ResponsiveContainer width="100%" height={300} minWidth={0}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={80} outerRadius={110} paddingAngle={5} dataKey="value" stroke="none">
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{backgroundColor: '#000', border: '1px solid #333', borderRadius: '12px'}} />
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
      <div className="space-y-6 animate-in slide-in-from-bottom-8 fade-in duration-1000 relative">
        <div className="bg-white/[0.02] backdrop-blur-xl rounded-3xl border border-white/5 shadow-[0_8px_32px_rgba(0,0,0,0.3)] overflow-hidden">
          <div className="px-8 py-6 border-b border-white/5 bg-black/20 flex flex-col md:flex-row justify-between items-start md:items-center space-y-4 md:space-y-0">
            <div>
              <h2 className="text-xl font-black text-white tracking-tight">Order Approvals</h2>
              <p className="text-xs font-medium text-zinc-500 mt-1 uppercase tracking-wider">Execute FIFO inventory deduction & Invoice generation</p>
            </div>
            <div className="flex items-center space-x-3 bg-black/40 px-4 py-2.5 border border-white/10 rounded-2xl shadow-inner">
              <Zap className="w-4 h-4 text-indigo-400"/>
              <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Rate Base</span>
              <div className="w-px h-4 bg-white/10 mx-2"></div>
              <span className="text-sm font-bold text-emerald-400">₹</span>
              <input type="number" value={pricePerLiter} onChange={e => setPricePerLiter(Number(e.target.value))} className="w-12 outline-none font-black text-white bg-transparent text-center" />
              <span className="text-xs text-zinc-600 font-bold uppercase">/ L</span>
            </div>
          </div>
          <div className="p-6 overflow-auto">
            <div className="space-y-3 min-w-[800px]">
              <div className="grid grid-cols-12 gap-4 px-6 py-3 text-[10px] font-bold text-zinc-500 uppercase tracking-widest border-b border-white/5">
                <div className="col-span-3">Municipality</div>
                <div className="col-span-2">Req. Volume</div>
                <div className="col-span-2">Invoice Value</div>
                <div className="col-span-2">Stock Check</div>
                <div className="col-span-3 text-right">Action</div>
              </div>
              
              {pendingOrders.length === 0 ? (
                <div className="py-20 flex flex-col items-center justify-center text-zinc-600">
                  <Inbox className="w-12 h-12 mb-4 opacity-20"/>
                  <span className="text-xs font-bold uppercase tracking-widest">System Clear - No Pending Requests</span>
                </div>
              ) : pendingOrders.map(order => {
                const requiredVol = Number(order.volume_requested_liters);
                const hasStock = totalAvailableStock >= requiredVol;
                return (
                  <div key={order.id} className="grid grid-cols-12 gap-4 items-center px-6 py-5 bg-white/[0.02] border border-white/5 hover:border-white/10 hover:bg-white/[0.04] rounded-2xl transition-all group">
                    <div className="col-span-3 font-bold text-zinc-200">{order.profiles?.municipality_name}</div>
                    <div className="col-span-2">
                      <span className="inline-block px-3 py-1.5 bg-black/40 rounded-lg text-sm font-black text-white border border-white/5 shadow-inner">
                        {requiredVol.toLocaleString()} <span className="text-zinc-600 text-xs">L</span>
                      </span>
                    </div>
                    <div className="col-span-2 font-black text-emerald-400 drop-shadow-[0_0_8px_rgba(52,211,153,0.3)]">₹ {(requiredVol * pricePerLiter).toLocaleString('en-IN')}</div>
                    <div className="col-span-2">
                      {hasStock ? 
                        <span className="inline-flex items-center text-emerald-400 font-bold text-[10px] uppercase tracking-widest bg-emerald-500/10 border border-emerald-500/20 px-3 py-1.5 rounded-xl shadow-[0_0_15px_rgba(52,211,153,0.1)]"><CheckCircle2 className="w-3.5 h-3.5 mr-2" /> Cleared</span> : 
                        <span className="inline-flex items-center text-rose-400 font-bold text-[10px] uppercase tracking-widest bg-rose-500/10 border border-rose-500/20 px-3 py-1.5 rounded-xl shadow-[0_0_15px_rgba(244,63,94,0.1)]"><AlertTriangle className="w-3.5 h-3.5 mr-2" /> Deficit</span>
                      }
                    </div>
                    <div className="col-span-3 flex justify-end">
                      <button onClick={() => handleApproveAndDispatch(order)} disabled={!hasStock || actionLoading} className={`px-6 py-3 rounded-xl font-bold text-xs uppercase tracking-widest transition-all flex items-center justify-center space-x-2 active:scale-95 ${hasStock ? 'bg-white text-black shadow-[0_0_20px_rgba(255,255,255,0.15)] hover:shadow-[0_0_30px_rgba(255,255,255,0.3)] hover:-translate-y-0.5' : 'bg-white/5 text-zinc-600 cursor-not-allowed border border-white/5'}`}>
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
      <div className="space-y-6 animate-in slide-in-from-bottom-8 fade-in duration-1000 relative">
        <div className="bg-white/[0.02] backdrop-blur-xl rounded-3xl border border-white/5 shadow-[0_8px_32px_rgba(0,0,0,0.3)] overflow-hidden">
          <div className="px-8 py-6 border-b border-white/5 bg-black/20 flex justify-between items-center">
            <div>
              <h2 className="text-xl font-black text-white tracking-tight">Active Fleet Control</h2>
              <p className="text-xs font-medium text-zinc-500 mt-1 uppercase tracking-wider">Manage transit, invoices, and financial receivables</p>
            </div>
          </div>
          <div className="p-6 overflow-auto max-h-[700px] custom-scrollbar">
            <div className="space-y-3 min-w-[1000px]">
              <div className="grid grid-cols-12 gap-4 px-6 py-3 text-[10px] font-bold text-zinc-500 uppercase tracking-widest border-b border-white/5">
                <div className="col-span-2">Destination</div>
                <div className="col-span-3">Logistics Telemetry</div>
                <div className="col-span-2">Status</div>
                <div className="col-span-2">Financials</div>
                <div className="col-span-3 text-right">Action</div>
              </div>
              
              {activeDispatchOrders.length === 0 ? (
                <div className="py-20 flex flex-col items-center justify-center text-zinc-600">
                  <Truck className="w-12 h-12 mb-4 opacity-20"/>
                  <span className="text-xs font-bold uppercase tracking-widest">No Fleets Airborne</span>
                </div>
              ) : activeDispatchOrders.map(order => {
                const invoice = order.invoices?.[0];
                return (
                  <div key={order.id} className="grid grid-cols-12 gap-4 items-center px-6 py-5 bg-white/[0.02] border border-white/5 hover:border-white/10 hover:bg-white/[0.04] rounded-2xl transition-all group">
                    <div className="col-span-2 font-bold text-zinc-200">{order.profiles?.municipality_name}</div>
                    <div className="col-span-3">
                      {order.tanker_number ? (
                        <div className="flex flex-col">
                          <span className="font-black text-indigo-300 tracking-wider font-mono bg-indigo-500/10 px-2 py-1 rounded-md w-max border border-indigo-500/20">{order.tanker_number}</span>
                          <span className="text-zinc-500 text-xs mt-1.5 font-medium">{order.driver_name} <span className="text-zinc-700 mx-1">•</span> {order.driver_phone}</span>
                        </div>
                      ) : <span className="inline-flex items-center px-3 py-1.5 rounded-xl text-[10px] uppercase tracking-widest font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20 shadow-[0_0_15px_rgba(251,191,36,0.1)] animate-pulse">Awaiting Assignment</span>}
                    </div>
                    <div className="col-span-2">
                      <span className={`px-3 py-1.5 rounded-xl text-[10px] font-bold uppercase tracking-widest border backdrop-blur-md ${
                        order.status === 'delivered' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 shadow-[0_0_15px_rgba(52,211,153,0.1)]' : 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20 shadow-[0_0_15px_rgba(34,211,238,0.1)]'
                      }`}>
                        {order.status.replace('_', ' ')}
                      </span>
                    </div>
                    <div className="col-span-2">
                      {invoice ? (
                        <div className="flex flex-col">
                          <span className="font-black text-white">₹{Number(invoice.amount_inr).toLocaleString('en-IN')}</span>
                          <span className={`text-[10px] font-bold uppercase tracking-widest mt-1 ${invoice.is_paid ? 'text-emerald-400' : 'text-rose-400'}`}>
                            {invoice.is_paid ? 'Paid' : 'Pending Receipt'}
                          </span>
                        </div>
                      ) : <span className="text-xs text-zinc-600 font-bold uppercase tracking-widest">No Invoice</span>}
                    </div>
                    <div className="col-span-3 flex justify-end space-x-2">
                      {invoice ? (
                        <>
                          <button onClick={() => handleDownloadInvoice(order)} disabled={isGeneratingPdf === order.id}
                            className="bg-white/5 border border-white/10 text-zinc-300 hover:border-indigo-400 hover:text-indigo-400 shadow-sm w-9 h-9 rounded-xl flex items-center justify-center transition-all active:scale-95">
                            {isGeneratingPdf === order.id ? <RefreshCw className="w-4 h-4 animate-spin"/> : <FileDown className="w-4 h-4" />}
                          </button>
                          
                          {!invoice.is_paid && (
                            <button onClick={() => handleMarkAsPaid(invoice.id)} disabled={actionLoading}
                              className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500 hover:text-white shadow-[0_0_15px_rgba(52,211,153,0.1)] px-3 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all active:scale-95 flex items-center">
                              {actionLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <><CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Paid</>}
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
                        }} className="bg-indigo-500/10 border border-indigo-500/30 text-indigo-400 px-3 py-2 rounded-xl text-[10px] font-bold uppercase tracking-widest hover:bg-indigo-500 hover:text-white transition-all">
                          Gen Invoice
                        </button>
                      )}

                      {order.status !== 'delivered' && (
                        <button onClick={() => { setEditingOrder(order); setUpdateForm({ status: order.status, tanker_number: order.tanker_number || '', driver_name: order.driver_name || '', driver_phone: order.driver_phone || '' }); }} 
                          className="bg-white text-black hover:bg-zinc-200 shadow-[0_0_15px_rgba(255,255,255,0.2)] px-3 rounded-xl font-bold text-[10px] uppercase tracking-widest transition-all active:scale-95 inline-flex items-center">
                          <Edit2 className="w-3.5 h-3.5 mr-1" /> Fleet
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
          <div className="fixed inset-0 bg-black/80 backdrop-blur-xl z-50 flex items-center justify-center p-4 animate-in fade-in duration-300">
            <div className="bg-[#0a0a0a] rounded-[2rem] shadow-[0_0_100px_rgba(0,0,0,1)] border border-white/10 w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-400 ease-out relative">
              <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-indigo-500/50 to-transparent"></div>
              <div className="px-8 py-6 flex justify-between items-center bg-white/[0.02] border-b border-white/5">
                <div>
                  <h3 className="text-xl font-black text-white tracking-tight">Fleet Parameter Update</h3>
                  <p className="text-[10px] font-bold text-indigo-400 mt-1 uppercase tracking-widest">{editingOrder.profiles?.municipality_name}</p>
                </div>
                <button onClick={() => setEditingOrder(null)} className="w-10 h-10 flex items-center justify-center rounded-full bg-white/5 text-zinc-400 hover:bg-rose-500/20 hover:text-rose-400 hover:border-rose-500/30 border border-transparent transition-all"><X className="w-5 h-5" /></button>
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
        <div className="xl:col-span-1 bg-white/[0.02] backdrop-blur-xl rounded-3xl border border-white/5 shadow-[0_8px_32px_rgba(0,0,0,0.3)] h-fit overflow-hidden relative">
          <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-emerald-500/50 to-transparent"></div>
          <div className="px-8 py-6 border-b border-white/5 bg-black/20">
            <h2 className="text-xl font-black text-white tracking-tight">Intake Shipment</h2>
            <p className="text-xs font-medium text-zinc-500 mt-1 uppercase tracking-wider">Log manufacturer supply chain</p>
          </div>
          <form onSubmit={handleAddBatch} className="p-8 space-y-6">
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

        <div className="xl:col-span-2 bg-white/[0.02] backdrop-blur-xl rounded-3xl border border-white/5 shadow-[0_8px_32px_rgba(0,0,0,0.3)] overflow-hidden flex flex-col">
          <div className="px-8 py-6 border-b border-white/5 bg-black/20 flex justify-between items-center">
            <h2 className="text-xl font-black text-white tracking-tight">Master Stock Ledger</h2>
            <div className="w-2 h-2 bg-emerald-500 rounded-full shadow-[0_0_10px_rgba(52,211,153,0.8)] animate-pulse"></div>
          </div>
          <div className="flex-1 overflow-auto max-h-[600px]">
            <div className="space-y-3 min-w-[700px] p-6">
              <div className="grid grid-cols-12 gap-4 px-6 py-3 text-[10px] font-bold text-zinc-500 uppercase tracking-widest border-b border-white/5 sticky top-0 bg-[#0a0a0a]/90 backdrop-blur z-10">
                <div className="col-span-3">Batch ID</div>
                <div className="col-span-4">Remaining Volume Metrics</div>
                <div className="col-span-3">Degradation Ticks</div>
                <div className="col-span-2 text-right">Purity</div>
              </div>
              
              {inventory.length === 0 ? (
                <div className="py-20 flex flex-col items-center justify-center text-zinc-600">
                  <Database className="w-12 h-12 mb-4 opacity-20"/>
                  <span className="text-xs font-bold uppercase tracking-widest">Null Ledger</span>
                </div>
              ) : inventory.map(item => {
                const { daysOld, strength } = calculateDegradation(item.received_at);
                const isWarning = daysOld > 20;
                const percentLeft = (Number(item.current_volume_liters) / Number(item.initial_volume_liters)) * 100;
                
                return (
                  <div key={item.id} className={`grid grid-cols-12 gap-4 items-center px-6 py-5 rounded-2xl border transition-all ${
                    isWarning ? 'bg-rose-500/5 border-rose-500/20 hover:bg-rose-500/10' : 'bg-white/[0.02] border-white/5 hover:border-white/10 hover:bg-white/[0.04]'
                  }`}>
                    <div className="col-span-3 font-mono font-bold text-zinc-200">{item.batch_number}</div>
                    <div className="col-span-4 pr-6">
                      <div className="flex flex-col space-y-2">
                        <div className="flex justify-between items-end">
                          <span className="text-white font-black">{Number(item.current_volume_liters).toLocaleString()} L</span>
                          <span className="text-zinc-600 font-medium text-[10px] uppercase tracking-widest">/ {Number(item.initial_volume_liters).toLocaleString()} L</span>
                        </div>
                        <div className="w-full h-1.5 bg-black/50 rounded-full overflow-hidden border border-white/5">
                          <div className={`h-full rounded-full relative ${percentLeft < 20 ? 'bg-rose-500 shadow-[0_0_10px_rgba(244,63,94,0.5)]' : 'bg-indigo-500 shadow-[0_0_10px_rgba(99,102,241,0.5)]'}`} style={{width: `${percentLeft}%`}}>
                             <div className="absolute inset-0 bg-white/20 w-full animate-[shimmer_2s_infinite]"></div>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="col-span-3 text-zinc-400 font-mono text-sm">{daysOld} Cycles</div>
                    <div className="col-span-2 flex justify-end">
                       <span className={`inline-flex items-center px-3 py-1.5 rounded-xl text-[10px] font-bold uppercase tracking-widest border backdrop-blur-md ${isWarning ? 'bg-rose-500/10 text-rose-400 border-rose-500/20 shadow-[0_0_15px_rgba(244,63,94,0.1)] animate-pulse' : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 shadow-[0_0_15px_rgba(52,211,153,0.1)]'}`}>
                         {strength}% {isWarning && <AlertTriangle className="w-3 h-3 ml-2"/>}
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
      <div className="space-y-8 animate-in slide-in-from-bottom-8 fade-in duration-1000 max-w-4xl mx-auto mt-10">
        <div className="bg-white/[0.02] p-12 rounded-[3rem] border border-white/5 shadow-[0_10px_50px_rgba(0,0,0,0.5)] text-center relative overflow-hidden backdrop-blur-2xl">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-cyan-500 via-indigo-500 to-emerald-500"></div>
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-indigo-500/10 rounded-full blur-[100px] pointer-events-none"></div>
          
          <div className="inline-flex items-center justify-center w-24 h-24 bg-gradient-to-b from-white/10 to-transparent rounded-3xl mb-8 shadow-inner border border-white/10 relative z-10">
            <Droplet className="w-10 h-10 text-white drop-shadow-[0_0_15px_rgba(255,255,255,0.5)]" />
          </div>
          <h2 className="text-4xl font-black text-white tracking-tight relative z-10">{profile.municipality_name}</h2>
          <p className="text-[10px] font-bold text-indigo-400 mt-4 mb-12 uppercase tracking-[0.3em] relative z-10">Secure Chemical Requisition Node</p>
          
          {!activeOrder ? (
            <form onSubmit={handleRequest} className="max-w-md mx-auto space-y-8 relative z-10">
              <div className="text-left bg-black/40 p-8 rounded-[2rem] border border-white/5 shadow-inner group transition-all hover:border-white/10">
                <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-4 group-focus-within:text-indigo-400 transition-colors">Required Logistics Volume</label>
                <div className="relative">
                  <input required type="number" min="500" step="100" value={requestVolume} onChange={e => setRequestVolume(e.target.value)} 
                    className="w-full bg-transparent border-b-2 border-white/10 focus:border-indigo-500 outline-none py-2 text-5xl font-black text-white transition-all text-center placeholder:text-zinc-800" />
                  <span className="absolute right-0 bottom-4 text-zinc-600 font-bold text-xl uppercase tracking-widest">Liters</span>
                </div>
              </div>
              <button type="submit" disabled={actionLoading} 
                className="w-full font-bold text-xs uppercase tracking-widest px-8 py-6 rounded-[2rem] shadow-[0_0_40px_rgba(255,255,255,0.1)] transition-all duration-300 flex items-center justify-center space-x-3 bg-white text-black hover:bg-zinc-200 active:scale-95 group relative overflow-hidden">
                <div className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-white/40 to-transparent -translate-x-full group-hover:animate-[shimmer_1.5s_infinite]"></div>
                {actionLoading ? <RefreshCw className="w-6 h-6 animate-spin" /> : <><CheckCircle2 className="w-5 h-5" /> <span>Transmit Formal Request</span></>}
              </button>
            </form>
          ) : (
             <div className="bg-amber-500/10 border border-amber-500/20 text-amber-400 p-6 rounded-3xl font-bold uppercase tracking-widest text-xs flex items-center justify-center shadow-[0_0_30px_rgba(251,191,36,0.1)] relative z-10">
                <Truck className="w-5 h-5 mr-4 animate-bounce"/> Active requisition currently in processing block.
             </div>
          )}
        </div>

        {activeOrder && (
          <div className="bg-white/[0.02] rounded-[3rem] border border-white/5 shadow-[0_10px_50px_rgba(0,0,0,0.5)] p-12 backdrop-blur-2xl relative overflow-hidden">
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
    <div className="space-y-6 animate-in slide-in-from-bottom-8 fade-in duration-1000 max-w-5xl mx-auto relative">
      <div className="bg-white/[0.02] backdrop-blur-xl rounded-3xl border border-white/5 shadow-[0_8px_32px_rgba(0,0,0,0.3)] overflow-hidden flex flex-col h-[700px] relative z-10">
        <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-zinc-500/50 to-transparent"></div>
        <div className="px-10 py-8 border-b border-white/5 bg-black/20">
          <h2 className="text-xl font-black text-white flex items-center tracking-tight"><Archive className="w-5 h-5 mr-3 text-zinc-400"/> The Audit Vault</h2>
          <p className="text-xs font-medium text-zinc-500 mt-2 uppercase tracking-wider">Immutable Delivery Logs & Compliance Certificates</p>
        </div>
        <div className="flex-1 overflow-auto p-8">
          <div className="space-y-4 min-w-[700px]">
            <div className="grid grid-cols-12 gap-4 px-6 py-3 text-[10px] font-bold text-zinc-500 uppercase tracking-widest border-b border-white/5 sticky top-0 bg-[#0a0a0a]/90 backdrop-blur z-10">
              <div className="col-span-3">Timestamp</div>
              <div className="col-span-3">Volume</div>
              <div className="col-span-3">State</div>
              <div className="col-span-3 text-right">Cryptography / Docs</div>
            </div>
            
            {orders.length === 0 ? (
              <div className="py-20 flex flex-col items-center justify-center text-zinc-600">
                <Archive className="w-12 h-12 mb-4 opacity-20"/>
                <span className="text-xs font-bold uppercase tracking-widest">No Archival Data Found</span>
              </div>
            ) : orders.map(order => (
              <div key={order.id} className="grid grid-cols-12 gap-4 items-center px-6 py-5 bg-white/[0.02] border border-white/5 hover:border-white/10 hover:bg-white/[0.04] rounded-2xl transition-all group">
                <div className="col-span-3 font-mono font-bold text-zinc-400 text-sm">{new Date(order.created_at).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}</div>
                <div className="col-span-3 font-black text-white text-base tracking-tight">{Number(order.volume_requested_liters).toLocaleString()} L</div>
                <div className="col-span-3">
                  <span className={`px-3 py-1.5 rounded-xl text-[10px] font-bold uppercase tracking-widest border backdrop-blur-md ${order.status === 'pending' ? 'bg-zinc-500/10 text-zinc-400 border-zinc-500/20' : order.status === 'delivered' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-amber-500/10 text-amber-400 border-amber-500/20'}`}>
                    {order.status.replace('_', ' ')}
                  </span>
                </div>
                <div className="col-span-3 flex justify-end">
                  {order.status === 'delivered' ? (
                    <div className="flex space-x-3 opacity-60 group-hover:opacity-100 transition-opacity">
                      <button 
                        onClick={() => handleDownloadInvoice(order)} 
                        disabled={isGeneratingPdf === order.id}
                        className="flex items-center space-x-2 px-6 py-2.5 bg-indigo-600/20 border border-indigo-500/50 rounded-xl font-bold text-[10px] uppercase tracking-widest text-indigo-400 hover:text-white hover:bg-indigo-600 transition-all active:scale-95 shadow-[0_0_15px_rgba(99,102,241,0.2)]">
                        {isGeneratingPdf === order.id ? <RefreshCw className="w-3.5 h-3.5 animate-spin"/> : <FileDown className="w-3.5 h-3.5"/>}
                        <span>Download Invoice PDF</span>
                      </button>
                    </div>
                  ) : <span className="text-zinc-600 uppercase tracking-widest text-[10px] font-bold flex items-center"><RefreshCw className="w-3 h-3 mr-2 animate-spin"/> Processing block</span>}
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
    <div className="min-h-screen bg-[#050505] font-sans text-zinc-100 selection:bg-indigo-500/30 flex overflow-hidden">
      
      {/* Background ambient lighting */}
      <div className="fixed inset-0 z-0 pointer-events-none">
         <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-indigo-900/10 rounded-full blur-[120px]"></div>
         <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-emerald-900/10 rounded-full blur-[120px]"></div>
         <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-[0.03] mix-blend-overlay"></div>
      </div>

      {/* Floating Bento Sidebar */}
      <aside className="w-72 m-6 mr-0 bg-white/[0.02] backdrop-blur-3xl border border-white/5 rounded-[2rem] p-6 hidden md:flex flex-col z-40 shadow-[0_8px_32px_rgba(0,0,0,0.5)] relative overflow-hidden">
        <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent"></div>
        
        {/* Brand */}
        <div className="flex items-center space-x-4 mb-12 px-2 pt-2">
          <div className="w-12 h-12 bg-white flex items-center justify-center rounded-2xl shadow-[0_0_20px_rgba(255,255,255,0.2)]">
            <Droplet className="w-6 h-6 text-black" />
          </div>
          <span className="text-2xl font-black tracking-tight text-white">JMJ <span className="text-zinc-600 block text-xs font-bold uppercase tracking-widest mt-0.5">Trading</span></span>
        </div>

        {/* Navigation */}
        <div className="space-y-2 flex-1">
          <div className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest mb-4 px-4">Core Modules</div>
          <button onClick={() => setActiveView('dashboard')} className={`w-full flex items-center space-x-4 px-4 py-4 rounded-2xl font-bold text-xs uppercase tracking-widest transition-all duration-300 ${activeView === 'dashboard' ? 'bg-white/10 text-white shadow-inner border border-white/5' : 'text-zinc-500 hover:bg-white/5 hover:text-zinc-300'}`}>
            <LayoutDashboard className={`w-5 h-5 ${activeView === 'dashboard' ? 'text-indigo-400 drop-shadow-[0_0_8px_rgba(99,102,241,0.5)]' : 'text-zinc-600'}`} /><span>Dashboard</span>
          </button>
          
          {role === 'admin' ? (
            <>
              <button onClick={() => setActiveView('reports')} className={`w-full flex items-center space-x-4 px-4 py-4 rounded-2xl font-bold text-xs uppercase tracking-widest transition-all duration-300 ${activeView === 'reports' ? 'bg-white/10 text-white shadow-inner border border-white/5' : 'text-zinc-500 hover:bg-white/5 hover:text-zinc-300'}`}>
                <BarChart3 className={`w-5 h-5 ${activeView === 'reports' ? 'text-indigo-400 drop-shadow-[0_0_8px_rgba(99,102,241,0.5)]' : 'text-zinc-600'}`} /><span>Analytics Reports</span>
              </button>
              <button onClick={() => setActiveView('approvals')} className={`w-full flex items-center space-x-4 px-4 py-4 rounded-2xl font-bold text-xs uppercase tracking-widest transition-all duration-300 ${activeView === 'approvals' ? 'bg-white/10 text-white shadow-inner border border-white/5' : 'text-zinc-500 hover:bg-white/5 hover:text-zinc-300'}`}>
                <Inbox className={`w-5 h-5 ${activeView === 'approvals' ? 'text-indigo-400 drop-shadow-[0_0_8px_rgba(99,102,241,0.5)]' : 'text-zinc-600'}`} /><span>Approvals</span>
                {orders.filter(o => o.status === 'pending').length > 0 && (
                  <span className="ml-auto bg-amber-500 text-black text-[10px] font-black px-2 py-0.5 rounded-full shadow-[0_0_10px_rgba(251,191,36,0.5)]">{orders.filter(o => o.status === 'pending').length}</span>
                )}
              </button>
              <button onClick={() => setActiveView('dispatch')} className={`w-full flex items-center space-x-4 px-4 py-4 rounded-2xl font-bold text-xs uppercase tracking-widest transition-all duration-300 ${activeView === 'dispatch' ? 'bg-white/10 text-white shadow-inner border border-white/5' : 'text-zinc-500 hover:bg-white/5 hover:text-zinc-300'}`}>
                <Truck className={`w-5 h-5 ${activeView === 'dispatch' ? 'text-indigo-400 drop-shadow-[0_0_8px_rgba(99,102,241,0.5)]' : 'text-zinc-600'}`} /><span>Fleet Dispatch</span>
              </button>
              <button onClick={() => setActiveView('inventory')} className={`w-full flex items-center space-x-4 px-4 py-4 rounded-2xl font-bold text-xs uppercase tracking-widest transition-all duration-300 ${activeView === 'inventory' ? 'bg-white/10 text-white shadow-inner border border-white/5' : 'text-zinc-500 hover:bg-white/5 hover:text-zinc-300'}`}>
                <Database className={`w-5 h-5 ${activeView === 'inventory' ? 'text-indigo-400 drop-shadow-[0_0_8px_rgba(99,102,241,0.5)]' : 'text-zinc-600'}`} /><span>Inventory DB</span>
              </button>
            </>
          ) : (
            <button onClick={() => setActiveView('history')} className={`w-full flex items-center space-x-4 px-4 py-4 rounded-2xl font-bold text-xs uppercase tracking-widest transition-all duration-300 ${activeView === 'history' ? 'bg-white/10 text-white shadow-inner border border-white/5' : 'text-zinc-500 hover:bg-white/5 hover:text-zinc-300'}`}>
              <Archive className={`w-5 h-5 ${activeView === 'history' ? 'text-indigo-400 drop-shadow-[0_0_8px_rgba(99,102,241,0.5)]' : 'text-zinc-600'}`} /><span>Audit Vault</span>
            </button>
          )}
        </div>
        
        {/* User Profile Bento */}
        <div className="mt-auto bg-black/40 p-4 rounded-2xl border border-white/5 shadow-inner">
          <div className="flex items-center space-x-3 mb-4">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-xs border backdrop-blur-md shadow-[0_0_15px_currentColor] ${role === 'admin' ? 'bg-indigo-500/20 text-indigo-400 border-indigo-500/30' : 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'}`}>
              {role === 'admin' ? 'HQ' : 'ME'}
            </div>
            <div className="flex flex-col truncate flex-1">
              <span className="font-bold text-white text-sm truncate">{profile.full_name}</span>
              <span className="text-zinc-500 text-[10px] uppercase tracking-widest font-bold truncate mt-0.5">{role === 'admin' ? 'SYS_ADMIN' : profile.municipality_name}</span>
            </div>
          </div>
          <button onClick={handleLogout} className="w-full flex items-center justify-center space-x-2 text-[10px] font-bold text-zinc-400 uppercase tracking-widest hover:text-rose-400 transition-colors py-2 rounded-xl hover:bg-rose-500/10 active:scale-95 border border-transparent hover:border-rose-500/20">
            <LogOut className="w-3.5 h-3.5" /> <span>Terminate Session</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto h-screen p-6 md:p-10 relative z-10 custom-scrollbar">
        <div className="max-w-[1400px] mx-auto pt-4 md:pt-10">
          
          {/* Page Header */}
          <div className="mb-12 animate-in slide-in-from-left-8 fade-in duration-700 flex items-end justify-between">
            <div>
              <div className="flex items-center space-x-3 mb-3">
                <div className="h-px w-8 bg-indigo-500"></div>
                <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-[0.2em]">System Interface Protocol</span>
              </div>
              <h1 className="text-5xl font-black text-white tracking-tight">
                {activeView === 'dashboard' && (role === 'admin' ? 'Command Center' : 'Water Treatment Logistics')}
                {activeView === 'reports' && 'Data Analytics Engine'}
                {activeView === 'approvals' && 'Pending Validations'}
                {activeView === 'dispatch' && 'Active Fleet Control'}
                {activeView === 'inventory' && 'Master Inventory Ledger'}
                {activeView === 'history' && 'Compliance & Audit Vault'}
              </h1>
            </div>
            
            {/* Dynamic Clock/Status indicator */}
            <div className="hidden lg:flex items-center space-x-4 bg-white/[0.02] backdrop-blur-md px-6 py-3 rounded-full border border-white/5">
               <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_10px_rgba(52,211,153,0.8)]"></div>
               <span className="text-xs font-mono font-bold text-zinc-400 tracking-widest uppercase">System Online • Secure</span>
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