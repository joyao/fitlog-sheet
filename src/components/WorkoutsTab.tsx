'use client';

import React, { useMemo, useState } from 'react';
import {
  BookmarkPlus,
  Check,
  Dumbbell,
  Edit3,
  History,
  Plus,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  getAllExerciseNames,
  getCurrentTimeString,
  getExerciseProgressHistory,
  getLastExercisePerformance,
  getTodayDateString,
} from '@/lib/analytics';
import { clientApi } from '@/lib/client-api';
import type {
  BootstrapPayload,
  WorkoutCategory,
  WorkoutRecord,
  WorkoutRoutine,
} from '@/lib/types';
import { ExerciseProgressChart } from './Charts';
import { RestTimer } from './RestTimer';

interface DraftSetRow {
  tempId: string;
  exercise: string;
  weight_kg: string;
  reps: string;
  rpe: string;
  notes: string;
}

const CATEGORIES: Array<{ value: WorkoutCategory; label: string }> = [
  { value: 'strength', label: 'Strength' },
  { value: 'cardio', label: 'Cardio' },
  { value: 'mixed', label: 'Mixed' },
  { value: 'mobility', label: 'Mobility' },
];

function makeDraftSet(
  exercise = '',
  weight_kg = '',
  reps = '10',
  rpe = '',
  notes = '',
): DraftSetRow {
  return {
    tempId: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    exercise,
    weight_kg,
    reps,
    rpe,
    notes,
  };
}

export function WorkoutsTab({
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
  const [time, setTime] = useState(getCurrentTimeString());
  const [category, setCategory] = useState<WorkoutCategory>('strength');
  const [title, setTitle] = useState('');
  const [durationMin, setDurationMin] = useState('50');
  const [caloriesBurned, setCaloriesBurned] = useState('300');
  const [notes, setNotes] = useState('');
  const [draftSets, setDraftSets] = useState<DraftSetRow[]>([
    makeDraftSet('Barbell Bench Press', '65', '8', '8'),
  ]);
  const [saving, setSaving] = useState(false);

  const exerciseNames = useMemo(() => getAllExerciseNames(data.workouts), [data.workouts]);
  const [selectedExercise, setSelectedExercise] = useState<string>('');
  const [chartMode, setChartMode] = useState<'estimated1RM' | 'maxWeight' | 'totalVolume'>(
    'estimated1RM',
  );

  const activeChartExercise = selectedExercise || exerciseNames[0] || '';
  const exerciseHistory = useMemo(
    () => getExerciseProgressHistory(data.workouts, activeChartExercise),
    [data.workouts, activeChartExercise],
  );

  const liveVolume = useMemo(
    () =>
      Math.round(
        draftSets.reduce(
          (sum, s) => sum + (Number(s.weight_kg) || 0) * (Number(s.reps) || 0),
          0,
        ),
      ),
    [draftSets],
  );

  const sortedWorkouts = useMemo(
    () =>
      [...data.workouts].sort((a, b) =>
        `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`),
      ),
    [data.workouts],
  );

  const resetForm = () => {
    setEditingId(null);
    setDate(getTodayDateString());
    setTime(getCurrentTimeString());
    setCategory('strength');
    setTitle('');
    setDurationMin('50');
    setCaloriesBurned('300');
    setNotes('');
    setDraftSets([makeDraftSet('', '', '10', '')]);
  };

  const applyRoutine = (routine: WorkoutRoutine) => {
    setEditingId(null);
    setCategory(routine.category);
    setTitle(routine.name);
    setNotes(routine.notes);
    const rows: DraftSetRow[] = [];

    for (const ex of routine.exercises) {
      const lastSets = getLastExercisePerformance(data.workouts, ex.exercise);
      const count = Math.max(ex.default_sets, lastSets.length || ex.default_sets);
      for (let i = 0; i < count; i++) {
        const ref = lastSets[i] ?? lastSets[lastSets.length - 1];
        rows.push(
          makeDraftSet(
            ex.exercise,
            String(ref ? ref.weight_kg : ex.default_weight_kg),
            String(ref ? ref.reps : ex.default_reps),
            ref?.rpe ? String(ref.rpe) : '',
          ),
        );
      }
    }

    setDraftSets(rows.length > 0 ? rows : [makeDraftSet('', '', '10', '')]);
    onToast(`Loaded "${routine.name}" with your previous working weights`);
  };

  const fillLastWeightForRow = (index: number, exerciseName: string) => {
    const lastSets = getLastExercisePerformance(data.workouts, exerciseName);
    if (lastSets.length === 0) {
      onToast(`No previous logs found for "${exerciseName}"`);
      return;
    }
    const latest = lastSets[lastSets.length - 1];
    setDraftSets((prev) =>
      prev.map((row, i) =>
        i === index
          ? {
              ...row,
              weight_kg: String(latest.weight_kg),
              reps: String(latest.reps),
              rpe: latest.rpe ? String(latest.rpe) : row.rpe,
            }
          : row,
      ),
    );
    onToast(`Filled last "${exerciseName}": ${latest.weight_kg}kg × ${latest.reps}`);
  };

  const duplicateSetRow = (index: number) => {
    const target = draftSets[index];
    const copy = makeDraftSet(target.exercise, target.weight_kg, target.reps, target.rpe, '');
    setDraftSets((prev) => [...prev.slice(0, index + 1), copy, ...prev.slice(index + 1)]);
  };

  const handleSaveWorkout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      onToast('Enter a workout title (e.g. Push Day or 5K Run)');
      return;
    }
    setSaving(true);
    try {
      const setsPayload =
        category === 'cardio'
          ? []
          : draftSets
              .filter((s) => s.exercise.trim())
              .map((s) => ({
                exercise: s.exercise.trim(),
                weight_kg: Number(s.weight_kg) || 0,
                reps: Number(s.reps) || 0,
                rpe: s.rpe.trim() ? Number(s.rpe) : null,
                notes: s.notes,
              }));

      await clientApi.saveWorkout({
        id: editingId ?? undefined,
        date,
        time,
        category,
        title: title.trim(),
        duration_min: Number(durationMin) || 0,
        calories_burned: Number(caloriesBurned) || 0,
        notes,
        sets: setsPayload,
      });
      await onReload();
      resetForm();
      onToast(editingId ? 'Workout updated' : 'Workout & sets saved');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to save workout');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAsRoutine = async () => {
    if (!title.trim()) {
      onToast('Enter a workout title before saving as a template');
      return;
    }
    const grouped = new Map<string, { count: number; reps: number; weight: number }>();
    for (const s of draftSets) {
      const ex = s.exercise.trim();
      if (!ex) continue;
      const prev = grouped.get(ex);
      grouped.set(ex, {
        count: (prev?.count ?? 0) + 1,
        reps: Number(s.reps) || prev?.reps || 10,
        weight: Number(s.weight_kg) || prev?.weight || 0,
      });
    }
    const exercises = Array.from(grouped.entries()).map(([exercise, v]) => ({
      exercise,
      default_sets: v.count,
      default_reps: v.reps,
      default_weight_kg: v.weight,
    }));

    try {
      await clientApi.addWorkoutRoutine({
        name: title.trim(),
        category,
        exercises,
        notes,
      });
      await onReload();
      onToast(`Saved "${title.trim()}" to workout routines`);
    } catch {
      onToast('Failed to save routine template');
    }
  };

  const startEditWorkout = (w: WorkoutRecord) => {
    setEditingId(w.id);
    setDate(w.date);
    setTime(w.time);
    setCategory(w.category);
    setTitle(w.title);
    setDurationMin(String(w.duration_min));
    setCaloriesBurned(String(w.calories_burned));
    setNotes(w.notes);
    setDraftSets(
      w.sets.length > 0
        ? w.sets.map((s) =>
            makeDraftSet(
              s.exercise,
              String(s.weight_kg),
              String(s.reps),
              s.rpe !== null ? String(s.rpe) : '',
              s.notes,
            ),
          )
        : [makeDraftSet('', '', '10', '')],
    );
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteWorkout = async (w: WorkoutRecord) => {
    if (!window.confirm(`Delete "${w.title}" and all associated sets?`)) return;
    await clientApi.deleteWorkout(w.id);
    await onReload();
    onToast('Workout and sets deleted');
  };

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <h1>Workouts &amp; Strength Sets</h1>
          <p className="page-subtitle">
            Normalized into Workouts (overview) and WorkoutSets (per-set details) with previous-weight auto-fill
          </p>
        </div>
      </div>

      <section className="card">
        <div className="card-header" style={{ marginBottom: '0.75rem' }}>
          <h2 className="card-title">Routine Templates (Auto-Fill Last Weights)</h2>
          <span className="card-meta">{data.workoutRoutines.length} routines</span>
        </div>
        <div className="grid-3">
          {data.workoutRoutines.map((r) => (
            <div
              key={r.id}
              className="surface-inset stack-sm"
              style={{ justifyContent: 'space-between' }}
            >
              <div>
                <div style={{ fontWeight: 650, fontSize: '0.94rem' }}>{r.name}</div>
                <div
                  style={{
                    fontSize: '0.78rem',
                    color: 'var(--text-secondary)',
                    marginTop: '0.25rem',
                  }}
                >
                  {r.exercises.map((e) => e.exercise).join(' · ') || 'Custom routine'}
                </div>
              </div>
              <div className="row-between">
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => applyRoutine(r)}
                >
                  Load Routine
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={async () => {
                    await clientApi.deleteWorkoutRoutine(r.id);
                    await onReload();
                    onToast('Routine removed');
                  }}
                  aria-label={`Delete routine ${r.name}`}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="grid-main-side">
        <section className="card">
          <div className="card-header">
            <h2 className="card-title">
              <Dumbbell size={18} /> {editingId ? 'Edit Workout' : 'Log Workout Session'}
            </h2>
            {editingId && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={resetForm}>
                <X size={15} /> Cancel
              </button>
            )}
          </div>

          <form onSubmit={handleSaveWorkout} className="stack-sm">
            <div className="pill-group">
              {CATEGORIES.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  className={`pill-btn ${category === c.value ? 'active' : ''}`}
                  onClick={() => setCategory(c.value)}
                >
                  {c.label}
                </button>
              ))}
            </div>

            <div className="field">
              <label htmlFor="wk-title">Session Title</label>
              <input
                id="wk-title"
                className="input"
                placeholder="e.g. Push Day — Chest & Shoulders / Zone 2 5K Run"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div className="form-grid-4">
              <div className="field">
                <label htmlFor="wk-date">Date</label>
                <input
                  id="wk-date"
                  type="date"
                  className="input"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="wk-time">Time</label>
                <input
                  id="wk-time"
                  type="time"
                  className="input"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="wk-dur">Duration (min)</label>
                <input
                  id="wk-dur"
                  type="number"
                  min="1"
                  className="input tabular"
                  value={durationMin}
                  onChange={(e) => setDurationMin(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="wk-burn">Est. Burn (kcal)</label>
                <input
                  id="wk-burn"
                  type="number"
                  min="0"
                  className="input tabular"
                  value={caloriesBurned}
                  onChange={(e) => setCaloriesBurned(e.target.value)}
                />
              </div>
            </div>

            {category !== 'cardio' && (
              <div className="surface-inset stack-sm">
                <div className="row-between">
                  <strong style={{ fontSize: '0.88rem' }}>Strength Sets (WorkoutSets)</strong>
                  <span className="tag tag-accent tabular">Volume {liveVolume} kg</span>
                </div>

                <datalist id="known-exercises-list">
                  {exerciseNames.map((ex) => (
                    <option key={ex} value={ex} />
                  ))}
                </datalist>

                <div className="stack-sm">
                  {draftSets.map((row, idx) => {
                    const last = getLastExercisePerformance(data.workouts, row.exercise);
                    const lastLatest = last[last.length - 1];
                    return (
                      <div
                        key={row.tempId}
                        style={{
                          paddingBottom: '0.65rem',
                          borderBottom:
                            idx === draftSets.length - 1
                              ? 'none'
                              : '1px solid var(--border-subtle)',
                        }}
                      >
                        <div className="form-grid-4" style={{ alignItems: 'end', gap: '0.5rem' }}>
                          <div className="field" style={{ gridColumn: 'span 2' }}>
                            <label>Exercise</label>
                            <input
                              list="known-exercises-list"
                              className="input"
                              placeholder="e.g. Barbell Bench Press"
                              value={row.exercise}
                              onChange={(e) => {
                                const val = e.target.value;
                                setDraftSets((prev) =>
                                  prev.map((r, i) => (i === idx ? { ...r, exercise: val } : r)),
                                );
                              }}
                            />
                          </div>
                          <div className="field">
                            <label>Weight (kg)</label>
                            <input
                              type="number"
                              step="0.5"
                              min="0"
                              className="input tabular"
                              value={row.weight_kg}
                              onChange={(e) =>
                                setDraftSets((prev) =>
                                  prev.map((r, i) =>
                                    i === idx ? { ...r, weight_kg: e.target.value } : r,
                                  ),
                                )
                              }
                            />
                          </div>
                          <div className="field">
                            <label>Reps</label>
                            <input
                              type="number"
                              min="1"
                              className="input tabular"
                              value={row.reps}
                              onChange={(e) =>
                                setDraftSets((prev) =>
                                  prev.map((r, i) =>
                                    i === idx ? { ...r, reps: e.target.value } : r,
                                  ),
                                )
                              }
                            />
                          </div>
                        </div>

                        <div
                          className="row-between"
                          style={{ marginTop: '0.45rem', flexWrap: 'wrap' }}
                        >
                          <div className="row-wrap" style={{ gap: '0.4rem' }}>
                            <input
                              type="number"
                              step="0.5"
                              min="1"
                              max="10"
                              className="input tabular"
                              style={{ width: 84, padding: '0.28rem 0.5rem', fontSize: '0.78rem' }}
                              placeholder="RPE"
                              value={row.rpe}
                              onChange={(e) =>
                                setDraftSets((prev) =>
                                  prev.map((r, i) =>
                                    i === idx ? { ...r, rpe: e.target.value } : r,
                                  ),
                                )
                              }
                            />
                            {lastLatest && (
                              <button
                                type="button"
                                className="chip-btn"
                                onClick={() => fillLastWeightForRow(idx, row.exercise)}
                              >
                                <History size={12} style={{ verticalAlign: '-2px', marginRight: 3 }} />
                                Last: {lastLatest.weight_kg}kg×{lastLatest.reps}
                              </button>
                            )}
                          </div>

                          <div className="row" style={{ gap: '0.35rem' }}>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => duplicateSetRow(idx)}
                            >
                              + Add Set
                            </button>
                            {draftSets.length > 1 && (
                              <button
                                type="button"
                                className="btn-icon"
                                style={{ width: 30, height: 30 }}
                                onClick={() =>
                                  setDraftSets((prev) => prev.filter((_, i) => i !== idx))
                                }
                                aria-label="Remove set"
                              >
                                <Trash2 size={14} />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ alignSelf: 'flex-start' }}
                  onClick={() => setDraftSets((prev) => [...prev, makeDraftSet('', '', '10', '')])}
                >
                  <Plus size={15} /> Add Exercise
                </button>
              </div>
            )}

            <div className="field">
              <label htmlFor="wk-notes">Session Notes</label>
              <input
                id="wk-notes"
                className="input"
                placeholder="Optional energy, form cues, or PR notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <div className="row-between" style={{ flexWrap: 'wrap' }}>
              {category !== 'cardio' ? (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleSaveAsRoutine}
                >
                  <BookmarkPlus size={15} /> Save as Routine
                </button>
              ) : (
                <span />
              )}

              <button
                type="submit"
                id="save-workout-btn"
                className="btn btn-primary"
                disabled={saving}
              >
                <Check size={16} />
                {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Save Workout'}
              </button>
            </div>
          </form>
        </section>

        <div className="stack">
          <RestTimer />

          <section className="card">
            <div className="card-header">
              <h2 className="card-title">
                <TrendingUp size={17} /> Exercise Progression
              </h2>
            </div>

            <div className="stack-sm">
              <div className="form-grid-2">
                <select
                  className="select"
                  value={activeChartExercise}
                  onChange={(e) => setSelectedExercise(e.target.value)}
                >
                  {exerciseNames.length === 0 ? (
                    <option value="">No exercises logged</option>
                  ) : (
                    exerciseNames.map((ex) => (
                      <option key={ex} value={ex}>
                        {ex}
                      </option>
                    ))
                  )}
                </select>

                <select
                  className="select"
                  value={chartMode}
                  onChange={(e) =>
                    setChartMode(e.target.value as 'estimated1RM' | 'maxWeight' | 'totalVolume')
                  }
                >
                  <option value="estimated1RM">Est. 1RM (kg)</option>
                  <option value="maxWeight">Max Weight (kg)</option>
                  <option value="totalVolume">Session Volume (kg)</option>
                </select>
              </div>

              <ExerciseProgressChart points={exerciseHistory} mode={chartMode} />
            </div>
          </section>
        </div>
      </div>

      <section className="card">
        <div className="card-header">
          <h2 className="card-title">Workout History ({sortedWorkouts.length})</h2>
        </div>

        {sortedWorkouts.length === 0 ? (
          <div className="surface-inset" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
            No workouts logged yet.
          </div>
        ) : (
          <div>
            {sortedWorkouts.map((w) => {
              const vol = Math.round(w.sets.reduce((s, x) => s + x.weight_kg * x.reps, 0));
              return (
                <div
                  key={w.id}
                  className="list-item"
                  style={{ flexDirection: 'column', gap: '0.6rem' }}
                >
                  <div className="row-between" style={{ width: '100%' }}>
                    <div>
                      <div className="row-wrap" style={{ gap: '0.45rem' }}>
                        <span className="tag tag-accent">
                          {CATEGORIES.find((c) => c.value === w.category)?.label || w.category}
                        </span>
                        <span className="mono" style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          {w.date} {w.time}
                        </span>
                        <strong>{w.title}</strong>
                      </div>
                      <div
                        className="tabular"
                        style={{
                          fontSize: '0.82rem',
                          color: 'var(--text-secondary)',
                          marginTop: '0.2rem',
                        }}
                      >
                        {w.duration_min} min · {w.calories_burned} kcal
                        {w.sets.length > 0 && ` · ${w.sets.length} sets · ${vol} kg vol`}
                      </div>
                    </div>

                    <div className="row" style={{ gap: '0.35rem' }}>
                      <button
                        type="button"
                        className="btn-icon"
                        onClick={() => startEditWorkout(w)}
                        aria-label={`Edit ${w.title}`}
                      >
                        <Edit3 size={15} />
                      </button>
                      <button
                        type="button"
                        className="btn-icon"
                        onClick={() => handleDeleteWorkout(w)}
                        aria-label={`Delete ${w.title}`}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>

                  {w.sets.length > 0 && (
                    <div className="table-wrap" style={{ width: '100%' }}>
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th>Exercise</th>
                            <th>Set</th>
                            <th>Weight</th>
                            <th>Reps</th>
                            <th>RPE</th>
                            <th>Notes</th>
                          </tr>
                        </thead>
                        <tbody>
                          {w.sets.map((s) => (
                            <tr key={s.id}>
                              <td style={{ fontWeight: 600 }}>{s.exercise}</td>
                              <td className="mono">#{s.set_no}</td>
                              <td className="tabular">{s.weight_kg} kg</td>
                              <td className="tabular">{s.reps}</td>
                              <td className="tabular">{s.rpe ?? '—'}</td>
                              <td style={{ color: 'var(--text-muted)' }}>{s.notes || '—'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {w.notes && (
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      Notes: {w.notes}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
