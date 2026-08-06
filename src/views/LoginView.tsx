/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useCRM } from '../context/CRMContext';
import { Building2, Key, Mail, Sparkles, ShieldCheck } from 'lucide-react';

export const LoginView: React.FC = () => {
  const { login } = useCRM();
  const [email, setEmail] = useState('admin@estatepro.com');
  const [password, setPassword] = useState('password123');
  const [role, setRole] = useState('Admin');
  const [name, setName] = useState('Demo Admin');
  const [rememberMe, setRememberMe] = useState(true);

  const handleRoleSelect = (selectedRole: string) => {
    setRole(selectedRole);
    if (selectedRole === 'Admin') {
      setEmail('admin@estatepro.com');
      setName('Demo Admin');
    } else if (selectedRole === 'Sales Manager') {
      setEmail('rahul.d@estatepro.in');
      setName('Rahul Deshmukh');
    } else {
      setEmail('priya.sharma@estatepro.in');
      setName('Priya Sharma');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    login(email, role, name);
  };

  return (
    <div className="min-h-screen w-full flex bg-gray-50 text-gray-800">
      {/* Left Panel: Brand Showcase */}
      <div className="hidden md:flex md:w-1/2 bg-[#1e3a5f] relative overflow-hidden flex-col justify-between p-12 text-white">
        {/* Background mesh effects */}
        <div className="absolute top-0 right-0 w-[500px] h-[500px] rounded-full bg-[#06b6d4]/10 blur-[120px] pointer-events-none" />
        <div className="absolute -bottom-20 -left-20 w-[400px] h-[400px] rounded-full bg-[#1e3a5f]/80 border border-cyan-500/20 pointer-events-none" />

        {/* Brand logo header */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="p-2 bg-white/10 rounded-xl backdrop-blur-md border border-white/10 shadow-lg">
            <Building2 className="w-8 h-8 text-cyan-400" />
          </div>
          <div>
            <span className="font-extrabold text-2xl tracking-wider uppercase">EstatePro <span className="text-cyan-400">CRM</span></span>
            <p className="text-[10px] text-cyan-300 tracking-widest uppercase font-semibold">Enterprise Suite</p>
          </div>
        </div>

        {/* Central visual statement */}
        <div className="relative z-10 my-auto max-w-md">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <span className="bg-cyan-500/10 text-cyan-400 text-xs font-bold px-3 py-1 rounded-full border border-cyan-400/20 inline-flex items-center gap-1.5 mb-4 uppercase">
              <Sparkles className="w-3.5 h-3.5" />
              Empowering Real Estate Leaders
            </span>
            <h1 className="text-4xl lg:text-5xl font-black tracking-tight leading-tight mb-4 text-white">
              Sell Smarter.<br />Close Faster.
            </h1>
            <p className="text-gray-300 text-sm leading-relaxed mb-6">
              A comprehensive Sales CRM that unifies lead pipelines, multi-channel marketing, active bookings, payment tracking, and channel partner networks on a single high-performance canvas.
            </p>
          </motion.div>

          <div className="grid grid-cols-2 gap-4 pt-4 border-t border-white/10">
            <div>
              <p className="text-2xl font-bold text-cyan-400">18.6%</p>
              <p className="text-xs text-gray-400">Average sales velocity increase</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-cyan-400">45k+</p>
              <p className="text-xs text-gray-400">Indian real estate leads routed daily</p>
            </div>
          </div>
        </div>

        {/* Footer info */}
        <div className="relative z-10 flex justify-between items-center text-xs text-gray-400">
          <p>© 2026 EstatePro Solutions Pvt Ltd.</p>
          <p>Secure Enterprise Portal</p>
        </div>
      </div>

      {/* Right Panel: Clean Form */}
      <div className="w-full md:w-1/2 flex items-center justify-center p-6 sm:p-12 bg-white">
        <div className="w-full max-w-md space-y-8">
          <div className="text-center md:text-left space-y-2">
            <h2 className="text-2xl font-extrabold text-gray-900 tracking-tight">System Sign-In</h2>
            <p className="text-sm text-gray-500">Sign in with any credentials to explore Stage 1 features.</p>
          </div>

          {/* Quick Select Roles */}
          <div className="space-y-2 bg-gray-50 p-4 rounded-xl border border-gray-100">
            <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Demonstration Profiles</p>
            <div className="grid grid-cols-3 gap-2">
              {['Admin', 'Sales Manager', 'Sales Executive'].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => handleRoleSelect(r)}
                  className={`py-2 px-2.5 rounded-lg text-xs font-bold transition-all text-center border ${
                    role === r
                      ? 'bg-cyan-600 text-white border-cyan-600 shadow-sm'
                      : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50 hover:text-gray-900'
                  }`}
                >
                  {r.split(' ')[1] || r}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Name Input (dynamic for display comfort) */}
            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Display Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition-colors"
                placeholder="Enter custom demo name"
              />
            </div>

            {/* Email Input */}
            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Email Address</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-gray-400">
                  <Mail className="w-4 h-4" />
                </span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition-colors"
                  placeholder="name@estatepro.in"
                />
              </div>
            </div>

            {/* Password Input */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Security Password</label>
                <a href="#" className="text-xs text-cyan-600 hover:text-cyan-700 font-semibold" onClick={(e) => e.preventDefault()}>
                  Reset code?
                </a>
              </div>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-gray-400">
                  <Key className="w-4 h-4" />
                </span>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition-colors"
                  placeholder="••••••••••••"
                />
              </div>
            </div>

            {/* Remember Me */}
            <div className="flex items-center justify-between py-1">
              <label className="flex items-center gap-2 select-none text-sm text-gray-600">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 rounded border-gray-300 text-cyan-600 focus:ring-cyan-500"
                />
                Remember my profile
              </label>
              <div className="flex items-center gap-1.5 text-xs text-cyan-700 bg-cyan-50 font-bold px-2 py-0.5 rounded border border-cyan-100">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{role}</span>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              className="w-full py-3 bg-[#1e3a5f] hover:bg-blue-900 active:bg-blue-950 text-white font-bold rounded-lg text-sm shadow-md transition-all flex items-center justify-center gap-2"
            >
              <span>Access EstatePro Platform</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

// Help wrap motion imports safely inside file or support mock motion helper if import is tricky, but motion is in package.json
import { motion } from 'motion/react';
