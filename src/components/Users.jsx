import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Plus, Search, UserCog, Edit, Trash2, ShieldCheck, Building, Loader2, ToggleLeft, ToggleRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from '@/components/ui/use-toast';
import { supabase } from '@/lib/customSupabaseClient';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import Pagination from '@/components/Pagination';

const Users = () => {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [pharmacies, setPharmacies] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isUserDialogOpen, setIsUserDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [totalCount, setTotalCount] = useState(0);
  
  const [userFormData, setUserFormData] = useState({ name: '', email: '', password: '', role: '', pharmacy_id: '' });

  const currentUserRole = currentUser?.profile?.role;
  const currentUserPharmacyId = currentUser?.profile?.pharmacy_id;

  const loadData = useCallback(async () => {
    setLoading(true);
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;
    
    let profilesQuery = supabase.from('profiles').select(`id, name, role, status, pharmacy_id, pharmacies ( id, name )`, { count: 'exact' });

    if (currentUserRole === 'TenantAdmin') {
      profilesQuery = profilesQuery.eq('pharmacy_id', currentUserPharmacyId);
    }
    if (searchTerm) {
      profilesQuery = profilesQuery.or(`name.ilike.%${searchTerm}%,role.ilike.%${searchTerm}%`);
    }

    const { data: profilesData, error: profilesError, count } = await profilesQuery.order('name', { ascending: true }).range(from, to);

    if (profilesError) {
      toast({ title: "Error loading users", description: profilesError.message, variant: "destructive" });
    } else {
      const userIds = profilesData.map(p => p.id);
      let emailMap = {};
      if (userIds.length > 0) {
        const { data: authUsers, error: authError } = await supabase.auth.admin.listUsers({ page: 1, perPage: 1000 });
        if (!authError) {
          emailMap = authUsers.users.reduce((acc, user) => ({ ...acc, [user.id]: user.email }), {});
        }
      }

      const formattedUsers = profilesData.map(u => ({
        ...u,
        email: emailMap[u.id] || 'Email not available',
        pharmacyName: u.pharmacies?.name,
      }));
      
      setUsers(formattedUsers);
      setTotalCount(count);
    }

    if (currentUserRole === 'SuperAdmin') {
      const { data: pharmaciesData, error: pharmaciesError } = await supabase.from('pharmacies').select('id, name');
      if (pharmaciesError) toast({ title: "Error loading pharmacies", description: pharmaciesError.message, variant: "destructive" });
      else setPharmacies(pharmaciesData);
    }

    setLoading(false);
  }, [currentUserRole, currentUserPharmacyId, toast, page, pageSize, searchTerm]);

  useEffect(() => { loadData(); }, [loadData]);

  const getAvailableRoles = () => {
    if (currentUserRole === 'SuperAdmin') return ['TenantAdmin', 'Staff'];
    if (currentUserRole === 'TenantAdmin') return ['Staff'];
    return [];
  };

  const handleUserSubmit = async (e) => {
    e.preventDefault();
    if (!userFormData.name || !userFormData.email || !userFormData.role || (!editingUser && !userFormData.password)) {
      toast({ title: "Error", description: "Please fill all required fields.", variant: "destructive" }); return;
    }
    if ((userFormData.role === 'TenantAdmin' || userFormData.role === 'Staff') && !userFormData.pharmacy_id) {
      toast({ title: "Error", description: "Pharmacy is required for this role.", variant: "destructive" }); return;
    }
    setFormLoading(true);

    if (editingUser) {
      const { error: profileUpdateError } = await supabase.from('profiles').update({
        name: userFormData.name, role: userFormData.role, pharmacy_id: userFormData.pharmacy_id || currentUserPharmacyId,
      }).eq('id', editingUser.id);
      if (profileUpdateError) toast({ title: "Error updating profile", description: profileUpdateError.message, variant: "destructive" });
      else {
        toast({ title: "Success", description: "User updated successfully!" });
        loadData(); resetUserForm();
      }
    } else {
      const { data: { user }, error } = await supabase.auth.admin.createUser({
        email: userFormData.email, password: userFormData.password, email_confirm: true,
        user_metadata: { name: userFormData.name, role: userFormData.role, pharmacy_id: userFormData.pharmacy_id || currentUserPharmacyId },
      });
      if (error) toast({ title: "Error creating user", description: error.message, variant: "destructive" });
      else {
        toast({ title: "Success", description: "User created successfully!" });
        loadData(); resetUserForm();
      }
    }
    setFormLoading(false);
  };

  const handleEdit = (user) => {
    setEditingUser(user);
    setUserFormData({ name: user.name, email: user.email, password: '', role: user.role, pharmacy_id: user.pharmacy_id || '' });
    setIsUserDialogOpen(true);
  };

  const handleDelete = async (id) => {
    if (id === currentUser.id) { toast({ title: "Error", description: "You cannot delete your own account.", variant: "destructive" }); return; }
    setLoading(true);
    const { error } = await supabase.auth.admin.deleteUser(id);
    if (error) toast({ title: "Error deleting user", description: error.message, variant: "destructive" });
    else { toast({ title: "Success", description: "User deleted successfully!" }); loadData(); }
    setLoading(false);
  };

  const toggleUserStatus = async (user) => {
    const newStatus = user.status === 'Active' ? 'Blocked' : 'Active';
    const { error } = await supabase.from('profiles').update({ status: newStatus }).eq('id', user.id);
    if (error) toast({ title: "Error updating status", description: error.message, variant: "destructive" });
    else { toast({ title: "Success", description: `User status changed to ${newStatus}` }); loadData(); }
  };

  const resetUserForm = () => { setUserFormData({ name: '', email: '', password: '', role: '', pharmacy_id: '' }); setEditingUser(null); setIsUserDialogOpen(false); };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div><h1 className="text-3xl font-bold text-white flex items-center space-x-3"><UserCog className="w-8 h-8" /><span>User Management</span></h1><p className="text-gray-400 mt-1">Manage user roles and permissions</p></div>
        <div className="flex space-x-2">
          <Dialog open={isUserDialogOpen} onOpenChange={setIsUserDialogOpen}><DialogTrigger asChild><Button onClick={() => resetUserForm()} className="bg-gradient-to-r from-blue-500 to-purple-600"><Plus className="w-4 h-4 mr-2" /> Add User</Button></DialogTrigger><DialogContent className="max-w-2xl"><DialogHeader><DialogTitle className="text-white">{editingUser ? 'Edit User' : 'Add New User'}</DialogTitle></DialogHeader><form onSubmit={handleUserSubmit} className="space-y-6"><div className="grid grid-cols-1 md:grid-cols-2 gap-4"><div className="space-y-2"><Label className="text-white">Full Name *</Label><Input value={userFormData.name} onChange={(e) => setUserFormData(p => ({...p, name: e.target.value}))} className="bg-slate-700 border-slate-600 text-white" /></div><div className="space-y-2"><Label className="text-white">Email Address *</Label><Input type="email" value={userFormData.email} onChange={(e) => setUserFormData(p => ({...p, email: e.target.value}))} className="bg-slate-700 border-slate-600 text-white" disabled={!!editingUser} /></div>{!editingUser && <div className="space-y-2"><Label className="text-white">Password *</Label><Input type="password" value={userFormData.password} onChange={(e) => setUserFormData(p => ({...p, password: e.target.value}))} className="bg-slate-700 border-slate-600 text-white" /></div>}<div className="space-y-2"><Label className="text-white">Role *</Label><Select value={userFormData.role} onValueChange={(value) => setUserFormData(p => ({...p, role: value}))}><SelectTrigger className="bg-slate-700 border-slate-600 text-white"><SelectValue placeholder="Select a role" /></SelectTrigger><SelectContent>{getAvailableRoles().map(role => <SelectItem key={role} value={role}>{role}</SelectItem>)}</SelectContent></Select></div>{(currentUserRole === 'SuperAdmin') && (userFormData.role === 'TenantAdmin' || userFormData.role === 'Staff') && (<div className="space-y-2 col-span-2"><Label className="text-white">Pharmacy *</Label><Select value={userFormData.pharmacy_id} onValueChange={(value) => setUserFormData(p => ({...p, pharmacy_id: value}))}><SelectTrigger className="bg-slate-700 border-slate-600 text-white"><SelectValue placeholder="Select a pharmacy" /></SelectTrigger><SelectContent>{pharmacies.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent></Select></div>)}</div><DialogFooter><Button type="button" variant="outline" onClick={resetUserForm}>Cancel</Button><Button type="submit" className="bg-gradient-to-r from-blue-500 to-purple-600" disabled={formLoading}>{formLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : (editingUser ? 'Update User' : 'Add User')}</Button></DialogFooter></form></DialogContent></Dialog>
        </div>
      </div>
      <div className="flex items-center space-x-4"><div className="relative flex-1 max-w-md"><Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" /><Input placeholder="Search users..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-10 bg-white/10 border-white/20 text-white" /></div></div>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="bg-white/10 backdrop-blur-lg rounded-xl border border-white/20 overflow-hidden">
        <div className="overflow-x-auto"><table className="w-full"><thead className="bg-white/5"><tr><th className="px-6 py-4 text-left text-white font-semibold">User</th><th className="px-6 py-4 text-left text-white font-semibold">Role</th>{currentUserRole === 'SuperAdmin' && <th className="px-6 py-4 text-left text-white font-semibold">Pharmacy</th>}<th className="px-6 py-4 text-left text-white font-semibold">Status</th><th className="px-6 py-4 text-left text-white font-semibold">Actions</th></tr></thead>
            <tbody>
              {loading ? (<tr><td colSpan={currentUserRole === 'SuperAdmin' ? 5 : 4} className="text-center py-12"><Loader2 className="w-8 h-8 animate-spin mx-auto text-white" /></td></tr>) : 
              users.map((user) => (
                <tr key={user.id} className="border-t border-white/10 hover:bg-white/5">
                  <td className="px-6 py-4"><div><p className="text-white font-medium">{user.name}</p><p className="text-gray-400 text-sm">{user.email}</p></div></td>
                  <td className="px-6 py-4"><span className={`px-2 py-1 rounded-full text-xs ${user.role === 'SuperAdmin' ? 'bg-red-500/20 text-red-400' : user.role === 'TenantAdmin' ? 'bg-blue-500/20 text-blue-400' : 'bg-green-500/20 text-green-400'}`}>{user.role}</span></td>
                  {currentUserRole === 'SuperAdmin' && (<td className="px-6 py-4 text-white"><div className="flex items-center space-x-2">{user.role === 'TenantAdmin' || user.role === 'Staff' ? <Building className="w-4 h-4 text-gray-400" /> : <ShieldCheck className="w-4 h-4 text-gray-400" />}<span>{user.pharmacyName || 'N/A'}</span></div></td>)}
                  <td className="px-6 py-4"><span className={`px-2 py-1 rounded-full text-xs ${user.status === 'Active' ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>{user.status || 'Active'}</span></td>
                  <td className="px-6 py-4"><div className="flex items-center space-x-2">
                    <Button variant="ghost" size="icon" onClick={() => toggleUserStatus(user)} className={user.status === 'Active' ? 'text-yellow-400 hover:text-yellow-300' : 'text-green-400 hover:text-green-300'}>{user.status === 'Active' ? <ToggleLeft className="w-5 h-5" /> : <ToggleRight className="w-5 h-5" />}</Button>
                    <Button variant="ghost" size="icon" onClick={() => handleEdit(user)} className="text-blue-400 hover:text-blue-300 hover:bg-blue-500/20"><Edit className="w-4 h-4" /></Button>
                    <Button variant="ghost" size="icon" onClick={() => handleDelete(user.id)} className="text-red-400 hover:text-red-300 hover:bg-red-500/20" disabled={user.id === currentUser.id}><Trash2 className="w-4 h-4" /></Button>
                  </div></td>
                </tr>
              ))}
            </tbody>
        </table></div>
        {!loading && users.length === 0 && (<div className="text-center py-12"><UserCog className="w-12 h-12 text-gray-400 mx-auto mb-4" /><p className="text-gray-400">No users found</p></div>)}
        <Pagination currentPage={page} totalCount={totalCount} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={setPageSize} />
      </motion.div>
    </div>
  );
};

export default Users;