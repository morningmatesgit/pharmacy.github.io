import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Plus, Search, ShoppingCart, Eye, Printer, Edit, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from '@/components/ui/use-toast';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/customSupabaseClient';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import Pagination from '@/components/Pagination';

const Sales = () => {
  const { user: currentUser } = useAuth();
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const navigate = useNavigate();
  const pharmacyId = currentUser?.profile?.pharmacy_id;
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [totalCount, setTotalCount] = useState(0);

  const loadData = useCallback(async () => {
    if (!pharmacyId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    let query = supabase
      .from('sales')
      .select(`
        id, bill_no, date, customer_name, total_amount, status,
        sale_items ( id )
      `, { count: 'exact' })
      .eq('pharmacy_id', pharmacyId);

    if (searchTerm) {
      query = query.or(`bill_no.ilike.%${searchTerm}%,customer_name.ilike.%${searchTerm}%`);
    }

    const { data, error, count } = await query.order('date', { ascending: false }).range(from, to);

    if (error) {
      toast({ title: "Error loading sales", description: error.message, variant: "destructive" });
    } else {
      setSales(data);
      setTotalCount(count);
    }
    setLoading(false);
  }, [pharmacyId, toast, page, pageSize, searchTerm]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center space-x-3"><ShoppingCart className="w-8 h-8" /><span>Sales</span></h1>
          <p className="text-gray-400 mt-1">Manage sales transactions and customer orders</p>
        </div>
        <Button onClick={() => navigate('/sales/new')} className="bg-gradient-to-r from-green-500 to-blue-600 hover:from-green-600 hover:to-blue-700">
          <Plus className="w-4 h-4 mr-2" /> New Sale
        </Button>
      </div>

      <div className="flex items-center space-x-4">
        <div className="relative flex-1 max-w-md"><Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" /><Input placeholder="Search by bill no or customer..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-10 bg-white/10 border-white/20 text-white placeholder:text-gray-400" /></div>
      </div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="bg-white/10 backdrop-blur-lg rounded-xl border border-white/20 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-white/5"><tr><th className="px-6 py-4 text-left text-white font-semibold">Bill No</th><th className="px-6 py-4 text-left text-white font-semibold">Date</th><th className="px-6 py-4 text-left text-white font-semibold">Customer</th><th className="px-6 py-4 text-left text-white font-semibold">Items</th><th className="px-6 py-4 text-left text-white font-semibold">Amount</th><th className="px-6 py-4 text-left text-white font-semibold">Status</th><th className="px-6 py-4 text-left text-white font-semibold">Actions</th></tr></thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="7" className="text-center py-12"><Loader2 className="w-8 h-8 animate-spin mx-auto text-white" /></td></tr>
              ) : sales.map((sale) => (
                <tr key={sale.id} className="border-t border-white/10 hover:bg-white/5">
                  <td className="px-6 py-4 text-white font-medium">{sale.bill_no}</td>
                  <td className="px-6 py-4 text-white">{new Date(sale.date).toLocaleDateString()}</td>
                  <td className="px-6 py-4"><p className="text-white">{sale.customer_name || 'Walk-in Customer'}</p></td>
                  <td className="px-6 py-4 text-white">{sale.sale_items?.length || 0}</td>
                  <td className="px-6 py-4 text-white">₹{sale.total_amount?.toFixed(2)}</td>
                  <td className="px-6 py-4"><span className="px-2 py-1 bg-green-500/20 text-green-400 rounded-full text-xs">{sale.status}</span></td>
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-2">
                      <Button variant="ghost" size="icon" onClick={() => navigate(`/sales/edit/${sale.id}`)} className="text-blue-400 hover:text-blue-300 hover:bg-blue-500/20"><Eye className="w-4 h-4" /></Button>
                      <Button variant="ghost" size="icon" onClick={() => navigate(`/sales/edit/${sale.id}`)} className="text-green-400 hover:text-green-300 hover:bg-green-500/20"><Edit className="w-4 h-4" /></Button>
                      <Button variant="ghost" size="icon" onClick={() => { navigate(`/sales/edit/${sale.id}`); setTimeout(() => window.print(), 500); }} className="text-purple-400 hover:text-purple-300 hover:bg-purple-500/20"><Printer className="w-4 h-4" /></Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!loading && sales.length === 0 && (<div className="text-center py-12"><ShoppingCart className="w-12 h-12 text-gray-400 mx-auto mb-4" /><p className="text-gray-400">No sales found</p></div>)}
        <Pagination currentPage={page} totalCount={totalCount} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={setPageSize} />
      </motion.div>
    </div>
  );
};

export default Sales;