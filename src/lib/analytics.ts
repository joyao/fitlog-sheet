import type {
  BodyMetricRecord,
  MealRecord,
  WorkoutRecord,
  WorkoutSetRecord,
} from './types';

export function getTodayDateString(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getCurrentTimeString(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function getDailyNutrition(meals: MealRecord[], date: string) {
  const dayMeals = meals.filter((m) => m.date === date);
  return dayMeals.reduce(
    (acc, m) => ({
      calories: acc.calories + (Number(m.calories) || 0),
      protein_g: Math.round((acc.protein_g + (Number(m.protein_g) || 0)) * 10) / 10,
      carbs_g: Math.round((acc.carbs_g + (Number(m.carbs_g) || 0)) * 10) / 10,
      fat_g: Math.round((acc.fat_g + (Number(m.fat_g) || 0)) * 10) / 10,
      count: acc.count + 1,
    }),
    { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0, count: 0 },
  );
}

export interface MovingAveragePoint {
  date: string;
  weight_kg: number;
  weight_ma7: number;
  body_fat_pct: number | null;
  body_fat_ma7: number | null;
  muscle_kg: number | null;
}

export function computeBodyTrend(metrics: BodyMetricRecord[]): MovingAveragePoint[] {
  const sorted = [...metrics].sort((a, b) => a.date.localeCompare(b.date));
  return sorted.map((item, idx) => {
    const windowStart = Math.max(0, idx - 6);
    const slice = sorted.slice(windowStart, idx + 1);
    const avgWeight =
      slice.reduce((sum, p) => sum + p.weight_kg, 0) / slice.length;
    const bfValues = slice
      .map((p) => p.body_fat_pct)
      .filter((v): v is number => v !== null && Number.isFinite(v));
    const avgBf =
      bfValues.length > 0
        ? bfValues.reduce((sum, v) => sum + v, 0) / bfValues.length
        : null;

    return {
      date: item.date,
      weight_kg: item.weight_kg,
      weight_ma7: Math.round(avgWeight * 100) / 100,
      body_fat_pct: item.body_fat_pct,
      body_fat_ma7: avgBf !== null ? Math.round(avgBf * 100) / 100 : null,
      muscle_kg: item.muscle_kg,
    };
  });
}

export function getWeeklyWorkoutSummary(workouts: WorkoutRecord[]) {
  const today = new Date();
  const weekAgo = new Date(today);
  weekAgo.setDate(today.getDate() - 6);
  const startStr = `${weekAgo.getFullYear()}-${String(weekAgo.getMonth() + 1).padStart(2, '0')}-${String(weekAgo.getDate()).padStart(2, '0')}`;

  const recent = workouts.filter((w) => w.date >= startStr);
  const uniqueDays = new Set(recent.map((w) => w.date)).size;
  const totalMinutes = recent.reduce((sum, w) => sum + (w.duration_min || 0), 0);
  const totalBurned = recent.reduce((sum, w) => sum + (w.calories_burned || 0), 0);
  const totalVolume = recent.reduce(
    (sum, w) =>
      sum + w.sets.reduce((sSum, s) => sSum + (s.weight_kg || 0) * (s.reps || 0), 0),
    0,
  );

  return {
    sessions: recent.length,
    uniqueDays,
    totalMinutes,
    totalBurned,
    totalVolume: Math.round(totalVolume),
  };
}

export function getLastExercisePerformance(
  workouts: WorkoutRecord[],
  exerciseName: string,
): WorkoutSetRecord[] {
  const target = exerciseName.trim().toLowerCase();
  if (!target) return [];
  const sorted = [...workouts].sort((a, b) =>
    `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`),
  );
  for (const w of sorted) {
    const matched = w.sets.filter(
      (s) => s.exercise.trim().toLowerCase() === target,
    );
    if (matched.length > 0) {
      return matched.sort((a, b) => a.set_no - b.set_no);
    }
  }
  return [];
}

export interface ExerciseProgressPoint {
  date: string;
  maxWeight: number;
  estimated1RM: number;
  totalVolume: number;
  setsCount: number;
}

export function getExerciseProgressHistory(
  workouts: WorkoutRecord[],
  exerciseName: string,
): ExerciseProgressPoint[] {
  const target = exerciseName.trim().toLowerCase();
  if (!target) return [];

  const byDate = new Map<string, WorkoutSetRecord[]>();
  for (const w of workouts) {
    for (const s of w.sets) {
      if (s.exercise.trim().toLowerCase() === target) {
        const list = byDate.get(w.date) ?? [];
        list.push(s);
        byDate.set(w.date, list);
      }
    }
  }

  return Array.from(byDate.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, sets]) => {
      let maxWeight = 0;
      let estimated1RM = 0;
      let totalVolume = 0;
      for (const s of sets) {
        if (s.weight_kg > maxWeight) maxWeight = s.weight_kg;
        // Epley formula
        const e1rm = s.reps > 1 ? s.weight_kg * (1 + s.reps / 30) : s.weight_kg;
        if (e1rm > estimated1RM) estimated1RM = e1rm;
        totalVolume += s.weight_kg * s.reps;
      }
      return {
        date,
        maxWeight: Math.round(maxWeight * 10) / 10,
        estimated1RM: Math.round(estimated1RM * 10) / 10,
        totalVolume: Math.round(totalVolume),
        setsCount: sets.length,
      };
    });
}

export function getAllExerciseNames(workouts: WorkoutRecord[]): string[] {
  const set = new Set<string>();
  for (const w of workouts) {
    for (const s of w.sets) {
      if (s.exercise.trim()) set.add(s.exercise.trim());
    }
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b, 'en'));
}

export function getRecentCalorieSeries(
  meals: MealRecord[],
  workouts: WorkoutRecord[],
  days = 7,
) {
  const result: Array<{
    date: string;
    label: string;
    intake: number;
    burned: number;
    protein: number;
  }> = [];

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const label = `${d.getMonth() + 1}/${d.getDate()}`;
    const nut = getDailyNutrition(meals, dateStr);
    const burned = workouts
      .filter((w) => w.date === dateStr)
      .reduce((sum, w) => sum + (w.calories_burned || 0), 0);

    result.push({
      date: dateStr,
      label,
      intake: Math.round(nut.calories),
      burned: Math.round(burned),
      protein: Math.round(nut.protein_g),
    });
  }
  return result;
}
