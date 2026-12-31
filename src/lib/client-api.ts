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
  locale?: 'en' | 'zh-TW';
  presetPrompts?: string[];
}): MealAnalysisResult {
  const mealType = input.mealType || 'lunch';
  const isZh = input.locale === 'zh-TW';
  const presetText = (input.presetPrompts || []).join(' ');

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

    if (/half\s*(rice|noodle|carb|portion)|less\s*rice|飯.*(半|少|1\/2)|半碗|少飯/i.test(ref)) {
      items.forEach((it) => {
        if (/rice|noodle|potato|grain|carb|飯|米|麵|地瓜/i.test(it.name)) {
          it.portion = isZh ? `${it.portion}（減半）` : `${it.portion} (halved)`;
          it.calories = Math.round(it.calories * 0.55);
          it.carbs_g = round1(it.carbs_g * 0.55);
          it.protein_g = round1(it.protein_g * 0.6);
        }
      });
      notesParts.push(isZh ? '已將主食份量減半' : 'Reduced carb/starch portion by half');
    }
    if (/no\s*sauce|less\s*oil|skinless|no\s*dressing|light\s*oil|醬.*(沒|不|少|去)|不加醬|少油|去皮/i.test(ref)) {
      items.forEach((it) => {
        it.fat_g = round1(Math.max(0, it.fat_g * 0.65));
        it.calories = Math.max(
          0,
          Math.round(it.protein_g * 4 + it.carbs_g * 4 + it.fat_g * 9),
        );
      });
      notesParts.push(isZh ? '已下調醬汁／油脂熱量' : 'Reduced fat from sauce/oil/skin');
    }
    if (/add\s*.*egg|extra\s*egg|\+\s*1\s*egg|加.*蛋|多.*蛋/i.test(ref)) {
      items.push({
        name: isZh ? '水煮／茶葉蛋（加點）' : 'Boiled Egg (Added)',
        portion: isZh ? '1 顆' : '1 egg',
        calories: 75,
        protein_g: 6.5,
        carbs_g: 0.5,
        fat_g: 5,
      });
      notesParts.push(isZh ? '已加計 1 顆蛋' : 'Added 1 boiled egg');
    }
    if (notesParts.length === 0) {
      items.forEach((it) => {
        it.calories = Math.round(it.calories * 0.9);
        it.carbs_g = round1(it.carbs_g * 0.9);
      });
      notesParts.push(isZh ? `已依「${ref}」重新估算` : `Recalculated based on "${ref}"`);
    }

    return normalize(
      items,
      input.previousResult.name,
      isZh
        ? `${notesParts.join('；')}（Demo 模擬重算；於設定頁綁定 Apps Script 與 Gemini API Key 後將啟用真實視覺分析）`
        : `${notesParts.join('; ')} (Demo AI estimate — connect Apps Script with GEMINI_API_KEY in Settings for live Gemini analysis).`,
    );
  }

  const text = (input.description || '').trim();
  const combined = `${text} ${presetText}`.trim();
  const matched: MealItem[] = [];
  const catalog: Array<{ pattern: RegExp; en: MealItem; zh: MealItem }> = [
    {
      pattern: /soy\s*milk|豆漿/i,
      en: { name: 'Unsweetened Soy Milk', portion: '400ml', calories: 162, protein_g: 14, carbs_g: 12, fat_g: 6 },
      zh: { name: '無糖高纖豆漿', portion: '400ml', calories: 162, protein_g: 14, carbs_g: 12, fat_g: 6 },
    },
    {
      pattern: /egg|茶葉蛋|水煮蛋|溏心蛋|滷蛋|蛋/i,
      en: {
        name: /2\s*eggs?|two\s*eggs?|兩顆|2顆|2 顆/i.test(text) ? 'Boiled Eggs (2)' : 'Boiled Egg',
        portion: /2\s*eggs?|two\s*eggs?|兩顆|2顆|2 顆/i.test(text) ? '2 eggs' : '1 egg',
        calories: /2\s*eggs?|two\s*eggs?|兩顆|2顆|2 顆/i.test(text) ? 150 : 75,
        protein_g: /2\s*eggs?|two\s*eggs?|兩顆|2顆|2 顆/i.test(text) ? 13 : 6.5,
        carbs_g: /2\s*eggs?|two\s*eggs?|兩顆|2顆|2 顆/i.test(text) ? 1 : 0.5,
        fat_g: /2\s*eggs?|two\s*eggs?|兩顆|2顆|2 顆/i.test(text) ? 10 : 5,
      },
      zh: {
        name: /2\s*eggs?|two\s*eggs?|兩顆|2顆|2 顆/i.test(text) ? '茶葉蛋（2 顆）' : '茶葉蛋／滷蛋',
        portion: /2\s*eggs?|two\s*eggs?|兩顆|2顆|2 顆/i.test(text) ? '2 顆' : '1 顆',
        calories: /2\s*eggs?|two\s*eggs?|兩顆|2顆|2 顆/i.test(text) ? 150 : 75,
        protein_g: /2\s*eggs?|two\s*eggs?|兩顆|2顆|2 顆/i.test(text) ? 13 : 6.5,
        carbs_g: /2\s*eggs?|two\s*eggs?|兩顆|2顆|2 顆/i.test(text) ? 1 : 0.5,
        fat_g: /2\s*eggs?|two\s*eggs?|兩顆|2顆|2 顆/i.test(text) ? 10 : 5,
      },
    },
    {
      pattern: /pork\s*chop|排骨/i,
      en: { name: 'Braised / Fried Pork Chop', portion: '1 piece (~130g)', calories: 340, protein_g: 26, carbs_g: 12, fat_g: 21 },
      zh: { name: '滷／炸排骨主菜', portion: '1 片 (~130g)', calories: 340, protein_g: 26, carbs_g: 12, fat_g: 21 },
    },
    {
      pattern: /dumpling|potsticker|水餃|鍋貼/i,
      en: { name: 'Pork & Cabbage Dumplings (10 pcs)', portion: '10 pcs', calories: 520, protein_g: 24, carbs_g: 58, fat_g: 21 },
      zh: { name: '高麗菜豬肉水餃／鍋貼（10 顆）', portion: '10 顆', calories: 520, protein_g: 24, carbs_g: 58, fat_g: 21 },
    },
    {
      pattern: /luwei|braised\s*dish|滷味|鹽水雞/i,
      en: { name: 'Braised Tofu, Chicken & Greens (Luwei)', portion: '1 bowl', calories: 460, protein_g: 36, carbs_g: 34, fat_g: 19 },
      zh: { name: '滷味／鹽水雞（雞肉＋豆干＋青菜）', portion: '1 份', calories: 460, protein_g: 36, carbs_g: 34, fat_g: 19 },
    },
    {
      pattern: /fried\s*rice|炒飯/i,
      en: { name: 'Chinese Egg & Pork Fried Rice', portion: '1 plate (~350g)', calories: 690, protein_g: 22, carbs_g: 86, fat_g: 28 },
      zh: { name: '肉絲蛋炒飯', portion: '1 盤 (~350g)', calories: 690, protein_g: 22, carbs_g: 86, fat_g: 28 },
    },
    {
      pattern: /chicken\s*breast|grilled\s*chicken|sous-?vide|雞胸|舒肥雞/i,
      en: { name: 'Grilled Chicken Breast', portion: '150g', calories: 225, protein_g: 43, carbs_g: 1, fat_g: 4.5 },
      zh: { name: '舒肥嫩雞胸肉', portion: '150g', calories: 225, protein_g: 43, carbs_g: 1, fat_g: 4.5 },
    },
    {
      pattern: /chicken\s*(leg|thigh)|雞腿/i,
      en: { name: 'Roasted Chicken Thigh', portion: '1 piece', calories: 295, protein_g: 32, carbs_g: 5, fat_g: 16 },
      zh: { name: '滷／烤雞腿', portion: '1 隻', calories: 295, protein_g: 32, carbs_g: 5, fat_g: 16 },
    },
    {
      pattern: /salmon|poke|鮭魚|波奇/i,
      en: { name: 'Salmon & Avocado Poke Mix', portion: '1 serving', calories: 340, protein_g: 27, carbs_g: 14, fat_g: 20 },
      zh: { name: '鮭魚酪梨配菜組', portion: '1 份', calories: 340, protein_g: 27, carbs_g: 14, fat_g: 20 },
    },
    {
      pattern: /beef\s*noodle|ramen|noodle\s*soup|牛肉麵|湯麵|乾麵/i,
      en: { name: 'Chinese Beef Noodle Soup (Half Broth)', portion: '1 bowl', calories: 610, protein_g: 36, carbs_g: 72, fat_g: 19 },
      zh: { name: '中式湯麵／牛肉麵（湯喝一半）', portion: '1 碗', calories: 610, protein_g: 36, carbs_g: 72, fat_g: 19 },
    },
    {
      pattern: /sweet\s*potato|地瓜/i,
      en: { name: 'Roasted Sweet Potato', portion: '150g', calories: 185, protein_g: 2.5, carbs_g: 43, fat_g: 0.5 },
      zh: { name: '烤紅肉地瓜', portion: '150g', calories: 185, protein_g: 2.5, carbs_g: 43, fat_g: 0.5 },
    },
    {
      pattern: /latte|coffee|tea|drink|拿鐵|咖啡|手搖|鮮奶茶/i,
      en: { name: 'Tea Latte / Iced Latte (Unsweetened)', portion: '400ml', calories: 140, protein_g: 7, carbs_g: 11, fat_g: 7 },
      zh: { name: '鮮奶茶／無糖拿鐵', portion: '400ml', calories: 140, protein_g: 7, carbs_g: 11, fat_g: 7 },
    },
    {
      pattern: /whey|protein\s*shake|乳清|蛋白粉/i,
      en: { name: 'Whey Protein Isolate', portion: '1 scoop (35g)', calories: 135, protein_g: 27, carbs_g: 3, fat_g: 1.5 },
      zh: { name: '分離乳清蛋白', portion: '1 匙 35g', calories: 135, protein_g: 27, carbs_g: 3, fat_g: 1.5 },
    },
    {
      pattern: /bento|buffet|stir-?fry|便當|自助餐|熱炒|青菜|白飯|紫米/i,
      en: {
        name: 'Rice & 3 Chinese Stir-Fried Sides (incl. oil)',
        portion: '1 serving',
        calories: /home-cooked|light\s*oil|少油自煮/i.test(combined) ? 330 : 410,
        protein_g: 10,
        carbs_g: 62,
        fat_g: /home-cooked|light\s*oil|少油自煮/i.test(combined) ? 5 : 13,
      },
      zh: {
        name: '白飯／五穀飯與三樣中式炒青菜（含烹調油）',
        portion: '1 份',
        calories: /home-cooked|light\s*oil|少油自煮/i.test(combined) ? 330 : 410,
        protein_g: 10,
        carbs_g: 62,
        fat_g: /home-cooked|light\s*oil|少油自煮/i.test(combined) ? 5 : 13,
      },
    },
  ];

  for (const entry of catalog) {
    if (entry.pattern.test(combined)) matched.push({ ...(isZh ? entry.zh : entry.en) });
  }

  if (matched.length === 0) {
    if (input.imageDataUrl) {
      matched.push(
        isZh
          ? { name: '中式主菜（雞胸／去皮雞腿）', portion: '150g', calories: 250, protein_g: 40, carbs_g: 3, fat_g: 8 }
          : { name: 'Chinese Main Protein (Chicken / Lean Pork)', portion: '150g', calories: 250, protein_g: 40, carbs_g: 3, fat_g: 8 },
        isZh
          ? { name: '白飯／紫米飯', portion: '180g', calories: 250, protein_g: 5, carbs_g: 54, fat_g: 1 }
          : { name: 'Steamed Rice Bowl', portion: '180g', calories: 250, protein_g: 5, carbs_g: 54, fat_g: 1 },
        isZh
          ? { name: '中式炒青菜配菜（含烹調油）', portion: '2 樣', calories: 155, protein_g: 5, carbs_g: 11, fat_g: 10 }
          : { name: 'Stir-Fried Chinese Greens (incl. oil)', portion: '2 sides', calories: 155, protein_g: 5, carbs_g: 11, fat_g: 10 },
      );
    } else {
      matched.push({
        name: text || (isZh ? '中式外食餐點' : 'Chinese Meal'),
        portion: isZh ? '1 份' : '1 serving',
        calories: 580,
        protein_g: 30,
        carbs_g: 64,
        fat_g: 22,
      });
    }
  }

  return normalize(
    matched,
    text ||
      (input.imageDataUrl
        ? isZh
          ? '中式健康便當（Demo AI 辨識）'
          : 'Chinese Bento Meal (Demo AI)'
        : isZh
          ? '中式料理估算'
          : 'Chinese Meal Estimate'),
    isZh
      ? '已套用中式料理油脂與份量估算規則（目前為瀏覽器 Demo 模式；綁定 Apps Script + Gemini API Key 即啟用真實視覺辨識）。'
      : 'Applied Chinese/Taiwanese oil & portion calibration (Browser Demo mode — connect Apps Script + Gemini API Key in Settings for live vision analysis).',
  );
}

const DEMO_ZH_MEALS: Record<
  string,
  { name: string; notes: string; items: Array<{ name: string; portion: string }> }
> = {
  'meal-demo-1': {
    name: '超商無糖豆漿 + 茶葉蛋兩顆 + 鮭魚御飯糰',
    notes: '上班前快速解決',
    items: [
      { name: '無糖高纖豆漿', portion: '400ml' },
      { name: '茶葉蛋', portion: '2 顆' },
      { name: '鮭魚御飯糰', portion: '1 個' },
    ],
  },
  'meal-demo-2': {
    name: '香料烤雞胸紫米健康便當',
    notes: '飯吃一半、青菜少油',
    items: [
      { name: '烤雞胸肉', portion: '160g' },
      { name: '紫米飯（半份）', portion: '120g' },
      { name: '溏心蛋', portion: '半顆' },
      { name: '烤地瓜與青花菜青江菜', portion: '1 份' },
    ],
  },
  'meal-demo-3': {
    name: '雙倍巧克力乳清蛋白',
    notes: '練前補充',
    items: [{ name: '分離乳清蛋白', portion: '1 匙 35g' }],
  },
  'meal-demo-4': {
    name: '鮭魚酪梨毛豆波奇碗',
    notes: '和風醬另外放只加一半',
    items: [
      { name: '生食級鮭魚丁', portion: '120g' },
      { name: '糙米飯', portion: '150g' },
      { name: '酪梨切片', portion: '50g' },
      { name: '毛豆、海帶絲與小黃瓜', portion: '1 份' },
    ],
  },
  'meal-demo-5': {
    name: '自助餐滷雞腿去皮 + 三樣青菜 + 五穀飯',
    notes: 'AI 文字估算後微調',
    items: [
      { name: '滷雞腿（去皮）', portion: '1 隻' },
      { name: '五穀飯', portion: '1 碗' },
      { name: '炒時蔬與番茄炒蛋', portion: '3 格' },
    ],
  },
  'meal-demo-6': {
    name: '清燉牛肉麵（半麵加蛋）',
    notes: '湯喝一半',
    items: [
      { name: '清燉牛腱肉', portion: '120g' },
      { name: '拉麵（半份）與湯頭', portion: '1 碗' },
      { name: '滷蛋與燙青菜', portion: '1 份' },
    ],
  },
};

const DEMO_ZH_EXERCISES: Record<string, string> = {
  'Barbell Bench Press': '槓鈴臥推',
  'Incline Dumbbell Press': '上斜啞鈴臥推',
  'Dumbbell Lateral Raise': '啞鈴側平舉',
  'Cable Tricep Pushdown': '繩索三頭下壓',
  'Lat Pulldown': '滑輪下拉',
  'Seated Cable Row': '坐姿划船',
  'Face Pull': '臉拉 Face Pull',
  'Dumbbell Bicep Curl': '啞鈴二頭彎舉',
  'Barbell Back Squat': '槓鈴深蹲',
  'Romanian Deadlift': '羅馬尼亞硬舉',
  'Bulgarian Split Squat': '保加利亞分腿蹲',
  'Seated Leg Curl': '坐姿腿彎舉',
};

const DEMO_ZH_WORKOUTS: Record<string, { title: string; notes: string }> = {
  'wk-demo-1': { title: '推日 Push — 胸肩三頭', notes: '臥推狀態很好，最後一組 RPE 8.5' },
  'wk-demo-2': { title: '拉日 Pull — 背與二頭', notes: '背闊肌感受度佳' },
  'wk-demo-3': { title: '河濱 Zone 2 慢跑 5K', notes: '平均心率 142 bpm，配速穩定' },
  'wk-demo-4': { title: '腿日 Leg — 腿臀強化', notes: '深蹲主組加 2.5 kg' },
  'wk-demo-5': { title: '推日 Push — 上週胸肩', notes: '' },
};

const DEMO_ZH_SET_NOTES: Record<string, string> = {
  'New PR': '新突破',
  'Per hand': '單手重量',
};

const DEMO_ZH_TEMPLATES: Record<string, { name: string; notes: string }> = {
  'tpl-1': { name: '雙倍巧克力乳清蛋白（1 匙）', notes: '加水 300ml' },
  'tpl-2': { name: '超商無糖豆漿 + 水煮蛋兩顆', notes: '高蛋白快速早餐' },
  'tpl-3': { name: '舒肥雞胸肉（150g）+ 烤地瓜', notes: '減脂萬用組合' },
  'tpl-4': { name: '無糖美式咖啡 + 希臘優格堅果碗', notes: '' },
};

const DEMO_ZH_ROUTINES: Record<string, { name: string; notes: string }> = {
  'rtn-push': { name: '推日課表（胸 / 肩 / 三頭）', notes: '主組組間休息 90–120 秒' },
  'rtn-pull': { name: '拉日課表（背 / 後三角 / 二頭）', notes: '注重肩胛骨後收控制' },
  'rtn-legs': { name: '腿日課表（股四頭 / 腿後 / 臀）', notes: '大重量組間休息 120 秒' },
};

const DEMO_ZH_BODY_NOTES: Record<string, string> = {
  'Fasted morning weigh-in': '晨起空腹量測',
  'High-sodium dinner water retention': '前晚聚餐偏鹹水腫',
};

export function localizeDemoPayload(
  payload: BootstrapPayload,
  locale: 'en' | 'zh-TW',
): BootstrapPayload {
  if (locale !== 'zh-TW' || payload.status.storageMode !== 'demo') {
    return payload;
  }

  return {
    ...payload,
    meals: payload.meals.map((m) => {
      const zh = DEMO_ZH_MEALS[m.id];
      if (!zh) return m;
      return {
        ...m,
        name: zh.name,
        notes: zh.notes,
        items: m.items.map((it, idx) =>
          zh.items[idx] ? { ...it, name: zh.items[idx].name, portion: zh.items[idx].portion } : it,
        ),
      };
    }),
    mealTemplates: payload.mealTemplates.map((t) => {
      const zh = DEMO_ZH_TEMPLATES[t.id];
      return zh ? { ...t, name: zh.name, notes: zh.notes } : t;
    }),
    workouts: payload.workouts.map((w) => {
      const zh = DEMO_ZH_WORKOUTS[w.id];
      return {
        ...w,
        title: zh ? zh.title : w.title,
        notes: zh ? zh.notes : w.notes,
        sets: w.sets.map((s) => ({
          ...s,
          exercise: DEMO_ZH_EXERCISES[s.exercise] || s.exercise,
          notes: DEMO_ZH_SET_NOTES[s.notes] || s.notes,
        })),
      };
    }),
    workoutRoutines: payload.workoutRoutines.map((r) => {
      const zh = DEMO_ZH_ROUTINES[r.id];
      return {
        ...r,
        name: zh ? zh.name : r.name,
        notes: zh ? zh.notes : r.notes,
        exercises: r.exercises.map((ex) => ({
          ...ex,
          exercise: DEMO_ZH_EXERCISES[ex.exercise] || ex.exercise,
        })),
      };
    }),
    bodyMetrics: payload.bodyMetrics.map((b) => ({
      ...b,
      notes: DEMO_ZH_BODY_NOTES[b.notes] || b.notes,
    })),
  };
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
    locale?: 'en' | 'zh-TW';
    presetPrompts?: string[];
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
