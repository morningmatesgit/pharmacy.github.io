import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Plus, Search, MessageSquare, Edit, Loader2, Building, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from '@/components/ui/use-toast';
import { supabase } from '@/lib/customSupabaseClient';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import Pagination from '@/components/Pagination';

const Enquiries = () => {
  const { user: currentUser } = useAuth();
  const [enquiries, setEnquiries] = useState([]);
  const [pharmacies, setPharmacies] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [pharmacyFilter, setPharmacyFilter] = useState('all');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingEnquiry, setEditingEnquiry] = useState(null);
  const [loading, setLoading] = useState(true);
  const [formLoading, setFormLoading] = useState(false);
  const [formData, setFormData] = useState({
    customer_name: '', contact_info: '', subject: '', message: '', status: 'Open', pharmacy_id: ''
  });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [totalCount, setTotalCount] = useState(0);

  const pharmacyId = currentUser?.profile?.pharmacy_id;
  const isSuperAdmin = currentUser?.profile?.role === 'SuperAdmin';

  const loadData = useCallback(async () => {
    setLoading(true);
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    let enquiryQuery = supabase.from('enquiries').select('*, pharmacies(name)', { count: 'exact' });
    if (!isSuperAdmin && pharmacyId) {
      enquiryQuery = enquiryQuery.eq('pharmacy_id', pharmacyId);
    }
    if (isSuperAdmin && pharmacyFilter !== 'all') {
      enquiryQuery = enquiryQuery.eq('pharmacy_id', pharmacyFilter);
    }
    if (searchTerm) {
      enquiryQuery = enquiryQuery.or(`customer_name.ilike.%${searchTerm}%,subject.ilike.%${searchTerm}%`);
    }
    
    const { data, error, count } = await enquiryQuery.order('created_at', { ascending: false }).range(from, to);
    
    if (error) {
      toast({ title: "Error loading enquiries", description: error.message, variant: "destructive" });
    } else {
      setEnquiries(data);
      setTotalCount(count);
    }

    if (isSuperAdmin) {
      const { data: pharmaciesData, error: pharmaciesError } = await supabase.from('pharmacies').select('id, name');
      if (pharmaciesError) toast({ title: "Error loading pharmacies", description: pharmaciesError.message, variant: "destructive" });
      else setPharmacies(pharmaciesData);
    }

    setLoading(false);
  }, [pharmacyId, isSuperAdmin, toast, pharmacyFilter, page, pageSize, searchTerm]);

  useEffect(() => { loadData(); }, [loadData]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.customer_name || !formData.subject || !formData.message || (isSuperAdmin && !formData.pharmacy_id)) {
      toast({ title: "Error", description: "Please fill all required fields.", variant: "destructive" }); return;
    }
    setFormLoading(true);

    const { pharmacies, ...restData } = formData;
    let enquiryData = {
      ...restData,
      pharmacy_id: isSuperAdmin ? formData.pharmacy_id : pharmacyId,
      user_name: currentUser.profile.name,
    };

    if (formData.status === 'Resolved' && !editingEnquiry?.resolved_at) {
      enquiryData.resolved_at = new Date().toISOString();
    }
    
    const { error } = await supabase.from('enquiries').upsert(editingEnquiry ? { id: editingEnquiry.id, ...enquiryData } : enquiryData);

    if (error) {
      toast({ title: "Error saving enquiry", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Success", description: `Enquiry ${editingEnquiry ? 'updated' : 'added'} successfully!` });
      loadData();
      resetForm();
    }
    setFormLoading(false);
  };

  const handleEdit = (enquiry) => {
    setEditingEnquiry(enquiry);
    setFormData(enquiry);
    setIsDialogOpen(true);
  };

  const handleDelete = async (id) => {
    const { error } = await supabase.from('enquiries').delete().eq('id', id);
    if (error) toast({ title: "Error deleting enquiry", description: error.message, variant: "destructive" });
    else { toast({ title: "Success", description: "Enquiry deleted." }); loadData(); }
  };

  const resetForm = () => {
    setFormData({ customer_name: '', contact_info: '', subject: '', message: '', status: 'Open', pharmacy_id: '' });
    setEditingEnquiry(null);
    setIsDialogOpen(false);
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center space-x-3"><MessageSquare className="w-8 h-8" /><span>Enquiry Management</span></h1>
          <p className="text-gray-400 mt-1">Track customer queries and feedback</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild><Button onClick={() => { resetForm(); setIsDialogOpen(true); }} className="bg-gradient-to-r from-blue-500 to-purple-600"><Plus className="w-4 h-4 mr-2" /> New Enquiry</Button></DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader><DialogTitle className="text-white">{editingEnquiry ? 'Edit Enquiry' : 'Add New Enquiry'}</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-6">
              {isSuperAdmin && (
                <div className="space-y-2"><Label className="text-white">Pharmacy *</Label><Select value={formData.pharmacy_id} onValueChange={(v) => setFormData(p => ({...p, pharmacy_id: v}))}><SelectTrigger className="bg-slate-700 border-slate-600 text-white"><SelectValue placeholder="Select Pharmacy" /></SelectTrigger><SelectContent>{pharmacies.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent></Select></div>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2"><Label className="text-white">Customer Name *</Label><Input value={formData.customer_name} onChange={(e) => setFormData(p => ({...p, customer_name: e.target.value}))} className="bg-slate-700 border-slate-600 text-white" /></div>
                <div className="space-y-2"><Label className="text-white">Contact Info</Label><Input value={formData.contact_info} onChange={(e) => setFormData(p => ({...p, contact_info: e.target.value}))} placeholder="Phone or Email" className="bg-slate-700 border-slate-600 text-white" /></div>
              </div>
              <div className="space-y-2"><Label className="text-white">Subject *</Label><Input value={formData.subject} onChange={(e) => setFormData(p => ({...p, subject: e.target.value}))} className="bg-slate-700 border-slate-600 text-white" /></div>
              <div className="space-y-2"><Label className="text-white">Message *</Label><textarea value={formData.message} onChange={(e) => setFormData(p => ({...p, message: e.target.value}))} rows={4} className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-md text-white" /></div>
              <div className="space-y-2"><Label className="text-white">Status</Label><Select value={formData.status} onValueChange={(v) => setFormData(p => ({...p, status: v}))}><SelectTrigger className="bg-slate-700 border-slate-600 text-white"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Open">Open</SelectItem><SelectItem value="In Progress">In Progress</SelectItem><SelectItem value="Resolved">Resolved</SelectItem></SelectContent></Select></div>
              <DialogFooter><Button type="button" variant="outline" onClick={resetForm}>Cancel</Button><Button type="submit" className="bg-gradient-to-r from-blue-500 to-purple-600" disabled={formLoading}>{formLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : (editingEnquiry ? 'Update' : 'Add')}</Button></DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>
      <div className="flex items-center space-x-4">
        <div className="relative flex-1 max-w-md"><Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" /><Input placeholder="Search enquiries..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-10 bg-white/10 border-white/20 text-white" /></div>
        {isSuperAdmin && (
          <Select value={pharmacyFilter} onValueChange={setPharmacyFilter}>
            <SelectTrigger className="w-48 bg-white/10 border-white/20 text-white"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="all">All Pharmacies</SelectItem>{pharmacies.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
          </Select>
        )}
      </div>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="bg-white/10 backdrop-blur-lg rounded-xl border border-white/20 overflow-hidden">
        <div className="overflow-x-auto"><table className="w-full">
            <thead className="bg-white/5"><tr>
              {isSuperAdmin && <th className="px-6 py-4 text-left text-white font-semibold">Pharmacy</th>}
              <th className="px-6 py-4 text-left text-white font-semibold">Customer</th><th className="px-6 py-4 text-left text-white font-semibold">Subject</th><th className="px-6 py-4 text-left text-white font-semibold">Date</th><th className="px-6 py-4 text-left text-white font-semibold">Status</th><th className="px-6 py-4 text-left text-white font-semibold">Actions</th></tr></thead>
            <tbody>
              {loading ? (<tr><td colSpan={isSuperAdmin ? 6 : 5} className="text-center py-12"><Loader2 className="w-8 h-8 animate-spin mx-auto text-white" /></td></tr>) : 
              enquiries.map((enquiry) => (
                <tr key={enquiry.id} className="border-t border-white/10 hover:bg-white/5">
                  {isSuperAdmin && <td className="px-6 py-4 text-white"><div className="flex items-center space-x-2"><Building className="w-4 h-4 text-gray-400" /><span>{enquiry.pharmacies?.name || 'N/A'}</span></div></td>}
                  <td className="px-6 py-4"><div><p className="text-white font-medium">{enquiry.customer_name}</p><p className="text-gray-400 text-sm">{enquiry.contact_info}</p></div></td>
                  <td className="px-6 py-4 text-white">{enquiry.subject}</td>
                  <td className="px-6 py-4 text-white">{new Date(enquiry.created_at).toLocaleDateString()}</td>
                  <td className="px-6 py-4"><span className={`px-2 py-1 rounded-full text-xs ${enquiry.status === 'Resolved' ? 'bg-green-500/20 text-green-400' : enquiry.status === 'In Progress' ? 'bg-yellow-500/20 text-yellow-400' : 'bg-blue-500/20 text-blue-400'}`}>{enquiry.status}</span></td>
                  <td className="px-6 py-4"><div className="flex items-center space-x-2"><Button variant="ghost" size="icon" onClick={() => handleEdit(enquiry)} className="text-blue-400 hover:text-blue-300 hover:bg-blue-500/20"><Edit className="w-4 h-4" /></Button><Button variant="ghost" size="icon" onClick={() => handleDelete(enquiry.id)} className="text-red-400 hover:text-red-300 hover:bg-red-500/20"><Trash2 className="w-4 h-4" /></Button></div></td>
                </tr>
              ))}
            </tbody>
        </table></div>
        {!loading && enquiries.length === 0 && (<div className="text-center py-12"><MessageSquare className="w-12 h-12 text-gray-400 mx-auto mb-4" /><p className="text-gray-400">No enquiries found.</p></div>)}
        <Pagination currentPage={page} totalCount={totalCount} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={setPageSize} />
      </motion.div>
    </div>
  );
};

export default Enquiries;