import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Plus, Search, Edit, Trash2, Package, AlertTriangle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from '@/components/ui/use-toast';
import { supabase } from '@/lib/customSupabaseClient';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import Pagination from '@/components/Pagination';

const Products = () => {
  const { user: currentUser } = useAuth();
  const [products, setProducts] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [formLoading, setFormLoading] = useState(false);
  const [formData, setFormData] = useState({
    product_name: '', generic_name: '', brand_name: '', product_type: '', schedule: '', unit: '',
    pack_size: '', purchase_price: '', mrp: '', sale_price: '', tax_rate: '', reorder_level: '',
    hsn_code: '', is_track_batch: false, is_track_expiry: false, description: '',
    batch_no: '', expiry_date: ''
  });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [totalCount, setTotalCount] = useState(0);

  const pharmacyId = currentUser?.profile?.pharmacy_id;

  const loadProducts = useCallback(async () => {
    if (!pharmacyId) return;
    setLoading(true);
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    let query = supabase.from('products').select('*', { count: 'exact' }).eq('pharmacy_id', pharmacyId);
    if (searchTerm) {
      query = query.or(`product_name.ilike.%${searchTerm}%,generic_name.ilike.%${searchTerm}%,brand_name.ilike.%${searchTerm}%`);
    }
    
    const { data, error, count } = await query.order('created_at', { ascending: false }).range(from, to);
    
    if (error) {
      toast({ title: "Error loading products", description: error.message, variant: "destructive" });
    } else {
      setProducts(data);
      setTotalCount(count);
    }
    setLoading(false);
  }, [pharmacyId, page, pageSize, searchTerm]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.product_name || !formData.purchase_price || !formData.mrp) {
      toast({ title: "Error", description: "Please fill in product name, purchase price, and MRP.", variant: "destructive" });
      return;
    }
    setFormLoading(true);

    const productData = {
      ...formData,
      pharmacy_id: pharmacyId,
      purchase_price: parseFloat(formData.purchase_price),
      mrp: parseFloat(formData.mrp),
      sale_price: parseFloat(formData.sale_price || formData.mrp),
      tax_rate: parseFloat(formData.tax_rate || 0),
      reorder_level: parseInt(formData.reorder_level || 0),
    };

    let response;
    if (editingProduct) {
      response = await supabase.from('products').update(productData).eq('id', editingProduct.id);
    } else {
      response = await supabase.from('products').insert({ ...productData, current_stock: 0 });
    }

    if (response.error) {
      toast({ title: "Error saving product", description: response.error.message, variant: "destructive" });
    } else {
      toast({ title: "Success", description: `Product ${editingProduct ? 'updated' : 'added'} successfully!` });
      loadProducts();
      resetForm();
    }
    setFormLoading(false);
  };

  const handleEdit = (product) => {
    setEditingProduct(product);
    setFormData({
      product_name: product.product_name,
      generic_name: product.generic_name || '',
      brand_name: product.brand_name || '',
      product_type: product.product_type || '',
      schedule: product.schedule || '',
      unit: product.unit || '',
      pack_size: product.pack_size || '',
      purchase_price: product.purchase_price.toString(),
      mrp: product.mrp.toString(),
      sale_price: product.sale_price.toString(),
      tax_rate: product.tax_rate.toString(),
      reorder_level: product.reorder_level.toString(),
      hsn_code: product.hsn_code || '',
      is_track_batch: product.is_track_batch || false,
      is_track_expiry: product.is_track_expiry || false,
      description: product.description || '',
      batch_no: product.batch_no || '',
      expiry_date: product.expiry_date || ''
    });
    setIsDialogOpen(true);
  };

  const handleDelete = async (id) => {
    const { error } = await supabase.from('products').delete().eq('id', id);
    if (error) {
      toast({ title: "Error deleting product", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Success", description: "Product deleted successfully!" });
      loadProducts();
    }
  };

  const resetForm = () => {
    setFormData({
      product_name: '', generic_name: '', brand_name: '', product_type: '', schedule: '', unit: '',
      pack_size: '', purchase_price: '', mrp: '', sale_price: '', tax_rate: '', reorder_level: '',
      hsn_code: '', is_track_batch: false, is_track_expiry: false, description: '',
      batch_no: '', expiry_date: ''
    });
    setEditingProduct(null);
    setIsDialogOpen(false);
  };

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center space-x-3"><Package className="w-8 h-8" /><span>Product Management</span></h1>
          <p className="text-gray-400 mt-1">Manage your pharmacy inventory and product catalog</p>
        </div>
        
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => { resetForm(); setIsDialogOpen(true); }} className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700">
              <Plus className="w-4 h-4 mr-2" /> Add Product
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader><DialogTitle className="text-white">{editingProduct ? 'Edit Product' : 'Add New Product'}</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2"><Label htmlFor="product_name" className="text-white">Product Name *</Label><Input id="product_name" value={formData.product_name} onChange={(e) => handleChange('product_name', e.target.value)} placeholder="Enter product name" className="bg-slate-700 border-slate-600 text-white" /></div>
                <div className="space-y-2"><Label htmlFor="generic_name" className="text-white">Generic Name</Label><Input id="generic_name" value={formData.generic_name} onChange={(e) => handleChange('generic_name', e.target.value)} placeholder="Enter generic name" className="bg-slate-700 border-slate-600 text-white" /></div>
                <div className="space-y-2"><Label htmlFor="brand_name" className="text-white">Brand Name</Label><Input id="brand_name" value={formData.brand_name} onChange={(e) => handleChange('brand_name', e.target.value)} placeholder="Enter brand name" className="bg-slate-700 border-slate-600 text-white" /></div>
                <div className="space-y-2"><Label htmlFor="product_type" className="text-white">Product Type</Label><Select value={formData.product_type} onValueChange={(value) => handleChange('product_type', value)}><SelectTrigger className="bg-slate-700 border-slate-600 text-white"><SelectValue placeholder="Select type" /></SelectTrigger><SelectContent><SelectItem value="Medicine">Medicine</SelectItem><SelectItem value="Consumable">Consumable</SelectItem><SelectItem value="Device">Device</SelectItem></SelectContent></Select></div>
                <div className="space-y-2"><Label htmlFor="schedule" className="text-white">Schedule</Label><Select value={formData.schedule} onValueChange={(value) => handleChange('schedule', value)}><SelectTrigger className="bg-slate-700 border-slate-600 text-white"><SelectValue placeholder="Select schedule" /></SelectTrigger><SelectContent><SelectItem value="OTC">OTC</SelectItem><SelectItem value="Prescription">Prescription</SelectItem><SelectItem value="Schedule H">Schedule H</SelectItem><SelectItem value="Schedule H1">Schedule H1</SelectItem></SelectContent></Select></div>
                <div className="space-y-2"><Label htmlFor="unit" className="text-white">Unit</Label><Input id="unit" value={formData.unit} onChange={(e) => handleChange('unit', e.target.value)} placeholder="e.g., Tablet, Capsule, Bottle" className="bg-slate-700 border-slate-600 text-white" /></div>
                <div className="space-y-2"><Label htmlFor="pack_size" className="text-white">Pack Size</Label><Input id="pack_size" value={formData.pack_size} onChange={(e) => handleChange('pack_size', e.target.value)} placeholder="e.g., 10x10, 100ml" className="bg-slate-700 border-slate-600 text-white" /></div>
                <div className="space-y-2"><Label htmlFor="purchase_price" className="text-white">Purchase Price *</Label><Input id="purchase_price" type="number" step="0.01" value={formData.purchase_price} onChange={(e) => handleChange('purchase_price', e.target.value)} placeholder="0.00" className="bg-slate-700 border-slate-600 text-white" /></div>
                <div className="space-y-2"><Label htmlFor="mrp" className="text-white">MRP *</Label><Input id="mrp" type="number" step="0.01" value={formData.mrp} onChange={(e) => handleChange('mrp', e.target.value)} placeholder="0.00" className="bg-slate-700 border-slate-600 text-white" /></div>
                <div className="space-y-2"><Label htmlFor="sale_price" className="text-white">Sale Price</Label><Input id="sale_price" type="number" step="0.01" value={formData.sale_price} onChange={(e) => handleChange('sale_price', e.target.value)} placeholder="0.00" className="bg-slate-700 border-slate-600 text-white" /></div>
                <div className="space-y-2"><Label htmlFor="tax_rate" className="text-white">Tax Rate (%)</Label><Input id="tax_rate" type="number" step="0.01" value={formData.tax_rate} onChange={(e) => handleChange('tax_rate', e.target.value)} placeholder="0.00" className="bg-slate-700 border-slate-600 text-white" /></div>
                <div className="space-y-2"><Label htmlFor="reorder_level" className="text-white">Reorder Level</Label><Input id="reorder_level" type="number" value={formData.reorder_level} onChange={(e) => handleChange('reorder_level', e.target.value)} placeholder="0" className="bg-slate-700 border-slate-600 text-white" /></div>
                <div className="space-y-2"><Label htmlFor="hsn_code" className="text-white">HSN Code</Label><Input id="hsn_code" value={formData.hsn_code} onChange={(e) => handleChange('hsn_code', e.target.value)} placeholder="Enter HSN code" className="bg-slate-700 border-slate-600 text-white" /></div>
                <div className="space-y-2"><Label htmlFor="batch_no" className="text-white">Batch No</Label><Input id="batch_no" value={formData.batch_no} onChange={(e) => handleChange('batch_no', e.target.value)} placeholder="Enter batch number" className="bg-slate-700 border-slate-600 text-white" /></div>
                <div className="space-y-2"><Label htmlFor="expiry_date" className="text-white">Expiry Date</Label><Input id="expiry_date" type="date" value={formData.expiry_date} onChange={(e) => handleChange('expiry_date', e.target.value)} className="bg-slate-700 border-slate-600 text-white" /></div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex items-center space-x-2"><Checkbox id="is_track_batch" checked={formData.is_track_batch} onCheckedChange={(checked) => handleChange('is_track_batch', checked)} /><Label htmlFor="is_track_batch" className="text-white">Track Batch</Label></div>
                <div className="flex items-center space-x-2"><Checkbox id="is_track_expiry" checked={formData.is_track_expiry} onCheckedChange={(checked) => handleChange('is_track_expiry', checked)} /><Label htmlFor="is_track_expiry" className="text-white">Track Expiry</Label></div>
              </div>
              <div className="space-y-2"><Label htmlFor="description" className="text-white">Description</Label><textarea id="description" value={formData.description} onChange={(e) => handleChange('description', e.target.value)} placeholder="Enter product description" rows={3} className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-md text-white" /></div>
              <div className="flex justify-end space-x-3">
                <Button type="button" variant="outline" onClick={resetForm}>Cancel</Button>
                <Button type="submit" className="bg-gradient-to-r from-blue-500 to-purple-600" disabled={formLoading}>{formLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : (editingProduct ? 'Update Product' : 'Add Product')}</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex items-center space-x-4">
        <div className="relative flex-1 max-w-md"><Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" /><Input placeholder="Search products..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-10 bg-white/10 border-white/20 text-white" /></div>
      </div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="bg-white/10 backdrop-blur-lg rounded-xl border border-white/20 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-white/5"><tr><th className="px-6 py-4 text-left text-white font-semibold">Product</th><th className="px-6 py-4 text-left text-white font-semibold">Type</th><th className="px-6 py-4 text-left text-white font-semibold">Stock</th><th className="px-6 py-4 text-left text-white font-semibold">Purchase Price</th><th className="px-6 py-4 text-left text-white font-semibold">MRP</th><th className="px-6 py-4 text-left text-white font-semibold">Sale Price</th><th className="px-6 py-4 text-left text-white font-semibold">Status</th><th className="px-6 py-4 text-left text-white font-semibold">Actions</th></tr></thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="8" className="text-center py-12"><Loader2 className="w-8 h-8 animate-spin mx-auto text-white" /></td></tr>
              ) : products.map((product) => (
                <tr key={product.id} className="border-t border-white/10 hover:bg-white/5">
                  <td className="px-6 py-4"><div><p className="text-white font-medium">{product.product_name}</p><p className="text-gray-400 text-sm">{product.generic_name}</p></div></td>
                  <td className="px-6 py-4"><span className="px-2 py-1 bg-blue-500/20 text-blue-400 rounded-full text-xs">{product.product_type}</span></td>
                  <td className="px-6 py-4"><div className="flex items-center space-x-2"><span className="text-white">{product.current_stock || 0}</span>{(product.current_stock || 0) <= product.reorder_level && (<AlertTriangle className="w-4 h-4 text-orange-400" />)}</div></td>
                  <td className="px-6 py-4 text-white">₹{product.purchase_price.toFixed(2)}</td>
                  <td className="px-6 py-4 text-white">₹{product.mrp.toFixed(2)}</td>
                  <td className="px-6 py-4 text-white">₹{product.sale_price.toFixed(2)}</td>
                  <td className="px-6 py-4"><span className={`px-2 py-1 rounded-full text-xs ${(product.current_stock || 0) <= product.reorder_level ? 'bg-orange-500/20 text-orange-400' : 'bg-green-500/20 text-green-400'}`}>{(product.current_stock || 0) <= product.reorder_level ? 'Low Stock' : 'In Stock'}</span></td>
                  <td className="px-6 py-4"><div className="flex items-center space-x-2"><Button variant="ghost" size="icon" onClick={() => handleEdit(product)} className="text-blue-400 hover:text-blue-300 hover:bg-blue-500/20"><Edit className="w-4 h-4" /></Button><Button variant="ghost" size="icon" onClick={() => handleDelete(product.id)} className="text-red-400 hover:text-red-300 hover:bg-red-500/20"><Trash2 className="w-4 h-4" /></Button></div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!loading && products.length === 0 && (<div className="text-center py-12"><Package className="w-12 h-12 text-gray-400 mx-auto mb-4" /><p className="text-gray-400">No products found.</p></div>)}
        <Pagination currentPage={page} totalCount={totalCount} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={setPageSize} />
      </motion.div>
    </div>
  );
};

export default Products;