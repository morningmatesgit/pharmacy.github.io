import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ShoppingBag, Save, RefreshCw, XCircle, Trash2, Plus, Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from '@/components/ui/use-toast';
import { supabase } from '@/lib/customSupabaseClient';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import { Loader2 } from 'lucide-react';

const AddPurchase = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditing = !!id;
  const { user: currentUser } = useAuth();

  const [distributors, setDistributors] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const initialPurchaseState = {
    date: new Date().toISOString().split('T')[0], bill_no: '', distributor_id: '', invoice_no: '',
    items: [], total_amount: 0, special_discount: 0, payment_mode: 'Credit',
  };
  const [purchase, setPurchase] = useState(initialPurchaseState);
  const [productSearch, setProductSearch] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeItemIndex, setActiveItemIndex] = useState(null);

  const pharmacyId = currentUser?.profile?.pharmacy_id;
  const pharmacyName = currentUser?.profile?.pharmacyName;

  const fetchData = useCallback(async () => {
    if (!pharmacyId) return;
    setLoading(true);
    
    const [distributorsRes, productsRes, purchaseRes] = await Promise.all([
      supabase.from('distributors').select('*').eq('pharmacy_id', pharmacyId),
      supabase.from('products').select('*').eq('pharmacy_id', pharmacyId),
      isEditing ? supabase.from('purchases').select('*, purchase_items(*)').eq('id', id).single() : Promise.resolve({ data: null })
    ]);

    if (distributorsRes.error) toast({ title: "Error fetching distributors", description: distributorsRes.error.message, variant: "destructive" });
    else setDistributors(distributorsRes.data);

    if (productsRes.error) toast({ title: "Error fetching products", description: productsRes.error.message, variant: "destructive" });
    else setProducts(productsRes.data);

    if (isEditing && purchaseRes.data) {
      const { purchase_items, ...purchaseData } = purchaseRes.data;
      setPurchase({ ...initialPurchaseState, ...purchaseData, items: purchase_items || [] });
    }
    setLoading(false);
  }, [pharmacyId, isEditing, id, toast]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const calculateItemTotal = useCallback((item) => {
    const qty = parseFloat(item.qty) || 0;
    const pRate = parseFloat(item.p_rate) || 0;
    const discount = parseFloat(item.discount_percentage) || 0;
    const tax = parseFloat(item.tax_percentage) || 0;
    const grossValue = qty * pRate;
    const discountAmount = grossValue * (discount / 100);
    const taxableValue = grossValue - discountAmount;
    const taxAmount = taxableValue * (tax / 100);
    const netValue = taxableValue + taxAmount;
    return { ...item, total: netValue };
  }, []);

  const calculateTotals = useCallback((items, splDiscount) => {
    const total = items.reduce((acc, item) => acc + (item.total || 0), 0);
    const netAmount = total - (parseFloat(splDiscount) || 0);
    setPurchase(prev => ({ ...prev, total_amount: total, net_amount: netAmount }));
  }, []);

  useEffect(() => {
    const newItems = purchase.items.map(calculateItemTotal);
    if (JSON.stringify(newItems) !== JSON.stringify(purchase.items)) {
      setPurchase(prev => ({ ...prev, items: newItems }));
    }
    calculateTotals(newItems, purchase.special_discount);
  }, [purchase.items, purchase.special_discount, calculateItemTotal, calculateTotals]);

  const handleHeaderChange = (field, value) => setPurchase(prev => ({ ...prev, [field]: value }));
  const handleDistributorSelect = (distributorId) => setPurchase(prev => ({ ...prev, distributor_id: distributorId }));

  const handleItemChange = (index, field, value) => {
    const newItems = [...purchase.items];
    newItems[index][field] = value;
    const updatedItem = calculateItemTotal(newItems[index]);
    newItems[index] = updatedItem;
    setPurchase(prev => ({ ...prev, items: newItems }));
  };

  const addNewItem = () => {
    const newItem = { product_id: null, product_name: '', batch_no: '', qty: 1, free_qty: 0, expiry_date: '', p_rate: 0, discount_percentage: 0, tax_percentage: 0, mrp: 0, total: 0 };
    setPurchase(prev => ({ ...prev, items: [...prev.items, newItem] }));
  };

  const removeItem = (index) => setPurchase(prev => ({ ...prev, items: prev.items.filter((_, i) => i !== index) }));

  const handleProductSelect = (index, product) => {
    const newItems = [...purchase.items];
    const updatedItem = {
      ...newItems[index],
      product_id: product.id,
      product_name: product.product_name,
      p_rate: product.purchase_price,
      mrp: product.mrp,
      tax_percentage: product.tax_rate || 0,
    };
    newItems[index] = calculateItemTotal(updatedItem);
    setPurchase(prev => ({ ...prev, items: newItems }));
    setProductSearch('');
    setShowSuggestions(false);
    setActiveItemIndex(null);
  };

  const filteredProducts = productSearch ? products.filter(p => p.product_name.toLowerCase().includes(productSearch.toLowerCase())) : [];

  const validatePurchase = () => {
    if (!purchase.distributor_id || !purchase.invoice_no) {
      toast({ title: "Validation Error", description: "Please select a distributor and enter an invoice number.", variant: "destructive" });
      return false;
    }
    if (purchase.items.length === 0) {
      toast({ title: "Validation Error", description: "Please add at least one item to the purchase.", variant: "destructive" });
      return false;
    }
    for (const item of purchase.items) {
      if (!item.product_id || !item.qty || !item.p_rate || !item.batch_no) {
        toast({ title: "Validation Error", description: "Please ensure all items have a product, quantity, purchase rate, and batch number.", variant: "destructive" });
        return false;
      }
      if (isNaN(parseFloat(item.qty)) || parseFloat(item.qty) <= 0) {
        toast({ title: "Validation Error", description: `Invalid quantity for ${item.product_name}.`, variant: "destructive" });
        return false;
      }
      if (isNaN(parseFloat(item.p_rate)) || parseFloat(item.p_rate) < 0) {
        toast({ title: "Validation Error", description: `Invalid purchase rate for ${item.product_name}.`, variant: "destructive" });
        return false;
      }
    }
    return true;
  };

  const handleSave = async () => {
    if (!validatePurchase()) return;
    setLoading(true);

    const { items, net_amount, ...purchaseData } = purchase;
    const purchaseToUpsert = {
      ...(isEditing && { id: purchase.id }),
      pharmacy_id: pharmacyId,
      bill_no: purchase.bill_no || `PUR-${Date.now()}`,
      status: 'Completed',
      total_amount: net_amount,
      ...purchaseData
    };

    const { data: savedPurchase, error: purchaseError } = await supabase.from('purchases').upsert(purchaseToUpsert).select().single();
    if (purchaseError) { toast({ title: "Error saving purchase", description: purchaseError.message, variant: "destructive" }); setLoading(false); return; }

    if (isEditing) await supabase.from('purchase_items').delete().eq('purchase_id', savedPurchase.id);

    const itemsToInsert = items.map(item => ({ ...item, purchase_id: savedPurchase.id }));
    const { error: itemsError } = await supabase.from('purchase_items').insert(itemsToInsert);
    if (itemsError) { toast({ title: "Error saving purchase items", description: itemsError.message, variant: "destructive" }); setLoading(false); return; }

    for (const item of items) {
      const quantityChange = parseInt(item.qty) + (parseInt(item.free_qty) || 0);
      
      await supabase.from('product_batches').upsert({
        product_id: item.product_id,
        pharmacy_id: pharmacyId,
        batch_no: item.batch_no,
        expiry_date: item.expiry_date || null,
        stock_count: quantityChange,
        mrp: item.mrp,
        p_rate: item.p_rate
      }, { onConflict: 'product_id, batch_no' });

      await supabase.rpc('update_stock', { p_id: item.product_id, p_batch_no: item.batch_no, quantity_change: quantityChange });
    }

    toast({ title: "Success", description: `Purchase ${isEditing ? 'updated' : 'saved'} successfully!` });
    navigate('/purchases');
    setLoading(false);
  };
  
  const handlePrint = () => window.print();

  if (loading && !isEditing) return <div className="flex h-screen w-full items-center justify-center"><Loader2 className="h-8 w-8 animate-spin" /></div>;

  const selectedDistributor = distributors.find(d => d.id.toString() === purchase.distributor_id?.toString());

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5 }} className="p-6 text-white">
      <div className="print:hidden">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-bold flex items-center space-x-3"><ShoppingBag className="w-8 h-8" /><span>{isEditing ? 'Edit Purchase' : 'New Purchase'}</span></h1>
          <div className="flex space-x-2">
            <Button onClick={handleSave} className="bg-green-600 hover:bg-green-700" disabled={loading}><Save className="w-4 h-4 mr-2" />{loading ? 'Saving...' : 'Save'}</Button>
            <Button onClick={handlePrint} variant="outline"><Printer className="w-4 h-4 mr-2" />Print</Button>
            <Button onClick={() => setPurchase(initialPurchaseState)} variant="outline"><RefreshCw className="w-4 h-4 mr-2" />Refresh</Button>
            <Button onClick={() => navigate('/purchases')} variant="destructive"><XCircle className="w-4 h-4 mr-2" />Cancel</Button>
          </div>
        </div>

        <div className="bg-slate-800 p-6 rounded-lg shadow-lg space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="space-y-1"><Label>Bill No</Label><Input value={purchase.bill_no} onChange={(e) => handleHeaderChange('bill_no', e.target.value)} placeholder="Auto-generated if empty" /></div>
            <div className="space-y-1"><Label>Date *</Label><Input type="date" value={purchase.date} onChange={(e) => handleHeaderChange('date', e.target.value)} /></div>
            <div className="space-y-1 col-span-2"><Label>Distributor Name *</Label><Select value={purchase.distributor_id?.toString()} onValueChange={handleDistributorSelect}><SelectTrigger><SelectValue placeholder="Select a distributor" /></SelectTrigger><SelectContent>{distributors.map(s => <SelectItem key={s.id} value={s.id.toString()}>{s.company_name}</SelectItem>)}</SelectContent></Select></div>
            <div className="space-y-1"><Label>Invoice No *</Label><Input value={purchase.invoice_no} onChange={(e) => handleHeaderChange('invoice_no', e.target.value)} /></div>
          </div>

          <div className="overflow-x-auto mt-6">
            <table className="w-full text-sm">
              <thead className="bg-slate-700">
                <tr>{['Product*', 'Batch*', 'Qty*', 'Free', 'Expiry', 'P.Rate*', 'Disc %', 'Tax %', 'MRP', 'Net Value', 'Action'].map(h => <th key={h} className="p-2 text-left font-semibold whitespace-nowrap">{h}</th>)}</tr>
              </thead>
              <tbody>
                {purchase.items.map((item, index) => (
                  <tr key={index} className="border-b border-slate-700">
                    <td className="p-1 relative min-w-[200px]">
                      <Input value={item.product_name} onFocus={() => { setActiveItemIndex(index); setShowSuggestions(true); }} onChange={(e) => { handleItemChange(index, 'product_name', e.target.value); setProductSearch(e.target.value); }} placeholder="Type to search..." />
                      {showSuggestions && activeItemIndex === index && (<div className="absolute z-10 top-full left-0 w-full bg-slate-600 border border-slate-500 rounded-md max-h-40 overflow-y-auto">{filteredProducts.length > 0 ? filteredProducts.map(p => <div key={p.id} onClick={() => handleProductSelect(index, p)} className="p-2 hover:bg-blue-600 cursor-pointer">{p.product_name}</div>) : <div className="p-2 text-gray-400">No products found</div>}</div>)}
                    </td>
                    <td className="p-1 min-w-[100px]"><Input value={item.batch_no || ''} onChange={(e) => handleItemChange(index, 'batch_no', e.target.value)} /></td>
                    <td className="p-1 min-w-[70px]"><Input type="number" value={item.qty || ''} onChange={(e) => handleItemChange(index, 'qty', e.target.value)} /></td>
                    <td className="p-1 min-w-[70px]"><Input type="number" value={item.free_qty || ''} onChange={(e) => handleItemChange(index, 'free_qty', e.target.value)} /></td>
                    <td className="p-1 min-w-[120px]"><Input type="date" value={item.expiry_date || ''} onChange={(e) => handleItemChange(index, 'expiry_date', e.target.value)} /></td>
                    <td className="p-1 min-w-[90px]"><Input type="number" value={item.p_rate || ''} onChange={(e) => handleItemChange(index, 'p_rate', e.target.value)} /></td>
                    <td className="p-1 min-w-[70px]"><Input type="number" value={item.discount_percentage || ''} onChange={(e) => handleItemChange(index, 'discount_percentage', e.target.value)} /></td>
                    <td className="p-1 min-w-[70px]"><Input type="number" value={item.tax_percentage || ''} onChange={(e) => handleItemChange(index, 'tax_percentage', e.target.value)} /></td>
                    <td className="p-1 min-w-[90px]"><Input type="number" value={item.mrp || ''} onChange={(e) => handleItemChange(index, 'mrp', e.target.value)} /></td>
                    <td className="p-1 min-w-[100px]"><Input type="number" value={item.total?.toFixed(2) || '0.00'} readOnly /></td>
                    <td className="p-1"><Button variant="destructive" size="icon" onClick={() => removeItem(index)}><Trash2 className="w-4 h-4" /></Button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Button onClick={addNewItem} variant="outline" className="mt-2"><Plus className="w-4 h-4 mr-2" />Add Item</Button>

          <div className="flex justify-between items-start mt-6">
            <div className="w-full max-w-xs space-y-2"><Label>Payment Mode</Label><Select value={purchase.payment_mode} onValueChange={(v) => handleHeaderChange('payment_mode', v)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Credit">Credit</SelectItem><SelectItem value="Cash">Cash</SelectItem><SelectItem value="Card">Card</SelectItem><SelectItem value="Online">Online</SelectItem></SelectContent></Select></div>
            <div className="bg-slate-700 p-4 rounded-lg space-y-2 w-full max-w-sm">
              <div className="flex justify-between"><p>Sub Total</p><p>₹{purchase.items.reduce((acc, i) => acc + (i.qty * i.p_rate), 0).toFixed(2)}</p></div>
              <div className="flex justify-between items-center"><Label>Special Discount</Label><Input type="number" value={purchase.special_discount} onChange={(e) => handleHeaderChange('special_discount', e.target.value)} className="w-24" /></div>
              <div className="flex justify-between font-bold text-lg"><p>Net Amount</p><p>₹{purchase.net_amount?.toFixed(2) || '0.00'}</p></div>
            </div>
          </div>
        </div>
      </div>

      {/* Printable Bill */}
      <div className="hidden print:block print-container">
        <div className="print-header"><h1>Purchase Invoice</h1><p>{pharmacyName}</p></div>
        <div className="print-details">
          <div><span>Bill No:</span><span>{purchase.bill_no || 'N/A'}</span></div>
          <div><span>Date:</span><span>{new Date(purchase.date).toLocaleDateString()}</span></div>
          <div><span>Invoice No:</span><span>{purchase.invoice_no}</span></div>
          <div><span>Supplier:</span><span>{selectedDistributor?.company_name || 'N/A'}</span></div>
        </div>
        <table className="print-table">
          <thead><tr><th>#</th><th>Product</th><th>Batch</th><th>Qty</th><th>P.Rate</th><th>Disc%</th><th>Tax%</th><th>Total</th></tr></thead>
          <tbody>
            {purchase.items.map((item, index) => (
              <tr key={index}>
                <td>{index + 1}</td><td>{item.product_name}</td><td>{item.batch_no}</td><td>{item.qty}</td>
                <td>{item.p_rate?.toFixed(2)}</td><td>{item.discount_percentage?.toFixed(2)}</td><td>{item.tax_percentage?.toFixed(2)}</td><td>{item.total?.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="print-summary">
          <div><span>Sub Total:</span><span>₹{purchase.items.reduce((acc, i) => acc + (i.qty * i.p_rate), 0).toFixed(2)}</span></div>
          <div><span>Special Discount:</span><span>₹{parseFloat(purchase.special_discount || 0).toFixed(2)}</span></div>
          <div className="print-total"><span>Net Amount:</span><span>₹{purchase.net_amount?.toFixed(2) || '0.00'}</span></div>
        </div>
        <div className="print-footer"><p>Thank you for your business!</p></div>
      </div>
    </motion.div>
  );
};

export default AddPurchase;