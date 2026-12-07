import React, { useState } from 'react';
import { Link, NavLink, Navigate, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  FileText,
  FolderTree,
  Tags,
  Image as ImageIcon,
  Youtube,
  MessageSquare,
  Mail,
  Users,
  Settings,
  LogOut,
  Menu,
  X,
  Sun,
  Moon,
  ExternalLink,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { BrandLogo } from '@/components/BrandLogo';
import { SEOHead } from '@/components/SEOHead';

interface AdminLayoutProps {
  title: string;
  children: React.ReactNode;
}

export function AdminLayout({ title, children }: AdminLayoutProps) {
  const { user, loading, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0B0B0B] text-white">
        <div className="text-sm font-semibold text-[#FFB52E]">Verifying session...</div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/admin/login" replace />;
  }

  const navLinks = [
    { label: 'Dashboard', to: '/admin', icon: LayoutDashboard, end: true },
    { label: 'Articles', to: '/admin/articles', icon: FileText },
    { label: 'Categories', to: '/admin/categories', icon: FolderTree },
    { label: 'Tags', to: '/admin/tags', icon: Tags },
    { label: 'Media Library', to: '/admin/media', icon: ImageIcon },
    { label: 'YouTube Videos', to: '/admin/videos', icon: Youtube },
    { label: 'Comments', to: '/admin/comments', icon: MessageSquare },
    { label: 'Newsletter & Inbox', to: '/admin/newsletter', icon: Mail },
    ...(user.role === 'ADMIN'
      ? [
          { label: 'Users & Roles', to: '/admin/users', icon: Users },
          { label: 'Site Settings', to: '/admin/settings', icon: Settings },
        ]
      : []),
  ];

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login');
  };

  const sidebarContent = (
    <div className="flex flex-col h-full justify-between p-4">
      <div>
        <div className="pb-4 mb-4 border-b border-neutral-200 dark:border-white/10">
          <BrandLogo compact />
          <span className="mt-2 inline-block px-2 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-wider bg-[#FFB52E]/15 text-[#D98200] dark:text-[#FFB52E]">
            {user.role} Workspace
          </span>
        </div>

        <nav className="space-y-1">
          {navLinks.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                    isActive
                      ? 'bg-[#FFB52E] text-[#0B0B0B] font-bold'
                      : 'text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200/70 dark:hover:bg-white/5'
                  }`
                }
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="pt-4 mt-4 border-t border-neutral-200 dark:border-white/10 space-y-2">
        <div className="px-2 py-1.5">
          <p className="text-xs font-bold truncate">{user.name}</p>
          <p className="text-[11px] text-neutral-500 dark:text-[#B8B8B8] truncate">{user.email}</p>
        </div>
        <Link
          to="/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-1.5 w-full py-2 rounded-lg text-xs font-semibold border border-neutral-300 dark:border-white/15 hover:border-[#FFB52E]"
        >
          View Live Site <ExternalLink className="w-3.5 h-3.5" />
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="flex items-center justify-center gap-1.5 w-full py-2 rounded-lg text-xs font-bold bg-rose-500/15 text-rose-500 hover:bg-rose-500/25 cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" /> Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F7F7F8] dark:bg-[#0B0B0B] text-neutral-900 dark:text-white">
      <SEOHead title={`Admin — ${title}`} noIndex />

      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 flex-shrink-0 bg-white dark:bg-[#151515] border-r border-neutral-200 dark:border-white/10 sticky top-0 h-screen overflow-y-auto">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/70" onClick={() => setSidebarOpen(false)} />
          <aside className="relative w-72 max-w-[85vw] bg-white dark:bg-[#151515] h-full overflow-y-auto z-10">
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="absolute top-3 right-3 p-1.5 rounded-lg text-neutral-400"
              aria-label="Close sidebar"
            >
              <X className="w-5 h-5" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 px-4 sm:px-6 border-b border-neutral-200 dark:border-white/10 bg-white dark:bg-[#151515] flex items-center justify-between gap-3 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 rounded-lg bg-neutral-100 dark:bg-[#1C1C1C]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-base sm:text-lg font-extrabold truncate">{title}</h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-2 rounded-lg bg-neutral-100 dark:bg-[#1C1C1C] border border-neutral-200 dark:border-white/10 cursor-pointer"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-[#FFB52E]" />
              ) : (
                <Moon className="w-4 h-4 text-neutral-700" />
              )}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
