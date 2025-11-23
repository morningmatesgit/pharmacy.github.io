import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, User, Mail, KeyRound, Building } from 'lucide-react';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import { Link, useNavigate } from 'react-router-dom';
import { useToast } from '@/components/ui/use-toast';
import { supabase } from '@/lib/customSupabaseClient';

const TenantAdminSignUp = () => {
  const [name, setName] = useState('');
  const [pharmacyId, setPharmacyId] = useState('');
  const [pharmacies, setPharmacies] = useState([]);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { signUp } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    const fetchPharmacies = async () => {
      const { data, error } = await supabase.from('pharmacies').select('id, name').eq('status', 'Active');
      if (error) {
        toast({ title: "Error fetching pharmacies", description: error.message, variant: "destructive" });
      } else {
        setPharmacies(data);
      }
    };
    fetchPharmacies();
  }, [toast]);

  const handleSignUp = async (e) => {
    e.preventDefault();
    if (!name || !email || !password || !pharmacyId) {
      toast({ title: "All fields are required", description: "Please fill out the entire form.", variant: "destructive" });
      return;
    }
    setLoading(true);
    const selectedPharmacy = pharmacies.find(p => p.id === pharmacyId);
    const { error } = await signUp(email, password, {
      name,
      pharmacy_id: pharmacyId,
      pharmacy_name: selectedPharmacy?.name,
      role: 'TenantAdmin',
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
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-slate-900 via-purple-900 to-indigo-900">
      <motion.div
        initial={{ opacity: 0, y: -50 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="w-full max-w-md"
      >
        <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-8 border border-white/20">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent mb-2">
              AllReal Pharma
            </h1>
            <h2 className="text-2xl font-bold text-white">Create Your Pharmacy Account</h2>
            <p className="text-gray-300">Sign up to manage your pharmacy with our powerful tools.</p>
          </div>
          <form onSubmit={handleSignUp} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="name" className="text-white flex items-center"><User className="w-4 h-4 mr-2" />Your Full Name *</Label>
              <Input id="name" type="text" placeholder="e.g., John Doe" value={name} onChange={(e) => setName(e.target.value)} className="bg-white/10 border-white/20 text-white placeholder:text-gray-400" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="pharmacyId" className="text-white flex items-center"><Building className="w-4 h-4 mr-2" />Your Pharmacy *</Label>
              <Select value={pharmacyId} onValueChange={setPharmacyId}>
                <SelectTrigger className="bg-white/10 border-white/20 text-white"><SelectValue placeholder="Select your pharmacy" /></SelectTrigger>
                <SelectContent>
                  {pharmacies.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="email" className="text-white flex items-center"><Mail className="w-4 h-4 mr-2" />Email Address *</Label>
              <Input id="email" type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} className="bg-white/10 border-white/20 text-white placeholder:text-gray-400" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password" className="text-white flex items-center"><KeyRound className="w-4 h-4 mr-2" />Password *</Label>
              <Input id="password" type="password" placeholder="Create a strong password" value={password} onChange={(e) => setPassword(e.target.value)} className="bg-white/10 border-white/20 text-white placeholder:text-gray-400" />
            </div>
            <Button type="submit" className="w-full bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white font-semibold py-3 rounded-lg transition-all duration-300 transform hover:scale-105" disabled={loading}>
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Create My Account'}
            </Button>
          </form>
          <p className="text-center text-gray-400 text-sm mt-6">
            Already have an account?{' '}
            <Link to="/login" className="font-medium text-blue-400 hover:text-blue-300">
              Sign In
            </Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
};

export default TenantAdminSignUp;