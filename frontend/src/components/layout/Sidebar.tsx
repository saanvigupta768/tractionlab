import React, { useState } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import {
  LayoutDashboard,
  Boxes,
  Sparkles,
  Globe2,
  PieChart,
  DollarSign,
  Users2,
  Store,
  Settings,
  ChevronDown,
  Plus,
  PanelLeftClose,
  PanelLeft,
  Cpu,
  ArrowRightLeft,
  CheckCircle2,
  ShieldCheck,
  Briefcase,
  FileCheck,
  TrendingUp,
  Scale,
} from 'lucide-react';

export const Sidebar: React.FC = () => {
  const { activeApp, allApps, setActiveAppId, userRole, setUserRole, currentUser, isDemoMode } = useApp();
  const [collapsed, setCollapsed] = useState(false);
  const [appDropdownOpen, setAppDropdownOpen] = useState(false);
  const navigate = useNavigate();

  // Exactly 6 Nav Items for Builder
  const builderNavItems = [
    { name: 'Overview', to: '/dashboard', icon: LayoutDashboard },
    { name: 'Studio', to: '/studio', icon: Sparkles },
    { name: 'Demand Score', to: '/demand-score', icon: PieChart },
    { name: 'Revenue & Valuation', to: '/revenue-valuation', icon: DollarSign },
    { name: 'Marketplace', to: '/marketplace', icon: Store },
    { name: 'Settings', to: '/settings', icon: Settings },
  ];

  // Exactly 6 Nav Items for Buyer (No mention of Buyer Mandate)
  const buyerNavItems = [
    { name: 'Deal Flow', to: '/buyer/overview', icon: Briefcase },
    { name: 'Market', to: '/buyer/market', icon: Globe2 },
    { name: 'Due Diligence', to: '/buyer/diligence', icon: ShieldCheck },
    { name: 'Valuation', to: '/buyer/valuation', icon: TrendingUp },
    { name: 'Marketplace', to: '/buyer/marketplace', icon: Store },
    { name: 'Settings', to: '/buyer/settings', icon: Settings },
  ];

  const currentNavItems = userRole === 'buyer' ? buyerNavItems : builderNavItems;

  const handleRoleChange = (newRole: 'builder' | 'buyer') => {
    setUserRole(newRole);
    if (newRole === 'buyer') {
      navigate('/buyer/overview');
    } else {
      navigate('/dashboard');
    }
  };

  return (
    <aside
      className={`fixed top-0 bottom-0 left-0 z-40 bg-white border-r border-[#E8DFC8] flex flex-col transition-all duration-300 shadow-sm ${
        collapsed ? 'w-20' : 'w-64'
      }`}
    >
      {/* Brand Header */}
      <div className="h-16 flex items-center justify-between px-4 border-b border-[#E8DFC8]">
        <Link to="/" className="flex items-center gap-2.5 overflow-hidden group">
          <div className="w-8 h-8 rounded-lg bg-[#FAF5ED] border border-[#E8DFC8] group-hover:border-[#C59341] flex items-center justify-center shrink-0 transition-colors shadow-sm">
            <Cpu className="w-4 h-4 text-[#C59341]" />
          </div>
          {!collapsed && (
            <span className="font-display font-bold text-base tracking-tight text-[#1C1A18]">
              Traction<span className="text-[#C59341]">Lab</span>
            </span>
          )}
        </Link>
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="p-1.5 text-[#7D756C] hover:text-[#1C1A18] rounded-lg hover:bg-[#FAF7F2] transition-colors"
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <PanelLeft className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
        </button>
      </div>

      {/* App Selector Dropdown */}
      <div className="p-3 border-b border-[#E8DFC8] relative">
        {!collapsed ? (
          <div>
            <button
              onClick={() => setAppDropdownOpen(!appDropdownOpen)}
              className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#E8DFC8] hover:border-[#C59341] transition-colors text-left"
            >
              <div className="truncate pr-2">
                <div className="text-[10px] font-mono text-[#7D756C] uppercase tracking-wider">Active Workspace</div>
                <div className="text-sm font-semibold text-[#1C1A18] truncate">{activeApp?.name || 'Select App'}</div>
              </div>
              <ChevronDown className="w-4 h-4 text-[#7D756C] shrink-0" />
            </button>

            {appDropdownOpen && (
              <div className="absolute left-3 right-3 top-16 mt-1.5 rounded-xl bg-white border border-[#E8DFC8] shadow-gallery-card z-50 py-1.5 backdrop-blur-xl">
                <div className="px-3 py-1 text-[11px] font-mono text-[#7D756C]">Switch Application</div>
                {allApps.map((app) => (
                  <button
                    key={app.id}
                    onClick={() => {
                      setActiveAppId(app.id);
                      setAppDropdownOpen(false);
                    }}
                    className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between hover:bg-[#FAF7F2] transition-colors ${
                      app.id === activeApp.id
                        ? 'text-[#8F6522] font-semibold bg-[#FAF5ED]'
                        : 'text-[#7D756C] hover:text-[#1C1A18]'
                    }`}
                  >
                    <span className="truncate">{app.name}</span>
                    {app.id === activeApp.id && <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-[#C59341]" />}
                  </button>
                ))}
                <div className="border-t border-[#E8DFC8] my-1" />
                <button
                  onClick={() => {
                    setAppDropdownOpen(false);
                    navigate('/onboarding');
                  }}
                  className="w-full px-3 py-2 text-left text-xs text-[#1C1A18] hover:bg-[#FAF7F2] flex items-center gap-2 transition-colors font-medium"
                >
                  <Plus className="w-3.5 h-3.5 text-[#C59341]" />
                  <span>New Application</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="flex justify-center">
            <button
              onClick={() => setAppDropdownOpen(!appDropdownOpen)}
              className="w-10 h-10 rounded-xl bg-[#FAF5ED] border border-[#E8DFC8] hover:border-[#C59341] flex items-center justify-center text-xs font-bold text-[#C59341] transition-colors shadow-sm"
              title={activeApp?.name}
            >
              {activeApp?.name?.substring(0, 2).toUpperCase() || 'TL'}
            </button>
          </div>
        )}
      </div>

      {/* Role Switcher Pill */}
      <div className="px-3 py-2.5">
        {!collapsed ? (
          <div className="flex items-center p-1 rounded-xl bg-[#FAF7F2] border border-[#E8DFC8] text-xs">
            <button
              onClick={() => handleRoleChange('builder')}
              className={`flex-1 py-1.5 rounded-lg text-center font-medium transition-all ${
                userRole === 'builder'
                  ? 'bg-[#1C1A18] text-[#FAF7F2] shadow-sm font-semibold'
                  : 'text-[#7D756C] hover:text-[#1C1A18]'
              }`}
            >
              Builder
            </button>
            <button
              onClick={() => handleRoleChange('buyer')}
              className={`flex-1 py-1.5 rounded-lg text-center font-medium transition-all ${
                userRole === 'buyer'
                  ? 'bg-[#1C1A18] text-[#FAF7F2] shadow-sm font-semibold'
                  : 'text-[#7D756C] hover:text-[#1C1A18]'
              }`}
            >
              Buyer
            </button>
          </div>
        ) : (
          <button
            onClick={() => handleRoleChange(userRole === 'builder' ? 'buyer' : 'builder')}
            title={`Switch to ${userRole === 'builder' ? 'Buyer' : 'Builder'}`}
            className="w-full flex justify-center py-2 text-[#7D756C] hover:text-[#C59341] transition-colors"
          >
            <ArrowRightLeft className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto">
        {currentNavItems.map((item) => (
          <NavLink
            key={item.name + item.to}
            to={item.to}
            className={({ isActive }) =>
              `relative group flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                isActive
                  ? 'bg-[#FAF5ED] text-[#1C1A18] font-bold border border-[#C59341]/40 shadow-sm'
                  : 'text-[#5C554B] hover:text-[#1C1A18] hover:bg-[#FAF7F2] border border-transparent'
              } ${collapsed ? 'justify-center px-0' : ''}`
            }
            title={collapsed ? item.name : undefined}
          >
            {({ isActive }) => (
              <div className="flex items-center gap-3">
                {isActive && !collapsed && (
                  <span className="absolute left-0 top-2 bottom-2 w-0.5 rounded-r bg-[#C59341]" />
                )}
                <item.icon
                  className={`w-4 h-4 shrink-0 transition-colors ${
                    isActive ? 'text-[#C59341]' : 'text-[#7D756C] group-hover:text-[#1C1A18]'
                  }`}
                />
                {!collapsed && <span className="truncate">{item.name}</span>}
              </div>
            )}
          </NavLink>
        ))}
      </nav>

      {/* User Identity & Demo Footer */}
      <div className="p-3 border-t border-[#E8DFC8] space-y-2">
        {!collapsed ? (
          <>
            <div className="p-2.5 rounded-xl bg-[#FAF7F2] border border-[#E8DFC8] flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-[#C59341] text-white flex items-center justify-center font-bold text-xs uppercase shrink-0">
                {currentUser?.name ? currentUser.name[0] : 'U'}
              </div>
              <div className="truncate text-left flex-1">
                <div className="text-xs font-semibold text-[#1C1A18] truncate">{currentUser?.name}</div>
                <div className="text-[10px] text-[#7D756C] font-mono truncate">{currentUser?.email}</div>
              </div>
            </div>
            <div className="px-2 flex items-center justify-between text-[11px] text-[#7D756C]">
              <div className="flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full ${isDemoMode ? 'bg-[#C59341]' : 'bg-[#2E7D52]'}`} />
                <span className="font-mono">{isDemoMode ? 'Demo Mode' : 'Live Backend'}</span>
              </div>
              <Link to={userRole === 'buyer' ? '/buyer/settings' : '/settings'} className="text-[#8F6522] hover:text-[#C59341] font-semibold">
                Config
              </Link>
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <div
              className="w-8 h-8 rounded-lg bg-[#C59341] text-white flex items-center justify-center font-bold text-xs uppercase"
              title={`${currentUser?.name} (${currentUser?.role})`}
            >
              {currentUser?.name ? currentUser.name[0] : 'U'}
            </div>
            <span
              className={`w-2 h-2 rounded-full ${isDemoMode ? 'bg-[#C59341]' : 'bg-[#2E7D52]'}`}
              title={isDemoMode ? 'Demo Mode' : 'Live Backend'}
            />
          </div>
        )}
      </div>
    </aside>
  );
};
