import type {
  AppsScriptConnectionConfig,
  BodyMetricRecord,
  BootstrapPayload,
  GoalsConfig,
  MealAnalysisResult,
  MealItem,
  MealRecord,
  MealSource,
  MealTemplate,
  MealType,
  RoutineExercise,
  WorkoutCategory,
  WorkoutRecord,
  WorkoutRoutine,
  WorkoutSetRecord,
} from './types';

const DEMO_STORE_KEY = 'fitlog-sheet-demo-en-v1';
const CONNECTION_KEY = 'fitlog-apps-script-config-v1';

export const DEFAULT_GOALS: GoalsConfig = {
  daily_calories: 2100,
  protein_g: 150,
  carbs_g: 220,
  fat_g: 65,
  target_weight_kg: 68.0,
  target_body_fat_pct: 15.0,
  weekly_workout_days: 4,
  updated_at: new Date().toISOString(),
};

interface LocalStoreData {
  goals: GoalsConfig;
  meals: MealRecord[];
  workouts: WorkoutRecord[];
  bodyMetrics: BodyMetricRecord[];
  mealTemplates: MealTemplate[];
  workoutRoutines: WorkoutRoutine[];
}

export function resolvePhotoSrc(photoRef: string): string {
  if (!photoRef) return '';
  if (
    photoRef.startsWith('data:') ||
    photoRef.startsWith('http://') ||
    photoRef.startsWith('https://')
  ) {
    return photoRef;
  }
  const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '';
  const clean = photoRef.replace(/^\/+/, '');
  return `${basePath}/${clean}`;
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function round1(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) ? Math.round(n * 10) / 10 : 0;
}

function formatDateOffset(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function createSeedData(): LocalStoreData {
  const nowIso = new Date().toISOString();
  const today = formatDateOffset(0);
  const d1 = formatDateOffset(1);
  const d2 = formatDateOffset(2);
  const d3 = formatDateOffset(3);
  const d5 = formatDateOffset(5);
  const d7 = formatDateOffset(7);

  const meals: MealRecord[] = [
    {
      id: 'meal-demo-1',
      date: today,
      time: '08:20',
      meal_type: 'breakfast',
      name: 'Unsweetened Soy Milk + 2 Eggs + Salmon Onigiri',
      items: [
        { name: 'Unsweetened Soy Milk', portion: '400ml', calories: 162, protein_g: 14, carbs_g: 12, fat_g: 6 },
        { name: 'Soft-Boiled Eggs', portion: '2 eggs', calories: 150, protein_g: 13, carbs_g: 1, fat_g: 10 },
        { name: 'Salmon Onigiri', portion: '1 piece', calories: 198, protein_g: 6, carbs_g: 36, fat_g: 3 },
      ],
      calories: 510,
      protein_g: 33,
      carbs_g: 49,
      fat_g: 19,
      notes: 'Quick convenience store breakfast before work',
      photo_ref: '',
      source: 'template',
      created_at: nowIso,
    },
    {
      id: 'meal-demo-2',
      date: today,
      time: '12:35',
      meal_type: 'lunch',
      name: 'Herb Roasted Chicken & Purple Rice Bento',
      items: [
        { name: 'Herb Roasted Chicken Breast', portion: '160g', calories: 255, protein_g: 46, carbs_g: 2, fat_g: 6 },
        { name: 'Purple Rice (Half Portion)', portion: '120g', calories: 170, protein_g: 4, carbs_g: 36, fat_g: 1 },
        { name: 'Soft-Boiled Egg', portion: '0.5 egg', calories: 40, protein_g: 3.5, carbs_g: 0.5, fat_g: 2.5 },
        { name: 'Roasted Sweet Potato & Greens', portion: '1 serving', calories: 145, protein_g: 5, carbs_g: 25, fat_g: 3.5 },
      ],
      calories: 610,
      protein_g: 58.5,
      carbs_g: 63.5,
      fat_g: 13,
      notes: 'Half rice, light oil on veggies',
      photo_ref: 'demo/demo_meal_bento.jpg',
      source: 'ai_photo',
      created_at: nowIso,
    },
    {
      id: 'meal-demo-3',
      date: today,
      time: '16:10',
      meal_type: 'snack',
      name: 'Double Chocolate Whey Isolate Shake',
      items: [
        { name: 'Whey Protein Isolate', portion: '1 scoop (35g)', calories: 135, protein_g: 27, carbs_g: 3, fat_g: 1.5 },
      ],
      calories: 135,
      protein_g: 27,
      carbs_g: 3,
      fat_g: 1.5,
      notes: 'Pre-workout protein boost',
      photo_ref: '',
      source: 'template',
      created_at: nowIso,
    },
    {
      id: 'meal-demo-4',
      date: d1,
      time: '19:15',
      meal_type: 'dinner',
      name: 'Salmon Avocado Edamame Poke Bowl',
      items: [
        { name: 'Fresh Salmon Sashimi Cubes', portion: '120g', calories: 230, protein_g: 24, carbs_g: 0, fat_g: 15 },
        { name: 'Steamed Brown Rice', portion: '150g', calories: 195, protein_g: 4.5, carbs_g: 40, fat_g: 1.5 },
        { name: 'Sliced Avocado', portion: '50g', calories: 85, protein_g: 1, carbs_g: 4, fat_g: 7.5 },
        { name: 'Edamame, Seaweed & Cucumber', portion: '1 serving', calories: 120, protein_g: 9, carbs_g: 12, fat_g: 3 },
      ],
      calories: 630,
      protein_g: 38.5,
      carbs_g: 56,
      fat_g: 27,
      notes: 'Ponzu dressing on the side (used half)',
      photo_ref: 'demo/demo_meal_poke.jpg',
      source: 'ai_photo',
      created_at: nowIso,
    },
    {
      id: 'meal-demo-5',
      date: d1,
      time: '12:20',
      meal_type: 'lunch',
      name: 'Skinless Braised Chicken Leg & Multigrain Rice',
      items: [
        { name: 'Braised Chicken Leg (Skinless)', portion: '1 leg', calories: 260, protein_g: 34, carbs_g: 4, fat_g: 11 },
        { name: 'Multigrain Rice', portion: '1 bowl', calories: 280, protein_g: 6, carbs_g: 58, fat_g: 2 },
        { name: 'Stir-Fried Greens & Tomato Egg', portion: '3 sides', calories: 240, protein_g: 10, carbs_g: 14, fat_g: 15 },
      ],
      calories: 780,
      protein_g: 50,
      carbs_g: 76,
      fat_g: 28,
      notes: 'Estimated via AI text and tweaked',
      photo_ref: '',
      source: 'ai_text',
      created_at: nowIso,
    },
    {
      id: 'meal-demo-6',
      date: d2,
      time: '12:40',
      meal_type: 'lunch',
      name: 'Clear Broth Beef Noodle Soup (Half Noodles)',
      items: [
        { name: 'Braised Beef Shank', portion: '120g', calories: 210, protein_g: 32, carbs_g: 2, fat_g: 8 },
        { name: 'Noodles (Half) & Clear Broth', portion: '1 bowl', calories: 310, protein_g: 10, carbs_g: 52, fat_g: 6 },
        { name: 'Braised Egg & Blanched Greens', portion: '1 side', calories: 120, protein_g: 9, carbs_g: 6, fat_g: 6 },
      ],
      calories: 640,
      protein_g: 51,
      carbs_g: 60,
      fat_g: 20,
      notes: 'Left half of the broth',
      photo_ref: '',
      source: 'ai_text',
      created_at: nowIso,
    },
  ];

  const workouts: WorkoutRecord[] = [
    {
      id: 'wk-demo-1',
      date: today,
      time: '18:00',
      category: 'strength',
      title: 'Push Day — Chest, Shoulders & Triceps',
      duration_min: 58,
      calories_burned: 340,
      notes: 'Bench felt locked in, top set RPE 8.5',
      created_at: nowIso,
      sets: [
        { id: 'set-d1-1', workout_id: 'wk-demo-1', date: today, exercise: 'Barbell Bench Press', set_no: 1, weight_kg: 65, reps: 8, rpe: 7.5, notes: '' },
        { id: 'set-d1-2', workout_id: 'wk-demo-1', date: today, exercise: 'Barbell Bench Press', set_no: 2, weight_kg: 65, reps: 8, rpe: 8, notes: '' },
        { id: 'set-d1-3', workout_id: 'wk-demo-1', date: today, exercise: 'Barbell Bench Press', set_no: 3, weight_kg: 67.5, reps: 6, rpe: 8.5, notes: 'New PR' },
        { id: 'set-d1-4', workout_id: 'wk-demo-1', date: today, exercise: 'Incline Dumbbell Press', set_no: 1, weight_kg: 22.5, reps: 10, rpe: 8, notes: 'Per hand' },
        { id: 'set-d1-5', workout_id: 'wk-demo-1', date: today, exercise: 'Incline Dumbbell Press', set_no: 2, weight_kg: 22.5, reps: 10, rpe: 8.5, notes: '' },
        { id: 'set-d1-6', workout_id: 'wk-demo-1', date: today, exercise: 'Dumbbell Lateral Raise', set_no: 1, weight_kg: 10, reps: 15, rpe: 8, notes: '' },
      ],
    },
    {
      id: 'wk-demo-2',
      date: d2,
      time: '19:30',
      category: 'strength',
      title: 'Pull Day — Back & Biceps',
      duration_min: 52,
      calories_burned: 310,
      notes: 'Great lat engagement throughout',
      created_at: nowIso,
      sets: [
        { id: 'set-d2-1', workout_id: 'wk-demo-2', date: d2, exercise: 'Lat Pulldown', set_no: 1, weight_kg: 55, reps: 10, rpe: 7.5, notes: '' },
        { id: 'set-d2-2', workout_id: 'wk-demo-2', date: d2, exercise: 'Lat Pulldown', set_no: 2, weight_kg: 55, reps: 10, rpe: 8, notes: '' },
        { id: 'set-d2-3', workout_id: 'wk-demo-2', date: d2, exercise: 'Lat Pulldown', set_no: 3, weight_kg: 60, reps: 8, rpe: 8.5, notes: '' },
        { id: 'set-d2-4', workout_id: 'wk-demo-2', date: d2, exercise: 'Seated Cable Row', set_no: 1, weight_kg: 50, reps: 12, rpe: 8, notes: '' },
      ],
    },
    {
      id: 'wk-demo-3',
      date: d3,
      time: '07:15',
      category: 'cardio',
      title: 'Riverside Zone 2 Easy Run 5K',
      duration_min: 34,
      calories_burned: 325,
      notes: 'Avg HR 142 bpm, steady conversational pace',
      created_at: nowIso,
      sets: [],
    },
    {
      id: 'wk-demo-4',
      date: d5,
      time: '18:10',
      category: 'strength',
      title: 'Leg Day — Quads, Glutes & Hamstrings',
      duration_min: 62,
      calories_burned: 410,
      notes: 'Added +2.5 kg to working squat sets',
      created_at: nowIso,
      sets: [
        { id: 'set-d4-1', workout_id: 'wk-demo-4', date: d5, exercise: 'Barbell Back Squat', set_no: 1, weight_kg: 80, reps: 6, rpe: 7.5, notes: '' },
        { id: 'set-d4-2', workout_id: 'wk-demo-4', date: d5, exercise: 'Barbell Back Squat', set_no: 2, weight_kg: 85, reps: 5, rpe: 8, notes: '' },
        { id: 'set-d4-3', workout_id: 'wk-demo-4', date: d5, exercise: 'Barbell Back Squat', set_no: 3, weight_kg: 85, reps: 5, rpe: 8.5, notes: '' },
        { id: 'set-d4-4', workout_id: 'wk-demo-4', date: d5, exercise: 'Romanian Deadlift', set_no: 1, weight_kg: 70, reps: 8, rpe: 8, notes: '' },
      ],
    },
    {
      id: 'wk-demo-5',
      date: d7,
      time: '18:20',
      category: 'strength',
      title: 'Push Day — Last Week',
      duration_min: 55,
      calories_burned: 320,
      notes: '',
      created_at: nowIso,
      sets: [
        { id: 'set-d5-1', workout_id: 'wk-demo-5', date: d7, exercise: 'Barbell Bench Press', set_no: 1, weight_kg: 62.5, reps: 8, rpe: 7.5, notes: '' },
        { id: 'set-d5-2', workout_id: 'wk-demo-5', date: d7, exercise: 'Barbell Bench Press', set_no: 2, weight_kg: 62.5, reps: 8, rpe: 8, notes: '' },
        { id: 'set-d5-3', workout_id: 'wk-demo-5', date: d7, exercise: 'Barbell Bench Press', set_no: 3, weight_kg: 65, reps: 6, rpe: 8.5, notes: '' },
      ],
    },
  ];

  const weightSeries = [
    { daysAgo: 13, w: 71.8, bf: 18.4, m: 33.4, waist: 83.2 },
    { daysAgo: 12, w: 71.5, bf: 18.3, m: 33.5, waist: null },
    { daysAgo: 11, w: 71.6, bf: 18.2, m: 33.4, waist: null },
    { daysAgo: 10, w: 71.2, bf: 18.1, m: 33.5, waist: 82.9 },
    { daysAgo: 9, w: 71.4, bf: 18.0, m: 33.5, waist: null },
    { daysAgo: 8, w: 71.0, bf: 17.9, m: 33.6, waist: null },
    { daysAgo: 7, w: 70.9, bf: 17.8, m: 33.6, waist: 82.6 },
    { daysAgo: 6, w: 71.1, bf: 17.8, m: 33.6, waist: null },
    { daysAgo: 5, w: 70.7, bf: 17.6, m: 33.7, waist: null },
    { daysAgo: 4, w: 70.5, bf: 17.5, m: 33.7, waist: 82.3 },
    { daysAgo: 3, w: 70.6, bf: 17.5, m: 33.7, waist: null },
    { daysAgo: 2, w: 70.3, bf: 17.3, m: 33.8, waist: null },
    { daysAgo: 1, w: 70.2, bf: 17.2, m: 33.8, waist: 82.0 },
    { daysAgo: 0, w: 70.0, bf: 17.1, m: 33.9, waist: 81.8 },
  ];

  const bodyMetrics: BodyMetricRecord[] = weightSeries.map((pt, i) => ({
    id: `bm-demo-${i + 1}`,
    date: formatDateOffset(pt.daysAgo),
    weight_kg: pt.w,
    body_fat_pct: pt.bf,
    muscle_kg: pt.m,
    waist_cm: pt.waist,
    notes:
      pt.daysAgo === 0
        ? 'Fasted morning weigh-in'
        : pt.daysAgo === 6
          ? 'High-sodium dinner water retention'
          : '',
    created_at: nowIso,
  }));

  const mealTemplates: MealTemplate[] = [
    {
      id: 'tpl-1',
      name: 'Whey Protein Isolate Shake (1 scoop)',
      meal_type: 'snack',
      calories: 135,
      protein_g: 27,
      carbs_g: 3,
      fat_g: 1.5,
      notes: 'Mixed with 300ml water',
    },
    {
      id: 'tpl-2',
      name: 'Unsweetened Soy Milk + 2 Boiled Eggs',
      meal_type: 'breakfast',
      calories: 312,
      protein_g: 27,
      carbs_g: 13,
      fat_g: 16,
      notes: 'Quick high-protein breakfast',
    },
    {
      id: 'tpl-3',
      name: 'Sous-Vide Chicken Breast (150g) + Sweet Potato',
      meal_type: 'lunch',
      calories: 365,
      protein_g: 36,
      carbs_g: 42,
      fat_g: 4,
      notes: 'Clean cutting staple',
    },
    {
      id: 'tpl-4',
      name: 'Black Coffee + Greek Yogurt & Nuts Bowl',
      meal_type: 'breakfast',
      calories: 260,
      protein_g: 18,
      carbs_g: 22,
      fat_g: 10,
      notes: '',
    },
  ];

  const workoutRoutines: WorkoutRoutine[] = [
    {
      id: 'rtn-push',
      name: 'Push Day (Chest / Shoulders / Triceps)',
      category: 'strength',
      exercises: [
        { exercise: 'Barbell Bench Press', default_sets: 3, default_reps: 8, default_weight_kg: 65 },
        { exercise: 'Incline Dumbbell Press', default_sets: 3, default_reps: 10, default_weight_kg: 22.5 },
        { exercise: 'Dumbbell Lateral Raise', default_sets: 3, default_reps: 15, default_weight_kg: 10 },
        { exercise: 'Cable Tricep Pushdown', default_sets: 3, default_reps: 12, default_weight_kg: 25 },
      ],
      notes: 'Rest 90-120s between main sets',
    },
    {
      id: 'rtn-pull',
      name: 'Pull Day (Back / Rear Delts / Biceps)',
      category: 'strength',
      exercises: [
        { exercise: 'Lat Pulldown', default_sets: 3, default_reps: 10, default_weight_kg: 55 },
        { exercise: 'Seated Cable Row', default_sets: 3, default_reps: 10, default_weight_kg: 50 },
        { exercise: 'Face Pull', default_sets: 3, default_reps: 15, default_weight_kg: 20 },
        { exercise: 'Dumbbell Bicep Curl', default_sets: 3, default_reps: 12, default_weight_kg: 12.5 },
      ],
      notes: 'Control eccentric and retract scapula',
    },
    {
      id: 'rtn-legs',
      name: 'Leg Day (Quads / Hamstrings / Glutes)',
      category: 'strength',
      exercises: [
        { exercise: 'Barbell Back Squat', default_sets: 3, default_reps: 6, default_weight_kg: 80 },
        { exercise: 'Romanian Deadlift', default_sets: 3, default_reps: 8, default_weight_kg: 70 },
        { exercise: 'Bulgarian Split Squat', default_sets: 3, default_reps: 10, default_weight_kg: 15 },
        { exercise: 'Seated Leg Curl', default_sets: 3, default_reps: 12, default_weight_kg: 40 },
      ],
      notes: 'Rest 120s on heavy compounds',
    },
  ];

  return {
    goals: { ...DEFAULT_GOALS, updated_at: nowIso },
    meals,
    workouts,
    bodyMetrics,
    mealTemplates,
    workoutRoutines,
  };
}

export function getConnectionConfig(): AppsScriptConnectionConfig {
  if (typeof window === 'undefined') {
    return { scriptUrl: '', secretToken: '', spreadsheetUrl: '' };
  }
  try {
    const raw = window.localStorage.getItem(CONNECTION_KEY);
    if (!raw) return { scriptUrl: '', secretToken: '', spreadsheetUrl: '' };
    const parsed = JSON.parse(raw) as Partial<AppsScriptConnectionConfig>;
    return {
      scriptUrl: (parsed.scriptUrl || '').trim(),
      secretToken: (parsed.secretToken || '').trim(),
      spreadsheetUrl: (parsed.spreadsheetUrl || '').trim(),
    };
  } catch {
    return { scriptUrl: '', secretToken: '', spreadsheetUrl: '' };
  }
}

export function saveConnectionConfig(cfg: AppsScriptConnectionConfig): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(
    CONNECTION_KEY,
    JSON.stringify({
      scriptUrl: cfg.scriptUrl.trim(),
      secretToken: cfg.secretToken.trim(),
      spreadsheetUrl: cfg.spreadsheetUrl.trim(),
    }),
  );
}

function readDemoStore(): LocalStoreData {
  if (typeof window === 'undefined') return createSeedData();
  try {
    const raw = window.localStorage.getItem(DEMO_STORE_KEY);
    if (!raw) {
      const seed = createSeedData();
      window.localStorage.setItem(DEMO_STORE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw) as Partial<LocalStoreData>;
    return {
      goals: parsed.goals ?? DEFAULT_GOALS,
      meals: Array.isArray(parsed.meals) ? parsed.meals : [],
      workouts: Array.isArray(parsed.workouts) ? parsed.workouts : [],
      bodyMetrics: Array.isArray(parsed.bodyMetrics) ? parsed.bodyMetrics : [],
      mealTemplates: Array.isArray(parsed.mealTemplates) ? parsed.mealTemplates : [],
      workoutRoutines: Array.isArray(parsed.workoutRoutines) ? parsed.workoutRoutines : [],
    };
  } catch {
    return createSeedData();
  }
}

function writeDemoStore(data: LocalStoreData): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DEMO_STORE_KEY, JSON.stringify(data));
  } catch {
    const trimmed = {
      ...data,
      meals: data.meals.map((m, idx) =>
        idx > 3 && m.photo_ref.startsWith('data:') ? { ...m, photo_ref: '' } : m,
      ),
    };
    window.localStorage.setItem(DEMO_STORE_KEY, JSON.stringify(trimmed));
  }
}

export function resetDemoStore(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(DEMO_STORE_KEY);
}

async function callAppsScript<T>(
  action: string,
  payload: Record<string, unknown> = {},
): Promise<T> {
  const cfg = getConnectionConfig();
  if (!cfg.scriptUrl) {
    throw new Error('Google Apps Script Web App URL is not configured');
  }

  // Send as text/plain so Google Apps Script accepts cross-origin POST without CORS preflight failures
  const res = await fetch(cfg.scriptUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({
      action,
      token: cfg.secretToken,
      payload,
    }),
  });

  const text = await res.text();
  let json: { ok?: boolean; error?: string; data?: T };
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error(
      `Invalid response from Apps Script (HTTP ${res.status}). Make sure the Web App is deployed with access set to "Anyone".`,
    );
  }
  if (!res.ok || json.ok === false) {
    throw new Error(json.error || `Apps Script error (HTTP ${res.status})`);
  }
  return json.data as T;
}

function runDemoMealAnalyzer(input: {
  imageDataUrl?: string | null;
  description?: string;
  mealType?: MealType;
  previousResult?: MealAnalysisResult | null;
  refinement?: string;
}): MealAnalysisResult {
  const mealType = input.mealType || 'lunch';

  const normalize = (
    items: MealItem[],
    mealName: string,
    notes: string,
  ): MealAnalysisResult => {
    const sumCal = items.reduce((s, it) => s + it.calories, 0);
    const sumP = round1(items.reduce((s, it) => s + it.protein_g, 0));
    const sumC = round1(items.reduce((s, it) => s + it.carbs_g, 0));
    const sumF = round1(items.reduce((s, it) => s + it.fat_g, 0));
    return {
      name: mealName,
      meal_type: mealType,
      items,
      calories: sumCal,
      protein_g: sumP,
      carbs_g: sumC,
      fat_g: sumF,
      confidence: 'medium',
      notes,
      ai_mode: 'demo',
    };
  };

  if (input.previousResult && input.refinement?.trim()) {
    const ref = input.refinement.trim();
    const items = input.previousResult.items.map((it) => ({ ...it }));
    const notesParts: string[] = [];

    if (/half\s*(rice|noodle|carb|portion)|less\s*rice/i.test(ref)) {
      items.forEach((it) => {
        if (/rice|noodle|potato|grain|carb/i.test(it.name)) {
          it.portion = `${it.portion} (halved)`;
          it.calories = Math.round(it.calories * 0.55);
          it.carbs_g = round1(it.carbs_g * 0.55);
          it.protein_g = round1(it.protein_g * 0.6);
        }
      });
      notesParts.push('Reduced carb/starch portion by half');
    }
    if (/no\s*sauce|less\s*oil|skinless|no\s*dressing|light\s*oil/i.test(ref)) {
      items.forEach((it) => {
        it.fat_g = round1(Math.max(0, it.fat_g * 0.65));
        it.calories = Math.max(
          0,
          Math.round(it.protein_g * 4 + it.carbs_g * 4 + it.fat_g * 9),
        );
      });
      notesParts.push('Reduced fat from sauce/oil/skin');
    }
    if (/add\s*.*egg|extra\s*egg|\+\s*1\s*egg/i.test(ref)) {
      items.push({
        name: 'Boiled Egg (Added)',
        portion: '1 egg',
        calories: 75,
        protein_g: 6.5,
        carbs_g: 0.5,
        fat_g: 5,
      });
      notesParts.push('Added 1 boiled egg');
    }
    if (notesParts.length === 0) {
      items.forEach((it) => {
        it.calories = Math.round(it.calories * 0.9);
        it.carbs_g = round1(it.carbs_g * 0.9);
      });
      notesParts.push(`Recalculated based on "${ref}"`);
    }

    return normalize(
      items,
      input.previousResult.name,
      `${notesParts.join('; ')} (Demo AI estimate — connect Apps Script with GEMINI_API_KEY in Settings for live Gemini analysis).`,
    );
  }

  const text = (input.description || '').trim();
  const matched: MealItem[] = [];
  const catalog: Array<{ pattern: RegExp; item: MealItem }> = [
    {
      pattern: /soy\s*milk/i,
      item: { name: 'Unsweetened Soy Milk', portion: '400ml', calories: 162, protein_g: 14, carbs_g: 12, fat_g: 6 },
    },
    {
      pattern: /egg/i,
      item: {
        name: /2\s*eggs?|two\s*eggs?/i.test(text) ? 'Boiled Eggs (2)' : 'Boiled Egg',
        portion: /2\s*eggs?|two\s*eggs?/i.test(text) ? '2 eggs' : '1 egg',
        calories: /2\s*eggs?|two\s*eggs?/i.test(text) ? 150 : 75,
        protein_g: /2\s*eggs?|two\s*eggs?/i.test(text) ? 13 : 6.5,
        carbs_g: /2\s*eggs?|two\s*eggs?/i.test(text) ? 1 : 0.5,
        fat_g: /2\s*eggs?|two\s*eggs?/i.test(text) ? 10 : 5,
      },
    },
    {
      pattern: /chicken\s*breast|grilled\s*chicken|sous-?vide/i,
      item: { name: 'Grilled Chicken Breast', portion: '150g', calories: 225, protein_g: 43, carbs_g: 1, fat_g: 4.5 },
    },
    {
      pattern: /chicken\s*(leg|thigh)/i,
      item: { name: 'Roasted Chicken Thigh', portion: '1 piece', calories: 295, protein_g: 32, carbs_g: 5, fat_g: 16 },
    },
    {
      pattern: /salmon|poke/i,
      item: { name: 'Salmon & Avocado Poke Mix', portion: '1 serving', calories: 340, protein_g: 27, carbs_g: 14, fat_g: 20 },
    },
    {
      pattern: /beef\s*noodle|ramen/i,
      item: { name: 'Beef Noodle Soup', portion: '1 bowl', calories: 620, protein_g: 38, carbs_g: 74, fat_g: 18 },
    },
    {
      pattern: /sweet\s*potato/i,
      item: { name: 'Roasted Sweet Potato', portion: '150g', calories: 185, protein_g: 2.5, carbs_g: 43, fat_g: 0.5 },
    },
    {
      pattern: /latte|coffee/i,
      item: { name: 'Unsweetened Iced Latte (Medium)', portion: '360ml', calories: 140, protein_g: 7, carbs_g: 11, fat_g: 7 },
    },
    {
      pattern: /whey|protein\s*shake/i,
      item: { name: 'Whey Protein Isolate', portion: '1 scoop (35g)', calories: 135, protein_g: 27, carbs_g: 3, fat_g: 1.5 },
    },
    {
      pattern: /bento|rice|bowl/i,
      item: { name: 'Purple Rice & Seasonal Vegetables', portion: '1 serving', calories: 320, protein_g: 9, carbs_g: 55, fat_g: 7 },
    },
  ];

  for (const entry of catalog) {
    if (entry.pattern.test(text)) matched.push({ ...entry.item });
  }

  if (matched.length === 0) {
    if (input.imageDataUrl) {
      matched.push(
        { name: 'Herb Roasted Chicken Breast', portion: '150g', calories: 240, protein_g: 44, carbs_g: 2, fat_g: 5.5 },
        { name: 'Purple Rice', portion: '140g', calories: 195, protein_g: 4.5, carbs_g: 41, fat_g: 1.5 },
        { name: 'Steamed Broccoli & Half Egg', portion: '1 serving', calories: 145, protein_g: 8.5, carbs_g: 14, fat_g: 6 },
      );
    } else {
      matched.push({
        name: text || 'Mixed Meal',
        portion: '1 serving',
        calories: 560,
        protein_g: 30,
        carbs_g: 62,
        fat_g: 20,
      });
    }
  }

  return normalize(
    matched,
    text || (input.imageDataUrl ? 'High-Protein Chicken Bento (Demo AI)' : 'Mixed Meal'),
    'Browser Demo AI estimate. Connect your Google Apps Script with GEMINI_API_KEY in Settings for live Gemini vision analysis.',
  );
}

export const clientApi = {
  async loadBootstrap(): Promise<BootstrapPayload> {
    const cfg = getConnectionConfig();
    if (cfg.scriptUrl) {
      try {
        const remote = await callAppsScript<
          LocalStoreData & { aiEnabled?: boolean; spreadsheetUrl?: string }
        >('bootstrap');
        return {
          status: {
            storageMode: 'google-sheets',
            aiMode: remote.aiEnabled ? 'gemini' : 'demo',
            scriptUrl: cfg.scriptUrl,
            spreadsheetUrl: remote.spreadsheetUrl || cfg.spreadsheetUrl || null,
            geminiModel: 'gemini-2.5-flash',
            sheetsError: null,
          },
          goals: remote.goals ?? DEFAULT_GOALS,
          meals: remote.meals ?? [],
          workouts: remote.workouts ?? [],
          bodyMetrics: remote.bodyMetrics ?? [],
          mealTemplates: remote.mealTemplates ?? [],
          workoutRoutines: remote.workoutRoutines ?? [],
        };
      } catch (err) {
        const local = readDemoStore();
        return {
          status: {
            storageMode: 'demo',
            aiMode: 'demo',
            scriptUrl: cfg.scriptUrl,
            spreadsheetUrl: cfg.spreadsheetUrl || null,
            geminiModel: 'gemini-2.5-flash',
            sheetsError:
              err instanceof Error ? err.message : 'Unable to reach Google Apps Script',
          },
          ...local,
        };
      }
    }

    const local = readDemoStore();
    return {
      status: {
        storageMode: 'demo',
        aiMode: 'demo',
        scriptUrl: null,
        spreadsheetUrl: null,
        geminiModel: 'gemini-2.5-flash',
        sheetsError: null,
      },
      ...local,
    };
  },

  async analyzeMeal(input: {
    imageDataUrl?: string | null;
    description?: string;
    mealType?: MealType;
    previousResult?: MealAnalysisResult | null;
    refinement?: string;
  }): Promise<MealAnalysisResult> {
    const cfg = getConnectionConfig();
    if (cfg.scriptUrl) {
      return callAppsScript<MealAnalysisResult>('analyzeMeal', input);
    }
    return runDemoMealAnalyzer(input);
  },

  async saveMeal(payload: {
    id?: string;
    date: string;
    time: string;
    meal_type: MealType;
    name: string;
    items: MealItem[];
    calories: number;
    protein_g: number;
    carbs_g: number;
    fat_g: number;
    notes: string;
    photoDataUrl?: string | null;
    removePhoto?: boolean;
    source: MealSource;
  }): Promise<MealRecord> {
    const cfg = getConnectionConfig();
    if (cfg.scriptUrl) {
      return callAppsScript<MealRecord>(payload.id ? 'updateMeal' : 'addMeal', payload);
    }

    const data = readDemoStore();
    if (payload.id) {
      const idx = data.meals.findIndex((m) => m.id === payload.id);
      if (idx === -1) throw new Error('Meal record not found');
      const existing = data.meals[idx];
      let photoRef = existing.photo_ref;
      if (payload.removePhoto) photoRef = '';
      if (payload.photoDataUrl) photoRef = payload.photoDataUrl;
      const updated: MealRecord = {
        ...existing,
        date: payload.date,
        time: payload.time,
        meal_type: payload.meal_type,
        name: payload.name.trim(),
        items: payload.items,
        calories: Math.max(0, Math.round(payload.calories)),
        protein_g: Math.max(0, round1(payload.protein_g)),
        carbs_g: Math.max(0, round1(payload.carbs_g)),
        fat_g: Math.max(0, round1(payload.fat_g)),
        notes: payload.notes.trim(),
        photo_ref: photoRef,
      };
      data.meals[idx] = updated;
      writeDemoStore(data);
      return updated;
    }

    const created: MealRecord = {
      id: makeId('meal'),
      date: payload.date,
      time: payload.time,
      meal_type: payload.meal_type,
      name: payload.name.trim(),
      items: payload.items,
      calories: Math.max(0, Math.round(payload.calories)),
      protein_g: Math.max(0, round1(payload.protein_g)),
      carbs_g: Math.max(0, round1(payload.carbs_g)),
      fat_g: Math.max(0, round1(payload.fat_g)),
      notes: payload.notes.trim(),
      photo_ref: payload.photoDataUrl || '',
      source: payload.source,
      created_at: new Date().toISOString(),
    };
    data.meals = [created, ...data.meals];
    writeDemoStore(data);
    return created;
  },

  async deleteMeal(id: string): Promise<void> {
    const cfg = getConnectionConfig();
    if (cfg.scriptUrl) {
      await callAppsScript('deleteMeal', { id });
      return;
    }
    const data = readDemoStore();
    data.meals = data.meals.filter((m) => m.id !== id);
    writeDemoStore(data);
  },

  async addMealTemplate(payload: Omit<MealTemplate, 'id'>): Promise<MealTemplate> {
    const cfg = getConnectionConfig();
    if (cfg.scriptUrl) {
      return callAppsScript<MealTemplate>('addMealTemplate', payload);
    }
    const data = readDemoStore();
    const created: MealTemplate = { ...payload, id: makeId('tpl') };
    data.mealTemplates = [created, ...data.mealTemplates];
    writeDemoStore(data);
    return created;
  },

  async deleteMealTemplate(id: string): Promise<void> {
    const cfg = getConnectionConfig();
    if (cfg.scriptUrl) {
      await callAppsScript('deleteMealTemplate', { id });
      return;
    }
    const data = readDemoStore();
    data.mealTemplates = data.mealTemplates.filter((t) => t.id !== id);
    writeDemoStore(data);
  },

  async saveWorkout(payload: {
    id?: string;
    date: string;
    time: string;
    category: WorkoutCategory;
    title: string;
    duration_min: number;
    calories_burned: number;
    notes: string;
    sets: Array<{
      exercise: string;
      weight_kg: number;
      reps: number;
      rpe: number | null;
      notes: string;
    }>;
  }): Promise<WorkoutRecord> {
    const cfg = getConnectionConfig();
    if (cfg.scriptUrl) {
      return callAppsScript<WorkoutRecord>(
        payload.id ? 'updateWorkout' : 'addWorkout',
        payload,
      );
    }

    const data = readDemoStore();
    const workoutId = payload.id || makeId('wk');
    const perEx = new Map<string, number>();
    const normalizedSets: WorkoutSetRecord[] = payload.sets
      .filter((s) => s.exercise.trim())
      .map((s) => {
        const ex = s.exercise.trim();
        const setNo = (perEx.get(ex) ?? 0) + 1;
        perEx.set(ex, setNo);
        return {
          id: makeId('set'),
          workout_id: workoutId,
          date: payload.date,
          exercise: ex,
          set_no: setNo,
          weight_kg: Math.max(0, Number(s.weight_kg) || 0),
          reps: Math.max(0, Math.round(Number(s.reps) || 0)),
          rpe: s.rpe,
          notes: s.notes || '',
        };
      });

    if (payload.id) {
      const idx = data.workouts.findIndex((w) => w.id === payload.id);
      if (idx === -1) throw new Error('Workout record not found');
      const updated: WorkoutRecord = {
        ...data.workouts[idx],
        date: payload.date,
        time: payload.time,
        category: payload.category,
        title: payload.title.trim(),
        duration_min: Math.max(0, Math.round(payload.duration_min)),
        calories_burned: Math.max(0, Math.round(payload.calories_burned)),
        notes: payload.notes.trim(),
        sets: normalizedSets,
      };
      data.workouts[idx] = updated;
      writeDemoStore(data);
      return updated;
    }

    const created: WorkoutRecord = {
      id: workoutId,
      date: payload.date,
      time: payload.time,
      category: payload.category,
      title: payload.title.trim(),
      duration_min: Math.max(0, Math.round(payload.duration_min)),
      calories_burned: Math.max(0, Math.round(payload.calories_burned)),
      notes: payload.notes.trim(),
      created_at: new Date().toISOString(),
      sets: normalizedSets,
    };
    data.workouts = [created, ...data.workouts];
    writeDemoStore(data);
    return created;
  },

  async deleteWorkout(id: string): Promise<void> {
    const cfg = getConnectionConfig();
    if (cfg.scriptUrl) {
      await callAppsScript('deleteWorkout', { id });
      return;
    }
    const data = readDemoStore();
    data.workouts = data.workouts.filter((w) => w.id !== id);
    writeDemoStore(data);
  },

  async addWorkoutRoutine(payload: {
    name: string;
    category: WorkoutCategory;
    exercises: RoutineExercise[];
    notes: string;
  }): Promise<WorkoutRoutine> {
    const cfg = getConnectionConfig();
    if (cfg.scriptUrl) {
      return callAppsScript<WorkoutRoutine>('addWorkoutRoutine', payload);
    }
    const data = readDemoStore();
    const created: WorkoutRoutine = { ...payload, id: makeId('rtn') };
    data.workoutRoutines = [created, ...data.workoutRoutines];
    writeDemoStore(data);
    return created;
  },

  async deleteWorkoutRoutine(id: string): Promise<void> {
    const cfg = getConnectionConfig();
    if (cfg.scriptUrl) {
      await callAppsScript('deleteWorkoutRoutine', { id });
      return;
    }
    const data = readDemoStore();
    data.workoutRoutines = data.workoutRoutines.filter((r) => r.id !== id);
    writeDemoStore(data);
  },

  async saveBodyMetric(payload: {
    id?: string;
    date: string;
    weight_kg: number;
    body_fat_pct: number | null;
    muscle_kg: number | null;
    waist_cm: number | null;
    notes: string;
  }): Promise<BodyMetricRecord> {
    const cfg = getConnectionConfig();
    if (cfg.scriptUrl) {
      return callAppsScript<BodyMetricRecord>(
        payload.id ? 'updateBodyMetric' : 'addBodyMetric',
        payload,
      );
    }
    const data = readDemoStore();
    if (payload.id) {
      const idx = data.bodyMetrics.findIndex((b) => b.id === payload.id);
      if (idx === -1) throw new Error('Body metric record not found');
      const updated: BodyMetricRecord = {
        ...data.bodyMetrics[idx],
        ...payload,
        id: payload.id,
      };
      data.bodyMetrics[idx] = updated;
      writeDemoStore(data);
      return updated;
    }
    const created: BodyMetricRecord = {
      id: makeId('bm'),
      date: payload.date,
      weight_kg: payload.weight_kg,
      body_fat_pct: payload.body_fat_pct,
      muscle_kg: payload.muscle_kg,
      waist_cm: payload.waist_cm,
      notes: payload.notes.trim(),
      created_at: new Date().toISOString(),
    };
    data.bodyMetrics = [created, ...data.bodyMetrics];
    writeDemoStore(data);
    return created;
  },

  async deleteBodyMetric(id: string): Promise<void> {
    const cfg = getConnectionConfig();
    if (cfg.scriptUrl) {
      await callAppsScript('deleteBodyMetric', { id });
      return;
    }
    const data = readDemoStore();
    data.bodyMetrics = data.bodyMetrics.filter((b) => b.id !== id);
    writeDemoStore(data);
  },

  async updateGoals(goals: GoalsConfig): Promise<GoalsConfig> {
    const cfg = getConnectionConfig();
    if (cfg.scriptUrl) {
      return callAppsScript<GoalsConfig>(
        'updateGoals',
        goals as unknown as Record<string, unknown>,
      );
    }
    const data = readDemoStore();
    data.goals = { ...goals, updated_at: new Date().toISOString() };
    writeDemoStore(data);
    return data.goals;
  },

  async initSheets(): Promise<{ message: string }> {
    const cfg = getConnectionConfig();
    if (!cfg.scriptUrl) {
      return {
        message:
          'Currently running in Browser Demo mode. Paste your Google Apps Script Web App URL above and save to initialize your Google Sheet tabs.',
      };
    }
    return callAppsScript<{ message: string }>('initSheets');
  },
};
