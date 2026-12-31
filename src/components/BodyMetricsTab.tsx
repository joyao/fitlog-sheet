'use client';

import React, { useMemo, useState } from 'react';
import { Check, Edit3, Scale, Trash2, X } from 'lucide-react';
import { computeBodyTrend, getTodayDateString } from '@/lib/analytics';
import { clientApi } from '@/lib/client-api';
import { TRANSLATIONS, type Locale } from '@/lib/i18n';
import type { BodyMetricRecord, BootstrapPayload } from '@/lib/types';
import { BodyTrendChart } from './Charts';

export function BodyMetricsTab({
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
  const tb = TRANSLATIONS[locale].body;
  const [editingId, setEditingId] = useState<string | null>(null);
  const [date, setDate] = useState(getTodayDateString());
  const [weight, setWeight] = useState('');
  const [bodyFat, setBodyFat] = useState('');
  const [muscle, setMuscle] = useState('');
  const [waist, setWaist] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const [chartMetric, setChartMetric] = useState<'weight' | 'bodyFat'>('weight');
  const [rangeDays, setRangeDays] = useState<number>(30);

  const fullTrend = useMemo(() => computeBodyTrend(data.bodyMetrics), [data.bodyMetrics]);

  const filteredTrend = useMemo(() => {
    if (rangeDays === 0) return fullTrend;
    return fullTrend.slice(-rangeDays);
  }, [fullTrend, rangeDays]);

  const sortedDesc = useMemo(
    () => [...data.bodyMetrics].sort((a, b) => b.date.localeCompare(a.date)),
    [data.bodyMetrics],
  );

  const latest = fullTrend[fullTrend.length - 1] ?? null;

  const resetForm = () => {
    setEditingId(null);
    setDate(getTodayDateString());
    setWeight('');
    setBodyFat('');
    setMuscle('');
    setWaist('');
    setNotes('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!weight || Number(weight) <= 0) {
      onToast(tb.toastInvalidWeight);
      return;
    }
    setSaving(true);
    try {
      await clientApi.saveBodyMetric({
        id: editingId ?? undefined,
        date,
        weight_kg: Number(weight),
        body_fat_pct: bodyFat.trim() ? Number(bodyFat) : null,
        muscle_kg: muscle.trim() ? Number(muscle) : null,
        waist_cm: waist.trim() ? Number(waist) : null,
        notes,
      });
      await onReload();
      resetForm();
      onToast(editingId ? tb.toastUpdated : tb.toastSaved);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to save entry');
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (m: BodyMetricRecord) => {
    setEditingId(m.id);
    setDate(m.date);
    setWeight(String(m.weight_kg));
    setBodyFat(m.body_fat_pct !== null ? String(m.body_fat_pct) : '');
    setMuscle(m.muscle_kg !== null ? String(m.muscle_kg) : '');
    setWaist(m.waist_cm !== null ? String(m.waist_cm) : '');
    setNotes(m.notes);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (m: BodyMetricRecord) => {
    if (!window.confirm(tb.confirmDelete(m.date, m.weight_kg))) return;
    await clientApi.deleteBodyMetric(m.id);
    await onReload();
    onToast(tb.toastDeleted);
  };

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <h1>{tb.title}</h1>
          <p className="page-subtitle">{tb.subtitle}</p>
        </div>
      </div>

      {latest && (
        <div className="grid-3">
          <div className="card">
            <div className="kpi-label">{tb.latestWeightCard}</div>
            <div className="kpi-value">
              {latest.weight_kg.toFixed(1)}
              <span className="kpi-unit">kg</span>
            </div>
            <div className="card-meta tabular" style={{ marginTop: '0.35rem' }}>
              {tb.avg7dPrefix} {latest.weight_ma7.toFixed(2)} kg · {tb.goalPrefix}{' '}
              {data.goals.target_weight_kg} kg
            </div>
          </div>

          <div className="card">
            <div className="kpi-label">{tb.latestBfCard}</div>
            <div className="kpi-value" style={{ color: 'var(--metric-bodyfat)' }}>
              {latest.body_fat_pct !== null ? latest.body_fat_pct.toFixed(1) : '—'}
              <span className="kpi-unit">%</span>
            </div>
            <div className="card-meta tabular" style={{ marginTop: '0.35rem' }}>
              {tb.avg7dPrefix}{' '}
              {latest.body_fat_ma7 !== null ? `${latest.body_fat_ma7.toFixed(2)}%` : '—'} ·{' '}
              {tb.goalPrefix} {data.goals.target_body_fat_pct}%
            </div>
          </div>

          <div className="card">
            <div className="kpi-label">{tb.latestMuscleCard}</div>
            <div className="kpi-value">
              {latest.muscle_kg !== null ? latest.muscle_kg.toFixed(1) : '—'}
              <span className="kpi-unit">kg</span>
            </div>
            <div className="card-meta" style={{ marginTop: '0.35rem' }}>
              {tb.loggedOn} {latest.date}
            </div>
          </div>
        </div>
      )}

      <div className="grid-main-side">
        <section className="card">
          <div className="card-header" style={{ flexWrap: 'wrap' }}>
            <div className="pill-group">
              <button
                type="button"
                className={`pill-btn ${chartMetric === 'weight' ? 'active' : ''}`}
                onClick={() => setChartMetric('weight')}
              >
                {tb.tabWeight}
              </button>
              <button
                type="button"
                className={`pill-btn ${chartMetric === 'bodyFat' ? 'active' : ''}`}
                onClick={() => setChartMetric('bodyFat')}
              >
                {tb.tabBodyFat}
              </button>
            </div>

            <div className="pill-group">
              {[
                { label: tb.range14, val: 14 },
                { label: tb.range30, val: 30 },
                { label: tb.range90, val: 90 },
                { label: tb.rangeAll, val: 0 },
              ].map((r) => (
                <button
                  key={r.val}
                  type="button"
                  className={`pill-btn ${rangeDays === r.val ? 'active' : ''}`}
                  onClick={() => setRangeDays(r.val)}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          <BodyTrendChart
            points={filteredTrend}
            metric={chartMetric}
            targetValue={
              chartMetric === 'weight'
                ? data.goals.target_weight_kg
                : data.goals.target_body_fat_pct
            }
            locale={locale}
          />
        </section>

        <section className="card">
          <div className="card-header">
            <h2 className="card-title">
              <Scale size={18} /> {editingId ? tb.editTitle : tb.newTitle}
            </h2>
            {editingId && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={resetForm}>
                <X size={15} /> {tb.cancel}
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="stack-sm">
            <div className="field">
              <label htmlFor="bm-date">{tb.date}</label>
              <input
                id="bm-date"
                type="date"
                className="input"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>

            <div className="form-grid-2">
              <div className="field">
                <label htmlFor="bm-weight">{tb.weightLabel}</label>
                <input
                  id="bm-weight"
                  type="number"
                  step="0.05"
                  min="20"
                  max="300"
                  className="input tabular"
                  placeholder={tb.weightPlaceholder}
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="bm-bf">{tb.bfLabel}</label>
                <input
                  id="bm-bf"
                  type="number"
                  step="0.1"
                  min="3"
                  max="65"
                  className="input tabular"
                  placeholder={tb.bfPlaceholder}
                  value={bodyFat}
                  onChange={(e) => setBodyFat(e.target.value)}
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div className="field">
                <label htmlFor="bm-muscle">{tb.muscleLabel}</label>
                <input
                  id="bm-muscle"
                  type="number"
                  step="0.1"
                  min="10"
                  className="input tabular"
                  placeholder={tb.musclePlaceholder}
                  value={muscle}
                  onChange={(e) => setMuscle(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="bm-waist">{tb.waistLabel}</label>
                <input
                  id="bm-waist"
                  type="number"
                  step="0.1"
                  min="40"
                  className="input tabular"
                  placeholder={tb.waistPlaceholder}
                  value={waist}
                  onChange={(e) => setWaist(e.target.value)}
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="bm-notes">{tb.notesLabel}</label>
              <input
                id="bm-notes"
                className="input"
                placeholder={tb.notesPlaceholder}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <button
              type="submit"
              id="save-body-btn"
              className="btn btn-primary"
              disabled={saving}
            >
              <Check size={16} />
              {saving ? tb.saving : editingId ? tb.saveChanges : tb.saveEntry}
            </button>
          </form>
        </section>
      </div>

      <section className="card">
        <div className="card-header">
          <h2 className="card-title">{tb.historyTitle(sortedDesc.length)}</h2>
        </div>

        <div className="table-wrap desktop-only">
          <table className="data-table">
            <thead>
              <tr>
                <th>{tb.colDate}</th>
                <th>{tb.colWeight}</th>
                <th>{tb.colDelta}</th>
                <th>{tb.colBodyFat}</th>
                <th>{tb.colMuscle}</th>
                <th>{tb.colWaist}</th>
                <th>{tb.colNotes}</th>
                <th style={{ textAlign: 'right' }}>{tb.colActions}</th>
              </tr>
            </thead>
            <tbody>
              {sortedDesc.map((m, idx) => {
                const prev = sortedDesc[idx + 1];
                const diff = prev ? Math.round((m.weight_kg - prev.weight_kg) * 100) / 100 : null;
                return (
                  <tr key={m.id}>
                    <td className="mono nowrap">{m.date}</td>
                    <td className="tabular nowrap" style={{ fontWeight: 700 }}>
                      {m.weight_kg.toFixed(1)} kg
                    </td>
                    <td
                      className="tabular nowrap"
                      style={{
                        color:
                          diff === null
                            ? 'var(--text-muted)'
                            : diff <= 0
                              ? 'var(--status-success)'
                              : 'var(--status-warning)',
                      }}
                    >
                      {diff === null ? '—' : `${diff > 0 ? '+' : ''}${diff.toFixed(2)}`}
                    </td>
                    <td className="tabular nowrap">
                      {m.body_fat_pct !== null ? `${m.body_fat_pct.toFixed(1)}%` : '—'}
                    </td>
                    <td className="tabular nowrap">
                      {m.muscle_kg !== null ? `${m.muscle_kg.toFixed(1)} kg` : '—'}
                    </td>
                    <td className="tabular nowrap">
                      {m.waist_cm !== null ? `${m.waist_cm.toFixed(1)} cm` : '—'}
                    </td>
                    <td style={{ color: 'var(--text-secondary)' }}>{m.notes || '—'}</td>
                    <td style={{ textAlign: 'right' }}>
                      <div className="row" style={{ justifyContent: 'flex-end', gap: '0.35rem' }}>
                        <button
                          type="button"
                          className="btn-icon"
                          style={{ width: 30, height: 30 }}
                          onClick={() => startEdit(m)}
                          aria-label={`Edit ${m.date}`}
                        >
                          <Edit3 size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn-icon"
                          style={{ width: 30, height: 30 }}
                          onClick={() => handleDelete(m)}
                          aria-label={`Delete ${m.date}`}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="mobile-only stack-sm">
          {sortedDesc.map((m, idx) => {
            const prev = sortedDesc[idx + 1];
            const diff = prev ? Math.round((m.weight_kg - prev.weight_kg) * 100) / 100 : null;
            return (
              <div key={m.id} className="surface-inset stack-sm" style={{ gap: '0.5rem' }}>
                <div className="row-between">
                  <div className="row" style={{ gap: '0.5rem' }}>
                    <span className="mono" style={{ fontSize: '0.82rem', fontWeight: 600 }}>
                      {m.date}
                    </span>
                    {diff !== null && (
                      <span
                        className="tag tabular"
                        style={{
                          color: diff <= 0 ? 'var(--status-success)' : 'var(--status-warning)',
                          background:
                            diff <= 0 ? 'var(--status-success-bg)' : 'var(--status-warning-bg)',
                        }}
                      >
                        {diff > 0 ? '+' : ''}
                        {diff.toFixed(2)} kg
                      </span>
                    )}
                  </div>
                  <div className="row" style={{ gap: '0.3rem' }}>
                    <button
                      type="button"
                      className="btn-icon"
                      style={{ width: 30, height: 30 }}
                      onClick={() => startEdit(m)}
                      aria-label={`Edit ${m.date}`}
                    >
                      <Edit3 size={14} />
                    </button>
                    <button
                      type="button"
                      className="btn-icon"
                      style={{ width: 30, height: 30 }}
                      onClick={() => handleDelete(m)}
                      aria-label={`Delete ${m.date}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <div className="form-grid-4" style={{ gap: '0.45rem' }}>
                  <div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                      {tb.colWeight}
                    </div>
                    <div className="tabular nowrap" style={{ fontWeight: 700, fontSize: '0.94rem' }}>
                      {m.weight_kg.toFixed(1)} kg
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                      {tb.colBodyFat}
                    </div>
                    <div className="tabular nowrap" style={{ fontWeight: 600, fontSize: '0.9rem' }}>
                      {m.body_fat_pct !== null ? `${m.body_fat_pct.toFixed(1)}%` : '—'}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                      {tb.colMuscle}
                    </div>
                    <div className="tabular nowrap" style={{ fontSize: '0.88rem' }}>
                      {m.muscle_kg !== null ? `${m.muscle_kg.toFixed(1)} kg` : '—'}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                      {tb.colWaist}
                    </div>
                    <div className="tabular nowrap" style={{ fontSize: '0.88rem' }}>
                      {m.waist_cm !== null ? `${m.waist_cm.toFixed(1)} cm` : '—'}
                    </div>
                  </div>
                </div>

                {m.notes && (
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                    {m.notes}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
