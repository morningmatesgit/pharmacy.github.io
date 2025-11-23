import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Plus, Search, Building, Edit, Trash2, Loader2, ToggleLeft, ToggleRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from '@/components/ui/use-toast';
import { supabase } from '@/lib/customSupabaseClient';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import Pagination from '@/components/Pagination';

const Pharmacies = () => {
  const { user: currentUser } = useAuth();
  const [pharmacies, setPharmacies] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingPharmacy, setEditingPharmacy] = useState(null);
  const [loading, setLoading] = useState(true);
  const [formLoading, setFormLoading] = useState(false);
  const [formData, setFormData] = useState({ name: '', status: 'Active' });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [totalCount, setTotalCount] = useState(0);

  const isSuperAdmin = currentUser?.profile?.role === 'SuperAdmin';

  const loadPharmacies = useCallback(async () => {
    if (!isSuperAdmin) return;
    setLoading(true);
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    let query = supabase.from('pharmacies').select('*', { count: 'exact' });
    if (searchTerm) {
      query = query.ilike('name', `%${searchTerm}%`);
    }
    
    const { data, error, count } = await query.order('created_at', { ascending: false }).range(from, to);
    
    if (error) {
      toast({ title: "Error loading pharmacies", description: error.message, variant: "destructive" });
    } else {
      setPharmacies(data);
      setTotalCount(count);
    }
    setLoading(false);
  }, [isSuperAdmin, page, pageSize, searchTerm]);

  useEffect(() => {
    loadPharmacies();
  }, [loadPharmacies]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name) {
      toast({ title: "Error", description: "Pharmacy name is required.", variant: "destructive" });
      return;
    }
    setFormLoading(true);

    let response;
    if (editingPharmacy) {
      response = await supabase.from('pharmacies').update({ name: formData.name, status: formData.status }).eq('id', editingPharmacy.id);
    } else {
      response = await supabase.from('pharmacies').insert({ name: formData.name, status: formData.status });
    }

    if (response.error) {
      toast({ title: "Error saving pharmacy", description: response.error.message, variant: "destructive" });
    } else {
      toast({ title: "Success", description: `Pharmacy ${editingPharmacy ? 'updated' : 'created'} successfully!` });
      loadPharmacies();
      resetForm();
    }
    setFormLoading(false);
  };

  const handleEdit = (pharmacy) => {
    setEditingPharmacy(pharmacy);
    setFormData({ name: pharmacy.name, status: pharmacy.status || 'Active' });
    setIsDialogOpen(true);
  };

  const handleDelete = async (id) => {
    const { error } = await supabase.from('pharmacies').delete().eq('id', id);
    if (error) {
      toast({ title: "Error deleting pharmacy", description: "Could not delete pharmacy. It might be associated with users or other data.", variant: "destructive" });
    } else {
      toast({ title: "Success", description: "Pharmacy deleted successfully!" });
      loadPharmacies();
    }
  };

  const toggleStatus = async (pharmacy) => {
    const newStatus = pharmacy.status === 'Active' ? 'Blocked' : 'Active';
    const { error } = await supabase.from('pharmacies').update({ status: newStatus }).eq('id', pharmacy.id);
    if (error) {
      toast({ title: "Error updating status", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Success", description: `Pharmacy status changed to ${newStatus}` });
      loadPharmacies();
    }
  };

  const resetForm = () => {
    setFormData({ name: '', status: 'Active' });
    setEditingPharmacy(null);
    setIsDialogOpen(false);
  };

  if (!isSuperAdmin) {
    return <div className="p-6 text-center text-red-500">Access Denied.</div>;
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center space-x-3"><Building className="w-8 h-8" /><span>Pharmacy Management</span></h1>
          <p className="text-gray-400 mt-1">Create, view, and manage all pharmacies</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => { resetForm(); setIsDialogOpen(true); }} className="bg-gradient-to-r from-blue-500 to-purple-600">
              <Plus className="w-4 h-4 mr-2" /> Create Pharmacy
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle className="text-white">{editingPharmacy ? 'Edit Pharmacy' : 'Create New Pharmacy'}</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div><Label className="text-white">Pharmacy Name *</Label><Input value={formData.name} onChange={(e) => setFormData(p => ({...p, name: e.target.value}))} className="bg-slate-700 border-slate-600 text-white" /></div>
              <div><Label className="text-white">Status</Label><Select value={formData.status} onValueChange={(v) => setFormData(p => ({...p, status: v}))}><SelectTrigger className="bg-slate-700 border-slate-600 text-white"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Active">Active</SelectItem><SelectItem value="Blocked">Blocked</SelectItem></SelectContent></Select></div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={resetForm}>Cancel</Button>
                <Button type="submit" className="bg-gradient-to-r from-blue-500 to-purple-600" disabled={formLoading}>
                  {formLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : (editingPharmacy ? 'Update' : 'Create')}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>
      <div className="bg-white/10 backdrop-blur-lg rounded-xl p-6 border border-white/20">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold text-white">All Pharmacies</h2>
          <div className="relative w-64">
            <Input type="text" placeholder="Search pharmacies..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="bg-slate-700 border-slate-600 text-white pl-10" />
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-slate-700">
                <th className="p-4">Name</th>
                <th className="p-4">Status</th>
                <th className="p-4">Created At</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="4" className="text-center p-8"><Loader2 className="w-8 h-8 animate-spin mx-auto" /></td></tr>
              ) : pharmacies.length > 0 ? (
                pharmacies.map((pharmacy) => (
                  <motion.tr key={pharmacy.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="border-b border-slate-800 hover:bg-slate-800/50">
                    <td className="p-4">{pharmacy.name}</td>
                    <td className="p-4">
                      <span className={`px-2 py-1 rounded-full text-xs font-semibold ${pharmacy.status === 'Active' ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                        {pharmacy.status}
                      </span>
                    </td>
                    <td className="p-4">{new Date(pharmacy.created_at).toLocaleDateString()}</td>
                    <td className="p-4 flex justify-end items-center space-x-2">
                      <Button variant="ghost" size="icon" onClick={() => toggleStatus(pharmacy)} title={pharmacy.status === 'Active' ? 'Block' : 'Activate'}>
                        {pharmacy.status === 'Active' ? <ToggleLeft className="w-5 h-5 text-gray-400" /> : <ToggleRight className="w-5 h-5 text-green-400" />}
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleEdit(pharmacy)}><Edit className="w-5 h-5 text-blue-400" /></Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(pharmacy.id)}><Trash2 className="w-5 h-5 text-red-400" /></Button>
                    </td>
                  </motion.tr>
                ))
              ) : (
                <tr><td colSpan="4" className="text-center p-8 text-gray-400">No pharmacies found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <Pagination currentPage={page} totalCount={totalCount} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={setPageSize} />
      </div>
    </div>
  );
};

export default Pharmacies;