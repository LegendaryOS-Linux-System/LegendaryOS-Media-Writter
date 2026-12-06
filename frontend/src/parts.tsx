import { For, Show } from 'solid-js';
import type { JSX } from 'solid-js';
import { t } from './i18n';
import { state } from './store';
import { Badge } from './ui';

/** Prosta lista nośników do wyboru (bez sprawdzania rozmiaru obrazu) — formatowanie. */
export function DeviceChoices(p: { selected: string; onSelect: (path: string) => void }): JSX.Element {
  return (
    <div>
      <Show when={state.devices.length === 0}><div class="empty">{t('tgtNone')}</div></Show>
      <div class="list">
        <For each={state.devices}>{(d) => (
          <div class="item" classList={{ selected: p.selected === d.path, locked: d.system || d.readonly }}
            onClick={() => { if (!d.system && !d.readonly) p.onSelect(d.path); }}>
            <div class="dev-icon">⬛</div>
            <div class="grow">
              <div class="row-title">{d.name} <span class="muted">· {d.sizeText}</span></div>
              <div class="muted small">{d.path}{d.labels ? ` · ${d.labels}` : ''}</div>
              <div class="badges">
                <Badge tone={d.removable ? 'ok' : 'warn'}>{d.removable ? t('removable') : t('internal')}</Badge>
                <Show when={d.system}><Badge tone="bad">{t('systemLocked', { w: d.why })}</Badge></Show>
              </div>
            </div>
          </div>
        )}</For>
      </div>
    </div>
  );
}
