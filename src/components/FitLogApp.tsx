'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Dumbbell,
  Languages,
  LayoutDashboard,
  Moon,
  RefreshCw,
  Scale,
  Settings,
  Sun,
  Utensils,
} from 'lucide-react';
import { clientApi, localizeDemoPayload } from '@/lib/client-api';
import {
  detectInitialLocale,
  LOCALE_STORAGE_KEY,
  TRANSLATIONS,
  type Locale,
} from '@/lib/i18n';
import type { BootstrapPayload } from '@/lib/types';
import { BodyMetricsTab } from './BodyMetricsTab';
import { MealsTab } from './MealsTab';
import { OverviewTab } from './OverviewTab';
import { SettingsTab } from './SettingsTab';
import { WorkoutsTab } from './WorkoutsTab';

type TabKey = 'overview' | 'meals' | 'workouts' | 'body' | 'settings';

export function FitLogApp() {
  const [data, setData] = useState<BootstrapPayload | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [locale, setLocale] = useState<Locale>('en');
  const [syncing, setSyncing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const t = TRANSLATIONS[locale];
  const localizedData = useMemo(
    () => (data ? localizeDemoPayload(data, locale) : null),
    [data, locale],
  );

  const switchTab = useCallback((tab: TabKey) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  const navItems: Array<{
    key: TabKey;
    label: string;
    icon: React.ComponentType<{ size?: number }>;
  }> = [
    { key: 'overview', label: t.nav.overview, icon: LayoutDashboard },
    { key: 'meals', label: t.nav.meals, icon: Utensils },
    { key: 'workouts', label: t.nav.workouts, icon: Dumbbell },
    { key: 'body', label: t.nav.body, icon: Scale },
    { key: 'settings', label: t.nav.settings, icon: Settings },
  ];

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  const reloadData = useCallback(async () => {
    setSyncing(true);
    try {
      const next = await clientApi.loadBootstrap();
      setData(next);
    } catch (err) {
      showToast(err instanceof Error ? err.message : TRANSLATIONS[locale].status.loadFailed);
    } finally {
      setSyncing(false);
    }
  }, [showToast, locale]);

  useEffect(() => {
    const initialLoc = detectInitialLocale();
    setLocale(initialLoc);
    document.documentElement.lang = initialLoc === 'zh-TW' ? 'zh-Hant' : 'en';

    const saved = window.localStorage.getItem('fitlog-theme');
    if (saved === 'dark' || saved === 'light') {
      setTheme(saved);
      document.documentElement.setAttribute('data-theme', saved);
    } else if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
      setTheme('dark');
      document.documentElement.setAttribute('data-theme', 'dark');
    }
    reloadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleLocale = () => {
    const next: Locale = locale === 'en' ? 'zh-TW' : 'en';
    setLocale(next);
    window.localStorage.setItem(LOCALE_STORAGE_KEY, next);
    document.documentElement.lang = next === 'zh-TW' ? 'zh-Hant' : 'en';
  };

  const toggleTheme = () => {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    document.documentElement.setAttribute('data-theme', next);
    window.localStorage.setItem('fitlog-theme', next);
  };

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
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
              <div className="brand-sub">{t.brandSub}</div>
            </div>
          </div>

          <nav className="desktop-nav" aria-label="Main navigation">
            {navItems.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                type="button"
                id={`nav-desktop-${key}`}
                className={`nav-tab ${activeTab === key ? 'active' : ''}`}
                onClick={() => switchTab(key)}
              >
                <Icon size={16} />
                {label}
              </button>
            ))}
          </nav>

          <div className="topbar-actions">
            <button
              type="button"
              className={`status-chip ${localizedData?.status.storageMode === 'google-sheets' ? 'live' : 'demo'}`}
              onClick={() => switchTab('settings')}
              title={t.nav.settings}
            >
              <span className="status-dot" />
              <span className="status-text-long">
                {localizedData?.status.storageMode === 'google-sheets'
                  ? t.status.sheets
                  : t.status.demo}
              </span>
            </button>

            <button
              type="button"
              id="lang-toggle-btn"
              className="btn btn-secondary btn-sm"
              style={{ padding: '0.35rem 0.65rem', height: 36 }}
              onClick={toggleLocale}
              title={t.status.switchLangTitle}
              aria-label={t.status.switchLangTitle}
            >
              <Languages size={15} />
              <span>{locale === 'en' ? '繁中' : 'EN'}</span>
            </button>

            <button
              type="button"
              id="sync-sheet-btn"
              className="btn-icon"
              onClick={async () => {
                await reloadData();
                showToast(t.status.synced);
              }}
              title={t.status.refreshTitle}
              aria-label={t.status.refreshTitle}
            >
              <RefreshCw size={16} className={syncing ? 'spin' : undefined} />
            </button>

            <button
              type="button"
              id="theme-toggle-btn"
              className="btn-icon"
              onClick={toggleTheme}
              title={theme === 'light' ? t.status.switchToDark : t.status.switchToLight}
              aria-label={theme === 'light' ? t.status.switchToDark : t.status.switchToLight}
            >
              {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
            </button>
          </div>
        </div>
      </header>

      <main className="main-content">
        {!localizedData ? (
          <div
            className="card"
            style={{ textAlign: 'center', padding: '3rem 1.5rem', color: 'var(--text-muted)' }}
          >
            {t.status.loading}
          </div>
        ) : (
          <>
            {activeTab === 'overview' && (
              <OverviewTab data={localizedData} locale={locale} onNavigate={switchTab} />
            )}
            {activeTab === 'meals' && (
              <MealsTab
                data={localizedData}
                locale={locale}
                onReload={reloadData}
                onToast={showToast}
              />
            )}
            {activeTab === 'workouts' && (
              <WorkoutsTab
                data={localizedData}
                locale={locale}
                onReload={reloadData}
                onToast={showToast}
              />
            )}
            {activeTab === 'body' && (
              <BodyMetricsTab
                data={localizedData}
                locale={locale}
                onReload={reloadData}
                onToast={showToast}
              />
            )}
            {activeTab === 'settings' && (
              <SettingsTab
                data={localizedData}
                locale={locale}
                onReload={reloadData}
                onToast={showToast}
              />
            )}
          </>
        )}
      </main>

      <nav className="mobile-nav" aria-label="Mobile navigation">
        <div className="mobile-nav-inner">
          {navItems.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              id={`nav-mobile-${key}`}
              className={`mobile-nav-btn ${activeTab === key ? 'active' : ''}`}
              onClick={() => switchTab(key)}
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
