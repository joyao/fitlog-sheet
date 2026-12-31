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
import { TRANSLATIONS, type Locale } from '@/lib/i18n';
import type { BootstrapPayload, GoalsConfig } from '@/lib/types';

export function SettingsTab({
  data,
  locale,
  onReload,
  onToast,
}: {
  data: BootstrapPayload;
  locale: Locale;
  onReload: () => Promise<void>;
  onToast: (msg: string) => void;
}) {
  const t = TRANSLATIONS[locale];
  const ts = t.settings;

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
      onToast(ts.toastGoalsSaved);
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
      onToast(scriptUrl.trim() ? ts.toastConnected : ts.toastBackToDemo);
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
          <h1>{ts.title}</h1>
          <p className="page-subtitle">{ts.subtitle}</p>
        </div>
      </div>

      {data.status.sheetsError && (
        <div className="banner banner-danger">
          <strong>{ts.errorPrefix}</strong>
          <span>{data.status.sheetsError}</span>
        </div>
      )}

      <div className="grid-2">
        <section className="card">
          <div className="card-header">
            <h2 className="card-title">
              <Target size={18} /> {ts.goalsTitle}
            </h2>
            <span className="card-meta">{ts.goalsMeta}</span>
          </div>

          <form onSubmit={handleSaveGoals} className="stack-sm">
            <div className="form-grid-2">
              <div className="field">
                <label htmlFor="goal-cal">{ts.dailyCal}</label>
                <input
                  id="goal-cal"
                  type="number"
                  className="input tabular"
                  value={goals.daily_calories}
                  onChange={(e) => setGoals({ ...goals, daily_calories: Number(e.target.value) })}
                />
              </div>
              <div className="field">
                <label htmlFor="goal-wk">{ts.weeklyDays}</label>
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

            <div className="macro-inputs-3">
              <div className="field">
                <label htmlFor="goal-p">{ts.protein}</label>
                <input
                  id="goal-p"
                  type="number"
                  className="input tabular"
                  value={goals.protein_g}
                  onChange={(e) => setGoals({ ...goals, protein_g: Number(e.target.value) })}
                />
              </div>
              <div className="field">
                <label htmlFor="goal-c">{ts.carbs}</label>
                <input
                  id="goal-c"
                  type="number"
                  className="input tabular"
                  value={goals.carbs_g}
                  onChange={(e) => setGoals({ ...goals, carbs_g: Number(e.target.value) })}
                />
              </div>
              <div className="field">
                <label htmlFor="goal-f">{ts.fat}</label>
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
              {ts.macroCheck}{' '}
              <strong className="tabular" style={{ color: 'var(--text-primary)' }}>
                {macroKcal} kcal
              </strong>
            </div>

            <div className="form-grid-2">
              <div className="field">
                <label htmlFor="goal-w">{ts.targetWeight}</label>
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
                <label htmlFor="goal-bf">{ts.targetBf}</label>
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
              {savingGoals ? ts.saving : ts.saveGoals}
            </button>
          </form>
        </section>

        <section className="card stack-sm">
          <div className="card-header" style={{ marginBottom: 0 }}>
            <h2 className="card-title">
              <Database size={18} /> {ts.connTitle}
            </h2>
          </div>

          <div className="surface-inset stack-sm">
            <div className="row-between">
              <span style={{ fontSize: '0.84rem', fontWeight: 600 }}>{ts.storageMode}</span>
              <span
                className={`status-chip ${data.status.storageMode === 'google-sheets' ? 'live' : 'demo'}`}
              >
                <span className="status-dot" />
                {data.status.storageMode === 'google-sheets'
                  ? t.status.sheetsConnected
                  : t.status.browserDemo}
              </span>
            </div>

            <div className="row-between">
              <span style={{ fontSize: '0.84rem', fontWeight: 600 }}>{ts.aiMode}</span>
              <span
                className={`status-chip ${data.status.aiMode === 'gemini' ? 'live' : 'demo'}`}
              >
                <Sparkles size={13} />
                {data.status.aiMode === 'gemini'
                  ? `${t.status.gemini} (${data.status.geminiModel})`
                  : t.status.demoEstimator}
              </span>
            </div>

            {data.status.spreadsheetUrl && (
              <div className="row-between" style={{ fontSize: '0.82rem' }}>
                <span style={{ color: 'var(--text-secondary)' }}>{ts.connectedSheet}</span>
                <a href={data.status.spreadsheetUrl} target="_blank" rel="noreferrer">
                  {ts.openSheet} <ExternalLink size={12} style={{ verticalAlign: '-1px' }} />
                </a>
              </div>
            )}
          </div>

          <form onSubmit={handleSaveConnection} className="stack-sm">
            <div className="field">
              <label htmlFor="cfg-script-url">{ts.scriptUrlLabel}</label>
              <input
                id="cfg-script-url"
                type="url"
                className="input"
                placeholder={ts.scriptUrlPlaceholder}
                value={scriptUrl}
                onChange={(e) => setScriptUrl(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="cfg-secret-token">{ts.tokenLabel}</label>
              <input
                id="cfg-secret-token"
                type="password"
                className="input"
                placeholder={ts.tokenPlaceholder}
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
                {savingConn ? ts.connecting : ts.saveSyncBtn}
              </button>

              <button
                type="button"
                id="init-sheets-btn"
                className="btn btn-secondary btn-sm"
                disabled={initLoading}
                onClick={handleInitSheets}
              >
                <RefreshCw size={14} />
                {initLoading ? ts.initializing : ts.initTabsBtn}
              </button>

              {data.status.storageMode === 'demo' && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={async () => {
                    resetDemoStore();
                    await onReload();
                    onToast(ts.toastDemoReset);
                  }}
                >
                  <RotateCcw size={14} /> {ts.resetDemoBtn}
                </button>
              )}
            </div>
          </form>
        </section>
      </div>

      <section className="card stack-sm">
        <div className="card-header" style={{ marginBottom: 0 }}>
          <h2 className="card-title">{ts.guideTitle}</h2>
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
          <li>{ts.guideStep1}</li>
          <li>{ts.guideStep2}</li>
          <li>{ts.guideStep3}</li>
          <li>{ts.guideStep4}</li>
        </ol>
      </section>
    </div>
  );
}
