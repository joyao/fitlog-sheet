'use client';

import React, { useEffect, useState } from 'react';
import {
  Check,
  Database,
  ExternalLink,
  Link2,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Target,
} from 'lucide-react';
import {
  clientApi,
  getConnectionConfig,
  resetDemoStore,
  saveConnectionConfig,
} from '@/lib/client-api';
import type { BootstrapPayload, GoalsConfig } from '@/lib/types';

export function SettingsTab({
  data,
  onReload,
  onToast,
}: {
  data: BootstrapPayload;
  onReload: () => Promise<void>;
  onToast: (msg: string) => void;
}) {
  const [goals, setGoals] = useState<GoalsConfig>(data.goals);
  const [savingGoals, setSavingGoals] = useState(false);

  const [scriptUrl, setScriptUrl] = useState('');
  const [secretToken, setSecretToken] = useState('');
  const [spreadsheetUrl, setSpreadsheetUrl] = useState('');
  const [savingConn, setSavingConn] = useState(false);
  const [initLoading, setInitLoading] = useState(false);

  useEffect(() => {
    setGoals(data.goals);
  }, [data.goals]);

  useEffect(() => {
    const cfg = getConnectionConfig();
    setScriptUrl(cfg.scriptUrl);
    setSecretToken(cfg.secretToken);
    setSpreadsheetUrl(cfg.spreadsheetUrl);
  }, []);

  const macroKcal = Math.round(goals.protein_g * 4 + goals.carbs_g * 4 + goals.fat_g * 9);

  const handleSaveGoals = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingGoals(true);
    try {
      await clientApi.updateGoals(goals);
      await onReload();
      onToast('Goals updated');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to update goals');
    } finally {
      setSavingGoals(false);
    }
  };

  const handleSaveConnection = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingConn(true);
    try {
      saveConnectionConfig({ scriptUrl, secretToken, spreadsheetUrl });
      await onReload();
      onToast(
        scriptUrl.trim()
          ? 'Saved Google Apps Script connection and synced'
          : 'Switched back to Browser Demo Mode',
      );
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Connection failed');
    } finally {
      setSavingConn(false);
    }
  };

  const handleInitSheets = async () => {
    setInitLoading(true);
    try {
      const res = await clientApi.initSheets();
      await onReload();
      onToast(res.message || 'Google Sheets initialized');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Initialization failed');
    } finally {
      setInitLoading(false);
    }
  };

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <h1>Goals &amp; Google Sheets Sync</h1>
          <p className="page-subtitle">
            Configure daily macro targets and connect your personal Google Sheet + Gemini API via Apps Script
          </p>
        </div>
      </div>

      {data.status.sheetsError && (
        <div className="banner banner-danger">
          <strong>Google Sheets sync error (showing Demo fallback):</strong>
          <span>{data.status.sheetsError}</span>
        </div>
      )}

      <div className="grid-2">
        <section className="card">
          <div className="card-header">
            <h2 className="card-title">
              <Target size={18} /> Personal Daily &amp; Body Goals
            </h2>
            <span className="card-meta">Synced to Goals tab</span>
          </div>

          <form onSubmit={handleSaveGoals} className="stack-sm">
            <div className="form-grid-2">
              <div className="field">
                <label htmlFor="goal-cal">Daily Calories (kcal)</label>
                <input
                  id="goal-cal"
                  type="number"
                  className="input tabular"
                  value={goals.daily_calories}
                  onChange={(e) => setGoals({ ...goals, daily_calories: Number(e.target.value) })}
                />
              </div>
              <div className="field">
                <label htmlFor="goal-wk">Weekly Workout Days</label>
                <input
                  id="goal-wk"
                  type="number"
                  min="1"
                  max="7"
                  className="input tabular"
                  value={goals.weekly_workout_days}
                  onChange={(e) =>
                    setGoals({ ...goals, weekly_workout_days: Number(e.target.value) })
                  }
                />
              </div>
            </div>

            <div className="form-grid-3">
              <div className="field">
                <label htmlFor="goal-p">Protein (g)</label>
                <input
                  id="goal-p"
                  type="number"
                  className="input tabular"
                  value={goals.protein_g}
                  onChange={(e) => setGoals({ ...goals, protein_g: Number(e.target.value) })}
                />
              </div>
              <div className="field">
                <label htmlFor="goal-c">Carbs (g)</label>
                <input
                  id="goal-c"
                  type="number"
                  className="input tabular"
                  value={goals.carbs_g}
                  onChange={(e) => setGoals({ ...goals, carbs_g: Number(e.target.value) })}
                />
              </div>
              <div className="field">
                <label htmlFor="goal-f">Fat (g)</label>
                <input
                  id="goal-f"
                  type="number"
                  className="input tabular"
                  value={goals.fat_g}
                  onChange={(e) => setGoals({ ...goals, fat_g: Number(e.target.value) })}
                />
              </div>
            </div>

            <div className="surface-inset" style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              Macro calorie check (P×4 + C×4 + F×9):{' '}
              <strong className="tabular" style={{ color: 'var(--text-primary)' }}>
                {macroKcal} kcal
              </strong>
            </div>

            <div className="form-grid-2">
              <div className="field">
                <label htmlFor="goal-w">Target Weight (kg)</label>
                <input
                  id="goal-w"
                  type="number"
                  step="0.1"
                  className="input tabular"
                  value={goals.target_weight_kg}
                  onChange={(e) =>
                    setGoals({ ...goals, target_weight_kg: Number(e.target.value) })
                  }
                />
              </div>
              <div className="field">
                <label htmlFor="goal-bf">Target Body Fat (%)</label>
                <input
                  id="goal-bf"
                  type="number"
                  step="0.1"
                  className="input tabular"
                  value={goals.target_body_fat_pct}
                  onChange={(e) =>
                    setGoals({ ...goals, target_body_fat_pct: Number(e.target.value) })
                  }
                />
              </div>
            </div>

            <button
              type="submit"
              id="save-goals-btn"
              className="btn btn-primary"
              disabled={savingGoals}
            >
              <Check size={16} />
              {savingGoals ? 'Saving...' : 'Save Goals'}
            </button>
          </form>
        </section>

        <section className="card stack-sm">
          <div className="card-header" style={{ marginBottom: 0 }}>
            <h2 className="card-title">
              <Database size={18} /> Google Sheets &amp; Gemini Connection
            </h2>
          </div>

          <div className="surface-inset stack-sm">
            <div className="row-between">
              <span style={{ fontSize: '0.84rem', fontWeight: 600 }}>Storage Mode</span>
              <span
                className={`status-chip ${data.status.storageMode === 'google-sheets' ? 'live' : 'demo'}`}
              >
                <span className="status-dot" />
                {data.status.storageMode === 'google-sheets'
                  ? 'Google Sheets Connected'
                  : 'Browser Demo Mode'}
              </span>
            </div>

            <div className="row-between">
              <span style={{ fontSize: '0.84rem', fontWeight: 600 }}>AI Meal Analysis</span>
              <span
                className={`status-chip ${data.status.aiMode === 'gemini' ? 'live' : 'demo'}`}
              >
                <Sparkles size={13} />
                {data.status.aiMode === 'gemini'
                  ? `Gemini (${data.status.geminiModel})`
                  : 'Demo Estimator'}
              </span>
            </div>

            {data.status.spreadsheetUrl && (
              <div className="row-between" style={{ fontSize: '0.82rem' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Connected Sheet</span>
                <a href={data.status.spreadsheetUrl} target="_blank" rel="noreferrer">
                  Open Google Sheet <ExternalLink size={12} style={{ verticalAlign: '-1px' }} />
                </a>
              </div>
            )}
          </div>

          <form onSubmit={handleSaveConnection} className="stack-sm">
            <div className="field">
              <label htmlFor="cfg-script-url">Google Apps Script Web App URL</label>
              <input
                id="cfg-script-url"
                type="url"
                className="input"
                placeholder="https://script.google.com/macros/s/.../exec"
                value={scriptUrl}
                onChange={(e) => setScriptUrl(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="cfg-secret-token">Secret Token (stored only in this browser)</label>
              <input
                id="cfg-secret-token"
                type="password"
                className="input"
                placeholder="Matches SECRET_TOKEN in Apps Script Properties"
                value={secretToken}
                onChange={(e) => setSecretToken(e.target.value)}
              />
            </div>

            <div className="row-wrap">
              <button
                type="submit"
                id="save-connection-btn"
                className="btn btn-primary btn-sm"
                disabled={savingConn}
              >
                <Link2 size={15} />
                {savingConn ? 'Connecting...' : 'Save & Sync'}
              </button>

              <button
                type="button"
                id="init-sheets-btn"
                className="btn btn-secondary btn-sm"
                disabled={initLoading}
                onClick={handleInitSheets}
              >
                <RefreshCw size={14} />
                {initLoading ? 'Initializing...' : 'Initialize 8 Sheet Tabs'}
              </button>

              {data.status.storageMode === 'demo' && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={async () => {
                    resetDemoStore();
                    await onReload();
                    onToast('Demo sample data reset');
                  }}
                >
                  <RotateCcw size={14} /> Reset Demo Data
                </button>
              )}
            </div>
          </form>
        </section>
      </div>

      <section className="card stack-sm">
        <div className="card-header" style={{ marginBottom: 0 }}>
          <h2 className="card-title">How to Connect Your Google Sheet + Gemini AI (2 Minutes)</h2>
        </div>

        <ol
          style={{
            margin: 0,
            paddingLeft: '1.2rem',
            fontSize: '0.88rem',
            display: 'grid',
            gap: '0.5rem',
          }}
        >
          <li>
            Create a blank <strong>Google Sheet</strong>, then open{' '}
            <code>Extensions → Apps Script</code>.
          </li>
          <li>
            Paste <code>google-apps-script/Code.gs</code> from this repository into{' '}
            <code>Code.gs</code> and save.
          </li>
          <li>
            Open <strong>Project Settings → Script Properties</strong> and add{' '}
            <code>SECRET_TOKEN</code> (your passphrase) and <code>GEMINI_API_KEY</code> (your
            Google AI Studio key — stays securely on Google&apos;s servers, never exposed in the
            browser).
          </li>
          <li>
            Click <strong>Deploy → New deployment → Web app</strong> (Execute as <code>Me</code>,
            Access <code>Anyone</code>), copy the <code>/exec</code> URL, and paste it above.
          </li>
        </ol>
      </section>
    </div>
  );
}
