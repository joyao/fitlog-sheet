# FitLog Sheet

A mobile-friendly personal **Nutrition, AI Meal Photo Analysis, Strength Training & Body Composition Tracker** that runs statically on **GitHub Pages** (or locally) and syncs directly to **Google Sheets** + **Google Drive** via a drop-in **Google Apps Script** backend.

## Live Deployment (Vercel or GitHub Pages)
- **Vercel (Recommended for private or public repos)**: Import `joyao/fitlog-sheet` directly in [Vercel](https://vercel.com/new) and click **Deploy** — zero environment variables required for Browser Demo Mode.
- **GitHub Pages**: Automatically deployed via `.github/workflows/deploy-pages.yml` (`https://<username>.github.io/fitlog-sheet/`).
- Works out of the box in **Browser Demo Mode** (`localStorage` persistence, sample meals with photos, Push/Pull/Legs routines, and 14-day weight & body fat trends).

## Key Features
- **Bilingual UI & AI (English / Traditional Chinese)**
  - One-tap `EN / 繁中` toggle in the top bar (auto-detects browser language and saves preference).
- **AI Meal Photo & Text Analysis with Chinese/Taiwanese Cuisine Presets (Gemini 2.5 Flash)**
  - Built-in cuisine calibration presets (`Taiwanese Bento`, `Cafeteria Buffet`, `Chinese Stir-Fry`, `Noodle Soup ½ Broth`, `Luwei / Braised`, `Dumplings`, `Home-Cooked Light Oil`, `Tea Drink`) that account for restaurant stir-fry oil, sauces, rice bowls, and shared portions.
  - Upload or snap a meal photo (client-side compressed) or type a quick text description.
  - **One-line refinement**: adjust estimates naturally (e.g. `"Half rice"`, `"No sauce"`, `"Add 1 boiled egg"`) and recalculate instantly.
  - **Meal Favorites**: one-tap logging for staple meals without spending AI quota.
- **Strength & Cardio Workout Tracking (`Workouts` + `WorkoutSets`)**
  - Normalized sheet design storing session overviews in `Workouts` and individual sets (`exercise`, `set_no`, `weight_kg`, `reps`, `rpe`) in `WorkoutSets`.
  - **Routine Templates** (Push / Pull / Legs) that automatically pull your **last logged weight & reps** for each exercise.
  - Built-in **Rest Timer** (`60s` / `90s` / `120s` / `+15s` + audio chime) and **Exercise Progression Chart** (Estimated 1RM, Max Weight, Total Volume).
- **Body Weight & Body Fat Trends**
  - Track weight (`kg`), body fat (`%`), skeletal muscle (`kg`), and waist (`cm`) with a **7-day moving average line** to filter daily water fluctuations.
- **Google Sheets as Single Source of Truth**
  - Full create/edit/delete synchronization across 7 data tabs plus an auto-aggregated `DailySummary` formula tab.
  - Compressed meal photos automatically saved to a `FitLog Sheet Photos` folder in your Google Drive.
- **Light & Dark Mode**
  - Clean editorial light mode and gym-friendly high-contrast dark mode.

---

## Local Development

```bash
npm install
npm run dev
```

To test on a phone connected to the same Wi-Fi:
```bash
npm run dev:lan
```

---

## Connect Your Own Google Sheet + Gemini API (2 Minutes)

1. Create a blank **Google Sheet** and open **Extensions → Apps Script**.
2. Paste [`google-apps-script/Code.gs`](google-apps-script/Code.gs) into `Code.gs` and save.
3. Open **Project Settings → Script Properties** and add:
   - `SECRET_TOKEN`: any private passphrase you choose
   - `GEMINI_API_KEY`: your API key from [Google AI Studio](https://aistudio.google.com/apikey)
4. Click **Deploy → New deployment → Web app**:
   - **Execute as**: `Me`
   - **Who has access**: `Anyone` (requests are protected by your `SECRET_TOKEN`)
5. Copy the deployed **Web App URL**, open **FitLog Sheet → Settings**, paste the URL and token, save, and click **Initialize Google Sheets Tabs & Formulas**.

All 8 tabs (`Meals`, `Workouts`, `WorkoutSets`, `BodyMetrics`, `MealTemplates`, `WorkoutRoutines`, `Goals`, and `DailySummary`) will be created automatically.
