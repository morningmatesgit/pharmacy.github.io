import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { History, Search, ArrowDown, ArrowUp, Loader2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { supabase } from '@/lib/customSupabaseClient';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import { toast } from '@/components/ui/use-toast';

const StockHistory = () => {
  const { user: currentUser } = useAuth();
  const [history, setHistory] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  const pharmacyId = currentUser?.profile?.pharmacy_id;

  const loadHistory = useCallback(async () => {
    if (!pharmacyId) return;
    setLoading(true);
    const { data, error } = await supabase
      .from('stock_history')
      .select('*')
      .eq('pharmacy_id', pharmacyId)
      .order('created_at', { ascending: false });
    
    if (error) {
      toast({ title: "Error loading history", description: error.message, variant: "destructive" });
    } else {
      setHistory(data);
    }
    setLoading(false);
  }, [pharmacyId, toast]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const filteredHistory = history.filter(entry =>
    entry.product_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    entry.reason.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (entry.user_name && entry.user_name.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center space-x-3">
            <History className="w-8 h-8" />
            <span>Stock Adjustment History</span>
          </h1>
          <p className="text-gray-400 mt-1">Track all manual stock adjustments</p>
        </div>
      </div>

      <div className="flex items-center space-x-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <Input
            placeholder="Search by product, reason, or user..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 bg-white/10 border-white/20 text-white"
          />
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="bg-white/10 backdrop-blur-lg rounded-xl border border-white/20 overflow-hidden"
      >
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-white/5">
              <tr>
                <th className="px-6 py-4 text-left text-white font-semibold">Date</th>
                <th className="px-6 py-4 text-left text-white font-semibold">Product</th>
                <th className="px-6 py-4 text-left text-white font-semibold">Adjustment</th>
                <th className="px-6 py-4 text-left text-white font-semibold">Reason</th>
                <th className="px-6 py-4 text-left text-white font-semibold">Stock Change</th>
                <th className="px-6 py-4 text-left text-white font-semibold">User</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="6" className="text-center py-12"><Loader2 className="w-8 h-8 animate-spin mx-auto text-white" /></td></tr>
              ) : filteredHistory.map((entry) => (
                <tr key={entry.id} className="border-t border-white/10 hover:bg-white/5">
                  <td className="px-6 py-4 text-white">{new Date(entry.created_at).toLocaleString()}</td>
                  <td className="px-6 py-4 text-white font-medium">{entry.product_name}</td>
                  <td className="px-6 py-4">
                    <span className={`flex items-center font-semibold ${entry.adjustment_qty > 0 ? 'text-green-400' : 'text-red-400'}`}>
                      {entry.adjustment_qty > 0 ? <ArrowUp className="w-4 h-4 mr-1" /> : <ArrowDown className="w-4 h-4 mr-1" />}
                      {entry.adjustment_qty}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-gray-300">{entry.reason}</td>
                  <td className="px-6 py-4 text-gray-300">
                    {entry.previous_stock} → <span className="font-semibold text-white">{entry.new_stock}</span>
                  </td>
                  <td className="px-6 py-4 text-white">{entry.user_name}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!loading && filteredHistory.length === 0 && (
          <div className="text-center py-12">
            <History className="w-12 h-12 text-gray-500 mx-auto mb-4" />
            <p className="text-gray-400">No stock adjustment history found.</p>
          </div>
        )}
      </motion.div>
    </div>
  );
};

export default StockHistory;