import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Plus, Search, Users, Edit, Trash2, Phone, Mail, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from '@/components/ui/use-toast';
import { supabase } from '@/lib/customSupabaseClient';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import Pagination from '@/components/Pagination';

const Customers = () => {
  const { user: currentUser } = useAuth();
  const [customers, setCustomers] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [formLoading, setFormLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '', phone: '', email: '', date_of_birth: '', gender: '', status: 'Active', address: ''
  });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [totalCount, setTotalCount] = useState(0);

  const pharmacyId = currentUser?.profile?.pharmacy_id;

  const loadCustomers = useCallback(async () => {
    if (!pharmacyId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    let query = supabase.from('customers').select('*', { count: 'exact' }).eq('pharmacy_id', pharmacyId);

    if (searchTerm) {
      query = query.or(`name.ilike.%${searchTerm}%,phone.ilike.%${searchTerm}%,email.ilike.%${searchTerm}%`);
    }

    const { data, error, count } = await query.order('created_at', { ascending: false }).range(from, to);

    if (error) {
      toast({ title: "Error loading customers", description: error.message, variant: "destructive" });
    } else {
      setCustomers(data);
      setTotalCount(count);
    }
    setLoading(false);
  }, [pharmacyId, toast, page, pageSize, searchTerm]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.name || !formData.phone) {
      toast({ title: "Error", description: "Please fill in name and phone number.", variant: "destructive" });
      return;
    }
    setFormLoading(true);

    const customerData = { ...formData, pharmacy_id: pharmacyId };

    let response;
    if (editingCustomer) {
      response = await supabase.from('customers').update(customerData).eq('id', editingCustomer.id);
    } else {
      response = await supabase.from('customers').insert(customerData);
    }

    if (response.error) {
      toast({ title: "Error saving customer", description: response.error.message, variant: "destructive" });
    } else {
      toast({ title: "Success", description: `Customer ${editingCustomer ? 'updated' : 'added'} successfully!` });
      loadCustomers();
      resetForm();
    }
    setFormLoading(false);
  };

  const handleEdit = (customer) => {
    setEditingCustomer(customer);
    setFormData({
      name: customer.name,
      phone: customer.phone,
      email: customer.email || '',
      date_of_birth: customer.date_of_birth || '',
      gender: customer.gender || '',
      status: customer.status || 'Active',
      address: customer.address || ''
    });
    setIsDialogOpen(true);
  };

  const handleDelete = async (id) => {
    const { error } = await supabase.from('customers').delete().eq('id', id);
    if (error) {
      toast({ title: "Error deleting customer", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Success", description: "Customer deleted successfully!" });
      loadCustomers();
    }
  };

  const resetForm = () => {
    setFormData({ name: '', phone: '', email: '', date_of_birth: '', gender: '', status: 'Active', address: '' });
    setEditingCustomer(null);
    setIsDialogOpen(false);
  };

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center space-x-3">
            <Users className="w-8 h-8" />
            <span>Customer Management</span>
          </h1>
          <p className="text-gray-400 mt-1">Manage your customer database and relationships</p>
        </div>
        
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => { resetForm(); setIsDialogOpen(true); }} className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700">
              <Plus className="w-4 h-4 mr-2" /> Add Customer
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle className="text-white">{editingCustomer ? 'Edit Customer' : 'Add New Customer'}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2"><Label htmlFor="name" className="text-white">Full Name *</Label><Input id="name" value={formData.name} onChange={(e) => handleChange('name', e.target.value)} placeholder="Enter full name" className="bg-slate-700 border-slate-600 text-white" /></div>
                <div className="space-y-2"><Label htmlFor="phone" className="text-white">Phone Number *</Label><Input id="phone" value={formData.phone} onChange={(e) => handleChange('phone', e.target.value)} placeholder="Enter phone number" className="bg-slate-700 border-slate-600 text-white" /></div>
                <div className="space-y-2"><Label htmlFor="email" className="text-white">Email Address</Label><Input id="email" type="email" value={formData.email} onChange={(e) => handleChange('email', e.target.value)} placeholder="Enter email address" className="bg-slate-700 border-slate-600 text-white" /></div>
                <div className="space-y-2"><Label htmlFor="dateOfBirth" className="text-white">Date of Birth</Label><Input id="dateOfBirth" type="date" value={formData.date_of_birth} onChange={(e) => handleChange('date_of_birth', e.target.value)} className="bg-slate-700 border-slate-600 text-white" /></div>
                <div className="space-y-2"><Label htmlFor="gender" className="text-white">Gender</Label><Select value={formData.gender} onValueChange={(value) => handleChange('gender', value)}><SelectTrigger className="bg-slate-700 border-slate-600 text-white"><SelectValue placeholder="Select gender" /></SelectTrigger><SelectContent><SelectItem value="Male">Male</SelectItem><SelectItem value="Female">Female</SelectItem><SelectItem value="Other">Other</SelectItem></SelectContent></Select></div>
                <div className="space-y-2"><Label htmlFor="status" className="text-white">Status</Label><Select value={formData.status} onValueChange={(value) => handleChange('status', value)}><SelectTrigger className="bg-slate-700 border-slate-600 text-white"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Active">Active</SelectItem><SelectItem value="Inactive">Inactive</SelectItem></SelectContent></Select></div>
              </div>
              <div className="space-y-2"><Label htmlFor="address" className="text-white">Address</Label><textarea id="address" value={formData.address} onChange={(e) => handleChange('address', e.target.value)} placeholder="Enter complete address" rows={3} className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-md text-white" /></div>
              <div className="flex justify-end space-x-3">
                <Button type="button" variant="outline" onClick={resetForm}>Cancel</Button>
                <Button type="submit" className="bg-gradient-to-r from-blue-500 to-purple-600" disabled={formLoading}>{formLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : (editingCustomer ? 'Update Customer' : 'Add Customer')}</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex items-center space-x-4">
        <div className="relative flex-1 max-w-md"><Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" /><Input placeholder="Search customers..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-10 bg-white/10 border-white/20 text-white" /></div>
      </div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="bg-white/10 backdrop-blur-lg rounded-xl border border-white/20 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-white/5"><tr><th className="px-6 py-4 text-left text-white font-semibold">Customer</th><th className="px-6 py-4 text-left text-white font-semibold">Contact</th><th className="px-6 py-4 text-left text-white font-semibold">Gender</th><th className="px-6 py-4 text-left text-white font-semibold">Date of Birth</th><th className="px-6 py-4 text-left text-white font-semibold">Status</th><th className="px-6 py-4 text-left text-white font-semibold">Actions</th></tr></thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="6" className="text-center py-12"><Loader2 className="w-8 h-8 animate-spin mx-auto text-white" /></td></tr>
              ) : customers.map((customer) => (
                <tr key={customer.id} className="border-t border-white/10 hover:bg-white/5">
                  <td className="px-6 py-4"><div><p className="text-white font-medium">{customer.name}</p><p className="text-gray-400 text-sm">{customer.address}</p></div></td>
                  <td className="px-6 py-4"><div className="space-y-1"><div className="flex items-center space-x-2"><Phone className="w-4 h-4 text-gray-400" /><span className="text-white">{customer.phone}</span></div>{customer.email && (<div className="flex items-center space-x-2"><Mail className="w-4 h-4 text-gray-400" /><span className="text-gray-400 text-sm">{customer.email}</span></div>)}</div></td>
                  <td className="px-6 py-4 text-white">{customer.gender || '-'}</td>
                  <td className="px-6 py-4 text-white">{customer.date_of_birth ? new Date(customer.date_of_birth).toLocaleDateString() : '-'}</td>
                  <td className="px-6 py-4"><span className={`px-2 py-1 rounded-full text-xs ${customer.status === 'Active' ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>{customer.status}</span></td>
                  <td className="px-6 py-4"><div className="flex items-center space-x-2"><Button variant="ghost" size="icon" onClick={() => handleEdit(customer)} className="text-blue-400 hover:text-blue-300 hover:bg-blue-500/20"><Edit className="w-4 h-4" /></Button><Button variant="ghost" size="icon" onClick={() => handleDelete(customer.id)} className="text-red-400 hover:text-red-300 hover:bg-red-500/20"><Trash2 className="w-4 h-4" /></Button></div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!loading && customers.length === 0 && (<div className="text-center py-12"><Users className="w-12 h-12 text-gray-400 mx-auto mb-4" /><p className="text-gray-400">No customers found.</p></div>)}
        <Pagination currentPage={page} totalCount={totalCount} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={setPageSize} />
      </motion.div>
    </div>
  );
};

export default Customers;