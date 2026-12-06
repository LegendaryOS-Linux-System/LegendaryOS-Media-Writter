import { render } from 'solid-js/web';
import { For, Match, Switch, onMount } from 'solid-js';
import type { JSX } from 'solid-js';
import { t, lang, setLang } from './i18n';
import { state, setState, boot } from './store';
import type { Tab } from './store';
import { WriteView } from './WriteView';
import { PhonesView } from './PhonesView';
import { ToolsView } from './ToolsView';

function App(): JSX.Element {
  onMount(() => { void boot(); });
  const tabs = (): { id: Tab; label: string }[] => [
    { id: 'write', label: t('tabWrite') }, { id: 'phones', label: t('tabPhones') }, { id: 'tools', label: t('tabTools') },
  ];
  return (
    <div class="app">
      <header class="top">
        <div class="brand"><span class="logo">L</span><span>{t('appTitle')}</span></div>
        <nav class="tabs">
          <For each={tabs()}>{(x) => (
            <button class="tab" classList={{ on: state.tab === x.id }} onClick={() => setState('tab', x.id)}>{x.label}</button>
          )}</For>
        </nav>
        <button class="lang" onClick={() => setLang(lang() === 'pl' ? 'en' : 'pl')}>{lang() === 'pl' ? 'EN' : 'PL'}</button>
      </header>
      <main class="content">
        <Switch>
          <Match when={state.tab === 'write'}><WriteView /></Match>
          <Match when={state.tab === 'phones'}><PhonesView /></Match>
          <Match when={state.tab === 'tools'}><ToolsView /></Match>
        </Switch>
      </main>
    </div>
  );
}

render(() => <App />, document.getElementById('root')!);
