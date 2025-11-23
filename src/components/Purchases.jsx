import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Plus, Search, ShoppingBag, Edit, Trash2, Eye, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from '@/components/ui/use-toast';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/customSupabaseClient';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import Pagination from '@/components/Pagination';

const Purchases = () => {
  const { user: currentUser } = useAuth();
  const [purchases, setPurchases] = useState([]);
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
      .from('purchases')
      .select(`
        id, bill_no, date, invoice_no, total_amount, status,
        distributors ( company_name ),
        purchase_items ( id )
      `, { count: 'exact' })
      .eq('pharmacy_id', pharmacyId);

    if (searchTerm) {
      query = query.or(`bill_no.ilike.%${searchTerm}%,invoice_no.ilike.%${searchTerm}%,distributors.company_name.ilike.%${searchTerm}%`);
    }

    const { data, error, count } = await query.order('date', { ascending: false }).range(from, to);

    if (error) {
      toast({ title: "Error loading purchases", description: error.message, variant: "destructive" });
    } else {
      setPurchases(data);
      setTotalCount(count);
    }
    setLoading(false);
  }, [pharmacyId, toast, page, pageSize, searchTerm]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleDelete = async (id) => {
    const { error } = await supabase.from('purchases').delete().eq('id', id);
    if (error) {
      toast({ title: "Error deleting purchase", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Success", description: "Purchase deleted successfully!" });
      loadData();
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center space-x-3"><ShoppingBag className="w-8 h-8" /><span>Purchases</span></h1>
          <p className="text-gray-400 mt-1">Manage inventory purchases and supplier orders</p>
        </div>
        <Button onClick={() => navigate('/purchases/new')} className="bg-gradient-to-r from-green-500 to-blue-600 hover:from-green-600 hover:to-blue-700">
          <Plus className="w-4 h-4 mr-2" /> Add Purchase
        </Button>
      </div>

      <div className="flex items-center space-x-4">
        <div className="relative flex-1 max-w-md"><Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" /><Input placeholder="Search by bill, invoice, or supplier..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-10 bg-white/10 border-white/20 text-white" /></div>
      </div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="bg-white/10 backdrop-blur-lg rounded-xl border border-white/20 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-white/5"><tr><th className="px-6 py-4 text-left text-white font-semibold">Bill No</th><th className="px-6 py-4 text-left text-white font-semibold">Date</th><th className="px-6 py-4 text-left text-white font-semibold">Supplier</th><th className="px-6 py-4 text-left text-white font-semibold">Invoice No</th><th className="px-6 py-4 text-left text-white font-semibold">Items</th><th className="px-6 py-4 text-left text-white font-semibold">Amount</th><th className="px-6 py-4 text-left text-white font-semibold">Status</th><th className="px-6 py-4 text-left text-white font-semibold">Actions</th></tr></thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="8" className="text-center py-12"><Loader2 className="w-8 h-8 animate-spin mx-auto text-white" /></td></tr>
              ) : purchases.map((purchase) => (
                  <tr key={purchase.id} className="border-t border-white/10 hover:bg-white/5">
                    <td className="px-6 py-4 text-white font-medium">{purchase.bill_no}</td>
                    <td className="px-6 py-4 text-white">{new Date(purchase.date).toLocaleDateString()}</td>
                    <td className="px-6 py-4 text-white">{purchase.distributors?.company_name || 'N/A'}</td>
                    <td className="px-6 py-4 text-white">{purchase.invoice_no}</td>
                    <td className="px-6 py-4 text-white">{purchase.purchase_items?.length || 0}</td>
                    <td className="px-6 py-4 text-white">₹{purchase.total_amount?.toFixed(2)}</td>
                    <td className="px-6 py-4"><span className="px-2 py-1 bg-green-500/20 text-green-400 rounded-full text-xs">{purchase.status}</span></td>
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-2">
                        <Button variant="ghost" size="icon" onClick={() => navigate(`/purchases/edit/${purchase.id}`)} className="text-blue-400 hover:text-blue-300 hover:bg-blue-500/20"><Eye className="w-4 h-4" /></Button>
                        <Button variant="ghost" size="icon" onClick={() => navigate(`/purchases/edit/${purchase.id}`)} className="text-green-400 hover:text-green-300 hover:bg-green-500/20"><Edit className="w-4 h-4" /></Button>
                        <Button variant="ghost" size="icon" onClick={() => handleDelete(purchase.id)} className="text-red-400 hover:text-red-300 hover:bg-red-500/20"><Trash2 className="w-4 h-4" /></Button>
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
        {!loading && purchases.length === 0 && (<div className="text-center py-12"><ShoppingBag className="w-12 h-12 text-gray-400 mx-auto mb-4" /><p className="text-gray-400">No purchases found</p></div>)}
        <Pagination currentPage={page} totalCount={totalCount} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={setPageSize} />
      </motion.div>
    </div>
  );
};

export default Purchases;