'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Activity,
  AlertTriangle,
  Database,
  FileSearch,
  FolderKanban,
  Home,
  Info,
  Menu,
  Settings,
  ShieldAlert,
  X,
} from 'lucide-react';
import {
  APP_NAME,
  FORENSIC_DISCLAIMER,
  PERSISTENT_BADGE_TEXT,
} from '@/lib/constants';
import { useWorkspace } from './CaseWorkspaceContext';

const NAV_ITEMS = [
  { href: '/', label: 'Overview', icon: Home },
  { href: '/dashboard', label: 'Analytics', icon: Activity },
  { href: '/cases', label: 'Cases', icon: FolderKanban },
  { href: '/settings', label: 'Settings', icon: Settings },
  { href: '/about', label: 'About & FOR07', icon: Info },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { persistence } = useWorkspace();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-obsidian bg-forensic-grid bg-[size:36px_36px]">
      {/* Mobile Header */}
      <header className="no-print lg:hidden sticky top-0 z-40 glass-panel border-b border-indigo-500/20 px-4 py-3 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5 font-semibold text-ink">
          <span className="h-8 w-8 rounded-lg bg-primary/20 border border-primary/40 flex items-center justify-center text-accent">
            <FileSearch className="h-4 w-4" aria-hidden="true" />
          </span>
          <span>{APP_NAME}</span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="p-2 rounded-lg border border-slate-700 bg-surface text-slate-200 hover:border-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>

      {/* Sidebar */}
      <aside
        aria-label="Primary navigation"
        className={`no-print ${
          mobileOpen ? 'fixed inset-0 z-50 flex' : 'hidden'
        } lg:static lg:flex lg:w-64 lg:shrink-0 flex-col glass-panel border-r border-indigo-500/20`}
      >
        <div className="p-5 border-b border-slate-800/80 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3 group" onClick={() => setMobileOpen(false)}>
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-primary/30 to-accent/20 border border-primary/40 flex items-center justify-center shadow-glow">
              <FileSearch className="h-5 w-5 text-accent" aria-hidden="true" />
            </div>
            <div>
              <div className="font-bold tracking-tight text-ink group-hover:text-accent transition-colors">
                {APP_NAME}
              </div>
              <div className="text-[11px] font-medium text-cyan-300/80">
                FOR07 • ForensicTech
              </div>
            </div>
          </Link>
          {mobileOpen && (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation"
              className="lg:hidden p-1.5 rounded-lg border border-slate-700 text-slate-300"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <nav className="flex-1 p-4 space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const active =
              item.href === '/'
                ? pathname === '/'
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${
                  active
                    ? 'bg-primary/20 text-white border border-primary/40 shadow-glow'
                    : 'text-slate-300 hover:bg-slate-800/60 hover:text-white border border-transparent'
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? 'text-accent' : 'text-slate-400'}`} aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 space-y-3 border-t border-slate-800/80 text-xs">
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-amber-200">
            <div className="flex items-center gap-1.5 font-semibold text-amber-300 mb-1">
              <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Fictional Workspace</span>
            </div>
            <p className="leading-relaxed text-[11px] text-amber-100/90">
              {PERSISTENT_BADGE_TEXT}
            </p>
          </div>

          <div
            className={`rounded-xl border p-3 ${
              persistence.cloudConfigured
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                : 'border-cyan-500/30 bg-cyan-500/10 text-cyan-200'
            }`}
          >
            <div className="flex items-center gap-1.5 font-semibold mb-1">
              <Database className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{persistence.cloudConfigured ? 'Supabase Cloud' : 'Local Demo Mode'}</span>
            </div>
            <p className="text-[11px] opacity-90 leading-snug">
              {persistence.cloudConfigured
                ? 'PostgreSQL persistence active'
                : 'Browser IndexedDB / LocalStorage (not cloud-persisted)'}
            </p>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Persistent Top Safety & Mode Banner */}
        <div className="no-print border-b border-indigo-500/20 bg-surface/85 backdrop-blur-md px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-semibold tracking-wide bg-amber-500/15 text-amber-300 border border-amber-400/30">
              <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
              {PERSISTENT_BADGE_TEXT}
            </span>
            <span className="text-slate-300 hidden sm:inline">{FORENSIC_DISCLAIMER}</span>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-medium border ${
                persistence.cloudConfigured
                  ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                  : 'bg-cyan-500/10 text-cyan-300 border-cyan-500/30'
              }`}
            >
              <Database className="h-3 w-3" aria-hidden="true" />
              {persistence.cloudConfigured ? 'Supabase Cloud' : 'Local Demo Mode'}
            </span>
          </div>
        </div>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
