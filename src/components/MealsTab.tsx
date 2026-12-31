'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Camera,
  Check,
  Edit3,
  Loader2,
  RefreshCw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  getCurrentTimeString,
  getDailyNutrition,
  getTodayDateString,
} from '@/lib/analytics';
import { clientApi, resolvePhotoSrc } from '@/lib/client-api';
import { compressImageFileToDataUrl } from '@/lib/client-image';
import { TRANSLATIONS, type Locale } from '@/lib/i18n';
import type {
  BootstrapPayload,
  MealAnalysisResult,
  MealItem,
  MealRecord,
  MealSource,
  MealTemplate,
  MealType,
} from '@/lib/types';

export function MealsTab({
  data,
  locale,
  onReload,
  onToast,
}: {
  data: BootstrapPayload;
  locale: Locale;
  onReload: () => Promise<void>;
  onToast: (msg: string) => void;
}) {
  const t = TRANSLATIONS[locale];
  const tm = t.meals;
  const mealTypes: Array<{ value: MealType; label: string }> = [
    { value: 'breakfast', label: t.mealTypes.breakfast },
    { value: 'lunch', label: t.mealTypes.lunch },
    { value: 'dinner', label: t.mealTypes.dinner },
    { value: 'snack', label: t.mealTypes.snack },
  ];

  const [selectedDate, setSelectedDate] = useState(getTodayDateString());

  const [editingId, setEditingId] = useState<string | null>(null);
  const [mealDate, setMealDate] = useState(getTodayDateString());
  const [mealTime, setMealTime] = useState(getCurrentTimeString());
  const [mealType, setMealType] = useState<MealType>('lunch');
  const [description, setDescription] = useState('');
  const [selectedPresetIds, setSelectedPresetIds] = useState<string[]>(['bento']);
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [existingPhotoRef, setExistingPhotoRef] = useState<string>('');
  const [removePhoto, setRemovePhoto] = useState(false);

  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState<MealAnalysisResult | null>(null);
  const [refinementText, setRefinementText] = useState('');

  const [name, setName] = useState('');
  const [items, setItems] = useState<MealItem[]>([]);
  const [calories, setCalories] = useState<string>('');
  const [protein, setProtein] = useState<string>('');
  const [carbs, setCarbs] = useState<string>('');
  const [fat, setFat] = useState<string>('');
  const [notes, setNotes] = useState('');
  const [source, setSource] = useState<MealSource>('manual');
  const [saveAsTemplate, setSaveAsTemplate] = useState(false);
  const [saving, setSaving] = useState(false);

  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const dayMeals = useMemo(
    () =>
      data.meals
        .filter((m) => m.date === selectedDate)
        .sort((a, b) => a.time.localeCompare(b.time)),
    [data.meals, selectedDate],
  );

  const dayNutrition = useMemo(
    () => getDailyNutrition(data.meals, selectedDate),
    [data.meals, selectedDate],
  );

  const togglePreset = (id: string) => {
    setSelectedPresetIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const activePresetPrompts = useMemo(
    () =>
      tm.cuisinePresets
        .filter((p) => selectedPresetIds.includes(p.id))
        .map((p) => p.prompt),
    [tm.cuisinePresets, selectedPresetIds],
  );

  const resetForm = () => {
    setEditingId(null);
    setMealDate(selectedDate);
    setMealTime(getCurrentTimeString());
    setMealType('lunch');
    setDescription('');
    setPhotoDataUrl(null);
    setExistingPhotoRef('');
    setRemovePhoto(false);
    setAiResult(null);
    setRefinementText('');
    setName('');
    setItems([]);
    setCalories('');
    setProtein('');
    setCarbs('');
    setFat('');
    setNotes('');
    setSource('manual');
    setSaveAsTemplate(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const applyAiResult = (res: MealAnalysisResult, usedPhoto: boolean) => {
    setAiResult(res);
    setName(res.name);
    setMealType(res.meal_type);
    setItems(res.items);
    setCalories(String(res.calories));
    setProtein(String(res.protein_g));
    setCarbs(String(res.carbs_g));
    setFat(String(res.fat_g));
    setNotes(res.notes);
    setSource(usedPhoto ? 'ai_photo' : 'ai_text');
  };

  const handlePhotoChange = async (file: File | undefined) => {
    if (!file) return;
    try {
      const compressed = await compressImageFileToDataUrl(file);
      setPhotoDataUrl(compressed);
      setRemovePhoto(false);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to load photo');
    }
  };

  const handleAnalyze = async () => {
    if (!photoDataUrl && !description.trim() && activePresetPrompts.length === 0) {
      onToast(tm.toastNeedInput);
      return;
    }
    setAiLoading(true);
    try {
      const result = await clientApi.analyzeMeal({
        imageDataUrl: photoDataUrl,
        description,
        mealType,
        locale,
        presetPrompts: activePresetPrompts,
      });
      applyAiResult(result, Boolean(photoDataUrl));
      onToast(result.ai_mode === 'gemini' ? tm.toastGeminiDone : tm.toastDemoDone);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'AI analysis failed');
    } finally {
      setAiLoading(false);
    }
  };

  const handleRefine = async (customText?: string) => {
    const promptText = (customText ?? refinementText).trim();
    if (!aiResult || !promptText) return;
    setAiLoading(true);
    try {
      const result = await clientApi.analyzeMeal({
        imageDataUrl: photoDataUrl,
        mealType,
        previousResult: aiResult,
        refinement: promptText,
        locale,
        presetPrompts: activePresetPrompts,
      });
      applyAiResult(result, Boolean(photoDataUrl));
      setRefinementText('');
      onToast(tm.toastRefined(promptText));
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Recalculation failed');
    } finally {
      setAiLoading(false);
    }
  };

  const handleSaveMeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      onToast(tm.toastNeedName);
      return;
    }
    setSaving(true);
    try {
      await clientApi.saveMeal({
        id: editingId ?? undefined,
        date: mealDate,
        time: mealTime,
        meal_type: mealType,
        name: name.trim(),
        items,
        calories: Number(calories) || 0,
        protein_g: Number(protein) || 0,
        carbs_g: Number(carbs) || 0,
        fat_g: Number(fat) || 0,
        notes,
        photoDataUrl,
        removePhoto,
        source,
      });

      if (saveAsTemplate && !editingId) {
        await clientApi.addMealTemplate({
          name: name.trim(),
          meal_type: mealType,
          calories: Number(calories) || 0,
          protein_g: Number(protein) || 0,
          carbs_g: Number(carbs) || 0,
          fat_g: Number(fat) || 0,
          notes,
        });
      }

      setSelectedDate(mealDate);
      await onReload();
      resetForm();
      onToast(editingId ? tm.toastUpdated : tm.toastSaved);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to save meal');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickLogTemplate = async (tpl: MealTemplate) => {
    setSaving(true);
    try {
      await clientApi.saveMeal({
        date: selectedDate,
        time: getCurrentTimeString(),
        meal_type: tpl.meal_type,
        name: tpl.name,
        items: [
          {
            name: tpl.name,
            portion: '1',
            calories: tpl.calories,
            protein_g: tpl.protein_g,
            carbs_g: tpl.carbs_g,
            fat_g: tpl.fat_g,
          },
        ],
        calories: tpl.calories,
        protein_g: tpl.protein_g,
        carbs_g: tpl.carbs_g,
        fat_g: tpl.fat_g,
        notes: tpl.notes,
        source: 'template',
      });
      await onReload();
      onToast(tm.toastQuickLogged(tpl.name));
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Quick log failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTemplate = async (id: string) => {
    await clientApi.deleteMealTemplate(id);
    await onReload();
    onToast(tm.toastFavoriteRemoved);
  };

  const startEditMeal = (meal: MealRecord) => {
    setEditingId(meal.id);
    setMealDate(meal.date);
    setMealTime(meal.time);
    setMealType(meal.meal_type);
    setName(meal.name);
    setItems(meal.items || []);
    setCalories(String(meal.calories));
    setProtein(String(meal.protein_g));
    setCarbs(String(meal.carbs_g));
    setFat(String(meal.fat_g));
    setNotes(meal.notes);
    setSource(meal.source);
    setExistingPhotoRef(meal.photo_ref);
    setPhotoDataUrl(null);
    setRemovePhoto(false);
    setAiResult(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteMeal = async (meal: MealRecord) => {
    if (!window.confirm(tm.confirmDelete(meal.name))) return;
    try {
      await clientApi.deleteMeal(meal.id);
      await onReload();
      onToast(tm.toastDeleted);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to delete meal');
    }
  };

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <h1>{tm.title}</h1>
          <p className="page-subtitle">{tm.subtitle}</p>
        </div>
        <div className="row">
          <label
            htmlFor="meal-filter-date"
            style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', fontWeight: 600 }}
          >
            {tm.dateFilter}
          </label>
          <input
            id="meal-filter-date"
            type="date"
            className="input"
            style={{ width: 'auto' }}
            value={selectedDate}
            onChange={(e) => {
              setSelectedDate(e.target.value);
              if (!editingId) setMealDate(e.target.value);
            }}
          />
        </div>
      </div>

      <div className="grid-main-side">
        <section className="card">
          <div className="card-header">
            <h2 className="card-title">
              <Sparkles size={18} /> {editingId ? tm.editTitle : tm.newTitle}
            </h2>
            {editingId && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={resetForm}>
                <X size={15} /> {tm.cancel}
              </button>
            )}
          </div>

          <form onSubmit={handleSaveMeal} className="stack-sm">
            <div className="surface-inset stack-sm">
              <div className="row-between">
                <strong style={{ fontSize: '0.88rem' }}>{tm.step1Title}</strong>
                <span className="tag">
                  {data.status.aiMode === 'gemini'
                    ? `Gemini (${data.status.geminiModel})`
                    : tm.demoAiTag}
                </span>
              </div>

              <input
                ref={fileInputRef}
                id="meal-photo-input"
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={(e) => handlePhotoChange(e.target.files?.[0])}
              />

              {photoDataUrl || (existingPhotoRef && !removePhoto) ? (
                <div className="photo-preview-wrap">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photoDataUrl || resolvePhotoSrc(existingPhotoRef)}
                    alt="Meal preview"
                    className="photo-preview-img"
                  />
                  <div
                    className="row"
                    style={{
                      position: 'absolute',
                      top: '0.6rem',
                      right: '0.6rem',
                      gap: '0.4rem',
                    }}
                  >
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      {tm.replacePhoto}
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => {
                        setPhotoDataUrl(null);
                        setRemovePhoto(true);
                        if (fileInputRef.current) fileInputRef.current.value = '';
                      }}
                    >
                      <X size={14} />
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  className="photo-dropzone"
                  role="button"
                  tabIndex={0}
                  onClick={() => fileInputRef.current?.click()}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
                  }}
                >
                  <Camera size={24} style={{ color: 'var(--accent)', marginBottom: '0.35rem' }} />
                  <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{tm.dropzoneTitle}</div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                    {tm.dropzoneSub}
                  </div>
                </div>
              )}

              <div className="stack-sm" style={{ gap: '0.45rem' }}>
                <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                  {tm.cuisinePresetLabel}
                </div>
                <div className="row-wrap" style={{ gap: '0.4rem' }}>
                  {tm.cuisinePresets.map((preset) => {
                    const active = selectedPresetIds.includes(preset.id);
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        className={`chip-btn ${active ? 'active' : ''}`}
                        onClick={() => togglePreset(preset.id)}
                        title={preset.prompt}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="field">
                <label htmlFor="meal-ai-desc">{tm.descLabel}</label>
                <input
                  id="meal-ai-desc"
                  className="input"
                  placeholder={tm.descPlaceholder}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <button
                type="button"
                id="run-ai-meal-btn"
                className="btn btn-primary"
                disabled={aiLoading}
                onClick={handleAnalyze}
              >
                {aiLoading ? <Loader2 size={16} className="spin" /> : <Sparkles size={16} />}
                {aiLoading ? tm.analyzing : tm.analyzeBtn}
              </button>
            </div>

            {aiResult && (
              <div
                className="surface-inset stack-sm"
                style={{ borderLeft: '3px solid var(--accent)' }}
              >
                <div className="row-between">
                  <strong style={{ fontSize: '0.88rem' }}>{tm.breakdownTitle}</strong>
                  <span className="tag tag-accent">
                    {tm.confidence}: {tm.confidenceLevels[aiResult.confidence]}
                  </span>
                </div>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>{tm.colItem}</th>
                        <th>{tm.colPortion}</th>
                        <th>kcal</th>
                        <th>{tm.colMacros}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((it, idx) => (
                        <tr key={`${it.name}-${idx}`}>
                          <td style={{ fontWeight: 600 }}>{it.name}</td>
                          <td style={{ color: 'var(--text-secondary)' }}>{it.portion}</td>
                          <td className="tabular">{it.calories}</td>
                          <td className="tabular">
                            {it.protein_g} / {it.carbs_g} / {it.fat_g}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div
                  className="stack-sm"
                  style={{ paddingTop: '0.35rem', borderTop: '1px solid var(--border-subtle)' }}
                >
                  <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                    {tm.refinePrompt}
                  </div>
                  <div className="row-wrap">
                    {tm.refineChips.map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        className="chip-btn"
                        disabled={aiLoading}
                        onClick={() => handleRefine(chip)}
                      >
                        {chip}
                      </button>
                    ))}
                  </div>
                  <div className="row">
                    <input
                      id="meal-refine-input"
                      className="input"
                      placeholder={tm.refinePlaceholder}
                      value={refinementText}
                      onChange={(e) => setRefinementText(e.target.value)}
                    />
                    <button
                      type="button"
                      id="meal-refine-btn"
                      className="btn btn-secondary"
                      disabled={aiLoading || !refinementText.trim()}
                      onClick={() => handleRefine()}
                    >
                      <RefreshCw size={15} /> {tm.recalculate}
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div className="form-grid-3">
              <div className="field">
                <label htmlFor="meal-date">{tm.date}</label>
                <input
                  id="meal-date"
                  type="date"
                  className="input"
                  value={mealDate}
                  onChange={(e) => setMealDate(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="meal-time">{tm.time}</label>
                <input
                  id="meal-time"
                  type="time"
                  className="input"
                  value={mealTime}
                  onChange={(e) => setMealTime(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="meal-type">{tm.mealType}</label>
                <select
                  id="meal-type"
                  className="select"
                  value={mealType}
                  onChange={(e) => setMealType(e.target.value as MealType)}
                >
                  {mealTypes.map((mt) => (
                    <option key={mt.value} value={mt.value}>
                      {mt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="field">
              <label htmlFor="meal-name">{tm.mealName}</label>
              <input
                id="meal-name"
                className="input"
                placeholder={tm.mealNamePlaceholder}
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="form-grid-4">
              <div className="field">
                <label htmlFor="meal-cal">{tm.calories}</label>
                <input
                  id="meal-cal"
                  type="number"
                  min="0"
                  step="1"
                  className="input tabular"
                  value={calories}
                  onChange={(e) => setCalories(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="meal-protein">{tm.protein}</label>
                <input
                  id="meal-protein"
                  type="number"
                  min="0"
                  step="0.1"
                  className="input tabular"
                  value={protein}
                  onChange={(e) => setProtein(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="meal-carbs">{tm.carbs}</label>
                <input
                  id="meal-carbs"
                  type="number"
                  min="0"
                  step="0.1"
                  className="input tabular"
                  value={carbs}
                  onChange={(e) => setCarbs(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="meal-fat">{tm.fat}</label>
                <input
                  id="meal-fat"
                  type="number"
                  min="0"
                  step="0.1"
                  className="input tabular"
                  value={fat}
                  onChange={(e) => setFat(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="meal-notes">{tm.notes}</label>
              <input
                id="meal-notes"
                className="input"
                placeholder={tm.notesPlaceholder}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <div className="row-between" style={{ flexWrap: 'wrap', marginTop: '0.25rem' }}>
              {!editingId ? (
                <label
                  className="row"
                  style={{ gap: '0.45rem', fontSize: '0.84rem', cursor: 'pointer' }}
                >
                  <input
                    type="checkbox"
                    checked={saveAsTemplate}
                    onChange={(e) => setSaveAsTemplate(e.target.checked)}
                  />
                  {tm.saveAsFavorite}
                </label>
              ) : (
                <span />
              )}

              <button
                type="submit"
                id="save-meal-btn"
                className="btn btn-primary"
                disabled={saving}
              >
                <Check size={16} />
                {saving ? tm.saving : editingId ? tm.saveChanges : tm.saveMeal}
              </button>
            </div>
          </form>
        </section>

        <div className="stack">
          <section className="card">
            <div className="card-header" style={{ marginBottom: '0.75rem' }}>
              <h2 className="card-title">
                {selectedDate} {tm.totalsSuffix}
              </h2>
              <span className="card-meta">
                {dayNutrition.count} {tm.mealsCountUnit}
              </span>
            </div>
            <div className="form-grid-2" style={{ gap: '0.85rem' }}>
              <div>
                <div className="kpi-label">{tm.calories}</div>
                <div className="kpi-value" style={{ fontSize: '1.6rem' }}>
                  {dayNutrition.calories}
                  <span className="kpi-unit">/ {data.goals.daily_calories}</span>
                </div>
              </div>
              <div>
                <div className="kpi-label">{t.overview.protein}</div>
                <div
                  className="kpi-value"
                  style={{ fontSize: '1.6rem', color: 'var(--macro-protein)' }}
                >
                  {dayNutrition.protein_g}
                  <span className="kpi-unit">/ {data.goals.protein_g}g</span>
                </div>
              </div>
              <div>
                <div className="kpi-label">{t.overview.carbs}</div>
                <div className="tabular" style={{ fontWeight: 700, fontSize: '1.15rem' }}>
                  {dayNutrition.carbs_g}g{' '}
                  <span style={{ fontWeight: 400, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    / {data.goals.carbs_g}g
                  </span>
                </div>
              </div>
              <div>
                <div className="kpi-label">{t.overview.fat}</div>
                <div className="tabular" style={{ fontWeight: 700, fontSize: '1.15rem' }}>
                  {dayNutrition.fat_g}g{' '}
                  <span style={{ fontWeight: 400, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    / {data.goals.fat_g}g
                  </span>
                </div>
              </div>
            </div>
          </section>

          <section className="card">
            <div className="card-header">
              <h2 className="card-title">
                <Bookmark size={17} /> {tm.favoritesTitle}
              </h2>
              <span className="card-meta">{tm.favoritesMeta}</span>
            </div>
            {data.mealTemplates.length === 0 ? (
              <p className="card-meta">{tm.noFavorites}</p>
            ) : (
              <div className="stack-sm">
                {data.mealTemplates.map((tpl) => (
                  <div key={tpl.id} className="surface-inset row-between">
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{tpl.name}</div>
                      <div className="tabular" style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                        {tpl.calories} kcal · {tm.macroShortP} {tpl.protein_g}g · {tm.macroShortC}{' '}
                        {tpl.carbs_g}g · {tm.macroShortF} {tpl.fat_g}g
                      </div>
                    </div>
                    <div className="row" style={{ gap: '0.35rem', flexShrink: 0 }}>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={saving}
                        onClick={() => handleQuickLogTemplate(tpl)}
                      >
                        {tm.quickLogBtn}
                      </button>
                      <button
                        type="button"
                        className="btn-icon"
                        style={{ width: 30, height: 30 }}
                        onClick={() => handleDeleteTemplate(tpl.id)}
                        aria-label={`Delete favorite ${tpl.name}`}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      <section className="card">
        <div className="card-header">
          <h2 className="card-title">
            {selectedDate} {tm.logListSuffix}
          </h2>
          <span className="card-meta">{tm.tapPhotoHint}</span>
        </div>

        {dayMeals.length === 0 ? (
          <div className="surface-inset" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
            {tm.noDayMeals}
          </div>
        ) : (
          <div>
            {dayMeals.map((meal) => (
              <div
                key={meal.id}
                className="list-item"
                style={{ flexDirection: 'column', gap: '0.55rem' }}
              >
                <div className="row-between" style={{ width: '100%' }}>
                  <div className="row-wrap" style={{ gap: '0.4rem' }}>
                    <span className="tag tag-accent">
                      {t.mealTypes[meal.meal_type] || meal.meal_type}
                    </span>
                    <span className="mono" style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      {meal.time}
                    </span>
                  </div>
                  <div className="row" style={{ gap: '0.35rem', flexShrink: 0 }}>
                    <button
                      type="button"
                      className="btn-icon"
                      style={{ width: 30, height: 30 }}
                      onClick={() => startEditMeal(meal)}
                      aria-label={`Edit ${meal.name}`}
                    >
                      <Edit3 size={14} />
                    </button>
                    <button
                      type="button"
                      className="btn-icon"
                      style={{ width: 30, height: 30 }}
                      onClick={() => handleDeleteMeal(meal)}
                      aria-label={`Delete ${meal.name}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <div className="row" style={{ alignItems: 'flex-start', width: '100%', gap: '0.75rem' }}>
                  {meal.photo_ref && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={resolvePhotoSrc(meal.photo_ref)}
                      alt={meal.name}
                      className="meal-thumb"
                      onClick={() => setLightboxUrl(resolvePhotoSrc(meal.photo_ref))}
                    />
                  )}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 650, fontSize: '0.96rem', marginBottom: '0.2rem' }}>
                      {meal.name}
                    </div>
                    <div className="tabular" style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                      <strong>{meal.calories} kcal</strong> · {tm.macroShortP} {meal.protein_g}g ·{' '}
                      {tm.macroShortC} {meal.carbs_g}g · {tm.macroShortF} {meal.fat_g}g
                    </div>
                    {meal.items && meal.items.length > 0 && (
                      <div style={{ fontSize: '0.77rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                        {meal.items.map((it) => `${it.name} (${it.portion})`).join('、')}
                      </div>
                    )}
                    {meal.notes && (
                      <div style={{ fontSize: '0.77rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                        {tm.notesPrefix}
                        {meal.notes}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {lightboxUrl && (
        <div className="modal-backdrop" onClick={() => setLightboxUrl(null)}>
          <div
            className="modal-card"
            onClick={(e) => e.stopPropagation()}
            style={{ padding: '0.75rem' }}
          >
            <div className="row-between" style={{ marginBottom: '0.5rem' }}>
              <strong style={{ fontSize: '0.9rem' }}>{tm.photoModalTitle}</strong>
              <button type="button" className="btn-icon" onClick={() => setLightboxUrl(null)}>
                <X size={16} />
              </button>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={lightboxUrl}
              alt="Full meal photo"
              style={{ width: '100%', borderRadius: '12px', display: 'block' }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
