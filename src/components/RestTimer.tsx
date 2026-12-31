'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, Timer, Volume2, VolumeX } from 'lucide-react';
import { TRANSLATIONS, type Locale } from '@/lib/i18n';

function playCompletionBeep() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    [0, 0.18].forEach((offset, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = i === 0 ? 784 : 1046.5;
      gain.gain.setValueAtTime(0.16, ctx.currentTime + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + offset + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + offset);
      osc.stop(ctx.currentTime + offset + 0.17);
    });
  } catch {
    // Ignore browser audio autoplay restrictions
  }
}

export function RestTimer({ locale = 'en' }: { locale?: Locale }) {
  const tt = TRANSLATIONS[locale].timer;
  const [preset, setPreset] = useState(90);
  const [remaining, setRemaining] = useState(90);
  const [running, setRunning] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const soundRef = useRef(soundOn);

  useEffect(() => {
    soundRef.current = soundOn;
  }, [soundOn]);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          setRunning(false);
          if (soundRef.current) playCompletionBeep();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running]);

  const selectPreset = (sec: number) => {
    setPreset(sec);
    setRemaining(sec);
    setRunning(true);
  };

  const mins = String(Math.floor(remaining / 60)).padStart(2, '0');
  const secs = String(remaining % 60).padStart(2, '0');
  const pct = preset > 0 ? Math.min(100, Math.round((remaining / preset) * 100)) : 0;

  return (
    <div className="card" id="rest-timer-card">
      <div className="card-header" style={{ marginBottom: '0.75rem' }}>
        <h3 className="card-title">
          <Timer size={17} /> {tt.title}
        </h3>
        <button
          type="button"
          className="btn-icon"
          onClick={() => setSoundOn((v) => !v)}
          title={soundOn ? tt.mute : tt.unmute}
          aria-label={soundOn ? tt.mute : tt.unmute}
        >
          {soundOn ? <Volume2 size={16} /> : <VolumeX size={16} />}
        </button>
      </div>

      <div className="row-between" style={{ marginBottom: '0.75rem' }}>
        <div
          className="timer-display"
          style={{
            color:
              remaining === 0
                ? 'var(--status-success)'
                : running
                  ? 'var(--accent)'
                  : 'var(--text-primary)',
          }}
        >
          {mins}:{secs}
        </div>
        <div className="row" style={{ gap: '0.45rem' }}>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => {
              if (remaining === 0) setRemaining(preset);
              setRunning((v) => !v);
            }}
          >
            {running ? <Pause size={15} /> : <Play size={15} />}
            {running ? tt.pause : tt.start}
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setRunning(false);
              setRemaining(preset);
            }}
            aria-label={tt.reset}
          >
            <RotateCcw size={15} />
          </button>
        </div>
      </div>

      <div className="progress-track" style={{ marginBottom: '0.85rem' }}>
        <div
          className="progress-fill"
          style={{
            width: `${pct}%`,
            background: remaining === 0 ? 'var(--status-success)' : 'var(--accent)',
          }}
        />
      </div>

      <div className="row-wrap">
        {[60, 90, 120].map((sec) => (
          <button
            key={sec}
            type="button"
            className="chip-btn mono"
            style={
              preset === sec
                ? {
                    borderColor: 'var(--accent)',
                    background: 'var(--accent-soft)',
                    color: 'var(--accent-ink)',
                  }
                : undefined
            }
            onClick={() => selectPreset(sec)}
          >
            {sec}s
          </button>
        ))}
        <button
          type="button"
          className="chip-btn mono"
          onClick={() => {
            setPreset((p) => p + 15);
            setRemaining((r) => r + 15);
          }}
        >
          +15s
        </button>
      </div>
    </div>
  );
}
