import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { UploadCloud, Package, Users, FileText, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { supabase } from '@/lib/customSupabaseClient';
import { useAuth } from '@/contexts/SupabaseAuthContext';

const BulkImport = () => {
  const { toast } = useToast();
  const { user: currentUser } = useAuth();
  const [file, setFile] = useState(null);
  const [importType, setImportType] = useState('products');
  const [loading, setLoading] = useState(false);

  const pharmacyId = currentUser?.profile?.pharmacy_id;

  const handleFileChange = (e) => {
    setFile(e.target.files[0]);
  };

  const handleImport = async () => {
    if (!file) {
      toast({ title: 'No file selected', description: 'Please select a CSV file to import.', variant: 'destructive' });
      return;
    }
    if (!pharmacyId) {
      toast({ title: 'Error', description: 'Could not identify your pharmacy.', variant: 'destructive' });
      return;
    }

    setLoading(true);

    const reader = new FileReader();
    reader.onload = async (event) => {
      const csv = event.target.result;
      const lines = csv.split(/\r\n|\n/);
      const headers = lines[0].split(',').map(h => h.trim());
      const data = lines.slice(1).map(line => {
        const values = line.split(',');
        return headers.reduce((obj, header, index) => {
          obj[header] = values[index]?.trim();
          return obj;
        }, {});
      }).filter(row => Object.values(row).some(val => val)); // Filter out empty rows

      try {
        let response;
        if (importType === 'products') {
          const productsToInsert = data.map(p => ({
            pharmacy_id: pharmacyId,
            product_name: p.product_name,
            generic_name: p.generic_name,
            brand_name: p.brand_name,
            purchase_price: parseFloat(p.purchase_price) || 0,
            mrp: parseFloat(p.mrp) || 0,
            sale_price: parseFloat(p.sale_price) || parseFloat(p.mrp) || 0,
            tax_rate: parseFloat(p.tax_rate) || 0,
            current_stock: parseInt(p.current_stock) || 0,
            reorder_level: parseInt(p.reorder_level) || 0,
            hsn_code: p.hsn_code,
          }));
          response = await supabase.from('products').insert(productsToInsert);
        } else if (importType === 'customers') {
          const customersToInsert = data.map(c => ({
            pharmacy_id: pharmacyId,
            name: c.name,
            phone: c.phone,
            email: c.email,
            address: c.address,
          }));
          response = await supabase.from('customers').insert(customersToInsert);
        }

        if (response.error) {
          throw response.error;
        }

        toast({ title: 'Import Successful', description: `${data.length} records imported successfully.` });
      } catch (error) {
        toast({ title: 'Import Failed', description: error.message, variant: 'destructive' });
      } finally {
        setLoading(false);
        setFile(null);
      }
    };
    reader.readAsText(file);
  };

  const downloadTemplate = (type) => {
    let headers, filename;
    if (type === 'products') {
      headers = 'product_name,generic_name,brand_name,purchase_price,mrp,sale_price,tax_rate,current_stock,reorder_level,hsn_code';
      filename = 'products_template.csv';
    } else {
      headers = 'name,phone,email,address';
      filename = 'customers_template.csv';
    }
    const csvContent = "data:text/csv;charset=utf-8," + headers;
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center space-x-3">
            <UploadCloud className="w-8 h-8" />
            <span>Bulk Import</span>
          </h1>
          <p className="text-gray-400 mt-1">Import products or customers from a CSV file.</p>
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="bg-white/10 backdrop-blur-lg rounded-xl border border-white/20 p-8 max-w-2xl mx-auto"
      >
        <div className="space-y-6">
          <div>
            <label className="text-lg font-semibold text-white">1. Select Import Type</label>
            <div className="flex space-x-4 mt-2">
              <Button onClick={() => setImportType('products')} variant={importType === 'products' ? 'default' : 'outline'} className="flex-1"><Package className="w-4 h-4 mr-2" />Products</Button>
              <Button onClick={() => setImportType('customers')} variant={importType === 'customers' ? 'default' : 'outline'} className="flex-1"><Users className="w-4 h-4 mr-2" />Customers</Button>
            </div>
          </div>

          <div>
            <label className="text-lg font-semibold text-white">2. Download Template</label>
            <p className="text-gray-400 text-sm mb-2">Download the CSV template to ensure your data is in the correct format.</p>
            <Button onClick={() => downloadTemplate(importType)} variant="link" className="text-blue-400 p-0 h-auto"><FileText className="w-4 h-4 mr-2" />Download {importType} template</Button>
          </div>

          <div>
            <label htmlFor="csv-upload" className="text-lg font-semibold text-white">3. Upload CSV File</label>
            <div className="mt-2 flex items-center justify-center w-full">
              <label htmlFor="csv-upload" className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-slate-600 rounded-lg cursor-pointer bg-slate-800 hover:bg-slate-700">
                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                  <UploadCloud className="w-8 h-8 mb-2 text-gray-400" />
                  <p className="mb-2 text-sm text-gray-400"><span className="font-semibold">Click to upload</span> or drag and drop</p>
                  <p className="text-xs text-gray-500">CSV file up to 10MB</p>
                </div>
                <input id="csv-upload" type="file" className="hidden" accept=".csv" onChange={handleFileChange} />
              </label>
            </div>
            {file && <p className="text-green-400 mt-2 text-sm">File selected: {file.name}</p>}
          </div>

          <div>
            <Button onClick={handleImport} className="w-full bg-gradient-to-r from-green-500 to-blue-600" disabled={loading || !file}>
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : `Import ${importType.charAt(0).toUpperCase() + importType.slice(1)}`}
            </Button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default BulkImport;