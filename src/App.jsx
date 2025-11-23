import React from 'react';
import { Helmet } from 'react-helmet';
import { Routes, Route, Navigate } from 'react-router-dom';
import Sidebar from '@/components/Sidebar';
import Dashboard from '@/components/Dashboard';
import Products from '@/components/Products';
import Sales from '@/components/Sales';
import AddSale from '@/components/AddSale';
import Purchases from '@/components/Purchases';
import AddPurchase from '@/components/AddPurchase';
import Customers from '@/components/Customers';
import Stock from '@/components/Stock';
import StockHistory from '@/components/StockHistory';
import Distributors from '@/components/Distributors';
import Users from '@/components/Users';
import Login from '@/components/Login';
import UpdatePassword from '@/components/UpdatePassword';
import { Toaster } from '@/components/ui/toaster';
import Reports from '@/components/Reports';
import TechStack from '@/components/TechStack';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import { Loader2 } from 'lucide-react';
import BulkImport from '@/components/BulkImport';
import TenantAdminSignUp from '@/components/TenantAdminSignUp';
import SuperAdminSignUp from '@/components/SuperAdminSignUp';
import Enquiries from '@/components/Enquiries';
import Profile from '@/components/Profile';
import Pharmacies from '@/components/Pharmacies';
import Settings from '@/components/Settings';

const PrivateRoute = ({ children }) => {
  const { session, loading, user } = useAuth();
  if (loading) {
    return <div className="flex h-screen w-full items-center justify-center bg-slate-900"><Loader2 className="h-8 w-8 animate-spin text-white" /></div>;
  }
  if (!session || !user) {
    return <Navigate to="/login" />;
  }
  return children;
};

function App() {
  const { session, user, loading, signOut } = useAuth();

  if (loading && !session) {
    return <div className="flex h-screen w-full items-center justify-center bg-slate-900"><Loader2 className="h-8 w-8 animate-spin text-white" /></div>;
  }

  return (
    <>
      <Helmet>
        <title>AllReal Pharma</title>
        <meta name="description" content="Complete pharmacy inventory management system." />
      </Helmet>
      <Toaster />
      <Routes>
        <Route path="/login" element={session ? <Navigate to="/" /> : <Login />} />
        <Route path="/signup-tenant-admin" element={session ? <Navigate to="/" /> : <TenantAdminSignUp />} />
        <Route path="/signup-super-admin" element={session ? <Navigate to="/" /> : <SuperAdminSignUp />} />
        <Route path="/update-password" element={<UpdatePassword />} />
        <Route 
          path="/*" 
          element={
            <PrivateRoute>
              <div className="flex h-screen bg-slate-900 text-white print:bg-white print:text-black">
                <Sidebar currentUser={user} onLogout={signOut} />
                <main className="flex-1 overflow-auto bg-slate-800/50 print:overflow-visible print:bg-white">
                  <Routes>
                    <Route path="/" element={<Dashboard currentUser={user} />} />
                    <Route path="/dashboard" element={<Dashboard currentUser={user} />} />
                    <Route path="/products" element={<Products currentUser={user} />} />
                    <Route path="/sales" element={<Sales currentUser={user} />} />
                    <Route path="/sales/new" element={<AddSale currentUser={user} />} />
                    <Route path="/sales/edit/:id" element={<AddSale currentUser={user} />} />
                    <Route path="/purchases" element={<Purchases currentUser={user} />} />
                    <Route path="/purchases/new" element={<AddPurchase currentUser={user} />} />
                    <Route path="/purchases/edit/:id" element={<AddPurchase currentUser={user} />} />
                    <Route path="/customers" element={<Customers currentUser={user} />} />
                    <Route path="/stock" element={<Stock currentUser={user} />} />
                    <Route path="/stock/history" element={<StockHistory currentUser={user} />} />
                    <Route path="/distributors" element={<Distributors currentUser={user} />} />
                    <Route path="/users" element={<Users currentUser={user} />} />
                    <Route path="/pharmacies" element={<Pharmacies currentUser={user} />} />
                    <Route path="/reports" element={<Reports currentUser={user} />} />
                    <Route path="/bulk-import" element={<BulkImport currentUser={user} />} />
                    <Route path="/enquiries" element={<Enquiries currentUser={user} />} />
                    <Route path="/profile" element={<Profile currentUser={user} />} />
                    <Route path="/settings" element={<Settings currentUser={user} />} />
                    {user?.profile?.role === 'SuperAdmin' && <Route path="/tech-stack" element={<TechStack />} />}
                  </Routes>
                </main>
              </div>
            </PrivateRoute>
          } 
        />
      </Routes>
    </>
  );
}

export default App;