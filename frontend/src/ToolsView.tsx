import { For, Show } from 'solid-js';
import type { JSX } from 'solid-js';
import { t } from './i18n';
import { state, setState, startFormat, isBusy, resetWrite } from './store';
import { Button, Chips, Notice, JobView } from './ui';
import { DeviceChoices } from './parts';

export function ToolsView(): JSX.Element {
  const dev = () => state.devices.find((d) => d.path === state.fmt.device);
  const confirmOk = () => !!dev() && (dev()!.removable || state.fmt.confirm.trim() === dev()!.path);
  const formatting = () => state.job?.kind === 'format';
  const missing = () => Object.entries(state.info?.tools ?? {}).filter(([, v]) => !v).map(([k]) => k).join(', ');
  return (
    <div>
      <Show when={formatting() && state.job}>
        <Show when={state.job!.status !== 'running'}>
          <div class="card center">
            <div class="big" classList={{ ok: state.job!.status === 'done', bad: state.job!.status !== 'done' }}>{state.job!.status === 'done' ? '✓' : '✕'}</div>
            <h2>{state.job!.status === 'done' ? t('fmtDone') : t('failTitle')}</h2>
            <Notice tone={state.job!.status === 'done' ? 'ok' : 'bad'}>{state.job!.message}</Notice>
            <div class="actions center"><Button onClick={() => resetWrite(false)}>{t('close')}</Button></div>
          </div>
        </Show>
        <JobView title={t('toolFormat')} />
      </Show>
      <Show when={!formatting()}>
        <div class="card">
          <h2>{t('toolFormat')}</h2>
          <p class="muted">{t('toolFormatSub')}</p>
          <DeviceChoices selected={state.fmt.device} onSelect={(p) => setState('fmt', 'device', p)} />
          <div class="row col">
            <div class="row-title">{t('fsLabel')}</div>
            <Chips value={state.fmt.fs} onChange={(v) => setState('fmt', 'fs', v as 'fat32' | 'exfat' | 'ext4')}
              options={[{ value: 'fat32', label: 'FAT32' }, { value: 'exfat', label: 'exFAT' }, { value: 'ext4', label: 'ext4' }]} />
          </div>
          <div class="row col">
            <div class="row-title">{t('labelLabel')}</div>
            <input class="text" type="text" value={state.fmt.label} onInput={(e) => setState('fmt', 'label', e.currentTarget.value)} />
          </div>
          <Show when={dev() && !dev()!.removable}>
            <div class="danger-zone"><div class="muted small">{t('cfmType', { p: dev()!.path })}</div>
              <input class="text mono" type="text" value={state.fmt.confirm} onInput={(e) => setState('fmt', 'confirm', e.currentTarget.value)} /></div>
          </Show>
          <Show when={dev()}><Notice tone="warn">{t('cfmWarn', { d: `${dev()!.name} (${dev()!.path})` })}</Notice></Show>
          <Show when={state.startError}><Notice tone="bad">{state.startError}</Notice></Show>
          <div class="actions end"><Button kind="danger" disabled={!dev() || !confirmOk() || isBusy()} onClick={() => void startFormat()}>{t('fmtGo')}</Button></div>
        </div>
      </Show>
      <div class="card">
        <h2>{t('toolAbout')}</h2>
        <p class="muted">{t('aboutText', { v: state.info?.version ?? '?' })}</p>
        <Show when={missing()}><div class="muted small">{t('toolsMissing', { t: missing() })}</div></Show>
      </div>
    </div>
  );
}

export { For };
