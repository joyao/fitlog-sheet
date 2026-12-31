'use client';

import React, { useMemo, useState } from 'react';
import { Check, Edit3, Scale, Trash2, X } from 'lucide-react';
import { computeBodyTrend, getTodayDateString } from '@/lib/analytics';
import { clientApi } from '@/lib/client-api';
import type { BodyMetricRecord, BootstrapPayload } from '@/lib/types';
import { BodyTrendChart } from './Charts';

export function BodyMetricsTab({
  data,
  onReload,
  onToast,
}: {
  data: BootstrapPayload;
  onReload: () => Promise<void>;
  onToast: (msg: string) => void;
}) {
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
      onToast('Enter a valid weight (kg)');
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
      onToast(editingId ? 'Body metric updated' : 'Body metric logged');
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
    if (!window.confirm(`Delete body metric for ${m.date} (${m.weight_kg} kg)?`)) return;
    await clientApi.deleteBodyMetric(m.id);
    await onReload();
    onToast('Body metric deleted');
  };

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <h1>Body Weight &amp; Body Fat Trends</h1>
          <p className="page-subtitle">
            Track fasted weight, body fat %, skeletal muscle, and waist with a 7-day moving average
          </p>
        </div>
      </div>

      {latest && (
        <div className="grid-3">
          <div className="card">
            <div className="kpi-label">Latest Weight / 7-Day Avg</div>
            <div className="kpi-value">
              {latest.weight_kg.toFixed(1)}
              <span className="kpi-unit">kg</span>
            </div>
            <div className="card-meta tabular" style={{ marginTop: '0.35rem' }}>
              7d avg {latest.weight_ma7.toFixed(2)} kg · Goal {data.goals.target_weight_kg} kg
            </div>
          </div>

          <div className="card">
            <div className="kpi-label">Latest Body Fat / 7-Day Avg</div>
            <div className="kpi-value" style={{ color: 'var(--metric-bodyfat)' }}>
              {latest.body_fat_pct !== null ? latest.body_fat_pct.toFixed(1) : '—'}
              <span className="kpi-unit">%</span>
            </div>
            <div className="card-meta tabular" style={{ marginTop: '0.35rem' }}>
              7d avg {latest.body_fat_ma7 !== null ? `${latest.body_fat_ma7.toFixed(2)}%` : '—'} ·
              Goal {data.goals.target_body_fat_pct}%
            </div>
          </div>

          <div className="card">
            <div className="kpi-label">Skeletal Muscle (Latest)</div>
            <div className="kpi-value">
              {latest.muscle_kg !== null ? latest.muscle_kg.toFixed(1) : '—'}
              <span className="kpi-unit">kg</span>
            </div>
            <div className="card-meta" style={{ marginTop: '0.35rem' }}>
              Logged on {latest.date}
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
                Weight (kg)
              </button>
              <button
                type="button"
                className={`pill-btn ${chartMetric === 'bodyFat' ? 'active' : ''}`}
                onClick={() => setChartMetric('bodyFat')}
              >
                Body Fat (%)
              </button>
            </div>

            <div className="pill-group">
              {[
                { label: '14d', val: 14 },
                { label: '30d', val: 30 },
                { label: '90d', val: 90 },
                { label: 'All', val: 0 },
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
          />
        </section>

        <section className="card">
          <div className="card-header">
            <h2 className="card-title">
              <Scale size={18} /> {editingId ? 'Edit Weigh-in' : 'Log Today’s Weigh-in'}
            </h2>
            {editingId && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={resetForm}>
                <X size={15} /> Cancel
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="stack-sm">
            <div className="field">
              <label htmlFor="bm-date">Date</label>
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
                <label htmlFor="bm-weight">Weight (kg) *</label>
                <input
                  id="bm-weight"
                  type="number"
                  step="0.05"
                  min="20"
                  max="300"
                  className="input tabular"
                  placeholder="e.g. 69.8"
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="bm-bf">Body Fat (%)</label>
                <input
                  id="bm-bf"
                  type="number"
                  step="0.1"
                  min="3"
                  max="65"
                  className="input tabular"
                  placeholder="e.g. 17.0"
                  value={bodyFat}
                  onChange={(e) => setBodyFat(e.target.value)}
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div className="field">
                <label htmlFor="bm-muscle">Muscle Mass (kg)</label>
                <input
                  id="bm-muscle"
                  type="number"
                  step="0.1"
                  min="10"
                  className="input tabular"
                  placeholder="Optional, e.g. 33.9"
                  value={muscle}
                  onChange={(e) => setMuscle(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="bm-waist">Waist (cm)</label>
                <input
                  id="bm-waist"
                  type="number"
                  step="0.1"
                  min="40"
                  className="input tabular"
                  placeholder="Optional, e.g. 81.5"
                  value={waist}
                  onChange={(e) => setWaist(e.target.value)}
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="bm-notes">Notes</label>
              <input
                id="bm-notes"
                className="input"
                placeholder="e.g. Fasted morning weigh-in"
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
              {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Save Weigh-in'}
            </button>
          </form>
        </section>
      </div>

      <section className="card">
        <div className="card-header">
          <h2 className="card-title">History ({sortedDesc.length} entries)</h2>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Weight</th>
                <th>Delta</th>
                <th>Body Fat</th>
                <th>Muscle</th>
                <th>Waist</th>
                <th>Notes</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {sortedDesc.map((m, idx) => {
                const prev = sortedDesc[idx + 1];
                const diff = prev ? Math.round((m.weight_kg - prev.weight_kg) * 100) / 100 : null;
                return (
                  <tr key={m.id}>
                    <td className="mono">{m.date}</td>
                    <td className="tabular" style={{ fontWeight: 700 }}>
                      {m.weight_kg.toFixed(1)} kg
                    </td>
                    <td
                      className="tabular"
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
                    <td className="tabular">
                      {m.body_fat_pct !== null ? `${m.body_fat_pct.toFixed(1)}%` : '—'}
                    </td>
                    <td className="tabular">
                      {m.muscle_kg !== null ? `${m.muscle_kg.toFixed(1)} kg` : '—'}
                    </td>
                    <td className="tabular">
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
      </section>
    </div>
  );
}
