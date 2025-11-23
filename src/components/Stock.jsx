import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Package, Search, AlertTriangle, TrendingUp, Edit, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from '@/components/ui/use-toast';
import { supabase } from '@/lib/customSupabaseClient';
import { useAuth } from '@/contexts/SupabaseAuthContext';

const Stock = () => {
  const { user: currentUser } = useAuth();
  const [products, setProducts] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('All Products');
  const [isAdjustDialogOpen, setIsAdjustDialogOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [adjustmentData, setAdjustmentData] = useState({ adjustment_qty: 0, reason: '' });
  const [loading, setLoading] = useState(true);
  const [formLoading, setFormLoading] = useState(false);

  const pharmacyId = currentUser?.profile?.pharmacy_id;

  const loadProducts = useCallback(async () => {
    if (!pharmacyId) return;
    setLoading(true);
    const { data, error } = await supabase.from('products').select('*').eq('pharmacy_id', pharmacyId);
    if (error) {
      toast({ title: "Error loading stock", description: error.message, variant: "destructive" });
    } else {
      setProducts(data);
    }
    setLoading(false);
  }, [pharmacyId, toast]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const handleStockAdjustment = async () => {
    if (!selectedProduct || !adjustmentData.reason || adjustmentData.adjustment_qty === 0) {
      toast({ title: "Error", description: "Please enter a non-zero adjustment quantity and a reason.", variant: "destructive" });
      return;
    }
    setFormLoading(true);

    const previousStock = selectedProduct.current_stock || 0;
    const newStock = previousStock + adjustmentData.adjustment_qty;

    const { error: updateError } = await supabase.from('products').update({ current_stock: newStock }).eq('id', selectedProduct.id);
    if (updateError) {
      toast({ title: "Error updating stock", description: updateError.message, variant: "destructive" });
      setFormLoading(false);
      return;
    }

    const historyEntry = {
      pharmacy_id: pharmacyId,
      product_id: selectedProduct.id,
      product_name: selectedProduct.product_name,
      adjustment_qty: adjustmentData.adjustment_qty,
      reason: adjustmentData.reason,
      previous_stock: previousStock,
      new_stock: newStock,
      user_name: currentUser.profile.name,
    };

    const { error: historyError } = await supabase.from('stock_history').insert(historyEntry);
    if (historyError) {
      toast({ title: "Error logging history", description: historyError.message, variant: "destructive" });
      // Revert stock change if history fails? For now, just notify.
    }

    toast({ title: "Success", description: `Stock adjusted for ${selectedProduct.product_name}` });
    loadProducts();
    resetAdjustForm();
    setFormLoading(false);
  };

  const openAdjustDialog = (product) => {
    setSelectedProduct(product);
    setIsAdjustDialogOpen(true);
  };
  
  const resetAdjustForm = () => {
    setIsAdjustDialogOpen(false);
    setSelectedProduct(null);
    setAdjustmentData({ adjustment_qty: 0, reason: '' });
  };

  const getStockStatus = (product) => {
    const currentStock = product.current_stock || 0;
    const reorderLevel = product.reorder_level || 0;
    if (currentStock <= 0) return { status: 'Out of Stock', color: 'bg-red-500/20 text-red-400' };
    if (currentStock <= reorderLevel) return { status: 'Low Stock', color: 'bg-orange-500/20 text-orange-400' };
    return { status: 'In Stock', color: 'bg-green-500/20 text-green-400' };
  };

  const filteredProducts = products.filter(product => {
    const matchesSearch = product.product_name.toLowerCase().includes(searchTerm.toLowerCase()) || (product.generic_name && product.generic_name.toLowerCase().includes(searchTerm.toLowerCase()));
    if (filterCategory === 'All Products') return matchesSearch;
    if (filterCategory === 'Low Stock') return matchesSearch && (product.current_stock || 0) <= (product.reorder_level || 0) && (product.current_stock || 0) > 0;
    if (filterCategory === 'Out of Stock') return matchesSearch && (product.current_stock || 0) <= 0;
    if (filterCategory === 'In Stock') return matchesSearch && (product.current_stock || 0) > (product.reorder_level || 0);
    return matchesSearch;
  });

  const stockStats = {
    totalProducts: products.length,
    lowStockItems: products.filter(p => (p.current_stock || 0) <= (p.reorder_level || 0) && (p.current_stock || 0) > 0).length,
    outOfStock: products.filter(p => (p.current_stock || 0) <= 0).length,
    totalValue: products.reduce((total, p) => total + ((p.current_stock || 0) * (p.purchase_price || 0)), 0)
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center space-x-3"><Package className="w-8 h-8" /><span>Stock Management</span></h1>
          <p className="text-gray-400 mt-1">Monitor and manage inventory levels</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="bg-white/10 backdrop-blur-lg rounded-xl p-6 border border-white/20">
          <div className="flex items-center justify-between">
            <div><p className="text-gray-400 text-sm">Total Products</p><p className="text-2xl font-bold text-white mt-1">{stockStats.totalProducts}</p></div>
            <div className="w-12 h-12 rounded-lg bg-gradient-to-r from-blue-500 to-blue-600 flex items-center justify-center"><Package className="w-6 h-6 text-white" /></div>
          </div>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.1 }} className="bg-white/10 backdrop-blur-lg rounded-xl p-6 border border-white/20">
          <div className="flex items-center justify-between">
            <div><p className="text-gray-400 text-sm">Low Stock Items</p><p className="text-2xl font-bold text-white mt-1">{stockStats.lowStockItems}</p></div>
            <div className="w-12 h-12 rounded-lg bg-gradient-to-r from-orange-500 to-orange-600 flex items-center justify-center"><AlertTriangle className="w-6 h-6 text-white" /></div>
          </div>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.2 }} className="bg-white/10 backdrop-blur-lg rounded-xl p-6 border border-white/20">
          <div className="flex items-center justify-between">
            <div><p className="text-gray-400 text-sm">Out of Stock</p><p className="text-2xl font-bold text-white mt-1">{stockStats.outOfStock}</p></div>
            <div className="w-12 h-12 rounded-lg bg-gradient-to-r from-red-500 to-red-600 flex items-center justify-center"><AlertTriangle className="w-6 h-6 text-white" /></div>
          </div>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.3 }} className="bg-white/10 backdrop-blur-lg rounded-xl p-6 border border-white/20">
          <div className="flex items-center justify-between">
            <div><p className="text-gray-400 text-sm">Total Stock Value</p><p className="text-2xl font-bold text-white mt-1">₹{stockStats.totalValue.toFixed(2)}</p></div>
            <div className="w-12 h-12 rounded-lg bg-gradient-to-r from-green-500 to-green-600 flex items-center justify-center"><TrendingUp className="w-6 h-6 text-white" /></div>
          </div>
        </motion.div>
      </div>

      <div className="flex items-center space-x-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <Input placeholder="Search products..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-10 bg-white/10 border-white/20 text-white" />
        </div>
        <Select value={filterCategory} onValueChange={setFilterCategory}>
          <SelectTrigger className="w-48 bg-white/10 border-white/20 text-white"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="All Products">All Products</SelectItem>
            <SelectItem value="In Stock">In Stock</SelectItem>
            <SelectItem value="Low Stock">Low Stock</SelectItem>
            <SelectItem value="Out of Stock">Out of Stock</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="bg-white/10 backdrop-blur-lg rounded-xl border border-white/20 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-white/5">
              <tr>
                <th className="px-6 py-4 text-left text-white font-semibold">Product</th>
                <th className="px-6 py-4 text-left text-white font-semibold">Category</th>
                <th className="px-6 py-4 text-left text-white font-semibold">Current Stock</th>
                <th className="px-6 py-4 text-left text-white font-semibold">Min Stock</th>
                <th className="px-6 py-4 text-left text-white font-semibold">Status</th>
                <th className="px-6 py-4 text-left text-white font-semibold">Value</th>
                <th className="px-6 py-4 text-left text-white font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="7" className="text-center py-12"><Loader2 className="w-8 h-8 animate-spin mx-auto text-white" /></td></tr>
              ) : filteredProducts.map((product) => {
                const stockStatus = getStockStatus(product);
                const stockValue = (product.current_stock || 0) * (product.purchase_price || 0);
                return (
                  <tr key={product.id} className="border-t border-white/10 hover:bg-white/5">
                    <td className="px-6 py-4"><div><p className="text-white font-medium">{product.product_name}</p><p className="text-gray-400 text-sm">{product.generic_name}</p></div></td>
                    <td className="px-6 py-4"><span className="px-2 py-1 bg-blue-500/20 text-blue-400 rounded-full text-xs">{product.product_type || 'Medicine'}</span></td>
                    <td className="px-6 py-4"><div className="flex items-center space-x-2"><span className="text-white font-medium">{product.current_stock || 0}</span>{(product.current_stock || 0) <= product.reorder_level && (<AlertTriangle className="w-4 h-4 text-orange-400" />)}</div></td>
                    <td className="px-6 py-4 text-white">{product.reorder_level}</td>
                    <td className="px-6 py-4"><span className={`px-2 py-1 rounded-full text-xs ${stockStatus.color}`}>{stockStatus.status}</span></td>
                    <td className="px-6 py-4 text-white">₹{stockValue.toFixed(2)}</td>
                    <td className="px-6 py-4"><Button variant="ghost" size="icon" onClick={() => openAdjustDialog(product)} className="text-blue-400 hover:text-blue-300 hover:bg-blue-500/20"><Edit className="w-4 h-4" /></Button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {!loading && filteredProducts.length === 0 && (<div className="text-center py-12"><Package className="w-12 h-12 text-gray-400 mx-auto mb-4" /><p className="text-gray-400">No products found</p></div>)}
      </motion.div>

      <Dialog open={isAdjustDialogOpen} onOpenChange={setIsAdjustDialogOpen}>
        <DialogContent className="bg-slate-800 border-slate-700">
          <DialogHeader><DialogTitle className="text-white">Adjust Stock for {selectedProduct?.product_name}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="bg-slate-700 p-4 rounded-lg"><p className="text-white"><span className="text-gray-400">Current Stock:</span> {selectedProduct?.current_stock || 0}</p></div>
            <div className="space-y-2">
              <Label className="text-white">Adjustment Quantity</Label>
              <Input type="number" value={adjustmentData.adjustment_qty} onChange={(e) => setAdjustmentData(prev => ({ ...prev, adjustment_qty: parseInt(e.target.value) || 0 }))} placeholder="Use positive number to add stock, negative to remove" className="bg-slate-700 border-slate-600 text-white" />
              <p className="text-sm text-gray-400">Use a positive number to add stock, negative to remove stock</p>
            </div>
            <div className="space-y-2">
              <Label className="text-white">Reason for Adjustment *</Label>
              <textarea value={adjustmentData.reason} onChange={(e) => setAdjustmentData(prev => ({ ...prev, reason: e.target.value }))} placeholder="e.g., Stock count correction, Damaged goods" rows={3} className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-md text-white" />
            </div>
            {adjustmentData.adjustment_qty !== 0 && (<div className="bg-slate-700 p-4 rounded-lg"><p className="text-white"><span className="text-gray-400">New Stock Level:</span> {Math.max(0, (selectedProduct?.current_stock || 0) + adjustmentData.adjustment_qty)}</p></div>)}
            <div className="flex justify-end space-x-3">
              <Button variant="outline" onClick={resetAdjustForm}>Cancel</Button>
              <Button onClick={handleStockAdjustment} className="bg-blue-500 hover:bg-blue-600" disabled={formLoading}>{formLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Adjust Stock'}</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Stock;