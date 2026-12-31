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
import { TRANSLATIONS, type Locale } from '@/lib/i18n';
import type { BootstrapPayload } from '@/lib/types';
import { BodyTrendChart, CalorieRing, WeeklyCaloriesChart } from './Charts';

export function OverviewTab({
  data,
  locale,
  onNavigate,
}: {
  data: BootstrapPayload;
  locale: Locale;
  onNavigate: (tab: 'overview' | 'meals' | 'workouts' | 'body' | 'settings') => void;
}) {
  const t = TRANSLATIONS[locale];
  const to = t.overview;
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
      label: to.protein,
      current: todayNutrition.protein_g,
      target: data.goals.protein_g,
      color: 'var(--macro-protein)',
    },
    {
      label: to.carbs,
      current: todayNutrition.carbs_g,
      target: data.goals.carbs_g,
      color: 'var(--macro-carbs)',
    },
    {
      label: to.fat,
      current: todayNutrition.fat_g,
      target: data.goals.fat_g,
      color: 'var(--macro-fat)',
    },
  ];

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <h1>{to.title}</h1>
          <p className="page-subtitle">
            {today} ·{' '}
            {data.status.storageMode === 'google-sheets' ? to.subtitleSheets : to.subtitleDemo}
          </p>
        </div>
        <div className="quick-actions">
          <button
            type="button"
            id="quick-log-meal-btn"
            className="btn btn-primary quick-actions-primary"
            onClick={() => onNavigate('meals')}
          >
            <Camera size={16} /> {to.quickMeal}
          </button>
          <button
            type="button"
            id="quick-log-workout-btn"
            className="btn btn-secondary"
            onClick={() => onNavigate('workouts')}
          >
            <Dumbbell size={16} /> {to.quickWorkout}
          </button>
          <button
            type="button"
            id="quick-log-body-btn"
            className="btn btn-secondary"
            onClick={() => onNavigate('body')}
          >
            <Scale size={16} /> {to.quickBody}
          </button>
        </div>
      </div>

      <div className="grid-main-side">
        <section className="card">
          <div className="card-header">
            <h2 className="card-title">
              <Utensils size={18} /> {to.nutritionTitle}
            </h2>
            <span className="card-meta tabular">
              {todayNutrition.calories} / {data.goals.daily_calories} kcal
            </span>
          </div>

          <div className="nutrition-body">
            <CalorieRing
              consumed={todayNutrition.calories}
              target={data.goals.daily_calories}
              burned={todayBurn}
              locale={locale}
            />

            <div className="stack-sm" style={{ flex: 1, minWidth: 0, width: '100%' }}>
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
                <Scale size={18} /> {to.bodyTrendTitle}
              </h2>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => onNavigate('body')}
              >
                {to.details}
              </button>
            </div>
            {latestBody ? (
              <div className="form-grid-2">
                <div>
                  <div className="kpi-label">{to.movingAvgLabel}</div>
                  <div className="kpi-value">
                    {latestBody.weight_ma7.toFixed(1)}
                    <span className="kpi-unit">kg</span>
                  </div>
                  <div
                    className="row"
                    style={{ marginTop: '0.35rem', fontSize: '0.78rem', gap: '0.35rem', flexWrap: 'wrap' }}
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
                      {to.goal} {data.goals.target_weight_kg} kg
                    </span>
                  </div>
                </div>

                <div>
                  <div className="kpi-label">{to.latestBodyFat}</div>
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
                    {to.goal} {data.goals.target_body_fat_pct}% · {latestBody.date.slice(5)}
                  </div>
                </div>
              </div>
            ) : (
              <p className="card-meta">{to.noWeighIns}</p>
            )}
          </section>

          <section className="card">
            <div className="card-header" style={{ marginBottom: '0.65rem' }}>
              <h2 className="card-title">
                <Flame size={18} /> {to.weeklyTrainingTitle}
              </h2>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => onNavigate('workouts')}
              >
                {to.train}
              </button>
            </div>
            <div className="kpi-strip-3">
              <div>
                <div className="kpi-label">{to.activeDays}</div>
                <div className="kpi-value" style={{ fontSize: '1.5rem' }}>
                  {weeklyWorkout.uniqueDays}
                  <span className="kpi-unit">
                    / {data.goals.weekly_workout_days}
                    {to.daysUnit}
                  </span>
                </div>
              </div>
              <div>
                <div className="kpi-label">{to.burned}</div>
                <div className="kpi-value" style={{ fontSize: '1.5rem' }}>
                  {weeklyWorkout.totalBurned}
                  <span className="kpi-unit">kcal</span>
                </div>
              </div>
              <div>
                <div className="kpi-label">{to.volume}</div>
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
            <h2 className="card-title">{to.calChartTitle}</h2>
            <span className="card-meta">{to.calChartMeta}</span>
          </div>
          <WeeklyCaloriesChart
            data={recentCalories}
            targetCalories={data.goals.daily_calories}
            locale={locale}
          />
        </section>

        <section className="card">
          <div className="card-header">
            <h2 className="card-title">{to.weightChartTitle}</h2>
            <span className="card-meta">{to.weightChartMeta}</span>
          </div>
          <BodyTrendChart
            points={bodyTrend.slice(-14)}
            metric="weight"
            targetValue={data.goals.target_weight_kg}
            locale={locale}
          />
        </section>
      </div>

      <section className="card">
        <div className="card-header">
          <h2 className="card-title">
            {to.todayMealsTitle} ({todayMeals.length})
          </h2>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onNavigate('meals')}
          >
            {to.manageMeals}
          </button>
        </div>

        {todayMeals.length === 0 ? (
          <div className="surface-inset" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
            {to.noTodayMeals}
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
                        {t.mealTypes[meal.meal_type] || meal.meal_type}
                      </span>
                      <span className="mono" style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        {meal.time}
                      </span>
                      <strong style={{ fontSize: '0.96rem' }}>{meal.name}</strong>
                    </div>
                    <div className="tabular" style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                      {to.protein} <strong>{meal.protein_g}g</strong> · {to.carbs}{' '}
                      <strong>{meal.carbs_g}g</strong> · {to.fat} <strong>{meal.fat_g}g</strong>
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
