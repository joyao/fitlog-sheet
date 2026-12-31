'use client';

import React, { useState } from 'react';
import type { ExerciseProgressPoint, MovingAveragePoint } from '@/lib/analytics';
import { TRANSLATIONS, type Locale } from '@/lib/i18n';

export function CalorieRing({
  consumed,
  target,
  burned = 0,
  locale = 'en',
}: {
  consumed: number;
  target: number;
  burned?: number;
  locale?: Locale;
}) {
  const tc = TRANSLATIONS[locale].charts;
  const size = 152;
  const stroke = 12;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const ratio = target > 0 ? Math.min(consumed / target, 1.2) : 0;
  const dashOffset = circumference * (1 - Math.min(ratio, 1));
  const remaining = Math.round(target - consumed);
  const isOver = remaining < 0;

  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--bg-subtle)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={isOver ? 'var(--status-danger)' : 'var(--accent)'}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: 'stroke-dashoffset 0.45s ease' }}
        />
      </svg>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          padding: '0 14px',
        }}
      >
        <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600 }}>
          {isOver ? tc.overTarget : tc.remaining}
        </span>
        <span
          className="tabular"
          style={{
            fontSize: '1.65rem',
            fontWeight: 700,
            letterSpacing: '-0.03em',
            color: isOver ? 'var(--status-danger)' : 'var(--text-primary)',
            lineHeight: 1.15,
          }}
        >
          {Math.abs(remaining)}
        </span>
        <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
          kcal{burned > 0 ? ` · ${tc.burnSuffix} -${burned}` : ''}
        </span>
      </div>
    </div>
  );
}

export function WeeklyCaloriesChart({
  data,
  targetCalories,
  locale = 'en',
}: {
  data: Array<{ date: string; label: string; intake: number; burned: number; protein: number }>;
  targetCalories: number;
  locale?: Locale;
}) {
  const tc = TRANSLATIONS[locale].charts;
  const [hovered, setHovered] = useState<number | null>(null);
  const width = 540;
  const height = 200;
  const pad = { top: 20, right: 16, bottom: 30, left: 42 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;

  const maxVal = Math.max(
    targetCalories * 1.15,
    ...data.map((d) => Math.max(d.intake, d.burned)),
    1000,
  );

  const step = innerW / Math.max(data.length, 1);
  const barW = Math.min(28, step * 0.44);
  const targetY = pad.top + innerH - (targetCalories / maxVal) * innerH;

  return (
    <div style={{ position: 'relative' }}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="chart-svg"
        role="img"
        aria-label="7-day calorie intake and workout burn chart"
      >
        {[0, 0.5, 1].map((t) => {
          const y = pad.top + innerH * (1 - t);
          const val = Math.round(maxVal * t);
          return (
            <g key={t}>
              <line
                x1={pad.left}
                x2={width - pad.right}
                y1={y}
                y2={y}
                stroke="var(--border-subtle)"
                strokeDasharray={t === 0 ? undefined : '3 4'}
              />
              <text
                x={pad.left - 8}
                y={y + 4}
                textAnchor="end"
                fontSize="11"
                fill="var(--text-muted)"
              >
                {val}
              </text>
            </g>
          );
        })}

        <line
          x1={pad.left}
          x2={width - pad.right}
          y1={targetY}
          y2={targetY}
          stroke="var(--accent)"
          strokeWidth="1.5"
          strokeDasharray="5 4"
        />
        <text
          x={width - pad.right}
          y={targetY - 5}
          textAnchor="end"
          fontSize="10.5"
          fontWeight="600"
          fill="var(--accent)"
        >
          {tc.goal} {targetCalories}
        </text>

        {data.map((d, i) => {
          const cx = pad.left + step * i + step / 2;
          const intakeH = (d.intake / maxVal) * innerH;
          const burnH = (d.burned / maxVal) * innerH;
          const isHover = hovered === i;

          return (
            <g
              key={d.date}
              onMouseEnter={() => setHovered(i)}
              onMouseLeave={() => setHovered(null)}
              style={{ cursor: 'pointer' }}
            >
              <rect
                x={cx - barW / 2 - 4}
                y={pad.top + innerH - intakeH}
                width={barW}
                height={Math.max(intakeH, 2)}
                rx={5}
                fill={
                  d.intake > targetCalories * 1.05
                    ? 'var(--macro-fat)'
                    : 'var(--accent)'
                }
                opacity={isHover ? 1 : 0.85}
              />
              {d.burned > 0 && (
                <rect
                  x={cx + barW / 2 - 2}
                  y={pad.top + innerH - burnH}
                  width={Math.max(8, barW * 0.42)}
                  height={Math.max(burnH, 2)}
                  rx={4}
                  fill="var(--metric-burn)"
                  opacity={isHover ? 1 : 0.8}
                />
              )}
              <text
                x={cx}
                y={height - 8}
                textAnchor="middle"
                fontSize="11"
                fontWeight={isHover ? '700' : '500'}
                fill={isHover ? 'var(--text-primary)' : 'var(--text-muted)'}
              >
                {d.label}
              </text>
            </g>
          );
        })}
      </svg>

      {hovered !== null && data[hovered] && (
        <div
          className="row-between"
          style={{
            marginTop: '0.5rem',
            padding: '0.45rem 0.75rem',
            background: 'var(--bg-subtle)',
            borderRadius: '8px',
            fontSize: '0.8rem',
          }}
        >
          <strong>{data[hovered].date}</strong>
          <span className="tabular">
            {tc.intake} <strong>{data[hovered].intake}</strong> kcal · {tc.protein}{' '}
            <strong>{data[hovered].protein}g</strong> · {tc.burn}{' '}
            <strong>{data[hovered].burned}</strong> kcal
          </span>
        </div>
      )}
    </div>
  );
}

export function BodyTrendChart({
  points,
  metric,
  targetValue,
  locale = 'en',
}: {
  points: MovingAveragePoint[];
  metric: 'weight' | 'bodyFat';
  targetValue?: number;
  locale?: Locale;
}) {
  const tc = TRANSLATIONS[locale].charts;
  const [hovered, setHovered] = useState<number | null>(null);

  const valid = points
    .map((p) => ({
      date: p.date,
      raw: metric === 'weight' ? p.weight_kg : p.body_fat_pct,
      ma7: metric === 'weight' ? p.weight_ma7 : p.body_fat_ma7,
    }))
    .filter(
      (p): p is { date: string; raw: number; ma7: number } =>
        p.raw !== null && p.ma7 !== null,
    );

  if (valid.length === 0) {
    return (
      <div
        className="surface-inset"
        style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem 1rem' }}
      >
        {metric === 'weight' ? tc.noBodyWeight : tc.noBodyFat}
      </div>
    );
  }

  const width = 620;
  const height = 225;
  const pad = { top: 20, right: 20, bottom: 30, left: 46 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;

  const allVals = valid.flatMap((p) => [p.raw, p.ma7]);
  if (targetValue && Number.isFinite(targetValue)) allVals.push(targetValue);
  const rawMin = Math.min(...allVals);
  const rawMax = Math.max(...allVals);
  const spread = Math.max(rawMax - rawMin, metric === 'weight' ? 1.5 : 1.0);
  const minY = rawMin - spread * 0.16;
  const maxY = rawMax + spread * 0.16;

  const xAt = (idx: number) =>
    valid.length === 1
      ? pad.left + innerW / 2
      : pad.left + (idx / (valid.length - 1)) * innerW;
  const yAt = (v: number) => pad.top + innerH - ((v - minY) / (maxY - minY)) * innerH;

  const maPath = valid
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xAt(i).toFixed(1)} ${yAt(p.ma7).toFixed(1)}`)
    .join(' ');
  const rawPath = valid
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xAt(i).toFixed(1)} ${yAt(p.raw).toFixed(1)}`)
    .join(' ');

  const strokeColor = metric === 'weight' ? 'var(--accent)' : 'var(--metric-bodyfat)';
  const unit = metric === 'weight' ? 'kg' : '%';
  const labelStride = Math.max(1, Math.ceil(valid.length / 6));

  return (
    <div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="chart-svg"
        role="img"
        aria-label="Weight and body fat moving average trend chart"
      >
        {[0, 0.5, 1].map((t) => {
          const val = minY + (maxY - minY) * t;
          const y = yAt(val);
          return (
            <g key={t}>
              <line
                x1={pad.left}
                x2={width - pad.right}
                y1={y}
                y2={y}
                stroke="var(--border-subtle)"
                strokeDasharray="3 4"
              />
              <text
                x={pad.left - 8}
                y={y + 4}
                textAnchor="end"
                fontSize="11"
                fill="var(--text-muted)"
              >
                {val.toFixed(1)}
              </text>
            </g>
          );
        })}

        {targetValue && Number.isFinite(targetValue) && (
          <g>
            <line
              x1={pad.left}
              x2={width - pad.right}
              y1={yAt(targetValue)}
              y2={yAt(targetValue)}
              stroke="var(--macro-carbs)"
              strokeWidth="1.4"
              strokeDasharray="5 4"
            />
            <text
              x={width - pad.right}
              y={yAt(targetValue) - 8}
              textAnchor="end"
              fontSize="10.5"
              fontWeight="600"
              fill="var(--macro-carbs)"
            >
              {tc.goal} {targetValue} {unit}
            </text>
          </g>
        )}

        <path d={rawPath} fill="none" stroke={strokeColor} strokeWidth="1.4" opacity="0.28" />
        <path
          d={maPath}
          fill="none"
          stroke={strokeColor}
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {valid.map((p, i) => {
          const cx = xAt(i);
          const cyRaw = yAt(p.raw);
          const cyMa = yAt(p.ma7);
          const isHover = hovered === i;
          return (
            <g
              key={p.date}
              onMouseEnter={() => setHovered(i)}
              onMouseLeave={() => setHovered(null)}
              style={{ cursor: 'pointer' }}
            >
              <circle
                cx={cx}
                cy={cyRaw}
                r={isHover ? 5.5 : 3.5}
                fill="var(--bg-surface)"
                stroke={strokeColor}
                strokeWidth="2"
              />
              {isHover && <circle cx={cx} cy={cyMa} r={4.5} fill={strokeColor} />}
              {(i === valid.length - 1 ||
                (i % labelStride === 0 &&
                  valid.length - 1 - i >= Math.max(2, Math.ceil(labelStride * 0.6)))) && (
                <text
                  x={cx}
                  y={height - 8}
                  textAnchor="middle"
                  fontSize="10.5"
                  fill="var(--text-muted)"
                >
                  {p.date.slice(5)}
                </text>
              )}
            </g>
          );
        })}
      </svg>

      <div
        className="row-between"
        style={{
          marginTop: '0.5rem',
          padding: '0.45rem 0.75rem',
          background: 'var(--bg-subtle)',
          borderRadius: '8px',
          fontSize: '0.78rem',
          flexWrap: 'wrap',
          gap: '0.35rem 0.75rem',
        }}
      >
        {hovered !== null && valid[hovered] ? (
          <>
            <strong className="nowrap">{valid[hovered].date}</strong>
            <span className="tabular nowrap">
              {tc.daily} <strong>{valid[hovered].raw} {unit}</strong> · {tc.avg7d}{' '}
              <strong>{valid[hovered].ma7} {unit}</strong>
            </span>
          </>
        ) : (
          <>
            <span style={{ color: 'var(--text-muted)' }}>{tc.legendBody}</span>
            <span className="tabular nowrap">
              {tc.latestAvg} <strong>{valid[valid.length - 1].ma7} {unit}</strong>
            </span>
          </>
        )}
      </div>
    </div>
  );
}

export function ExerciseProgressChart({
  points,
  mode,
  locale = 'en',
}: {
  points: ExerciseProgressPoint[];
  mode: 'estimated1RM' | 'maxWeight' | 'totalVolume';
  locale?: Locale;
}) {
  const tc = TRANSLATIONS[locale].charts;
  if (points.length === 0) {
    return (
      <div
        className="surface-inset"
        style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '1.5rem' }}
      >
        {tc.noExerciseHistory}
      </div>
    );
  }

  const width = 540;
  const height = 185;
  const pad = { top: 18, right: 18, bottom: 28, left: 48 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;

  const values = points.map((p) => p[mode]);
  const minY = Math.max(0, Math.min(...values) * 0.9);
  const maxY = Math.max(...values) * 1.08 + 1;

  const xAt = (i: number) =>
    points.length === 1
      ? pad.left + innerW / 2
      : pad.left + (i / (points.length - 1)) * innerW;
  const yAt = (v: number) => pad.top + innerH - ((v - minY) / (maxY - minY)) * innerH;

  const line = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xAt(i).toFixed(1)} ${yAt(p[mode]).toFixed(1)}`)
    .join(' ');

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="chart-svg"
      role="img"
      aria-label="Exercise progression chart"
    >
      {[0, 0.5, 1].map((t) => {
        const val = minY + (maxY - minY) * t;
        const y = yAt(val);
        return (
          <g key={t}>
            <line
              x1={pad.left}
              x2={width - pad.right}
              y1={y}
              y2={y}
              stroke="var(--border-subtle)"
              strokeDasharray="3 4"
            />
            <text x={pad.left - 8} y={y + 4} textAnchor="end" fontSize="11" fill="var(--text-muted)">
              {Math.round(val)}
            </text>
          </g>
        );
      })}
      <path
        d={line}
        fill="none"
        stroke="var(--accent)"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {points.map((p, i) => (
        <g key={p.date}>
          <circle
            cx={xAt(i)}
            cy={yAt(p[mode])}
            r="4.5"
            fill="var(--bg-surface)"
            stroke="var(--accent)"
            strokeWidth="2.2"
          />
          <text
            x={xAt(i)}
            y={yAt(p[mode]) - 9}
            textAnchor="middle"
            fontSize="10.5"
            fontWeight="600"
            fill="var(--text-primary)"
          >
            {p[mode]}
          </text>
          <text
            x={xAt(i)}
            y={height - 7}
            textAnchor="middle"
            fontSize="10.5"
            fill="var(--text-muted)"
          >
            {p.date.slice(5)}
          </text>
        </g>
      ))}
    </svg>
  );
}
