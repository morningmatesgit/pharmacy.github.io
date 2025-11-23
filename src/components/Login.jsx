import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Pill, Shield, Users, BarChart3, Loader2, Mail, KeyRound, MessageSquare } from 'lucide-react';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from '@/components/ui/use-toast';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [resetEmailSent, setResetEmailSent] = useState(false);
  const { signIn, signInWithOtp, requestPasswordReset } = useAuth();
  const { toast } = useToast();

  const handlePasswordSignIn = async (e) => {
    e.preventDefault();
    setLoading(true);
    await signIn(email, password);
    setLoading(false);
  };

  const handleOtpRequest = async (e) => {
    e.preventDefault();
    if (!email) {
      toast({ title: "Email required", description: "Please enter your email address to receive an OTP.", variant: "destructive" });
      return;
    }
    setLoading(true);
    const { error } = await signInWithOtp(email);
    if (!error) {
      setOtpSent(true);
      toast({ title: "OTP Sent!", description: "Check your email for the one-time password." });
    }
    setLoading(false);
  };

  const handleOtpSignIn = async (e) => {
    e.preventDefault();
    setLoading(true);
    await signInWithOtp(email, otp);
    setLoading(false);
  };

  const handlePasswordReset = async (e) => {
    e.preventDefault();
    if (!email) {
      toast({ title: "Email required", description: "Please enter your email address to reset your password.", variant: "destructive" });
      return;
    }
    setLoading(true);
    const { error } = await requestPasswordReset(email);
    if (!error) {
      setResetEmailSent(true);
      toast({ title: "Password Reset Email Sent!", description: "Check your email for instructions to reset your password." });
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-slate-900 via-purple-900 to-indigo-900">
      <div className="w-full max-w-6xl grid lg:grid-cols-2 gap-8 items-center">
        <motion.div
          initial={{ opacity: 0, x: -50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8 }}
          className="text-white space-y-8"
        >
          <div className="space-y-4">
            <h1 className="text-5xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
              AllReal Pharma
            </h1>
            <p className="text-xl text-gray-300">
              Complete Inventory & Pharmacy Management Solution
            </p>
          </div>
          <div className="grid grid-cols-2 gap-6">
            <div className="bg-white/10 backdrop-blur-lg rounded-xl p-6 border border-white/20"><Pill className="w-8 h-8 text-blue-400 mb-3" /><h3 className="font-semibold mb-2">Product Management</h3><p className="text-sm text-gray-300">Batch tracking, expiry alerts, and inventory control</p></div>
            <div className="bg-white/10 backdrop-blur-lg rounded-xl p-6 border border-white/20"><Shield className="w-8 h-8 text-green-400 mb-3" /><h3 className="font-semibold mb-2">Multi-tenant Security</h3><p className="text-sm text-gray-300">Secure pharmacy-wise data isolation</p></div>
            <div className="bg-white/10 backdrop-blur-lg rounded-xl p-6 border border-white/20"><Users className="w-8 h-8 text-purple-400 mb-3" /><h3 className="font-semibold mb-2">Customer & Supplier</h3><p className="text-sm text-gray-300">Complete relationship management</p></div>
            <div className="bg-white/10 backdrop-blur-lg rounded-xl p-6 border border-white/20"><BarChart3 className="w-8 h-8 text-orange-400 mb-3" /><h3 className="font-semibold mb-2">Advanced Reports</h3><p className="text-sm text-gray-300">Sales, stock, and compliance reporting</p></div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="bg-white/10 backdrop-blur-lg rounded-2xl p-8 border border-white/20"
        >
          <Tabs defaultValue="password" className="w-full">
            <TabsList className="grid w-full grid-cols-3 bg-slate-800/50">
              <TabsTrigger value="password">Password</TabsTrigger>
              <TabsTrigger value="otp">OTP</TabsTrigger>
              <TabsTrigger value="forgot">Forgot</TabsTrigger>
            </TabsList>
            <TabsContent value="password">
              <div className="text-center mb-6 mt-6">
                <h2 className="text-3xl font-bold text-white mb-2">Welcome Back</h2>
                <p className="text-gray-300">Sign in to your pharmacy dashboard</p>
              </div>
              <form onSubmit={handlePasswordSignIn} className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="email-pw" className="text-white">Email Address *</Label>
                  <Input id="email-pw" name="email" type="email" placeholder="Enter email address" value={email} onChange={(e) => setEmail(e.target.value)} className="bg-white/10 border-white/20 text-white placeholder:text-gray-400" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password" className="text-white">Password *</Label>
                  <Input id="password" name="password" type="password" placeholder="Enter password" value={password} onChange={(e) => setPassword(e.target.value)} className="bg-white/10 border-white/20 text-white placeholder:text-gray-400" />
                </div>
                <Button type="submit" className="w-full bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white font-semibold py-3 rounded-lg transition-all duration-300 transform hover:scale-105" disabled={loading}>
                  {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Sign In'}
                </Button>
              </form>
            </TabsContent>
            <TabsContent value="otp">
              <div className="text-center mb-6 mt-6">
                <h2 className="text-3xl font-bold text-white mb-2">Sign in with OTP</h2>
                <p className="text-gray-300">{otpSent ? 'Enter the OTP sent to your email' : 'Get a one-time password'}</p>
              </div>
              {!otpSent ? (
                <form onSubmit={handleOtpRequest} className="space-y-6">
                  <div className="space-y-2">
                    <Label htmlFor="email-otp" className="text-white">Email Address *</Label>
                    <Input id="email-otp" name="email" type="email" placeholder="Enter email address" value={email} onChange={(e) => setEmail(e.target.value)} className="bg-white/10 border-white/20 text-white placeholder:text-gray-400" />
                  </div>
                  <Button type="submit" className="w-full bg-gradient-to-r from-green-500 to-teal-600 hover:from-green-600 hover:to-teal-700 text-white font-semibold py-3 rounded-lg" disabled={loading}>
                    {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Send OTP'}
                  </Button>
                </form>
              ) : (
                <form onSubmit={handleOtpSignIn} className="space-y-6">
                  <div className="space-y-2">
                    <Label htmlFor="otp" className="text-white">One-Time Password *</Label>
                    <Input id="otp" name="otp" type="text" placeholder="Enter OTP" value={otp} onChange={(e) => setOtp(e.target.value)} className="bg-white/10 border-white/20 text-white placeholder:text-gray-400" />
                  </div>
                  <Button type="submit" className="w-full bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white font-semibold py-3 rounded-lg" disabled={loading}>
                    {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Verify & Sign In'}
                  </Button>
                </form>
              )}
            </TabsContent>
            <TabsContent value="forgot">
              <div className="text-center mb-6 mt-6">
                <h2 className="text-3xl font-bold text-white mb-2">Reset Password</h2>
                <p className="text-gray-300">{resetEmailSent ? 'Check your inbox for the reset link.' : 'Enter your email to receive a reset link.'}</p>
              </div>
              {!resetEmailSent && (
                <form onSubmit={handlePasswordReset} className="space-y-6">
                  <div className="space-y-2">
                    <Label htmlFor="email-reset" className="text-white">Email Address *</Label>
                    <Input id="email-reset" name="email" type="email" placeholder="Enter email address" value={email} onChange={(e) => setEmail(e.target.value)} className="bg-white/10 border-white/20 text-white placeholder:text-gray-400" />
                  </div>
                  <Button type="submit" className="w-full bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-600 hover:to-red-700 text-white font-semibold py-3 rounded-lg" disabled={loading}>
                    {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Send Reset Link'}
                  </Button>
                </form>
              )}
            </TabsContent>
          </Tabs>
        </motion.div>
      </div>
    </div>
  );
};

export default Login;