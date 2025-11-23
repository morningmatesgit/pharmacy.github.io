import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { UserCircle, Save, KeyRound, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import { useToast } from '@/components/ui/use-toast';
import { supabase } from '@/lib/customSupabaseClient';

const Profile = () => {
  const { user: currentUser, updatePassword } = useAuth();
  const { toast } = useToast();

  const [name, setName] = useState(currentUser?.profile?.name || '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    if (!name) {
      toast({ title: "Name is required", variant: "destructive" });
      return;
    }
    setLoading(true);
    const { error } = await supabase
      .from('profiles')
      .update({ name })
      .eq('id', currentUser.id);

    if (error) {
      toast({ title: "Error updating profile", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Success", description: "Your profile has been updated." });
      // Note: The user object in context will update on next login/refresh.
      // For immediate UI update, we could have a function in context to refetch user.
    }
    setLoading(false);
  };

  const handlePasswordUpdate = async (e) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      toast({ title: "Passwords do not match", variant: "destructive" });
      return;
    }
    if (password.length < 6) {
      toast({ title: "Password too short", description: "Password must be at least 6 characters.", variant: "destructive" });
      return;
    }
    setPasswordLoading(true);
    const { error } = await updatePassword(password);
    if (!error) {
      toast({ title: "Password Updated!", description: "Your password has been changed successfully." });
      setPassword('');
      setConfirmPassword('');
    }
    setPasswordLoading(false);
  };

  return (
    <div className="p-6 space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-white flex items-center space-x-3">
          <UserCircle className="w-8 h-8" />
          <span>My Profile</span>
        </h1>
        <p className="text-gray-400 mt-1">Manage your personal information and password</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="bg-white/10 backdrop-blur-lg rounded-xl border border-white/20 p-8"
        >
          <h2 className="text-2xl font-bold text-white mb-6">Personal Information</h2>
          <form onSubmit={handleProfileUpdate} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="name" className="text-white">Full Name</Label>
              <Input id="name" value={name} onChange={(e) => setName(e.target.value)} className="bg-slate-700 border-slate-600 text-white" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email" className="text-white">Email Address</Label>
              <Input id="email" value={currentUser?.email || ''} disabled className="bg-slate-800 border-slate-700 text-gray-400" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="role" className="text-white">Role</Label>
              <Input id="role" value={currentUser?.profile?.role || ''} disabled className="bg-slate-800 border-slate-700 text-gray-400" />
            </div>
            <Button type="submit" className="w-full bg-gradient-to-r from-blue-500 to-purple-600" disabled={loading}>
              {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
              {loading ? 'Saving...' : 'Save Changes'}
            </Button>
          </form>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="bg-white/10 backdrop-blur-lg rounded-xl border border-white/20 p-8"
        >
          <h2 className="text-2xl font-bold text-white mb-6">Change Password</h2>
          <form onSubmit={handlePasswordUpdate} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="new-password" className="text-white">New Password</Label>
              <Input id="new-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter new password" className="bg-slate-700 border-slate-600 text-white" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirm-password" className="text-white">Confirm New Password</Label>
              <Input id="confirm-password" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Confirm new password" className="bg-slate-700 border-slate-600 text-white" />
            </div>
            <Button type="submit" className="w-full bg-gradient-to-r from-orange-500 to-red-600" disabled={passwordLoading}>
              {passwordLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <KeyRound className="w-4 h-4 mr-2" />}
              {passwordLoading ? 'Updating...' : 'Update Password'}
            </Button>
          </form>
        </motion.div>
      </div>
    </div>
  );
};

export default Profile;