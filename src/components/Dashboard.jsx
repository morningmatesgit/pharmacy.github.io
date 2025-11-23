import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { 
  Package, ShoppingCart, Users, TrendingUp, AlertTriangle, Calendar,
  ShoppingBag, FileText, Loader2, Warehouse, Building, UserCheck, DollarSign, ArrowRight
} from 'lucide-react';
import { supabase } from '@/lib/customSupabaseClient';
import { useToast } from '@/components/ui/use-toast';
import { useNavigate } from 'react-router-dom';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const Dashboard = ({ currentUser }) => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    totalProducts: 0, todaySales: 0, totalCustomers: 0, lowStockItems: 0,
    totalPharmacies: 0, totalAdmins: 0, avgSale: 0, avgPurchase: 0
  });
  const [recentSales, setRecentSales] = useState([]);
  const [recentPurchases, setRecentPurchases] = useState([]);
  const [lowStockProducts, setLowStockProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState('today');

  const pharmacyId = currentUser?.profile?.pharmacy_id;

  const getDateRangeFilter = () => {
    const today = new Date();
    let startDate = new Date();
    switch (dateRange) {
      case 'week': startDate.setDate(today.getDate() - 7); break;
      case 'month': startDate.setMonth(today.getMonth() - 1); break;
      case 'quarter': startDate.setMonth(today.getMonth() - 3); break;
      case 'half': startDate.setMonth(today.getMonth() - 6); break;
      case 'year': startDate.setFullYear(today.getFullYear() - 1); break;
      default: startDate.setHours(0, 0, 0, 0); break; // today
    }
    return { start: startDate.toISOString(), end: new Date().toISOString() };
  };

  const loadDashboardData = useCallback(async () => {
    if (!currentUser?.profile) return;
    setLoading(true);
    const { start, end } = getDateRangeFilter();

    if (currentUser.profile.role === 'SuperAdmin') {
      const [pharmaciesRes, adminsRes, salesRes, purchasesRes] = await Promise.all([
        supabase.from('pharmacies').select('id', { count: 'exact' }),
        supabase.from('profiles').select('id', { count: 'exact' }).eq('role', 'TenantAdmin'),
        supabase.from('sales').select('total_amount, created_at, pharmacies(name)').gte('date', start.split('T')[0]).lte('date', end.split('T')[0]).order('created_at', { ascending: false }),
        supabase.from('purchases').select('total_amount, created_at, pharmacies(name)').gte('date', start.split('T')[0]).lte('date', end.split('T')[0]).order('created_at', { ascending: false }),
      ]);

      const totalSales = salesRes.data?.reduce((sum, s) => sum + s.total_amount, 0) || 0;
      const totalPurchases = purchasesRes.data?.reduce((sum, p) => sum + p.total_amount, 0) || 0;
      
      setStats({
        totalPharmacies: pharmaciesRes.count || 0,
        totalAdmins: adminsRes.count || 0,
        avgSale: totalSales,
        avgPurchase: totalPurchases,
      });
      setRecentSales(salesRes.data?.slice(0, 5) || []);
      setRecentPurchases(purchasesRes.data?.slice(0, 5) || []);

    } else if (pharmacyId) {
      const [productsRes, salesRes, customersRes, lowStockDetailsRes] = await Promise.all([
        supabase.from('products').select('id, current_stock, reorder_level', { count: 'exact' }).eq('pharmacy_id', pharmacyId),
        supabase.from('sales').select('total_amount, created_at, customer_name').eq('pharmacy_id', pharmacyId).gte('date', start.split('T')[0]).order('created_at', { ascending: false }),
        supabase.from('customers').select('id', { count: 'exact' }).eq('pharmacy_id', pharmacyId),
        supabase.from('products').select('product_name, current_stock, reorder_level').eq('pharmacy_id', pharmacyId).lte('current_stock', 0).limit(4)
      ]);

      const lowStock = productsRes.data?.filter(p => (p.current_stock || 0) <= (p.reorder_level || 0)) || [];
      const todaySalesTotal = salesRes.data?.filter(s => new Date(s.created_at).toDateString() === new Date().toDateString()).reduce((sum, s) => sum + s.total_amount, 0) || 0;

      setStats({
        totalProducts: productsRes.count || 0,
        todaySales: todaySalesTotal,
        totalCustomers: customersRes.count || 0,
        lowStockItems: lowStock.length,
      });
      setRecentSales(salesRes.data?.slice(0, 4) || []);
      setLowStockProducts(lowStockDetailsRes.data || []);
    } else if (currentUser.profile.role !== 'SuperAdmin') {
      toast({ title: "Error", description: "Pharmacy not found for your account.", variant: "destructive" });
    }
    setLoading(false);
  }, [pharmacyId, currentUser.profile, toast, dateRange]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const tenantStatCards = [
    { title: 'Total Products', value: stats.totalProducts || 0, icon: Package, color: 'from-blue-500 to-blue-600' },
    { title: 'Today\'s Sales', value: `₹${(stats.todaySales || 0).toFixed(2)}`, icon: ShoppingCart, color: 'from-green-500 to-green-600' },
    { title: 'Total Customers', value: stats.totalCustomers || 0, icon: Users, color: 'from-purple-500 to-purple-600' },
    { title: 'Low Stock Items', value: stats.lowStockItems || 0, icon: AlertTriangle, color: 'from-orange-500 to-orange-600' }
  ];
  
  const superAdminStatCards = [
    { title: 'Total Pharmacies', value: stats.totalPharmacies || 0, icon: Building, color: 'from-blue-500 to-blue-600' },
    { title: 'Total Admins', value: stats.totalAdmins || 0, icon: UserCheck, color: 'from-purple-500 to-purple-600' },
    { title: 'Total Sales', value: `₹${(stats.avgSale || 0).toFixed(2)}`, icon: TrendingUp, color: 'from-green-500 to-green-600' },
    { title: 'Total Purchases', value: `₹${(stats.avgPurchase || 0).toFixed(2)}`, icon: ShoppingBag, color: 'from-orange-500 to-orange-600' }
  ];

  const quickActions = [
    { label: 'New Sale', icon: ShoppingCart, color: 'from-green-500 to-green-600', page: '/sales/new' },
    { label: 'New Purchase', icon: ShoppingBag, color: 'from-blue-500 to-blue-600', page: '/purchases/new' },
    { label: 'Stock Report', icon: Warehouse, color: 'from-purple-500 to-purple-600', page: '/stock' },
    { label: 'Sales Report', icon: FileText, color: 'from-orange-500 to-orange-600', page: '/reports' },
  ];

  if (loading) {
    return <div className="flex h-full w-full items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-white" /></div>;
  }

  if (currentUser.profile.role === 'SuperAdmin') {
    return (
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div><h1 className="text-3xl font-bold text-white">Super Admin Dashboard</h1><p className="text-gray-400 mt-1">Platform Overview</p></div>
          <Select value={dateRange} onValueChange={setDateRange}><SelectTrigger className="w-48 bg-white/10 border-white/20 text-white"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="today">Today</SelectItem><SelectItem value="week">Last 7 Days</SelectItem><SelectItem value="month">Last 30 Days</SelectItem>
              <SelectItem value="quarter">Last Quarter</SelectItem><SelectItem value="half">Last 6 Months</SelectItem><SelectItem value="year">Last Year</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {superAdminStatCards.map((stat, index) => (
            <motion.div key={stat.title} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: index * 0.1 }} className="bg-white/10 backdrop-blur-lg rounded-xl p-6 border border-white/20">
              <div className="flex items-center justify-between">
                <div><p className="text-gray-400 text-sm">{stat.title}</p><p className="text-2xl font-bold text-white mt-1">{stat.value}</p></div>
                <div className={`w-12 h-12 rounded-lg bg-gradient-to-r ${stat.color} flex items-center justify-center`}><stat.icon className="w-6 h-6 text-white" /></div>
              </div>
            </motion.div>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5, delay: 0.4 }} className="bg-white/10 backdrop-blur-lg rounded-xl p-6 border border-white/20">
            <h2 className="text-xl font-semibold text-white mb-4">Latest Sales</h2>
            <div className="space-y-3">{recentSales.length > 0 ? recentSales.map((sale, idx) => (<div key={idx} className="flex items-center justify-between p-3 bg-white/5 rounded-lg"><div><p className="text-white font-medium">{sale.pharmacies?.name || 'N/A'}</p><p className="text-gray-400 text-sm">{new Date(sale.created_at).toLocaleString()}</p></div><p className="text-green-400 font-semibold">₹{(sale.total_amount || 0).toFixed(2)}</p></div>)) : <p className="text-gray-400 text-center py-4">No recent sales.</p>}</div>
          </motion.div>
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5, delay: 0.5 }} className="bg-white/10 backdrop-blur-lg rounded-xl p-6 border border-white/20">
            <h2 className="text-xl font-semibold text-white mb-4">Latest Purchases</h2>
            <div className="space-y-3">{recentPurchases.length > 0 ? recentPurchases.map((purchase, idx) => (<div key={idx} className="flex items-center justify-between p-3 bg-white/5 rounded-lg"><div><p className="text-white font-medium">{purchase.pharmacies?.name || 'N/A'}</p><p className="text-gray-400 text-sm">{new Date(purchase.created_at).toLocaleString()}</p></div><p className="text-orange-400 font-semibold">₹{(purchase.total_amount || 0).toFixed(2)}</p></div>)) : <p className="text-gray-400 text-center py-4">No recent purchases.</p>}</div>
          </motion.div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div><h1 className="text-3xl font-bold text-white">Dashboard</h1><p className="text-gray-400 mt-1">Welcome back! Here's what's happening at your pharmacy.</p></div>
        <div className="flex items-center space-x-2 text-gray-400"><Calendar className="w-5 h-5" /><span>{new Date().toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })}</span></div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {tenantStatCards.map((stat, index) => (
          <motion.div key={stat.title} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: index * 0.1 }} className="bg-white/10 backdrop-blur-lg rounded-xl p-6 border border-white/20 hover:bg-white/15 transition-all duration-300">
            <div className="flex items-center justify-between">
              <div><p className="text-gray-400 text-sm">{stat.title}</p><p className="text-2xl font-bold text-white mt-1">{stat.value}</p></div>
              <div className={`w-12 h-12 rounded-lg bg-gradient-to-r ${stat.color} flex items-center justify-center`}><stat.icon className="w-6 h-6 text-white" /></div>
            </div>
          </motion.div>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5, delay: 0.4 }} className="bg-white/10 backdrop-blur-lg rounded-xl p-6 border border-white/20">
          <div className="flex items-center justify-between mb-4"><h2 className="text-xl font-semibold text-white">Recent Sales</h2><TrendingUp className="w-5 h-5 text-green-400" /></div>
          <div className="space-y-4">{recentSales.length > 0 ? recentSales.map((sale, idx) => (<div key={idx} className="flex items-center justify-between p-3 bg-white/5 rounded-lg"><div><p className="text-white font-medium">{sale.customer_name || 'Walk-in'}</p><p className="text-gray-400 text-sm">{new Date(sale.created_at).toLocaleTimeString()}</p></div><p className="text-green-400 font-semibold">₹{(sale.total_amount || 0).toFixed(2)}</p></div>)) : <p className="text-gray-400 text-center py-4">No recent sales.</p>}</div>
        </motion.div>
        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5, delay: 0.5 }} className="bg-white/10 backdrop-blur-lg rounded-xl p-6 border border-white/20">
          <div className="flex items-center justify-between mb-4"><h2 className="text-xl font-semibold text-white">Low Stock Alert</h2><AlertTriangle className="w-5 h-5 text-orange-400" /></div>
          <div className="space-y-4">{lowStockProducts.length > 0 ? lowStockProducts.map((item, index) => (<div key={index} className="p-3 bg-white/5 rounded-lg"><div className="flex items-center justify-between mb-2"><p className="text-white font-medium">{item.product_name}</p><span className="text-orange-400 text-sm font-semibold">{item.current_stock} left</span></div><div className="w-full bg-gray-700 rounded-full h-2"><div className="bg-gradient-to-r from-orange-500 to-red-500 h-2 rounded-full" style={{ width: `${((item.current_stock || 0) / (item.reorder_level || 1)) * 100}%` }}></div></div></div>)) : <p className="text-gray-400 text-center py-4">No items with low stock.</p>}</div>
        </motion.div>
      </div>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.6 }} className="bg-white/10 backdrop-blur-lg rounded-xl p-6 border border-white/20">
        <h2 className="text-xl font-semibold text-white mb-4">Quick Actions</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">{quickActions.map((action) => (<button key={action.label} onClick={() => navigate(action.page)} className={`p-4 bg-gradient-to-r ${action.color} rounded-lg text-white font-medium hover:scale-105 transition-transform duration-200 flex items-center justify-center space-x-2`}><action.icon className="w-5 h-5" /><span>{action.label}</span></button>))}</div>
      </motion.div>
    </div>
  );
};

export default Dashboard;