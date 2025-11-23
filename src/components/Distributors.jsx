import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Plus, Search, Truck, Edit, Trash2, Phone, Mail, MapPin, Loader2, Building } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from '@/components/ui/use-toast';
import { supabase } from '@/lib/customSupabaseClient';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import Pagination from '@/components/Pagination';

const Distributors = () => {
  const { user: currentUser } = useAuth();
  const [distributors, setDistributors] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingDistributor, setEditingDistributor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [formLoading, setFormLoading] = useState(false);
  const [formData, setFormData] = useState({
    contact_person_name: '', company_name: '', phone_number: '', email_address: '', address: '',
    city: '', state: '', pincode: '', gst_number: '', license_number: '', specialization: '',
    payment_terms: '', status: 'Active', notes: ''
  });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [totalCount, setTotalCount] = useState(0);

  const pharmacyId = currentUser?.profile?.pharmacy_id;
  const isSuperAdmin = currentUser?.profile?.role === 'SuperAdmin';

  const loadDistributors = useCallback(async () => {
    setLoading(true);
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    let query = supabase.from('distributors').select('*, pharmacies(name)', { count: 'exact' });
    if (!isSuperAdmin && pharmacyId) {
      query = query.eq('pharmacy_id', pharmacyId);
    }
    if (searchTerm) {
      const searchParts = searchTerm.split(' ').filter(Boolean);
      const orConditions = searchParts.map(part => `company_name.ilike.%${part}%,contact_person_name.ilike.%${part}%,phone_number.ilike.%${part}%`).join(',');
      query = query.or(orConditions);
    }
    
    const { data, error, count } = await query.order('created_at', { ascending: false }).range(from, to);
    
    if (error) {
      toast({ title: "Error loading distributors", description: error.message, variant: "destructive" });
    } else {
      setDistributors(data);
      setTotalCount(count);
    }
    setLoading(false);
  }, [pharmacyId, isSuperAdmin, toast, page, pageSize, searchTerm]);

  useEffect(() => {
    loadDistributors();
  }, [loadDistributors]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.company_name || !formData.phone_number || !formData.contact_person_name) {
      toast({ title: "Error", description: "Please fill in Company Name, Contact Person, and Phone Number.", variant: "destructive" });
      return;
    }
    setFormLoading(true);

    const { pharmacies, ...restData } = formData;
    const distributorData = { ...restData, pharmacy_id: pharmacyId };

    let response;
    if (editingDistributor) {
      response = await supabase.from('distributors').update(distributorData).eq('id', editingDistributor.id);
    } else {
      response = await supabase.from('distributors').insert(distributorData);
    }

    if (response.error) {
      toast({ title: "Error saving distributor", description: response.error.message, variant: "destructive" });
    } else {
      toast({ title: "Success", description: `Distributor ${editingDistributor ? 'updated' : 'added'} successfully!` });
      loadDistributors();
      resetForm();
    }
    setFormLoading(false);
  };

  const handleEdit = (distributor) => {
    setEditingDistributor(distributor);
    setFormData(distributor);
    setIsDialogOpen(true);
  };

  const handleDelete = async (id) => {
    const { error } = await supabase.from('distributors').delete().eq('id', id);
    if (error) {
      toast({ title: "Error deleting distributor", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Success", description: "Distributor deleted successfully!" });
      loadDistributors();
    }
  };

  const resetForm = () => {
    setFormData({
      contact_person_name: '', company_name: '', phone_number: '', email_address: '', address: '',
      city: '', state: '', pincode: '', gst_number: '', license_number: '', specialization: '',
      payment_terms: '', status: 'Active', notes: ''
    });
    setEditingDistributor(null);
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
            <Truck className="w-8 h-8" />
            <span>Distributor Management</span>
          </h1>
          <p className="text-gray-400 mt-1">Manage your suppliers and distributors</p>
        </div>
        
        {!isSuperAdmin && (
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={() => { resetForm(); setIsDialogOpen(true); }} className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700">
                <Plus className="w-4 h-4 mr-2" /> Add Distributor
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="text-white">{editingDistributor ? 'Edit Distributor' : 'Add New Distributor'}</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2"><Label className="text-white">Company Name *</Label><Input value={formData.company_name} onChange={(e) => handleChange('company_name', e.target.value)} className="bg-slate-700 border-slate-600 text-white" /></div>
                  <div className="space-y-2"><Label className="text-white">Contact Person *</Label><Input value={formData.contact_person_name} onChange={(e) => handleChange('contact_person_name', e.target.value)} className="bg-slate-700 border-slate-600 text-white" /></div>
                  <div className="space-y-2"><Label className="text-white">Phone Number *</Label><Input value={formData.phone_number} onChange={(e) => handleChange('phone_number', e.target.value)} className="bg-slate-700 border-slate-600 text-white" /></div>
                  <div className="space-y-2"><Label className="text-white">Email Address</Label><Input type="email" value={formData.email_address} onChange={(e) => handleChange('email_address', e.target.value)} className="bg-slate-700 border-slate-600 text-white" /></div>
                  <div className="space-y-2 col-span-2"><Label className="text-white">Address</Label><Input value={formData.address} onChange={(e) => handleChange('address', e.target.value)} className="bg-slate-700 border-slate-600 text-white" /></div>
                  <div className="space-y-2"><Label className="text-white">City</Label><Input value={formData.city} onChange={(e) => handleChange('city', e.target.value)} className="bg-slate-700 border-slate-600 text-white" /></div>
                  <div className="space-y-2"><Label className="text-white">State</Label><Input value={formData.state} onChange={(e) => handleChange('state', e.target.value)} className="bg-slate-700 border-slate-600 text-white" /></div>
                  <div className="space-y-2"><Label className="text-white">Pincode</Label><Input value={formData.pincode} onChange={(e) => handleChange('pincode', e.target.value)} className="bg-slate-700 border-slate-600 text-white" /></div>
                  <div className="space-y-2"><Label className="text-white">GST Number</Label><Input value={formData.gst_number} onChange={(e) => handleChange('gst_number', e.target.value)} className="bg-slate-700 border-slate-600 text-white" /></div>
                  <div className="space-y-2"><Label className="text-white">License Number</Label><Input value={formData.license_number} onChange={(e) => handleChange('license_number', e.target.value)} className="bg-slate-700 border-slate-600 text-white" /></div>
                  <div className="space-y-2"><Label className="text-white">Specialization</Label><Input value={formData.specialization} onChange={(e) => handleChange('specialization', e.target.value)} className="bg-slate-700 border-slate-600 text-white" /></div>
                  <div className="space-y-2"><Label className="text-white">Payment Terms</Label><Input value={formData.payment_terms} onChange={(e) => handleChange('payment_terms', e.target.value)} className="bg-slate-700 border-slate-600 text-white" /></div>
                  <div className="space-y-2">
                    <Label className="text-white">Status</Label>
                    <Select value={formData.status} onValueChange={(value) => handleChange('status', value)}>
                      <SelectTrigger className="bg-slate-700 border-slate-600 text-white"><SelectValue /></SelectTrigger>
                      <SelectContent><SelectItem value="Active">Active</SelectItem><SelectItem value="Inactive">Inactive</SelectItem></SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2 col-span-2"><Label className="text-white">Notes</Label><textarea value={formData.notes} onChange={(e) => handleChange('notes', e.target.value)} rows={3} className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-md text-white" /></div>
                </div>
                <div className="flex justify-end space-x-3">
                  <Button type="button" variant="outline" onClick={resetForm}>Cancel</Button>
                  <Button type="submit" className="bg-gradient-to-r from-blue-500 to-purple-600" disabled={formLoading}>{formLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : (editingDistributor ? 'Update' : 'Add')}</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <div className="flex items-center space-x-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <Input placeholder="Search distributors..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-10 bg-white/10 border-white/20 text-white" />
        </div>
      </div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="bg-white/10 backdrop-blur-lg rounded-xl border border-white/20 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-white/5">
              <tr>
                {isSuperAdmin && <th className="px-6 py-4 text-left text-white font-semibold">Pharmacy</th>}
                <th className="px-6 py-4 text-left text-white font-semibold">Company</th>
                <th className="px-6 py-4 text-left text-white font-semibold">Contact Person</th>
                <th className="px-6 py-4 text-left text-white font-semibold">Contact Info</th>
                <th className="px-6 py-4 text-left text-white font-semibold">Location</th>
                <th className="px-6 py-4 text-left text-white font-semibold">Status</th>
                {!isSuperAdmin && <th className="px-6 py-4 text-left text-white font-semibold">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={isSuperAdmin ? 6 : 7} className="text-center py-12"><Loader2 className="w-8 h-8 animate-spin mx-auto text-white" /></td></tr>
              ) : distributors.map((distributor) => (
                <tr key={distributor.id} className="border-t border-white/10 hover:bg-white/5">
                  {isSuperAdmin && <td className="px-6 py-4 text-white"><div className="flex items-center space-x-2"><Building className="w-4 h-4 text-gray-400" /><span>{distributor.pharmacies?.name || 'N/A'}</span></div></td>}
                  <td className="px-6 py-4"><p className="text-white font-medium">{distributor.company_name}</p></td>
                  <td className="px-6 py-4 text-white">{distributor.contact_person_name}</td>
                  <td className="px-6 py-4">
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2"><Phone className="w-4 h-4 text-gray-400" /><span className="text-white">{distributor.phone_number}</span></div>
                      {distributor.email_address && (<div className="flex items-center space-x-2"><Mail className="w-4 h-4 text-gray-400" /><span className="text-gray-400 text-sm">{distributor.email_address}</span></div>)}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-2"><MapPin className="w-4 h-4 text-gray-400" /><span className="text-white">{distributor.city}, {distributor.state}</span></div>
                  </td>
                  <td className="px-6 py-4"><span className={`px-2 py-1 rounded-full text-xs ${distributor.status === 'Active' ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>{distributor.status}</span></td>
                  {!isSuperAdmin && (
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-2">
                        <Button variant="ghost" size="icon" onClick={() => handleEdit(distributor)} className="text-blue-400 hover:text-blue-300 hover:bg-blue-500/20"><Edit className="w-4 h-4" /></Button>
                        <Button variant="ghost" size="icon" onClick={() => handleDelete(distributor.id)} className="text-red-400 hover:text-red-300 hover:bg-red-500/20"><Trash2 className="w-4 h-4" /></Button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!loading && distributors.length === 0 && (
          <div className="text-center py-12">
            <Truck className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-400">No distributors found.</p>
          </div>
        )}
        <Pagination currentPage={page} totalCount={totalCount} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={setPageSize} />
      </motion.div>
    </div>
  );
};

export default Distributors;