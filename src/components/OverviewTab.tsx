'use client';

import React from 'react';
import {
  Camera,
  Dumbbell,
  Flame,
  Scale,
  TrendingDown,
  TrendingUp,
  Utensils,
} from 'lucide-react';
import {
  computeBodyTrend,
  getDailyNutrition,
  getRecentCalorieSeries,
  getTodayDateString,
  getWeeklyWorkoutSummary,
} from '@/lib/analytics';
import { resolvePhotoSrc } from '@/lib/client-api';
import type { BootstrapPayload } from '@/lib/types';
import { BodyTrendChart, CalorieRing, WeeklyCaloriesChart } from './Charts';

const MEAL_TYPE_LABELS: Record<string, string> = {
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  dinner: 'Dinner',
  snack: 'Snack',
};

export function OverviewTab({
  data,
  onNavigate,
}: {
  data: BootstrapPayload;
  onNavigate: (tab: 'overview' | 'meals' | 'workouts' | 'body' | 'settings') => void;
}) {
  const today = getTodayDateString();
  const todayNutrition = getDailyNutrition(data.meals, today);
  const todayBurn = data.workouts
    .filter((w) => w.date === today)
    .reduce((sum, w) => sum + (w.calories_burned || 0), 0);

  const weeklyWorkout = getWeeklyWorkoutSummary(data.workouts);
  const bodyTrend = computeBodyTrend(data.bodyMetrics);
  const latestBody = bodyTrend[bodyTrend.length - 1] ?? null;
  const prevBody =
    bodyTrend.length >= 8 ? bodyTrend[bodyTrend.length - 8] : bodyTrend[0] ?? null;
  const weightDelta7d =
    latestBody && prevBody
      ? Math.round((latestBody.weight_ma7 - prevBody.weight_ma7) * 100) / 100
      : null;

  const recentCalories = getRecentCalorieSeries(data.meals, data.workouts, 7);
  const todayMeals = data.meals
    .filter((m) => m.date === today)
    .sort((a, b) => a.time.localeCompare(b.time));

  const macros = [
    {
      label: 'Protein',
      current: todayNutrition.protein_g,
      target: data.goals.protein_g,
      color: 'var(--macro-protein)',
    },
    {
      label: 'Carbs',
      current: todayNutrition.carbs_g,
      target: data.goals.carbs_g,
      color: 'var(--macro-carbs)',
    },
    {
      label: 'Fat',
      current: todayNutrition.fat_g,
      target: data.goals.fat_g,
      color: 'var(--macro-fat)',
    },
  ];

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <h1>Daily Health Overview</h1>
          <p className="page-subtitle">
            {today} ·{' '}
            {data.status.storageMode === 'google-sheets'
              ? 'Synced live with your Google Sheet'
              : 'Interactive Demo Mode (saved in browser)'}
          </p>
        </div>
        <div className="row-wrap">
          <button
            type="button"
            id="quick-log-meal-btn"
            className="btn btn-primary"
            onClick={() => onNavigate('meals')}
          >
            <Camera size={16} /> Log Meal / AI Photo
          </button>
          <button
            type="button"
            id="quick-log-workout-btn"
            className="btn btn-secondary"
            onClick={() => onNavigate('workouts')}
          >
            <Dumbbell size={16} /> Log Workout
          </button>
          <button
            type="button"
            id="quick-log-body-btn"
            className="btn btn-secondary"
            onClick={() => onNavigate('body')}
          >
            <Scale size={16} /> Log Weigh-in
          </button>
        </div>
      </div>

      <div className="grid-main-side">
        <section className="card">
          <div className="card-header">
            <h2 className="card-title">
              <Utensils size={18} /> Today&apos;s Nutrition &amp; Macros
            </h2>
            <span className="card-meta tabular">
              {todayNutrition.calories} / {data.goals.daily_calories} kcal
            </span>
          </div>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: '1.5rem',
            }}
          >
            <CalorieRing
              consumed={todayNutrition.calories}
              target={data.goals.daily_calories}
              burned={todayBurn}
            />

            <div className="stack-sm" style={{ flex: 1, minWidth: 210 }}>
              {macros.map((m) => {
                const pct =
                  m.target > 0 ? Math.min(100, Math.round((m.current / m.target) * 100)) : 0;
                return (
                  <div key={m.label} className="macro-row">
                    <div className="macro-head">
                      <span style={{ fontWeight: 600 }}>{m.label}</span>
                      <span className="tabular" style={{ color: 'var(--text-secondary)' }}>
                        <strong style={{ color: 'var(--text-primary)' }}>{m.current}g</strong> /{' '}
                        {m.target}g ({pct}%)
                      </span>
                    </div>
                    <div className="progress-track">
                      <div
                        className="progress-fill"
                        style={{ width: `${pct}%`, background: m.color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <div className="stack">
          <section className="card">
            <div className="card-header" style={{ marginBottom: '0.65rem' }}>
              <h2 className="card-title">
                <Scale size={18} /> Body Trend (7-Day Avg)
              </h2>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => onNavigate('body')}
              >
                Details →
              </button>
            </div>
            {latestBody ? (
              <div className="form-grid-2">
                <div>
                  <div className="kpi-label">7-Day Moving Avg</div>
                  <div className="kpi-value">
                    {latestBody.weight_ma7.toFixed(1)}
                    <span className="kpi-unit">kg</span>
                  </div>
                  <div
                    className="row"
                    style={{ marginTop: '0.35rem', fontSize: '0.78rem', gap: '0.35rem' }}
                  >
                    {weightDelta7d !== null && (
                      <span
                        className="tag"
                        style={{
                          color:
                            weightDelta7d <= 0
                              ? 'var(--status-success)'
                              : 'var(--status-warning)',
                          background:
                            weightDelta7d <= 0
                              ? 'var(--status-success-bg)'
                              : 'var(--status-warning-bg)',
                        }}
                      >
                        {weightDelta7d <= 0 ? (
                          <TrendingDown size={13} />
                        ) : (
                          <TrendingUp size={13} />
                        )}
                        {weightDelta7d > 0 ? '+' : ''}
                        {weightDelta7d.toFixed(2)} kg
                      </span>
                    )}
                    <span style={{ color: 'var(--text-muted)' }}>
                      Goal {data.goals.target_weight_kg} kg
                    </span>
                  </div>
                </div>

                <div>
                  <div className="kpi-label">Latest Body Fat</div>
                  <div className="kpi-value">
                    {latestBody.body_fat_pct !== null
                      ? latestBody.body_fat_pct.toFixed(1)
                      : '—'}
                    <span className="kpi-unit">%</span>
                  </div>
                  <div
                    style={{
                      marginTop: '0.35rem',
                      fontSize: '0.78rem',
                      color: 'var(--text-muted)',
                    }}
                  >
                    Goal {data.goals.target_body_fat_pct}% · {latestBody.date.slice(5)}
                  </div>
                </div>
              </div>
            ) : (
              <p className="card-meta">No weigh-ins logged yet.</p>
            )}
          </section>

          <section className="card">
            <div className="card-header" style={{ marginBottom: '0.65rem' }}>
              <h2 className="card-title">
                <Flame size={18} /> Last 7 Days Training
              </h2>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => onNavigate('workouts')}
              >
                Train →
              </button>
            </div>
            <div className="form-grid-3">
              <div>
                <div className="kpi-label">Active Days</div>
                <div className="kpi-value" style={{ fontSize: '1.5rem' }}>
                  {weeklyWorkout.uniqueDays}
                  <span className="kpi-unit">/ {data.goals.weekly_workout_days}d</span>
                </div>
              </div>
              <div>
                <div className="kpi-label">Burned</div>
                <div className="kpi-value" style={{ fontSize: '1.5rem' }}>
                  {weeklyWorkout.totalBurned}
                  <span className="kpi-unit">kcal</span>
                </div>
              </div>
              <div>
                <div className="kpi-label">Volume</div>
                <div className="kpi-value" style={{ fontSize: '1.5rem' }}>
                  {weeklyWorkout.totalVolume > 1000
                    ? `${(weeklyWorkout.totalVolume / 1000).toFixed(1)}t`
                    : `${weeklyWorkout.totalVolume}`}
                  {weeklyWorkout.totalVolume <= 1000 && <span className="kpi-unit">kg</span>}
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>

      <div className="grid-2">
        <section className="card">
          <div className="card-header">
            <h2 className="card-title">7-Day Calorie Intake vs Burn</h2>
            <span className="card-meta">Green: Intake · Orange: Workout Burn</span>
          </div>
          <WeeklyCaloriesChart
            data={recentCalories}
            targetCalories={data.goals.daily_calories}
          />
        </section>

        <section className="card">
          <div className="card-header">
            <h2 className="card-title">Weight Trend (14 Days + 7-Day Avg)</h2>
            <span className="card-meta">Smooths out daily water fluctuations</span>
          </div>
          <BodyTrendChart
            points={bodyTrend.slice(-14)}
            metric="weight"
            targetValue={data.goals.target_weight_kg}
          />
        </section>
      </div>

      <section className="card">
        <div className="card-header">
          <h2 className="card-title">Today&apos;s Meal Timeline ({todayMeals.length})</h2>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onNavigate('meals')}
          >
            Manage Meals
          </button>
        </div>

        {todayMeals.length === 0 ? (
          <div className="surface-inset" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
            No meals logged today yet. Tap &quot;Log Meal / AI Photo&quot; above to get started.
          </div>
        ) : (
          <div>
            {todayMeals.map((meal) => (
              <div key={meal.id} className="list-item">
                <div className="row" style={{ alignItems: 'flex-start', flex: 1, minWidth: 0 }}>
                  {meal.photo_ref && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={resolvePhotoSrc(meal.photo_ref)}
                      alt={meal.name}
                      className="meal-thumb"
                    />
                  )}
                  <div style={{ minWidth: 0 }}>
                    <div className="row-wrap" style={{ gap: '0.4rem', marginBottom: '0.2rem' }}>
                      <span className="tag tag-accent">
                        {MEAL_TYPE_LABELS[meal.meal_type] || meal.meal_type}
                      </span>
                      <span className="mono" style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        {meal.time}
                      </span>
                      <strong style={{ fontSize: '0.96rem' }}>{meal.name}</strong>
                    </div>
                    <div className="tabular" style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                      Protein <strong>{meal.protein_g}g</strong> · Carbs{' '}
                      <strong>{meal.carbs_g}g</strong> · Fat <strong>{meal.fat_g}g</strong>
                    </div>
                    {meal.notes && (
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                        {meal.notes}
                      </div>
                    )}
                  </div>
                </div>
                <div className="tabular" style={{ textAlign: 'right', flexShrink: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: '1.08rem' }}>{meal.calories}</div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>kcal</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
