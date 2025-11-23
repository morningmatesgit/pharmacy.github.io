import React, { useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { FileText, Download, Loader2, Calendar as CalendarIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/lib/customSupabaseClient';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import { toast } from '@/components/ui/use-toast';

const Reports = () => {
  const { user: currentUser } = useAuth();
  const [reportType, setReportType] = useState('sales');
  const [loading, setLoading] = useState(false);
  const pharmacyId = currentUser?.profile?.pharmacy_id;

  const generateCSV = (data, headers, fileName) => {
    const headerRow = headers.map(h => h.label).join(',');
    const dataRows = data.map(row => 
      headers.map(header => {
        const value = row[header.key];
        return typeof value === 'string' ? `"${value.replace(/"/g, '""')}"` : value;
      }).join(',')
    );
    const csvContent = [headerRow, ...dataRows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `${fileName}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const handleDownload = useCallback(async () => {
    if (!pharmacyId) {
      toast({ title: "Error", description: "Pharmacy not found.", variant: "destructive" });
      return;
    }
    setLoading(true);

    let data, error, headers, fileName;

    switch (reportType) {
      case 'sales':
        ({ data, error } = await supabase.from('sales').select('*, customers(name)').eq('pharmacy_id', pharmacyId));
        headers = [
          { key: 'bill_no', label: 'Bill No' }, { key: 'date', label: 'Date' },
          { key: 'customer_name', label: 'Customer' }, { key: 'total_amount', label: 'Total Amount' },
          { key: 'status', label: 'Status' }
        ];
        fileName = 'sales_report';
        break;
      case 'stock':
        ({ data, error } = await supabase.from('products').select('*').eq('pharmacy_id', pharmacyId));
        headers = [
          { key: 'product_name', label: 'Product' }, { key: 'generic_name', label: 'Generic Name' },
          { key: 'current_stock', label: 'Current Stock' }, { key: 'purchase_price', label: 'Purchase Price' },
          { key: 'mrp', label: 'MRP' }, { key: 'reorder_level', label: 'Reorder Level' }
        ];
        fileName = 'stock_report';
        break;
      case 'purchases':
        ({ data, error } = await supabase.from('purchases').select('*, distributors(company_name)').eq('pharmacy_id', pharmacyId));
        headers = [
          { key: 'bill_no', label: 'Bill No' }, { key: 'date', label: 'Date' },
          { key: 'invoice_no', label: 'Invoice No' }, { key: 'distributors', label: 'Distributor', transform: d => d.company_name },
          { key: 'total_amount', label: 'Total Amount' }, { key: 'status', label: 'Status' }
        ];
        fileName = 'purchases_report';
        break;
      default:
        setLoading(false);
        return;
    }

    if (error) {
      toast({ title: "Error fetching report data", description: error.message, variant: "destructive" });
    } else if (data && data.length > 0) {
      // A simple transformation for nested data
      const flatData = data.map(row => {
        const newRow = {...row};
        if (reportType === 'sales' && row.customers) newRow.customer_name = row.customers.name;
        if (reportType === 'purchases' && row.distributors) newRow.distributor_name = row.distributors.company_name;
        return newRow;
      });
      generateCSV(flatData, headers, fileName);
      toast({ title: "Success", description: "Report downloaded successfully." });
    } else {
      toast({ title: "No Data", description: "No data available for the selected report.", variant: "default" });
    }
    setLoading(false);
  }, [reportType, pharmacyId, toast]);

  const reportOptions = [
    { value: 'sales', label: 'Sales Report' },
    { value: 'stock', label: 'Stock Report' },
    { value: 'purchases', label: 'Purchases Report' },
  ];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center space-x-3">
            <FileText className="w-8 h-8" />
            <span>Reports</span>
          </h1>
          <p className="text-gray-400 mt-1">Generate and export your pharmacy data</p>
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="bg-white/10 backdrop-blur-lg rounded-xl border border-white/20 p-8"
      >
        <div className="max-w-md mx-auto space-y-6">
          <h2 className="text-2xl font-bold text-white text-center">Download Reports</h2>
          <div className="space-y-2">
            <label className="text-white">Select Report Type</label>
            <Select value={reportType} onValueChange={setReportType}>
              <SelectTrigger className="bg-slate-700 border-slate-600 text-white">
                <SelectValue placeholder="Choose a report" />
              </SelectTrigger>
              <SelectContent>
                {reportOptions.map(opt => (
                  <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          
          <Button onClick={handleDownload} className="w-full bg-gradient-to-r from-blue-500 to-purple-600" disabled={loading}>
            {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Download className="w-4 h-4 mr-2" />}
            {loading ? 'Generating...' : 'Download CSV'}
          </Button>
        </div>
      </motion.div>
    </div>
  );
};

export default Reports;