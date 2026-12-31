export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export type MealSource = 'ai_photo' | 'ai_text' | 'template' | 'manual';

export interface MealItem {
  name: string;
  portion: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
}

export interface MealRecord {
  id: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  meal_type: MealType;
  name: string;
  items: MealItem[];
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  notes: string;
  photo_ref: string; // "demo/...", "data:image/...", or Google Drive URL
  source: MealSource;
  created_at: string;
}

export interface MealTemplate {
  id: string;
  name: string;
  meal_type: MealType;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  notes: string;
}

export type WorkoutCategory = 'strength' | 'cardio' | 'mixed' | 'mobility';

export interface WorkoutSetRecord {
  id: string;
  workout_id: string;
  date: string;
  exercise: string;
  set_no: number;
  weight_kg: number;
  reps: number;
  rpe: number | null;
  notes: string;
}

export interface WorkoutRecord {
  id: string;
  date: string;
  time: string;
  category: WorkoutCategory;
  title: string;
  duration_min: number;
  calories_burned: number;
  notes: string;
  created_at: string;
  sets: WorkoutSetRecord[];
}

export interface RoutineExercise {
  exercise: string;
  default_sets: number;
  default_reps: number;
  default_weight_kg: number;
}

export interface WorkoutRoutine {
  id: string;
  name: string;
  category: WorkoutCategory;
  exercises: RoutineExercise[];
  notes: string;
}

export interface BodyMetricRecord {
  id: string;
  date: string;
  weight_kg: number;
  body_fat_pct: number | null;
  muscle_kg: number | null;
  waist_cm: number | null;
  notes: string;
  created_at: string;
}

export interface GoalsConfig {
  daily_calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  target_weight_kg: number;
  target_body_fat_pct: number;
  weekly_workout_days: number;
  updated_at: string;
}

export interface MealAnalysisResult {
  name: string;
  meal_type: MealType;
  items: MealItem[];
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  confidence: 'high' | 'medium' | 'low';
  notes: string;
  ai_mode: 'gemini' | 'demo';
}

export interface AppsScriptConnectionConfig {
  scriptUrl: string;
  secretToken: string;
  spreadsheetUrl: string;
}

export interface SystemStatus {
  storageMode: 'google-sheets' | 'demo';
  aiMode: 'gemini' | 'demo';
  scriptUrl: string | null;
  spreadsheetUrl: string | null;
  geminiModel: string;
  sheetsError?: string | null;
}

export interface BootstrapPayload {
  status: SystemStatus;
  goals: GoalsConfig;
  meals: MealRecord[];
  workouts: WorkoutRecord[];
  bodyMetrics: BodyMetricRecord[];
  mealTemplates: MealTemplate[];
  workoutRoutines: WorkoutRoutine[];
}
