import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ShoppingCart, Save, RefreshCw, XCircle, Trash2, Plus, Printer, Pause, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from '@/components/ui/use-toast';
import { supabase } from '@/lib/customSupabaseClient';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import { Loader2 } from 'lucide-react';

const AddSale = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditing = !!id;
  const { user: currentUser } = useAuth();

  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [batches, setBatches] = useState({});
  const [loading, setLoading] = useState(true);
  const [heldSales, setHeldSales] = useState([]);
  
  const initialSaleState = {
    date: new Date().toISOString().split('T')[0], bill_no: '', customer_id: null, customer_name: '', doctor_name: '',
    items: [], total_amount: 0, special_discount: 0, payment_mode: 'Cash',
  };
  const [sale, setSale] = useState(initialSaleState);
  
  const [productSearch, setProductSearch] = useState('');
  const [customerSearch, setCustomerSearch] = useState('');
  const [showProductSuggestions, setShowProductSuggestions] = useState(false);
  const [showCustomerSuggestions, setShowCustomerSuggestions] = useState(false);
  const [activeItemIndex, setActiveItemIndex] = useState(null);

  const pharmacyId = currentUser?.profile?.pharmacy_id;
  const pharmacyName = currentUser?.profile?.pharmacyName;

  const loadHeldSales = useCallback(() => {
    const storedSales = JSON.parse(localStorage.getItem(`held_sales_${pharmacyId}`) || '[]');
    setHeldSales(storedSales);
  }, [pharmacyId]);

  const fetchData = useCallback(async () => {
    if (!pharmacyId) return;
    setLoading(true);
    
    const [customersRes, productsRes, saleRes] = await Promise.all([
      supabase.from('customers').select('*').eq('pharmacy_id', pharmacyId),
      supabase.from('products').select('*').eq('pharmacy_id', pharmacyId),
      isEditing ? supabase.from('sales').select('*, sale_items(*)').eq('id', id).single() : Promise.resolve({ data: null })
    ]);

    if (customersRes.error) toast({ title: "Error fetching customers", description: customersRes.error.message, variant: "destructive" });
    else setCustomers(customersRes.data);

    if (productsRes.error) toast({ title: "Error fetching products", description: productsRes.error.message, variant: "destructive" });
    else setProducts(productsRes.data);

    if (isEditing && saleRes.data) {
      const { sale_items, ...saleData } = saleRes.data;
      setSale({ ...initialSaleState, ...saleData, items: sale_items || [] });
      const cust = saleData.customer_id ? customersRes.data.find(c => c.id === saleData.customer_id) : null;
      setCustomerSearch(cust ? cust.name : saleData.customer_name);
    }
    loadHeldSales();
    setLoading(false);
  }, [pharmacyId, isEditing, id, loadHeldSales, toast]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const fetchBatchesForProduct = async (productId) => {
    const { data, error } = await supabase.from('product_batches').select('*').eq('product_id', productId).gt('stock_count', 0);
    if (error) {
      toast({ title: "Error fetching batches", description: error.message, variant: "destructive" });
      return [];
    }
    setBatches(prev => ({ ...prev, [productId]: data }));
    return data;
  };

  const calculateItemTotal = useCallback((item) => {
    const qty = parseFloat(item.qty) || 0;
    const mrp = parseFloat(item.mrp) || 0;
    const discount = parseFloat(item.discount_percentage) || 0;
    const tax = parseFloat(item.tax_percentage) || 0;
    const grossValue = qty * mrp;
    const discountAmount = grossValue * (discount / 100);
    const taxableValue = grossValue - discountAmount;
    const taxAmount = taxableValue * (tax / 100);
    const netValue = taxableValue + taxAmount;
    return { ...item, total: netValue };
  }, []);

  const calculateTotals = useCallback((items, splDiscount) => {
    const total = items.reduce((acc, item) => acc + (item.total || 0), 0);
    const netAmount = total - (parseFloat(splDiscount) || 0);
    setSale(prev => ({ ...prev, total_amount: total, net_amount: netAmount }));
  }, []);

  useEffect(() => {
    const newItems = sale.items.map(calculateItemTotal);
    if (JSON.stringify(newItems) !== JSON.stringify(sale.items)) {
      setSale(prev => ({ ...prev, items: newItems }));
    }
    calculateTotals(newItems, sale.special_discount);
  }, [sale.items, sale.special_discount, calculateItemTotal, calculateTotals]);

  const handleHeaderChange = (field, value) => setSale(prev => ({ ...prev, [field]: value }));

  const handleCustomerSelect = (customer) => {
    setSale(prev => ({ ...prev, customer_id: customer.id, customer_name: customer.name }));
    setCustomerSearch(customer.name);
    setShowCustomerSuggestions(false);
  };

  const handleItemChange = (index, field, value) => {
    const newItems = [...sale.items];
    newItems[index][field] = value;
    if (field === 'batch_no') {
      const selectedBatch = batches[newItems[index].product_id]?.find(b => b.batch_no === value);
      if (selectedBatch) {
        newItems[index].expiry_date = selectedBatch.expiry_date;
      }
    }
    const updatedItem = calculateItemTotal(newItems[index]);
    newItems[index] = updatedItem;
    setSale(prev => ({ ...prev, items: newItems }));
  };

  const addNewItem = () => {
    const newItem = { product_id: null, product_name: '', batch_no: '', qty: 1, free_qty: 0, expiry_date: '', mrp: 0, discount_percentage: 0, tax_percentage: 0, total: 0 };
    setSale(prev => ({ ...prev, items: [...prev.items, newItem] }));
  };

  const removeItem = (index) => setSale(prev => ({ ...prev, items: prev.items.filter((_, i) => i !== index) }));

  const handleProductSelect = async (index, product) => {
    if (product.current_stock <= 0) {
      toast({ title: "Out of Stock", description: `${product.product_name} is currently out of stock.`, variant: "destructive" }); return;
    }
    const productBatches = await fetchBatchesForProduct(product.id);
    const newItems = [...sale.items];
    const updatedItem = {
      ...newItems[index],
      product_id: product.id, product_name: product.product_name,
      mrp: product.mrp, s_rate: product.sale_price, tax_percentage: product.tax_rate || 0,
      batch_no: productBatches.length > 0 ? productBatches[0].batch_no : '',
      expiry_date: productBatches.length > 0 ? productBatches[0].expiry_date : '',
    };
    newItems[index] = calculateItemTotal(updatedItem);
    setSale(prev => ({ ...prev, items: newItems }));
    setProductSearch(''); setShowProductSuggestions(false); setActiveItemIndex(null);
  };

  const filteredProducts = productSearch ? products.filter(p => p.product_name.toLowerCase().includes(productSearch.toLowerCase())) : [];
  const filteredCustomers = customerSearch ? customers.filter(c => c.name.toLowerCase().includes(customerSearch.toLowerCase()) || c.phone.includes(customerSearch)) : [];

  const validateSale = () => {
    if (!sale.bill_no) {
      toast({ title: "Validation Error", description: "Bill number is mandatory.", variant: "destructive" }); return false;
    }
    if (sale.items.length === 0) {
      toast({ title: "Validation Error", description: "Please add at least one item to the sale.", variant: "destructive" }); return false;
    }
    for (const item of sale.items) {
      if (!item.product_id || !item.qty || !item.mrp || !item.batch_no) {
        toast({ title: "Validation Error", description: "Please ensure all items have a product, quantity, MRP, and batch number.", variant: "destructive" }); return false;
      }
      if (isNaN(parseFloat(item.qty)) || parseFloat(item.qty) <= 0) {
        toast({ title: "Validation Error", description: `Invalid quantity for ${item.product_name}.`, variant: "destructive" }); return false;
      }
    }
    return true;
  };

  const handleSave = async () => {
    if (!validateSale()) return;
    setLoading(true);

    const { items, net_amount, ...saleData } = sale;
    const saleToUpsert = {
      ...(isEditing && { id: sale.id }),
      pharmacy_id: pharmacyId, status: 'Completed',
      bill_no: sale.bill_no,
      customer_name: sale.customer_id ? customers.find(c => c.id === sale.customer_id)?.name : sale.customer_name || 'Walk-in Customer',
      total_amount: net_amount,
      ...saleData
    };

    const { data: savedSale, error: saleError } = await supabase.from('sales').upsert(saleToUpsert).select().single();
    if (saleError) { toast({ title: "Error saving sale", description: saleError.message, variant: "destructive" }); setLoading(false); return; }

    if (isEditing) await supabase.from('sale_items').delete().eq('sale_id', savedSale.id);

    const itemsToInsert = items.map(item => ({ ...item, sale_id: savedSale.id, s_rate: item.mrp }));
    const { error: itemsError } = await supabase.from('sale_items').insert(itemsToInsert);
    if (itemsError) { toast({ title: "Error saving sale items", description: itemsError.message, variant: "destructive" }); setLoading(false); return; }

    for (const item of items) {
      const quantityChange = -(parseInt(item.qty) + (parseInt(item.free_qty) || 0));
      await supabase.rpc('update_stock', { p_id: item.product_id, p_batch_no: item.batch_no, quantity_change: quantityChange });
    }

    toast({ title: "Success", description: `Sale ${isEditing ? 'updated' : 'saved'} successfully!` });
    navigate('/sales');
    setLoading(false);
  };

  const handleHold = () => {
    if (sale.items.length === 0) { toast({ title: "Cannot Hold", description: "Add at least one item to hold the sale.", variant: "destructive" }); return; }
    const newHeldSale = { ...sale, heldAt: new Date().toISOString() };
    const updatedHeldSales = [...heldSales, newHeldSale];
    localStorage.setItem(`held_sales_${pharmacyId}`, JSON.stringify(updatedHeldSales));
    setHeldSales(updatedHeldSales); setSale(initialSaleState); setCustomerSearch('');
    toast({ title: "Sale Held", description: "The current sale has been put on hold." });
  };

  const handleRecall = (heldSale, index) => {
    setSale(heldSale); setCustomerSearch(heldSale.customer_name || '');
    const updatedHeldSales = heldSales.filter((_, i) => i !== index);
    localStorage.setItem(`held_sales_${pharmacyId}`, JSON.stringify(updatedHeldSales));
    setHeldSales(updatedHeldSales);
    toast({ title: "Sale Recalled", description: "The held sale has been loaded." });
  };

  const handlePrint = () => window.print();

  if (loading && !isEditing) return <div className="flex h-screen w-full items-center justify-center"><Loader2 className="h-8 w-8 animate-spin" /></div>;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5 }} className="p-6 text-white">
      <div className="print:hidden">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-bold flex items-center space-x-3"><ShoppingCart className="w-8 h-8" /><span>{isEditing ? 'Edit Sale' : 'New Sale'}</span></h1>
          <div className="flex space-x-2">
            <Button onClick={handleSave} className="bg-green-600 hover:bg-green-700" disabled={loading}><Save className="w-4 h-4 mr-2" />{loading ? 'Saving...' : 'Save'}</Button>
            {!isEditing && <Button onClick={handleHold} variant="outline" className="bg-yellow-500 hover:bg-yellow-600"><Pause className="w-4 h-4 mr-2" />Hold</Button>}
            <Button onClick={handlePrint} variant="outline"><Printer className="w-4 h-4 mr-2" />Print</Button>
            <Button onClick={() => { setSale(initialSaleState); setCustomerSearch(''); }} variant="outline"><RefreshCw className="w-4 h-4 mr-2" />Refresh</Button>
            <Button onClick={() => navigate('/sales')} variant="destructive"><XCircle className="w-4 h-4 mr-2" />Cancel</Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <div className="lg:col-span-3">
            <div className="bg-slate-800 p-6 rounded-lg shadow-lg space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1"><Label>Bill No *</Label><Input value={sale.bill_no} onChange={(e) => handleHeaderChange('bill_no', e.target.value)} placeholder="Enter Bill No" /></div>
                <div className="space-y-1"><Label>Date *</Label><Input type="date" value={sale.date} onChange={(e) => handleHeaderChange('date', e.target.value)} /></div>
                <div className="space-y-1 relative"><Label>Customer Name</Label><Input value={customerSearch} onChange={(e) => { setCustomerSearch(e.target.value); setShowCustomerSuggestions(true); handleHeaderChange('customer_name', e.target.value); }} placeholder="Type to search or enter walk-in" />
                  {showCustomerSuggestions && filteredCustomers.length > 0 && (<div className="absolute z-20 top-full left-0 w-full bg-slate-600 border border-slate-500 rounded-md max-h-40 overflow-y-auto">{filteredCustomers.map(c => <div key={c.id} onClick={() => handleCustomerSelect(c)} className="p-2 hover:bg-blue-600 cursor-pointer">{c.name} - {c.phone}</div>)}</div>)}
                </div>
                <div className="space-y-1 col-span-3"><Label>Doctor Name</Label><Input value={sale.doctor_name || ''} onChange={(e) => handleHeaderChange('doctor_name', e.target.value)} /></div>
              </div>

              <div className="overflow-x-auto mt-6">
                <table className="w-full text-sm">
                  <thead className="bg-slate-700"><tr>{['Product*', 'Batch*', 'Qty*', 'Free', 'Expiry', 'MRP*', 'Disc %', 'Tax %', 'Net Value', 'Action'].map(h => <th key={h} className="p-2 text-left font-semibold whitespace-nowrap">{h}</th>)}</tr></thead>
                  <tbody>
                    {sale.items.map((item, index) => (
                      <tr key={index} className="border-b border-slate-700">
                        <td className="p-1 relative min-w-[200px]">
                          <Input value={item.product_name} onFocus={() => { setActiveItemIndex(index); setShowProductSuggestions(true); }} onChange={(e) => { handleItemChange(index, 'product_name', e.target.value); setProductSearch(e.target.value); }} placeholder="Type to search..." />
                          {showProductSuggestions && activeItemIndex === index && (<div className="absolute z-10 top-full left-0 w-full bg-slate-600 border border-slate-500 rounded-md max-h-40 overflow-y-auto">{filteredProducts.map(p => <div key={p.id} onClick={() => handleProductSelect(index, p)} className={`p-2 hover:bg-blue-600 cursor-pointer ${p.current_stock <= 0 ? 'text-red-400' : ''}`}>{p.product_name} (Stock: {p.current_stock})</div>)}</div>)}
                        </td>
                        <td className="p-1 min-w-[120px]"><Select value={item.batch_no} onValueChange={(v) => handleItemChange(index, 'batch_no', v)} disabled={!item.product_id}><SelectTrigger><SelectValue placeholder="Select Batch" /></SelectTrigger><SelectContent>{(batches[item.product_id] || []).map(b => <SelectItem key={b.id} value={b.batch_no}>{b.batch_no} (Qty: {b.stock_count})</SelectItem>)}</SelectContent></Select></td>
                        <td className="p-1 min-w-[70px]"><Input type="number" value={item.qty || ''} onChange={(e) => handleItemChange(index, 'qty', e.target.value)} /></td>
                        <td className="p-1 min-w-[70px]"><Input type="number" value={item.free_qty || ''} onChange={(e) => handleItemChange(index, 'free_qty', e.target.value)} /></td>
                        <td className="p-1 min-w-[120px]"><Input type="date" value={item.expiry_date || ''} readOnly /></td>
                        <td className="p-1 min-w-[90px]"><Input type="number" value={item.mrp || ''} onChange={(e) => handleItemChange(index, 'mrp', e.target.value)} /></td>
                        <td className="p-1 min-w-[70px]"><Input type="number" value={item.discount_percentage || ''} onChange={(e) => handleItemChange(index, 'discount_percentage', e.target.value)} /></td>
                        <td className="p-1 min-w-[70px]"><Input type="number" value={item.tax_percentage || ''} onChange={(e) => handleItemChange(index, 'tax_percentage', e.target.value)} /></td>
                        <td className="p-1 min-w-[100px]"><Input type="number" value={item.total?.toFixed(2) || '0.00'} readOnly /></td>
                        <td className="p-1"><Button variant="destructive" size="icon" onClick={() => removeItem(index)}><Trash2 className="w-4 h-4" /></Button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Button onClick={addNewItem} variant="outline" className="mt-2"><Plus className="w-4 h-4 mr-2" />Add Item</Button>

              <div className="flex justify-between items-start mt-6">
                <div className="w-full max-w-xs space-y-2"><Label>Payment Mode</Label><Select value={sale.payment_mode} onValueChange={(v) => handleHeaderChange('payment_mode', v)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Cash">Cash</SelectItem><SelectItem value="Card">Card</SelectItem><SelectItem value="Online">Online</SelectItem></SelectContent></Select></div>
                <div className="bg-slate-700 p-4 rounded-lg space-y-2 w-full max-w-sm">
                  <div className="flex justify-between"><p>Sub Total</p><p>₹{sale.items.reduce((acc, i) => acc + (i.qty * i.mrp), 0).toFixed(2)}</p></div>
                  <div className="flex justify-between items-center"><Label>Special Discount</Label><Input type="number" value={sale.special_discount} onChange={(e) => handleHeaderChange('special_discount', e.target.value)} className="w-24" /></div>
                  <div className="flex justify-between font-bold text-lg"><p>Net Amount</p><p>₹{sale.net_amount?.toFixed(2) || '0.00'}</p></div>
                </div>
              </div>
            </div>
          </div>
          {!isEditing && (<div className="lg:col-span-1 bg-slate-800 p-4 rounded-lg shadow-lg"><h3 className="text-lg font-bold mb-4 text-white">Held Sales</h3><div className="space-y-2 max-h-96 overflow-y-auto">{heldSales.length > 0 ? heldSales.map((held, index) => (<div key={index} className="bg-slate-700 p-3 rounded-md flex justify-between items-center"><div><p className="font-semibold text-white">{held.customer_name || 'Walk-in'}</p><p className="text-sm text-gray-400">Items: {held.items.length} | ₹{held.total_amount.toFixed(2)}</p></div><Button size="sm" onClick={() => handleRecall(held, index)}><Play className="w-4 h-4 mr-2" />Recall</Button></div>)) : <p className="text-gray-400 text-center">No sales on hold.</p>}</div></div>)}
        </div>
      </div>
      
      {/* Printable Bill */}
      <div className="hidden print:block print-container">
        <div className="print-header"><h1>Tax Invoice</h1><p>{pharmacyName}</p></div>
        <div className="print-details">
          <div><span>Bill No:</span><span>{sale.bill_no}</span></div>
          <div><span>Date:</span><span>{new Date(sale.date).toLocaleDateString()}</span></div>
          <div><span>Customer:</span><span>{sale.customer_name || 'Walk-in Customer'}</span></div>
          <div><span>Doctor:</span><span>{sale.doctor_name || 'N/A'}</span></div>
        </div>
        <table className="print-table">
          <thead><tr><th>#</th><th>Product</th><th>Batch</th><th>Qty</th><th>MRP</th><th>Disc%</th><th>Tax%</th><th>Total</th></tr></thead>
          <tbody>
            {sale.items.map((item, index) => (
              <tr key={index}>
                <td>{index + 1}</td><td>{item.product_name}</td><td>{item.batch_no}</td><td>{item.qty}</td>
                <td>{item.mrp?.toFixed(2)}</td><td>{item.discount_percentage?.toFixed(2)}</td><td>{item.tax_percentage?.toFixed(2)}</td><td>{item.total?.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="print-summary">
          <div><span>Sub Total:</span><span>₹{sale.items.reduce((acc, i) => acc + (i.qty * i.mrp), 0).toFixed(2)}</span></div>
          <div><span>Special Discount:</span><span>₹{parseFloat(sale.special_discount || 0).toFixed(2)}</span></div>
          <div className="print-total"><span>Net Amount:</span><span>₹{sale.net_amount?.toFixed(2) || '0.00'}</span></div>
        </div>
        <div className="print-footer"><p>Thank you! Get well soon!</p></div>
      </div>
    </motion.div>
  );
};

export default AddSale;