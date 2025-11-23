import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, User, Mail, KeyRound, Shield } from 'lucide-react';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import { Link, useNavigate } from 'react-router-dom';
import { useToast } from '@/components/ui/use-toast';

const SuperAdminSignUp = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { signUp } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const handleSignUp = async (e) => {
    e.preventDefault();
    if (!name || !email || !password) {
      toast({ title: "All fields are required", description: "Please fill out the entire form.", variant: "destructive" });
      return;
    }
    setLoading(true);
    const { error } = await signUp(email, password, {
      name,
      role: 'SuperAdmin',
    });

    if (error) {
      setLoading(false);
    } else {
      toast({
        title: "Success!",
        description: "Please check your email to confirm your account. You will be redirected to the login page.",
      });
      setTimeout(() => {
        navigate('/login');
      }, 3000);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-slate-900 via-red-900 to-rose-900">
      <motion.div
        initial={{ opacity: 0, y: -50 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="w-full max-w-md"
      >
        <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-8 border border-white/20">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold bg-gradient-to-r from-red-400 to-rose-400 bg-clip-text text-transparent mb-2">
              AllReal Pharma
            </h1>
            <h2 className="text-2xl font-bold text-white">Super Admin Registration</h2>
            <p className="text-gray-300">Create a new Super Administrator account.</p>
          </div>
          <form onSubmit={handleSignUp} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="name" className="text-white flex items-center"><User className="w-4 h-4 mr-2" />Your Full Name *</Label>
              <Input id="name" type="text" placeholder="e.g., Admin User" value={name} onChange={(e) => setName(e.target.value)} className="bg-white/10 border-white/20 text-white placeholder:text-gray-400" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email" className="text-white flex items-center"><Mail className="w-4 h-4 mr-2" />Email Address *</Label>
              <Input id="email" type="email" placeholder="admin@example.com" value={email} onChange={(e) => setEmail(e.target.value)} className="bg-white/10 border-white/20 text-white placeholder:text-gray-400" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password" className="text-white flex items-center"><KeyRound className="w-4 h-4 mr-2" />Password *</Label>
              <Input id="password" type="password" placeholder="Create a strong password" value={password} onChange={(e) => setPassword(e.target.value)} className="bg-white/10 border-white/20 text-white placeholder:text-gray-400" />
            </div>
            <Button type="submit" className="w-full bg-gradient-to-r from-red-500 to-rose-600 hover:from-red-600 hover:to-rose-700 text-white font-semibold py-3 rounded-lg transition-all duration-300 transform hover:scale-105" disabled={loading}>
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Create Super Admin'}
            </Button>
          </form>
          <p className="text-center text-gray-400 text-sm mt-6">
            Return to{' '}
            <Link to="/login" className="font-medium text-blue-400 hover:text-blue-300">
              Sign In
            </Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
};

export default SuperAdminSignUp;