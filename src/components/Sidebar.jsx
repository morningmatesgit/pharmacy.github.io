import React from 'react';
import { motion } from 'framer-motion';
import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, Package, ShoppingCart, ShoppingBag, Users, Warehouse, 
  Truck, UserCog, LogOut, Menu, X, FileText, Code, History, UploadCloud,
  MessageSquare, UserCircle, Building
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useState } from 'react';

const Sidebar = ({ currentUser, onLogout }) => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const userRole = currentUser?.profile?.role;
  const userName = currentUser?.profile?.name;
  const pharmacyName = currentUser?.profile?.pharmacyName || 'AllReal Pharma';

  const menuItems = [
    { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['SuperAdmin', 'TenantAdmin', 'Staff'] },
    { path: '/pharmacies', label: 'Pharmacies', icon: Building, roles: ['SuperAdmin'] },
    { path: '/products', label: 'Products', icon: Package, roles: ['TenantAdmin', 'Staff'] },
    { path: '/sales', label: 'Sales', icon: ShoppingCart, roles: ['TenantAdmin', 'Staff'] },
    { path: '/purchases', label: 'Purchases', icon: ShoppingBag, roles: ['TenantAdmin', 'Staff'] },
    { path: '/customers', label: 'Customers', icon: Users, roles: ['TenantAdmin', 'Staff'] },
    { path: '/stock', label: 'Stock', icon: Warehouse, roles: ['TenantAdmin', 'Staff'] },
    { path: '/stock/history', label: 'Stock History', icon: History, roles: ['TenantAdmin', 'Staff'] },
    { path: '/distributors', label: 'Distributors', icon: Truck, roles: ['SuperAdmin', 'TenantAdmin'] },
    { path: '/enquiries', label: 'Enquiries', icon: MessageSquare, roles: ['SuperAdmin', 'TenantAdmin', 'Staff'] },
    { path: '/reports', label: 'Reports', icon: FileText, roles: ['TenantAdmin'] },
    { path: '/bulk-import', label: 'Bulk Import', icon: UploadCloud, roles: ['TenantAdmin'] },
    { path: '/users', label: 'Users', icon: UserCog, roles: ['SuperAdmin', 'TenantAdmin'] },
    { path: '/profile', label: 'Profile', icon: UserCircle, roles: ['SuperAdmin', 'TenantAdmin', 'Staff'] },
    { path: '/tech-stack', label: 'Tech Stack', icon: Code, roles: ['SuperAdmin'] },
  ];

  const visibleMenuItems = menuItems.filter(item => userRole && item.roles.includes(userRole));

  return (
    <motion.div
      initial={{ x: -300 }}
      animate={{ x: 0 }}
      transition={{ duration: 0.5 }}
      className={`bg-slate-900 border-r border-slate-700 flex flex-col transition-all duration-300 print:hidden ${
        isCollapsed ? 'w-16' : 'w-64'
      }`}
    >
      <div className="p-4 border-b border-slate-700">
        <div className="flex items-center justify-between">
          {!isCollapsed && (
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
                <Package className="w-5 h-5 text-white" />
              </div>
              <span className="text-white font-bold text-lg truncate">{pharmacyName}</span>
            </div>
          )}
          <Button variant="ghost" size="icon" onClick={() => setIsCollapsed(!isCollapsed)} className="text-white hover:bg-slate-700">
            {isCollapsed ? <Menu className="w-4 h-4" /> : <X className="w-4 h-4" />}
          </Button>
        </div>
      </div>

      <div className="p-4 border-b border-slate-700">
        <div className="flex items-center space-x-3">
          <Avatar className="w-8 h-8">
            <AvatarFallback className="bg-blue-500 text-white text-sm">{userName ? userName.charAt(0).toUpperCase() : 'U'}</AvatarFallback>
          </Avatar>
          {!isCollapsed && (
            <div className="flex-1 min-w-0">
              <p className="text-white font-medium text-sm truncate">{userName}</p>
              <p className="text-gray-400 text-xs">{userRole}</p>
            </div>
          )}
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-2">
        {visibleMenuItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `w-full flex items-center space-x-3 px-3 py-2 rounded-lg transition-all duration-200 ${
                  isActive
                    ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-lg'
                    : 'text-gray-300 hover:bg-slate-700 hover:text-white'
                }`
              }
            >
              <Icon className="w-5 h-5 flex-shrink-0" />
              {!isCollapsed && <span className="font-medium truncate">{item.label}</span>}
            </NavLink>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-700">
        <Button variant="ghost" onClick={onLogout} className={`w-full text-gray-300 hover:bg-red-500/20 hover:text-red-400 ${isCollapsed ? 'px-2' : 'justify-start'}`}>
          <LogOut className="w-5 h-5 flex-shrink-0" />
          {!isCollapsed && <span className="ml-3">Logout</span>}
        </Button>
      </div>
    </motion.div>
  );
};

export default Sidebar;