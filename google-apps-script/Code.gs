/**
 * FitLog Sheet — Google Apps Script Backend (Single-File Drop-In)
 *
 * Setup (2 minutes):
 * 1. Create a blank Google Sheet -> Extensions -> Apps Script.
 * 2. Paste this entire file into Code.gs and click Save.
 * 3. Go to Project Settings (gear icon) -> Script Properties and add:
 *    - SECRET_TOKEN: any private passphrase you choose (e.g. fitlog-my-secret)
 *    - GEMINI_API_KEY: your Google AI Studio Gemini API Key
 * 4. Click Deploy -> New deployment -> Web app:
 *    - Execute as: Me
 *    - Who has access: Anyone (protected by SECRET_TOKEN)
 * 5. Copy the Web App URL and paste it into FitLog Sheet -> Settings.
 */

const TABS = {
  Meals: ['id', 'date', 'time', 'meal_type', 'name', 'items_json', 'calories', 'protein_g', 'carbs_g', 'fat_g', 'notes', 'photo_ref', 'source', 'created_at'],
  Workouts: ['id', 'date', 'time', 'category', 'title', 'duration_min', 'calories_burned', 'notes', 'created_at'],
  WorkoutSets: ['id', 'workout_id', 'date', 'exercise', 'set_no', 'weight_kg', 'reps', 'rpe', 'notes'],
  BodyMetrics: ['id', 'date', 'weight_kg', 'body_fat_pct', 'muscle_kg', 'waist_cm', 'notes', 'created_at'],
  MealTemplates: ['id', 'name', 'meal_type', 'calories', 'protein_g', 'carbs_g', 'fat_g', 'notes'],
  WorkoutRoutines: ['id', 'name', 'category', 'exercises_json', 'notes'],
  Goals: ['key', 'value', 'updated_at'],
  DailySummary: ['date', 'intake_kcal', 'protein_g', 'carbs_g', 'fat_g', 'workout_burn_kcal', 'net_kcal', 'weight_kg', 'body_fat_pct'],
};

const DEFAULT_GOALS = {
  daily_calories: 2100,
  protein_g: 150,
  carbs_g: 220,
  fat_g: 65,
  target_weight_kg: 68.0,
  target_body_fat_pct: 15.0,
  weekly_workout_days: 4,
};

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents || '{}');
    const props = PropertiesService.getScriptProperties();
    const expectedToken = (props.getProperty('SECRET_TOKEN') || '').trim();
    if (expectedToken && body.token !== expectedToken) {
      return jsonOut({ ok: false, error: 'Invalid Secret Token. Check your Settings configuration.' });
    }

    const action = body.action;
    const p = body.payload || {};

    if (action === 'initSheets') return jsonOut({ ok: true, data: initSchema() });
    if (action === 'bootstrap') return jsonOut({ ok: true, data: loadAllData() });
    if (action === 'analyzeMeal') return jsonOut({ ok: true, data: analyzeMealWithGemini(p) });

    if (action === 'addMeal') return jsonOut({ ok: true, data: addMeal(p) });
    if (action === 'updateMeal') return jsonOut({ ok: true, data: updateMeal(p) });
    if (action === 'deleteMeal') { deleteByColumn('Meals', 1, p.id); return jsonOut({ ok: true, data: { ok: true } }); }

    if (action === 'addMealTemplate') return jsonOut({ ok: true, data: addMealTemplate(p) });
    if (action === 'deleteMealTemplate') { deleteByColumn('MealTemplates', 1, p.id); return jsonOut({ ok: true, data: { ok: true } }); }

    if (action === 'addWorkout') return jsonOut({ ok: true, data: addWorkout(p) });
    if (action === 'updateWorkout') return jsonOut({ ok: true, data: updateWorkout(p) });
    if (action === 'deleteWorkout') {
      deleteByColumn('WorkoutSets', 2, p.id);
      deleteByColumn('Workouts', 1, p.id);
      return jsonOut({ ok: true, data: { ok: true } });
    }

    if (action === 'addWorkoutRoutine') return jsonOut({ ok: true, data: addWorkoutRoutine(p) });
    if (action === 'deleteWorkoutRoutine') { deleteByColumn('WorkoutRoutines', 1, p.id); return jsonOut({ ok: true, data: { ok: true } }); }

    if (action === 'addBodyMetric') return jsonOut({ ok: true, data: addBodyMetric(p) });
    if (action === 'updateBodyMetric') return jsonOut({ ok: true, data: updateBodyMetric(p) });
    if (action === 'deleteBodyMetric') { deleteByColumn('BodyMetrics', 1, p.id); return jsonOut({ ok: true, data: { ok: true } }); }

    if (action === 'updateGoals') return jsonOut({ ok: true, data: saveGoals(p) });

    return jsonOut({ ok: false, error: 'Unknown action: ' + action });
  } catch (err) {
    return jsonOut({ ok: false, error: err && err.message ? err.message : String(err) });
  }
}

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function initSchema() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const created = [];
  Object.keys(TABS).forEach(function (name) {
    let sh = ss.getSheetByName(name);
    if (!sh) {
      sh = ss.insertSheet(name);
      sh.setFrozenRows(1);
      created.push(name);
    }
    if (sh.getLastRow() === 0) {
      sh.getRange(1, 1, 1, TABS[name].length).setValues([TABS[name]]);
    }
  });

  const goalsSheet = ss.getSheetByName('Goals');
  if (goalsSheet.getLastRow() < 2) {
    saveGoals(DEFAULT_GOALS);
  }

  const summary = ss.getSheetByName('DailySummary');
  if (summary.getLastRow() < 2) {
    const rows = [];
    for (let r = 2; r <= 61; r++) {
      rows.push([
        r === 2 ? '=SORT(UNIQUE(FILTER({Meals!B2:B;Workouts!B2:B;BodyMetrics!B2:B}, LEN({Meals!B2:B;Workouts!B2:B;BodyMetrics!B2:B})>0)), 1, FALSE)' : '',
        '=IF(A' + r + '="","",SUMIF(Meals!$B$2:$B, A' + r + ', Meals!$G$2:$G))',
        '=IF(A' + r + '="","",SUMIF(Meals!$B$2:$B, A' + r + ', Meals!$H$2:$H))',
        '=IF(A' + r + '="","",SUMIF(Meals!$B$2:$B, A' + r + ', Meals!$I$2:$I))',
        '=IF(A' + r + '="","",SUMIF(Meals!$B$2:$B, A' + r + ', Meals!$J$2:$J))',
        '=IF(A' + r + '="","",SUMIF(Workouts!$B$2:$B, A' + r + ', Workouts!$G$2:$G))',
        '=IF(A' + r + '="","",B' + r + '-F' + r + ')',
        '=IF(A' + r + '="","",IFERROR(AVERAGEIF(BodyMetrics!$B$2:$B, A' + r + ', BodyMetrics!$C$2:$C),""))',
        '=IF(A' + r + '="","",IFERROR(AVERAGEIF(BodyMetrics!$B$2:$B, A' + r + ', BodyMetrics!$D$2:$D),""))',
      ]);
    }
    summary.getRange(2, 1, rows.length, 9).setValues(rows);
  }

  return {
    message: created.length
      ? 'Created tabs: ' + created.join(', ') + ' with DailySummary formulas.'
      : 'All 8 Google Sheets tabs and headers are ready.',
  };
}

function getRows(tabName) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName(tabName);
  if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, TABS[tabName].length).getValues();
}

function fmtDate(val) {
  if (val instanceof Date) return Utilities.formatDate(val, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  return String(val || '');
}

function parseJsonSafe(s, fb) {
  try { return s ? JSON.parse(String(s)) : fb; } catch (e) { return fb; }
}

function toNullableNum(v) {
  if (v === '' || v === null || v === undefined) return null;
  const n = Number(v);
  return isFinite(n) ? n : null;
}

function loadAllData() {
  initSchema();
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const props = PropertiesService.getScriptProperties();

  const meals = getRows('Meals').filter(function (r) { return r[0]; }).map(function (r) {
    return {
      id: String(r[0]), date: fmtDate(r[1]), time: String(r[2] || '12:00'),
      meal_type: String(r[3] || 'lunch'), name: String(r[4] || ''),
      items: parseJsonSafe(r[5], []), calories: Number(r[6]) || 0,
      protein_g: Number(r[7]) || 0, carbs_g: Number(r[8]) || 0, fat_g: Number(r[9]) || 0,
      notes: String(r[10] || ''), photo_ref: String(r[11] || ''),
      source: String(r[12] || 'manual'), created_at: String(r[13] || ''),
    };
  });

  const setsMap = {};
  getRows('WorkoutSets').forEach(function (r) {
    if (!r[0] || !r[1]) return;
    const wkId = String(r[1]);
    if (!setsMap[wkId]) setsMap[wkId] = [];
    setsMap[wkId].push({
      id: String(r[0]), workout_id: wkId, date: fmtDate(r[2]),
      exercise: String(r[3] || ''), set_no: Number(r[4]) || 1,
      weight_kg: Number(r[5]) || 0, reps: Number(r[6]) || 0,
      rpe: toNullableNum(r[7]), notes: String(r[8] || ''),
    });
  });

  const workouts = getRows('Workouts').filter(function (r) { return r[0]; }).map(function (r) {
    const id = String(r[0]);
    return {
      id: id, date: fmtDate(r[1]), time: String(r[2] || '18:00'),
      category: String(r[3] || 'strength'), title: String(r[4] || ''),
      duration_min: Number(r[5]) || 0, calories_burned: Number(r[6]) || 0,
      notes: String(r[7] || ''), created_at: String(r[8] || ''),
      sets: (setsMap[id] || []).sort(function (a, b) { return a.set_no - b.set_no; }),
    };
  });

  const bodyMetrics = getRows('BodyMetrics').filter(function (r) { return r[0]; }).map(function (r) {
    return {
      id: String(r[0]), date: fmtDate(r[1]), weight_kg: Number(r[2]) || 0,
      body_fat_pct: toNullableNum(r[3]), muscle_kg: toNullableNum(r[4]),
      waist_cm: toNullableNum(r[5]), notes: String(r[6] || ''), created_at: String(r[7] || ''),
    };
  });

  const mealTemplates = getRows('MealTemplates').filter(function (r) { return r[0]; }).map(function (r) {
    return {
      id: String(r[0]), name: String(r[1] || ''), meal_type: String(r[2] || 'snack'),
      calories: Number(r[3]) || 0, protein_g: Number(r[4]) || 0,
      carbs_g: Number(r[5]) || 0, fat_g: Number(r[6]) || 0, notes: String(r[7] || ''),
    };
  });

  const workoutRoutines = getRows('WorkoutRoutines').filter(function (r) { return r[0]; }).map(function (r) {
    return {
      id: String(r[0]), name: String(r[1] || ''), category: String(r[2] || 'strength'),
      exercises: parseJsonSafe(r[3], []), notes: String(r[4] || ''),
    };
  });

  const gMap = {};
  getRows('Goals').forEach(function (r) { if (r[0]) gMap[String(r[0])] = r[1]; });
  const goals = {
    daily_calories: Number(gMap.daily_calories) || DEFAULT_GOALS.daily_calories,
    protein_g: Number(gMap.protein_g) || DEFAULT_GOALS.protein_g,
    carbs_g: Number(gMap.carbs_g) || DEFAULT_GOALS.carbs_g,
    fat_g: Number(gMap.fat_g) || DEFAULT_GOALS.fat_g,
    target_weight_kg: Number(gMap.target_weight_kg) || DEFAULT_GOALS.target_weight_kg,
    target_body_fat_pct: Number(gMap.target_body_fat_pct) || DEFAULT_GOALS.target_body_fat_pct,
    weekly_workout_days: Number(gMap.weekly_workout_days) || DEFAULT_GOALS.weekly_workout_days,
    updated_at: new Date().toISOString(),
  };

  return {
    aiEnabled: Boolean((props.getProperty('GEMINI_API_KEY') || '').trim()),
    spreadsheetUrl: ss.getUrl(),
    goals: goals,
    meals: meals,
    workouts: workouts,
    bodyMetrics: bodyMetrics,
    mealTemplates: mealTemplates,
    workoutRoutines: workoutRoutines,
  };
}

function savePhotoToDrive(dataUrl, dateStr) {
  const m = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/.exec(String(dataUrl || ''));
  if (!m) return '';
  const mime = m[1];
  const bytes = Utilities.base64Decode(m[2]);
  const ext = mime.indexOf('png') >= 0 ? 'png' : 'jpg';
  const blob = Utilities.newBlob(bytes, mime, 'meal-' + dateStr + '-' + Date.now() + '.' + ext);
  const folders = DriveApp.getFoldersByName('FitLog Sheet Photos');
  const folder = folders.hasNext() ? folders.next() : DriveApp.createFolder('FitLog Sheet Photos');
  const file = folder.createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return 'https://drive.google.com/thumbnail?id=' + file.getId() + '&sz=w1000';
}

function deleteByColumn(tabName, colIdx1Based, targetId) {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(tabName);
  if (!sh || sh.getLastRow() < 2) return;
  const vals = sh.getRange(2, colIdx1Based, sh.getLastRow() - 1, 1).getValues();
  for (let i = vals.length - 1; i >= 0; i--) {
    if (String(vals[i][0]) === String(targetId)) {
      sh.deleteRow(i + 2);
    }
  }
}

function addMeal(p) {
  const id = 'meal-' + Date.now() + '-' + Math.floor(Math.random() * 1000);
  const photoRef = p.photoDataUrl ? savePhotoToDrive(p.photoDataUrl, p.date) : '';
  const rec = {
    id: id, date: p.date, time: p.time || '12:00', meal_type: p.meal_type || 'lunch',
    name: p.name, items: p.items || [], calories: Math.round(Number(p.calories) || 0),
    protein_g: Number(p.protein_g) || 0, carbs_g: Number(p.carbs_g) || 0, fat_g: Number(p.fat_g) || 0,
    notes: p.notes || '', photo_ref: photoRef, source: p.source || 'manual', created_at: new Date().toISOString(),
  };
  SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Meals').appendRow([
    rec.id, rec.date, rec.time, rec.meal_type, rec.name, JSON.stringify(rec.items),
    rec.calories, rec.protein_g, rec.carbs_g, rec.fat_g, rec.notes, rec.photo_ref, rec.source, rec.created_at,
  ]);
  return rec;
}

function updateMeal(p) {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Meals');
  const rows = getRows('Meals');
  for (let i = 0; i < rows.length; i++) {
    if (String(rows[i][0]) === String(p.id)) {
      let photoRef = String(rows[i][11] || '');
      if (p.removePhoto) photoRef = '';
      if (p.photoDataUrl) photoRef = savePhotoToDrive(p.photoDataUrl, p.date);
      const updated = [
        p.id, p.date, p.time, p.meal_type, p.name, JSON.stringify(p.items || []),
        Math.round(Number(p.calories) || 0), Number(p.protein_g) || 0, Number(p.carbs_g) || 0, Number(p.fat_g) || 0,
        p.notes || '', photoRef, String(rows[i][12] || 'manual'), String(rows[i][13] || ''),
      ];
      sh.getRange(i + 2, 1, 1, 14).setValues([updated]);
      return { id: p.id, date: p.date, time: p.time, meal_type: p.meal_type, name: p.name, items: p.items || [], calories: updated[6], protein_g: updated[7], carbs_g: updated[8], fat_g: updated[9], notes: updated[10], photo_ref: photoRef, source: updated[12], created_at: updated[13] };
    }
  }
  throw new Error('Meal record not found in sheet');
}

function addMealTemplate(p) {
  const id = 'tpl-' + Date.now();
  SpreadsheetApp.getActiveSpreadsheet().getSheetByName('MealTemplates').appendRow([
    id, p.name, p.meal_type || 'snack', Number(p.calories) || 0, Number(p.protein_g) || 0, Number(p.carbs_g) || 0, Number(p.fat_g) || 0, p.notes || '',
  ]);
  return Object.assign({ id: id }, p);
}

function addWorkout(p) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const id = 'wk-' + Date.now();
  const created = new Date().toISOString();
  ss.getSheetByName('Workouts').appendRow([
    id, p.date, p.time || '18:00', p.category || 'strength', p.title,
    Number(p.duration_min) || 0, Number(p.calories_burned) || 0, p.notes || '', created,
  ]);
  const sets = writeWorkoutSets(id, p.date, p.sets || []);
  return Object.assign({ id: id, created_at: created, sets: sets }, p);
}

function updateWorkout(p) {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Workouts');
  const rows = getRows('Workouts');
  for (let i = 0; i < rows.length; i++) {
    if (String(rows[i][0]) === String(p.id)) {
      sh.getRange(i + 2, 1, 1, 9).setValues([[
        p.id, p.date, p.time, p.category, p.title, Number(p.duration_min) || 0, Number(p.calories_burned) || 0, p.notes || '', String(rows[i][8] || ''),
      ]]);
      deleteByColumn('WorkoutSets', 2, p.id);
      const sets = writeWorkoutSets(p.id, p.date, p.sets || []);
      return Object.assign({ sets: sets }, p);
    }
  }
  throw new Error('Workout record not found in sheet');
}

function writeWorkoutSets(workoutId, date, rawSets) {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('WorkoutSets');
  const counts = {};
  const saved = [];
  rawSets.forEach(function (s, idx) {
    if (!s.exercise) return;
    counts[s.exercise] = (counts[s.exercise] || 0) + 1;
    const setObj = {
      id: 'set-' + Date.now() + '-' + idx,
      workout_id: workoutId, date: date, exercise: s.exercise, set_no: counts[s.exercise],
      weight_kg: Number(s.weight_kg) || 0, reps: Number(s.reps) || 0,
      rpe: s.rpe !== null && s.rpe !== undefined && s.rpe !== '' ? Number(s.rpe) : null,
      notes: s.notes || '',
    };
    saved.push(setObj);
    sh.appendRow([setObj.id, setObj.workout_id, setObj.date, setObj.exercise, setObj.set_no, setObj.weight_kg, setObj.reps, setObj.rpe === null ? '' : setObj.rpe, setObj.notes]);
  });
  return saved;
}

function addWorkoutRoutine(p) {
  const id = 'rtn-' + Date.now();
  SpreadsheetApp.getActiveSpreadsheet().getSheetByName('WorkoutRoutines').appendRow([
    id, p.name, p.category || 'strength', JSON.stringify(p.exercises || []), p.notes || '',
  ]);
  return Object.assign({ id: id }, p);
}

function addBodyMetric(p) {
  const id = 'bm-' + Date.now();
  const created = new Date().toISOString();
  SpreadsheetApp.getActiveSpreadsheet().getSheetByName('BodyMetrics').appendRow([
    id, p.date, Number(p.weight_kg), p.body_fat_pct === null ? '' : p.body_fat_pct,
    p.muscle_kg === null ? '' : p.muscle_kg, p.waist_cm === null ? '' : p.waist_cm, p.notes || '', created,
  ]);
  return Object.assign({ id: id, created_at: created }, p);
}

function updateBodyMetric(p) {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('BodyMetrics');
  const rows = getRows('BodyMetrics');
  for (let i = 0; i < rows.length; i++) {
    if (String(rows[i][0]) === String(p.id)) {
      sh.getRange(i + 2, 1, 1, 8).setValues([[
        p.id, p.date, Number(p.weight_kg), p.body_fat_pct === null ? '' : p.body_fat_pct,
        p.muscle_kg === null ? '' : p.muscle_kg, p.waist_cm === null ? '' : p.waist_cm, p.notes || '', String(rows[i][7] || ''),
      ]]);
      return p;
    }
  }
  throw new Error('Body metric record not found in sheet');
}

function saveGoals(g) {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Goals');
  const now = new Date().toISOString();
  const rows = [
    ['daily_calories', g.daily_calories, now],
    ['protein_g', g.protein_g, now],
    ['carbs_g', g.carbs_g, now],
    ['fat_g', g.fat_g, now],
    ['target_weight_kg', g.target_weight_kg, now],
    ['target_body_fat_pct', g.target_body_fat_pct, now],
    ['weekly_workout_days', g.weekly_workout_days, now],
  ];
  sh.getRange(2, 1, rows.length, 3).setValues(rows);
  return Object.assign({}, g, { updated_at: now });
}

function analyzeMealWithGemini(p) {
  const apiKey = (PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY') || '').trim();
  if (!apiKey) throw new Error('GEMINI_API_KEY is not set in Apps Script Script Properties');

  const parts = [];
  if (p.imageDataUrl) {
    const m = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/.exec(String(p.imageDataUrl));
    if (m) parts.push({ inline_data: { mime_type: m[1], data: m[2] } });
  }

  const langRule = p.locale === 'zh-TW'
    ? 'Respond with natural Traditional Chinese (Taiwan) dish names, portions, and notes.'
    : 'Respond with clear English dish names, portions, and notes.';

  const chineseCuisineGuide =
    'You specialize in Chinese & Taiwanese everyday cuisine (bento boxes, cafeteria buffets, stir-fries, braised dishes/luwei, dumplings, noodle soups, hotpot, convenience store meals, tea drinks). ' +
    'Account realistically for hidden restaurant stir-fry oil (~5-10g oil per dish unless noted home-cooked/light oil), braising sauces/cornstarch glazes, fried breading/chicken skin, rice bowl sizes (~200-220g cooked rice = ~280 kcal), and soup oil.';

  let prompt = 'You are a pragmatic registered dietitian. ' + chineseCuisineGuide + ' ' + langRule + ' Estimate calories (kcal) and macros (protein_g, carbs_g, fat_g in grams) for the meal below. Ensure total calories and macros equal the sum of items. Return strict JSON matching: {"name":"","meal_type":"lunch","items":[{"name":"","portion":"","calories":0,"protein_g":0,"carbs_g":0,"fat_g":0}],"calories":0,"protein_g":0,"carbs_g":0,"fat_g":0,"confidence":"medium","notes":""}.\n';
  if (p.presetPrompts && p.presetPrompts.length) {
    prompt += 'Selected cuisine analysis context:\n- ' + p.presetPrompts.join('\n- ') + '\n';
  }
  if (p.previousResult && p.refinement) {
    prompt += 'Previous JSON estimate: ' + JSON.stringify(p.previousResult) + '\nUser adjustment note: "' + p.refinement + '". Recalculate only affected items and return the updated complete JSON.';
  } else {
    if (p.description) prompt += 'User text description: ' + p.description + '\n';
    prompt += 'Meal type hint: ' + (p.mealType || 'lunch');
  }
  parts.push({ text: prompt });

  const url = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=' + encodeURIComponent(apiKey);
  const res = UrlFetchApp.fetch(url, {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify({
      contents: [{ role: 'user', parts: parts }],
      generationConfig: { temperature: 0.2, responseMimeType: 'application/json' },
    }),
    muteHttpExceptions: true,
  });

  const json = JSON.parse(res.getContentText());
  const text = json.candidates && json.candidates[0] && json.candidates[0].content.parts[0].text;
  if (!text) throw new Error('Gemini API error: ' + res.getContentText().slice(0, 200));
  const parsed = JSON.parse(text);
  parsed.ai_mode = 'gemini';
  return parsed;
}
