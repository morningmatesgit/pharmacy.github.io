import React from 'react';
import { motion } from 'framer-motion';
import { Code, Database, Server, Cloud } from 'lucide-react';

const TechStack = () => {
  const frontend = [
    { name: 'React', icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/react/react-original.svg' },
    { name: 'Vite', icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/vitejs/vitejs-original.svg' },
    { name: 'TailwindCSS', icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/tailwindcss/tailwindcss-plain.svg' },
    { name: 'Framer Motion', icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/framermotion/framermotion-original.svg' },
  ];

  const backend = [
    { name: 'Supabase', icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/supabase/supabase-original.svg' },
    { name: 'PostgreSQL', icon: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/postgresql/postgresql-original.svg' },
  ];

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center space-x-3">
            <Code className="w-8 h-8" />
            <span>Technology Stack</span>
          </h1>
          <p className="text-gray-400 mt-1">The technologies powering AllReal Pharma.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="bg-white/10 backdrop-blur-lg rounded-xl p-6 border border-white/20"
        >
          <div className="flex items-center space-x-3 mb-4">
            <Server className="w-6 h-6 text-blue-400" />
            <h2 className="text-xl font-semibold text-white">Frontend</h2>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {frontend.map(tech => (
              <div key={tech.name} className="flex items-center space-x-3 p-3 bg-white/5 rounded-lg">
                <img src={tech.icon} alt={tech.name} className="w-8 h-8" />
                <span className="text-white font-medium">{tech.name}</span>
              </div>
            ))}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="bg-white/10 backdrop-blur-lg rounded-xl p-6 border border-white/20"
        >
          <div className="flex items-center space-x-3 mb-4">
            <Database className="w-6 h-6 text-green-400" />
            <h2 className="text-xl font-semibold text-white">Backend & Database</h2>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {backend.map(tech => (
              <div key={tech.name} className="flex items-center space-x-3 p-3 bg-white/5 rounded-lg">
                <img src={tech.icon} alt={tech.name} className="w-8 h-8" />
                <span className="text-white font-medium">{tech.name}</span>
              </div>
            ))}
          </div>
          <p className="text-sm text-gray-400 mt-4">
            The backend is managed via third-party cloud services for scalability and security.
          </p>
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.4 }}
        className="bg-white/10 backdrop-blur-lg rounded-xl p-6 border border-white/20"
      >
        <div className="flex items-center space-x-3 mb-4">
          <Cloud className="w-6 h-6 text-purple-400" />
          <h2 className="text-xl font-semibold text-white">Local Setup & Backup</h2>
        </div>
        <div className="space-y-4 text-gray-300">
          <p>
            This application is designed as a cloud-native solution and does not support a traditional local setup. All development and deployment is managed through the Hostinger Horizons platform.
          </p>
          <p>
            <strong>Code Backup:</strong> You can export the complete project codebase at any time. Simply click the 'Hostinger Horizons' dropdown menu at the top-left corner and select 'Export Project'.
          </p>
          <p>
            <strong>Database Backup:</strong> Database backups are managed automatically by our backend service provider, Supabase. You can also perform manual backups directly from your Supabase project dashboard.
          </p>
        </div>
      </motion.div>
    </div>
  );
};

export default TechStack;