import { For, Show, createSignal } from 'solid-js';
import type { JSX } from 'solid-js';
import { t } from './i18n';
import { bytes, duration, speed } from './format';
import { state, setState, cancelJob, loadLog } from './store';

export function Button(p: { children: JSX.Element; onClick?: () => void; kind?: 'primary' | 'ghost' | 'danger'; disabled?: boolean }): JSX.Element {
  return (
    <button class={`btn ${p.kind ?? ''}`} classList={{ disabled: !!p.disabled }} disabled={p.disabled}
      onClick={() => { if (!p.disabled && p.onClick) p.onClick(); }}>
      {p.children}
    </button>
  );
}

export function Toggle(p: { on: boolean; onChange: (v: boolean) => void; title: string; hint?: string }): JSX.Element {
  return (
    <div class="row toggle-row" onClick={() => p.onChange(!p.on)}>
      <div class="grow">
        <div class="row-title">{p.title}</div>
        <Show when={p.hint}><div class="muted small">{p.hint}</div></Show>
      </div>
      <div class="switch" classList={{ on: p.on }}><div class="knob" /></div>
    </div>
  );
}

export function Chips(p: { options: { value: string; label: string }[]; value: string; onChange: (v: string) => void }): JSX.Element {
  return (
    <div class="chips">
      <For each={p.options}>{(o) => (
        <button class="chip" classList={{ on: p.value === o.value }} onClick={() => p.onChange(o.value)}>{o.label}</button>
      )}</For>
    </div>
  );
}

export function Badge(p: { children: JSX.Element; tone?: 'ok' | 'warn' | 'bad' | 'info' }): JSX.Element {
  return <span class={`badge ${p.tone ?? ''}`}>{p.children}</span>;
}

export function ProgressBar(p: { pct: number }): JSX.Element {
  const indeterminate = () => p.pct < 0;
  return (
    <div class="bar" classList={{ indeterminate: indeterminate() }}>
      <div class="fill" style={{ width: indeterminate() ? '35%' : `${Math.min(100, p.pct)}%` }} />
    </div>
  );
}

export function Notice(p: { tone: 'warn' | 'bad' | 'info' | 'ok'; children: JSX.Element }): JSX.Element {
  return <div class={`notice ${p.tone}`}>{p.children}</div>;
}

/** Widok trwającego / zakończonego zadania: kroki, pasek, prędkość, ETA, anulowanie, dziennik. */
export function JobView(p: { title: string }): JSX.Element {
  const [open, setOpen] = createSignal(false);
  const job = () => state.job;
  const steps = () => job()?.steps ?? [];
  const toggleLog = async () => { if (!open()) await loadLog(); setOpen(!open()); };
  return (
    <div class="card">
      <h2>{p.title}</h2>
      <Show when={steps().length > 0}>
        <ol class="steps">
          <For each={steps()}>{(s, i) => (
            <li classList={{ done: i() < state.reached || job()?.status === 'done', current: i() === state.reached && job()?.status === 'running', failed: i() === state.reached && (job()?.status === 'error' || job()?.status === 'cancelled') }}>
              <span class="dot">{i() < state.reached || job()?.status === 'done' ? '✓' : i() + 1}</span>
              <span>{s.label}</span>
            </li>
          )}</For>
        </ol>
      </Show>
      <Show when={job()?.status === 'running'}>
        <div class="label">{job()?.label || t('running')}</div>
        <ProgressBar pct={job()?.pct ?? -1} />
        <div class="stats">
          <span>{(job()?.pct ?? -1) >= 0 ? `${job()!.pct}%` : '…'}</span>
          <Show when={(job()?.total ?? 0) > 0}><span>{bytes(job()!.done)} / {bytes(job()!.total)}</span></Show>
          <span>{t('speed')}: {speed(job()?.speed ?? 0)}</span>
          <span>{t('eta')}: {duration(job()?.eta ?? -1)}</span>
        </div>
        <div class="actions"><Button kind="danger" onClick={() => void cancelJob()}>{t('stop')}</Button></div>
      </Show>
      <div class="linkrow"><button class="link" onClick={() => void toggleLog()}>{open() ? t('hideLog') : t('log')}</button></div>
      <Show when={open()}><pre class="log">{state.logText || '—'}</pre></Show>
    </div>
  );
}

export { setState };
