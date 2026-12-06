import { For, Show, Switch, Match, createEffect } from 'solid-js';
import type { JSX } from 'solid-js';
import { t } from './i18n';
import { bytes, persistChoices } from './format';
import { api } from './api';
import type { Device, Release } from './api';
import {
  state, setState, chooseFile, downloadRelease, refreshCatalog, selectDevice, toggleShowAll, deviceFits,
  selectedDevice, needsConfirmText, loadPlan, startWrite, resetWrite, isBusy, refreshDevices,
} from './store';
import { Button, Toggle, Chips, Badge, Notice, JobView } from './ui';

// ── nagłówek kreatora ───────────────────────────────────────────────────────
function Stepper(): JSX.Element {
  const labels = () => [t('stepSource'), t('stepTarget'), t('stepOptions'), t('stepWrite')];
  return (
    <ol class="wizard">
      <For each={labels()}>{(l, i) => (
        <li classList={{ on: state.step === i(), past: state.step > i() }}>
          <span class="dot">{state.step > i() ? '✓' : i() + 1}</span><span>{l}</span>
        </li>
      )}</For>
    </ol>
  );
}

// ── krok 1: obraz ───────────────────────────────────────────────────────────
function ReleaseList(): JSX.Element {
  const releases = (): Release[] => {
    const all = (state.catalog?.releases ?? []).filter((r) => r.kind === 'image');
    return state.edition === 'all' ? all : all.filter((r) => r.edition === state.edition);
  };
  const busyDownload = () => state.job?.kind === 'download' && state.job.status === 'running';
  return (
    <div>
      <div class="toolbar">
        <Chips value={state.edition} onChange={(v) => setState('edition', v)}
          options={[{ value: 'all', label: '★' }, ...(state.catalog?.editions ?? []).filter((e) => e.id !== 'phones').map((e) => ({ value: e.id, label: e.id }))]} />
        <div class="grow" />
        <Button kind="ghost" disabled={state.catalogBusy} onClick={() => void refreshCatalog()}>{t('refresh')}</Button>
      </div>
      <Show when={state.catalog?.source === 'cache'}><div class="muted small">{t('offlineCache')}</div></Show>
      <Show when={releases().length === 0}><div class="empty">{t('noReleases')}</div></Show>
      <div class="list">
        <For each={releases()}>{(r) => (
          <div class="item">
            <div class="grow">
              <div class="row-title">{state.catalog?.editions.find((e) => e.id === r.edition)?.name ?? r.edition} {r.version}</div>
              <div class="muted small">{r.arch} · {r.sizeText} · {r.name}{r.prerelease ? ' · pre-release' : ''}</div>
            </div>
            <Button kind="primary" disabled={isBusy()} onClick={() => void downloadRelease(r)}>{t('download')}</Button>
          </div>
        )}</For>
      </div>
      <Show when={busyDownload()}>
        <div class="muted small" style={{ 'margin-top': '10px' }}>{t('downloading')} {state.job!.pct >= 0 ? `${state.job!.pct}%` : ''} {bytes(state.job!.done)}</div>
        <div class="bar"><div class="fill" style={{ width: `${Math.max(0, state.job!.pct)}%` }} /></div>
      </Show>
      <Show when={state.job?.kind === 'download' && state.job.status === 'error'}><Notice tone="bad">{state.job!.message}</Notice></Show>
    </div>
  );
}

function FilePicker(): JSX.Element {
  return (
    <div class="drop">
      <div class="drop-icon">⬇</div>
      <Button kind="primary" onClick={() => void chooseFile()}>{t('pickFile')}</Button>
      <div class="muted small">{t('dropHint')}</div>
      <Show when={state.imageError}><Notice tone="bad">{state.imageError}</Notice></Show>
    </div>
  );
}

function ImageCard(): JSX.Element {
  const i = () => state.image!;
  return (
    <div class="item selected">
      <div class="grow">
        <div class="row-title">{i().name}</div>
        <div class="muted small">
          {i().comp === 'none' ? t('plain') : t('compressed', { c: i().comp, s: i().rawSizeText ?? '?' })} · {i().sizeText}
          {i().label ? ` · ${i().label}` : ''}
        </div>
        <div class="badges">
          <Badge tone={i().hybrid ? 'ok' : 'warn'}>{i().hybrid ? t('bootable') : t('notBootable')}</Badge>
          <Badge tone={i().expected ? 'ok' : 'info'}>{i().expected ? t('checksumFound') : t('noChecksum')}</Badge>
        </div>
      </div>
    </div>
  );
}

function SourceStep(): JSX.Element {
  return (
    <div class="card">
      <h2>{t('srcTitle')}</h2>
      <p class="muted">{t('srcSub')}</p>
      <Chips value={state.srcMode} onChange={(v) => setState('srcMode', v as 'catalog' | 'file')}
        options={[{ value: 'catalog', label: t('srcCatalog') }, { value: 'file', label: t('srcFile') }]} />
      <div class="spacer" />
      <Show when={state.srcMode === 'catalog'} fallback={<FilePicker />}><ReleaseList /></Show>
      <Show when={state.image}><div class="spacer" /><ImageCard /></Show>
      <Show when={state.startError}><Notice tone="bad">{state.startError}</Notice></Show>
      <div class="actions end">
        <Button kind="primary" disabled={!state.image || isBusy()} onClick={() => setState('step', 1)}>{t('next')}</Button>
      </div>
    </div>
  );
}

// ── krok 2: nośnik ──────────────────────────────────────────────────────────
function kindIcon(d: Device): string {
  return d.kind === 'sd' ? '▭' : d.kind === 'nvme' || d.kind === 'sata' ? '▤' : '⬛';
}

function DeviceItem(p: { d: Device }): JSX.Element {
  const locked = () => p.d.system || p.d.readonly || !deviceFits(p.d);
  const reason = () =>
    p.d.system ? t('systemLocked', { w: p.d.why }) : p.d.readonly ? t('readonly') : !deviceFits(p.d) ? t('tooSmall') : '';
  return (
    <div class="item" classList={{ selected: state.device === p.d.path, locked: locked() }}
      onClick={() => { if (!locked()) selectDevice(p.d.path); }}>
      <div class="dev-icon">{kindIcon(p.d)}</div>
      <div class="grow">
        <div class="row-title">{p.d.name} <span class="muted">· {p.d.sizeText}</span></div>
        <div class="muted small">{p.d.path} · {p.d.kind}{p.d.parts > 0 ? ` · ${t('parts', { n: p.d.parts })}` : ''}{p.d.labels ? ` · ${p.d.labels}` : ''}</div>
        <div class="badges">
          <Badge tone={p.d.removable ? 'ok' : 'warn'}>{p.d.removable ? t('removable') : t('internal')}</Badge>
          <Show when={p.d.mounts.length > 0 && !p.d.system}><Badge tone="info">{t('mounted')}</Badge></Show>
          <Show when={reason()}><Badge tone="bad">{reason()}</Badge></Show>
        </div>
      </div>
    </div>
  );
}

function TargetStep(): JSX.Element {
  createEffect(() => { if (state.step === 1) void refreshDevices(); });
  return (
    <div class="card">
      <h2>{t('tgtTitle')}</h2>
      <p class="muted">{t('tgtSub')}</p>
      <Show when={state.devices.length === 0}><div class="empty">{t('tgtNone')}</div></Show>
      <div class="list"><For each={state.devices}>{(d) => <DeviceItem d={d} />}</For></div>
      <div class="spacer" />
      <Toggle on={state.showAll} onChange={() => void toggleShowAll()} title={t('showInternal')} />
      <div class="actions">
        <Button kind="ghost" onClick={() => setState('step', 0)}>{t('back')}</Button>
        <div class="grow" />
        <Button kind="primary" disabled={!state.device} onClick={() => { setState('step', 2); void loadPlan(); }}>{t('next')}</Button>
      </div>
    </div>
  );
}

// ── krok 3: opcje + potwierdzenie ───────────────────────────────────────────
function OptionsStep(): JSX.Element {
  const d = () => selectedDevice();
  const choices = () => {
    const dev = d(), img = state.image;
    if (!dev || !img) return [];
    return persistChoices(dev.size, img.rawSize > 0 ? img.rawSize : img.size);
  };
  const confirmOk = () => !needsConfirmText(d()) || state.opts.confirm.trim() === state.device;
  const canWrite = () => !!d() && confirmOk() && !isBusy() && (state.info?.root || state.info?.pkexec || false);
  const setOpt = <K extends keyof typeof state.opts>(k: K, v: (typeof state.opts)[K]) => { setState('opts', k, v); void loadPlan(); };
  return (
    <div class="card">
      <h2>{t('optTitle')}</h2>
      <Toggle on={state.opts.verify} onChange={(v) => setOpt('verify', v)} title={t('optVerify')} hint={t('optVerifyHint')} />
      <Toggle on={state.opts.eject} onChange={(v) => setOpt('eject', v)} title={t('optEject')} hint={t('optEjectHint')} />
      <div class="row col">
        <div class="row-title">{t('optPersist')}</div>
        <div class="muted small">{t('optPersistHint')}</div>
        <Chips value={state.opts.persist} onChange={(v) => setOpt('persist', v)}
          options={[{ value: '', label: t('optOff') }, ...choices().map((c) => ({ value: c, label: c === 'max' ? 'max' : c }))]} />
      </div>
      <div class="row col">
        <div class="row-title">{t('optSha')}</div>
        <div class="muted small">{t('optShaHint')}</div>
        <input class="text mono" type="text" placeholder={state.image?.expected ?? '64 hex'} value={state.opts.expect}
          onInput={(e) => setState('opts', 'expect', e.currentTarget.value.trim())} />
      </div>
      <div class="linkrow">
        <button class="link" onClick={() => setState('showCmd', !state.showCmd)}>{state.showCmd ? t('hideCmd') : t('showCmd')}</button>
      </div>
      <Show when={state.showCmd}><pre class="log">{state.plan.join('\n')}</pre></Show>

      <div class="danger-zone">
        <div class="danger-title">⚠ {t('cfmTitle')}</div>
        <div>{t('cfmWarn', { d: `${d()?.name ?? ''} (${state.device}, ${d()?.sizeText ?? ''})` })}</div>
        <Show when={needsConfirmText(d())}>
          <div class="muted small" style={{ 'margin-top': '8px' }}>{t('cfmType', { p: state.device })}</div>
          <input class="text mono" type="text" value={state.opts.confirm} onInput={(e) => setState('opts', 'confirm', e.currentTarget.value)} />
        </Show>
        <Show when={!state.info?.root}><div class="muted small" style={{ 'margin-top': '8px' }}>{state.info?.pkexec ? t('needAuth') : t('noPkexec')}</div></Show>
      </div>
      <Show when={state.startError}><Notice tone="bad">{state.startError}</Notice></Show>
      <div class="actions">
        <Button kind="ghost" onClick={() => setState('step', 1)}>{t('back')}</Button>
        <div class="grow" />
        <Button kind="danger" disabled={!canWrite()} onClick={() => void startWrite()}>{t('cfmWrite')}</Button>
      </div>
    </div>
  );
}

// ── krok 4: postęp / wynik ──────────────────────────────────────────────────
function Result(): JSX.Element {
  const job = () => state.job!;
  const res = () => job().result ?? {};
  return (
    <div class="card center">
      <Switch>
        <Match when={job().status === 'done'}>
          <div class="big ok">✓</div>
          <h2>{t('doneTitle')}</h2>
          <p>{t('doneSub', { w: bytes(Number(res().written ?? 0)), d: String(res().device ?? state.device) })}</p>
          <Show when={res().verified}><p class="muted">{t('doneVerified')}</p></Show>
          <Show when={res().warning}><Notice tone="warn">{String(res().warning)}</Notice></Show>
          <p class="muted">{t('doneEject')}</p>
          <div class="actions center"><Button kind="primary" onClick={() => resetWrite(false)}>{t('newWrite')}</Button></div>
        </Match>
        <Match when={job().status === 'cancelled'}>
          <div class="big warn">■</div>
          <h2>{t('cancelled')}</h2>
          <Notice tone="warn">{job().message}</Notice>
          <div class="actions center"><Button onClick={() => resetWrite(true)}>{t('again')}</Button></div>
        </Match>
        <Match when={job().status === 'error'}>
          <div class="big bad">✕</div>
          <h2>{t('failTitle')}</h2>
          <Notice tone="bad">{job().message}</Notice>
          <div class="actions center"><Button onClick={() => resetWrite(true)}>{t('again')}</Button></div>
        </Match>
      </Switch>
    </div>
  );
}

function WriteStep(): JSX.Element {
  return (
    <Show when={state.job} fallback={<div class="card"><div class="empty">…</div></div>}>
      <Show when={state.job!.status !== 'running'}><Result /></Show>
      <JobView title={t('stepWrite')} />
    </Show>
  );
}

export function WriteView(): JSX.Element {
  return (
    <div>
      <Stepper />
      <Switch>
        <Match when={state.step === 0}><SourceStep /></Match>
        <Match when={state.step === 1}><TargetStep /></Match>
        <Match when={state.step === 2}><OptionsStep /></Match>
        <Match when={state.step === 3}><WriteStep /></Match>
      </Switch>
    </div>
  );
}

export { api };
