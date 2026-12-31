'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Dumbbell,
  LayoutDashboard,
  Moon,
  RefreshCw,
  Scale,
  Settings,
  Sun,
  Utensils,
} from 'lucide-react';
import { clientApi } from '@/lib/client-api';
import type { BootstrapPayload } from '@/lib/types';
import { BodyMetricsTab } from './BodyMetricsTab';
import { MealsTab } from './MealsTab';
import { OverviewTab } from './OverviewTab';
import { SettingsTab } from './SettingsTab';
import { WorkoutsTab } from './WorkoutsTab';

type TabKey = 'overview' | 'meals' | 'workouts' | 'body' | 'settings';

const NAV_ITEMS: Array<{
  key: TabKey;
  label: string;
  icon: React.ComponentType<{ size?: number }>;
}> = [
  { key: 'overview', label: 'Overview', icon: LayoutDashboard },
  { key: 'meals', label: 'Meals', icon: Utensils },
  { key: 'workouts', label: 'Workouts', icon: Dumbbell },
  { key: 'body', label: 'Body', icon: Scale },
  { key: 'settings', label: 'Settings', icon: Settings },
];

export function FitLogApp() {
  const [data, setData] = useState<BootstrapPayload | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [syncing, setSyncing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  const reloadData = useCallback(async () => {
    setSyncing(true);
    try {
      const next = await clientApi.loadBootstrap();
      setData(next);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load records');
    } finally {
      setSyncing(false);
    }
  }, [showToast]);

  useEffect(() => {
    const saved = window.localStorage.getItem('fitlog-theme');
    if (saved === 'dark' || saved === 'light') {
      setTheme(saved);
      document.documentElement.setAttribute('data-theme', saved);
    } else if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
      setTheme('dark');
      document.documentElement.setAttribute('data-theme', 'dark');
    }
    reloadData();
  }, [reloadData]);

  const toggleTheme = () => {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    document.documentElement.setAttribute('data-theme', next);
    window.localStorage.setItem('fitlog-theme', next);
  };

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <div className="brand-mark">
              <Activity size={20} />
            </div>
            <div style={{ minWidth: 0 }}>
              <div className="brand-title">FitLog Sheet</div>
              <div className="brand-sub">Nutrition · Strength · Body Metrics</div>
            </div>
          </div>

          <nav className="desktop-nav" aria-label="Main navigation">
            {NAV_ITEMS.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                type="button"
                id={`nav-desktop-${key}`}
                className={`nav-tab ${activeTab === key ? 'active' : ''}`}
                onClick={() => setActiveTab(key)}
              >
                <Icon size={16} />
                {label}
              </button>
            ))}
          </nav>

          <div className="topbar-actions">
            <button
              type="button"
              className={`status-chip ${data?.status.storageMode === 'google-sheets' ? 'live' : 'demo'}`}
              onClick={() => setActiveTab('settings')}
              title="Open Google Sheets connection settings"
            >
              <span className="status-dot" />
              <span className="status-text-long">
                {data?.status.storageMode === 'google-sheets' ? 'Google Sheets' : 'Demo Mode'}
              </span>
            </button>

            <button
              type="button"
              id="sync-sheet-btn"
              className="btn-icon"
              onClick={async () => {
                await reloadData();
                showToast('Synced latest records');
              }}
              title="Refresh data"
              aria-label="Refresh data"
            >
              <RefreshCw size={16} className={syncing ? 'spin' : undefined} />
            </button>

            <button
              type="button"
              id="theme-toggle-btn"
              className="btn-icon"
              onClick={toggleTheme}
              title={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
              aria-label="Toggle light and dark theme"
            >
              {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
            </button>
          </div>
        </div>
      </header>

      <main className="main-content">
        {!data ? (
          <div
            className="card"
            style={{ textAlign: 'center', padding: '3rem 1.5rem', color: 'var(--text-muted)' }}
          >
            Loading health records...
          </div>
        ) : (
          <>
            {activeTab === 'overview' && (
              <OverviewTab data={data} onNavigate={(t) => setActiveTab(t)} />
            )}
            {activeTab === 'meals' && (
              <MealsTab data={data} onReload={reloadData} onToast={showToast} />
            )}
            {activeTab === 'workouts' && (
              <WorkoutsTab data={data} onReload={reloadData} onToast={showToast} />
            )}
            {activeTab === 'body' && (
              <BodyMetricsTab data={data} onReload={reloadData} onToast={showToast} />
            )}
            {activeTab === 'settings' && (
              <SettingsTab data={data} onReload={reloadData} onToast={showToast} />
            )}
          </>
        )}
      </main>

      <nav className="mobile-nav" aria-label="Mobile navigation">
        <div className="mobile-nav-inner">
          {NAV_ITEMS.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              id={`nav-mobile-${key}`}
              className={`mobile-nav-btn ${activeTab === key ? 'active' : ''}`}
              onClick={() => setActiveTab(key)}
            >
              <Icon size={19} />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </nav>

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
}
