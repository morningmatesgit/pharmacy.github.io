import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Settings as SettingsIcon, Save, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from '@/components/ui/use-toast';
import { supabase } from '@/lib/customSupabaseClient';
import { useAuth } from '@/contexts/SupabaseAuthContext';

const Settings = () => {
  const { user: currentUser } = useAuth();
  const [settings, setSettings] = useState({
    sale_bill_prefix: 'SALE-',
    purchase_bill_prefix: 'PUR-',
    default_customer_id: null,
    default_distributor_id: null,
    date_format: 'DD-MM-YYYY',
  });
  const [customers, setCustomers] = useState([]);
  const [distributors, setDistributors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const pharmacyId = currentUser?.profile?.pharmacy_id;
  const isTenantAdmin = currentUser?.profile?.role === 'TenantAdmin';

  const loadSettings = useCallback(async () => {
    if (!pharmacyId) return;
    setLoading(true);

    const { data, error } = await supabase
      .from('pharmacies')
      .select('settings')
      .eq('id', pharmacyId)
      .single();

    if (error) {
      toast({ title: "Error loading settings", description: error.message, variant: "destructive" });
    } else if (data && data.settings) {
      setSettings(prev => ({ ...prev, ...data.settings }));
    }

    const [customersRes, distributorsRes] = await Promise.all([
      supabase.from('customers').select('id, name').eq('pharmacy_id', pharmacyId),
      supabase.from('distributors').select('id, company_name').eq('pharmacy_id', pharmacyId),
    ]);

    if (customersRes.data) setCustomers(customersRes.data);
    if (distributorsRes.data) setDistributors(distributorsRes.data);

    setLoading(false);
  }, [pharmacyId, toast]);

  useEffect(() => {
    if (isTenantAdmin) {
      loadSettings();
    } else {
      setLoading(false);
    }
  }, [isTenantAdmin, loadSettings]);

  const handleSave = async () => {
    if (!pharmacyId) return;
    setSaving(true);

    const { error } = await supabase
      .from('pharmacies')
      .update({ settings: settings })
      .eq('id', pharmacyId);

    if (error) {
      toast({ title: "Error saving settings", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Success", description: "Settings saved successfully!" });
    }
    setSaving(false);
  };

  const handleChange = (field, value) => {
    setSettings(prev => ({ ...prev, [field]: value }));
  };

  if (!isTenantAdmin) {
    return <div className="p-6 text-center text-red-500">Access Denied. This page is for Pharmacy Admins only.</div>;
  }

  if (loading) {
    return <div className="flex h-full w-full items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-white" /></div>;
  }

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center space-x-3"><SettingsIcon className="w-8 h-8" /><span>Master Settings</span></h1>
          <p className="text-gray-400 mt-1">Configure default settings for your pharmacy</p>
        </div>
        <Button onClick={handleSave} disabled={saving} className="bg-gradient-to-r from-blue-500 to-purple-600">
          {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
          Save Settings
        </Button>
      </div>

      <div className="bg-white/10 backdrop-blur-lg rounded-xl p-8 border border-white/20 space-y-8 max-w-4xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Bill Settings */}
          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-white border-b border-slate-700 pb-2">Bill Formats</h2>
            <div className="space-y-2">
              <Label htmlFor="sale_bill_prefix" className="text-white">Sale Bill Prefix</Label>
              <Input id="sale_bill_prefix" value={settings.sale_bill_prefix} onChange={(e) => handleChange('sale_bill_prefix', e.target.value)} className="bg-slate-700 border-slate-600 text-white" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="purchase_bill_prefix" className="text-white">Purchase Bill Prefix</Label>
              <Input id="purchase_bill_prefix" value={settings.purchase_bill_prefix} onChange={(e) => handleChange('purchase_bill_prefix', e.target.value)} className="bg-slate-700 border-slate-600 text-white" />
            </div>
          </div>

          {/* Default Selections */}
          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-white border-b border-slate-700 pb-2">Default Selections</h2>
            <div className="space-y-2">
              <Label htmlFor="default_customer_id" className="text-white">Default Customer (for Sales)</Label>
              <Select value={settings.default_customer_id?.toString()} onValueChange={(v) => handleChange('default_customer_id', v)}>
                <SelectTrigger className="bg-slate-700 border-slate-600 text-white"><SelectValue placeholder="Select a default customer" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={null}>None (Walk-in)</SelectItem>
                  {customers.map(c => <SelectItem key={c.id} value={c.id.toString()}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="default_distributor_id" className="text-white">Default Distributor (for Purchases)</Label>
              <Select value={settings.default_distributor_id?.toString()} onValueChange={(v) => handleChange('default_distributor_id', v)}>
                <SelectTrigger className="bg-slate-700 border-slate-600 text-white"><SelectValue placeholder="Select a default distributor" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={null}>None</SelectItem>
                  {distributors.map(d => <SelectItem key={d.id} value={d.id.toString()}>{d.company_name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* General Settings */}
        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-white border-b border-slate-700 pb-2">General Settings</h2>
          <div className="space-y-2 max-w-sm">
            <Label htmlFor="date_format" className="text-white">Date Format</Label>
            <Select value={settings.date_format} onValueChange={(v) => handleChange('date_format', v)}>
              <SelectTrigger className="bg-slate-700 border-slate-600 text-white"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="DD-MM-YYYY">DD-MM-YYYY</SelectItem>
                <SelectItem value="MM-DD-YYYY">MM-DD-YYYY</SelectItem>
                <SelectItem value="YYYY-MM-DD">YYYY-MM-DD</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default Settings;