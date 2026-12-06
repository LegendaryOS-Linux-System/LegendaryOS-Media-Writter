import { For, Show, Switch, Match } from 'solid-js';
import type { JSX } from 'solid-js';
import { t } from './i18n';
import { state, setState, choosePackage, startFlash, isBusy, refreshPhones, downloadRelease } from './store';
import { Button, Badge, Notice, JobView } from './ui';

export function PhonesView(): JSX.Element {
  const phone = () => state.phones.find((p) => p.serial === state.phone);
  const matches = () => {
    const p = phone(), k = state.pkg;
    if (!p || !k) return true;
    if (p.mode !== 'fastboot' || !p.product) return true;
    return k.products.includes(p.product);
  };
  const locked = () => phone()?.unlocked === 'no';
  const confirmOk = () => state.phoneConfirm.trim() === state.phone && state.phone !== '';
  const canFlash = () => !!phone() && !!state.pkg && matches() && !locked() && confirmOk() && !isBusy();
  const pkgs = () => (state.catalog?.releases ?? []).filter((r) => r.kind === 'device');
  const flashing = () => state.job?.kind === 'flash';

  return (
    <div>
      <Show when={flashing() && state.job}>
        <Show when={state.job!.status !== 'running'}>
          <div class="card center">
            <div class="big" classList={{ ok: state.job!.status === 'done', bad: state.job!.status === 'error', warn: state.job!.status === 'cancelled' }}>
              {state.job!.status === 'done' ? '✓' : state.job!.status === 'error' ? '✕' : '■'}
            </div>
            <h2>{state.job!.status === 'done' ? t('done') : state.job!.status === 'error' ? t('failTitle') : t('cancelled')}</h2>
            <Notice tone={state.job!.status === 'done' ? 'ok' : 'bad'}>{state.job!.message}</Notice>
            <div class="actions center"><Button onClick={() => setState('job', null)}>{t('close')}</Button></div>
          </div>
        </Show>
        <JobView title={t('tabPhones')} />
      </Show>
      <Show when={!flashing()}>
        <div class="card">
          <h2>{t('phTitle')}</h2>
          <p class="muted">{t('phSub')}</p>
          <Show when={!state.phoneTools.fastboot && !state.phoneTools.adb}><Notice tone="warn">{t('phNoTool')}</Notice></Show>
          <Show when={state.phones.length === 0}><div class="empty">{t('phNone')}</div></Show>
          <div class="list">
            <For each={state.phones}>{(p) => (
              <div class="item" classList={{ selected: state.phone === p.serial }} onClick={() => setState('phone', p.serial)}>
                <div class="dev-icon">▯</div>
                <div class="grow">
                  <div class="row-title">{p.product || p.model || p.serial}</div>
                  <div class="muted small">{p.serial} · {t('phMode')}: {p.mode}</div>
                  <div class="badges">
                    <Show when={p.unlocked === 'yes'}><Badge tone="ok">{t('phUnlocked')}</Badge></Show>
                    <Show when={p.unlocked === 'no'}><Badge tone="bad">{t('phLocked')}</Badge></Show>
                  </div>
                </div>
              </div>
            )}</For>
          </div>
          <div class="actions"><Button kind="ghost" onClick={() => void refreshPhones()}>{t('refresh')}</Button></div>
        </div>

        <div class="card">
          <h2>{t('phPkg')}</h2>
          <div class="actions">
            <Button onClick={() => void choosePackage()}>{t('phPick')}</Button>
          </div>
          <Show when={pkgs().length > 0}>
            <div class="muted small" style={{ 'margin-top': '10px' }}>{t('phReleases')}</div>
            <div class="list"><For each={pkgs()}>{(r) => (
              <div class="item">
                <div class="grow"><div class="row-title">{r.edition} {r.version}</div><div class="muted small">{r.arch} · {r.sizeText}</div></div>
                <Button disabled={isBusy()} onClick={() => void downloadRelease(r)}>{t('download')}</Button>
              </div>
            )}</For></div>
          </Show>
          <Show when={state.pkgError}><Notice tone="bad">{state.pkgError}</Notice></Show>
          <Show when={state.pkg}>
            <div class="item selected" style={{ 'margin-top': '10px' }}>
              <div class="grow">
                <div class="row-title">{state.pkg!.name} {state.pkg!.version}</div>
                <div class="muted small">{t('phProducts')}: {state.pkg!.products.join(', ')} · {t('phMethod')}: {state.pkg!.method} · {state.pkg!.arch}</div>
                <div class="badges"><Show when={state.pkg!.wipe}><Badge tone="warn">{t('phWipe')}</Badge></Show></div>
              </div>
            </div>
          </Show>
          <Show when={!matches()}><Notice tone="bad">{t('phMismatch')}</Notice></Show>
          <Show when={locked()}><Notice tone="bad">{t('phLocked')}</Notice></Show>
          <Show when={state.phone && state.pkg}>
            <div class="danger-zone">
              <div class="muted small">{t('phConfirm', { s: state.phone })}</div>
              <input class="text mono" type="text" value={state.phoneConfirm} onInput={(e) => setState('phoneConfirm', e.currentTarget.value)} />
            </div>
          </Show>
          <Show when={state.startError}><Notice tone="bad">{state.startError}</Notice></Show>
          <div class="actions end"><Button kind="danger" disabled={!canFlash()} onClick={() => void startFlash()}>{t('phFlash')}</Button></div>
        </div>
      </Show>
    </div>
  );
}
