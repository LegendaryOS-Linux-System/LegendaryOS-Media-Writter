import { createStore, produce } from 'solid-js/store';
import { batch } from 'solid-js';
import { api, onJob, onDrop, pickImage, pickPackage, hasSilver } from './api';
import type { AppInfo, Catalog, Device, ImageInfo, JobState, PackageInfo, Phone, Release } from './api';

export type Tab = 'write' | 'phones' | 'tools';
export type WriteStep = 0 | 1 | 2 | 3;

export interface State {
  info: AppInfo | null;
  tab: Tab;
  step: WriteStep;
  srcMode: 'catalog' | 'file';
  catalog: Catalog | null;
  catalogBusy: boolean;
  edition: string;
  image: ImageInfo | null;
  imageError: string;
  devices: Device[];
  showAll: boolean;
  device: string;
  opts: { verify: boolean; persist: string; eject: boolean; expect: string; confirm: string };
  showCmd: boolean;
  plan: string[];
  job: JobState | null;
  reached: number;          // najwyższy osiągnięty krok zadania (stan końcowy go gubi)
  startError: string;
  logText: string;
  showLog: boolean;
  phones: Phone[];
  phoneTools: { fastboot: boolean; adb: boolean };
  phone: string;
  pkgPath: string;
  pkg: PackageInfo | null;
  pkgError: string;
  phoneConfirm: string;
  fmt: { device: string; fs: 'fat32' | 'exfat' | 'ext4'; label: string; confirm: string };
}

const initial = (): State => ({
  info: null, tab: 'write', step: 0, srcMode: 'catalog',
  catalog: null, catalogBusy: false, edition: 'all',
  image: null, imageError: '',
  devices: [], showAll: false, device: '',
  opts: { verify: true, persist: '', eject: true, expect: '', confirm: '' },
  showCmd: false, plan: [],
  job: null, reached: 0, startError: '', logText: '', showLog: false,
  phones: [], phoneTools: { fastboot: true, adb: true }, phone: '',
  pkgPath: '', pkg: null, pkgError: '', phoneConfirm: '',
  fmt: { device: '', fs: 'fat32', label: 'LEGENDARY', confirm: '' },
});

export const [state, setState] = createStore<State>(initial());

// ── pomocnicze ──────────────────────────────────────────────────────────────
export const selectedDevice = (): Device | undefined => state.devices.find((d) => d.path === state.device);
export const isBusy = (): boolean => state.job?.status === 'running';
export const needsConfirmText = (d?: Device): boolean => !!d && !d.removable;

export function deviceFits(d: Device): boolean {
  const need = state.image ? (state.image.rawSize > 0 ? state.image.rawSize : state.image.size) : 0;
  return d.size >= need;
}

// ── zadania ─────────────────────────────────────────────────────────────────
const handlers: Record<string, (s: JobState) => void> = {};

function applyJob(s: JobState): void {
  if (state.job && state.job.id !== s.id && state.job.status === 'running' && s.status !== 'running') return;
  batch(() => {
    const idx = s.status === 'running' ? s.stepIndex : state.reached;
    setState({ job: s, reached: Math.max(state.job?.id === s.id ? state.reached : 0, idx) });
  });
  if (s.status !== 'running') {
    const h = handlers[s.kind];
    if (h) h(s);
  }
}

export async function startJob(kind: string, params: Record<string, unknown>): Promise<boolean> {
  setState({ startError: '', job: null, reached: 0, logText: '' });
  const r = await api.start(kind, params);
  if (!r.ok) { setState('startError', r.error ?? 'error'); return false; }
  setState('job', { id: r.id ?? '', kind, status: 'running', step: '', stepIndex: 0, pct: -1, done: 0, total: 0, speed: 0, eta: -1, message: '' });
  return true;
}

export async function cancelJob(): Promise<void> { await api.cancel(); }

export async function loadLog(): Promise<void> {
  if (!state.job) return;
  const r = await api.log(state.job.id);
  if (r.ok) setState('logText', r.log);
}

// ── katalog / pobieranie ────────────────────────────────────────────────────
export async function loadCatalog(): Promise<void> {
  const c = await api.catalog();
  setState('catalog', c);
}

export async function refreshCatalog(): Promise<void> {
  setState('catalogBusy', true);
  await startJob('catalog', {});
}

handlers.catalog = (s) => {
  setState('catalogBusy', false);
  if (s.status === 'done' && s.result) setState('catalog', s.result as unknown as Catalog);
};

export async function downloadRelease(r: Release): Promise<void> {
  await startJob('download', { url: r.url, name: r.name, size: r.size, sha256_url: r.sha256Url });
}

handlers.download = (s) => {
  if (s.status === 'done' && s.result?.path) {
    const path = String(s.result.path);
    if (state.tab === 'phones') void setPackage(path);
    else void setImage(path);
  }
};

// ── obraz ───────────────────────────────────────────────────────────────────
export async function setImage(path: string): Promise<void> {
  const info = await api.inspect(path);
  batch(() => {
    if (info.ok) {
      setState({ image: info, imageError: '', srcMode: 'file' });
      if (info.expected) setState('opts', 'expect', '');
    } else {
      setState({ image: null, imageError: info.error });
    }
  });
}

export async function chooseFile(): Promise<void> {
  const p = await pickImage();
  if (p) await setImage(p);
}

// ── nośniki ─────────────────────────────────────────────────────────────────
export async function refreshDevices(): Promise<void> {
  try {
    const r = await api.devices(state.showAll);
    if (!r.ok) return;
    batch(() => {
      setState('devices', r.devices);
      if (state.device && !r.devices.some((d) => d.path === state.device)) setState('device', '');
      if (state.fmt.device && !r.devices.some((d) => d.path === state.fmt.device)) setState('fmt', 'device', '');
    });
  } catch { /* chwilowy błąd lsblk — następny odczyt naprawi */ }
}

export function selectDevice(path: string): void {
  setState('device', path);
  const d = selectedDevice();
  if (d && state.opts.persist === 'max') return;
  setState('opts', 'confirm', '');
}

export async function toggleShowAll(): Promise<void> {
  setState('showAll', !state.showAll);
  await refreshDevices();
}

export async function loadPlan(): Promise<void> {
  if (!state.image || !state.device) return;
  const r = await api.plan({ image: state.image.path, device: state.device, verify: state.opts.verify, persist: state.opts.persist, eject: state.opts.eject });
  if (r.ok) setState('plan', r.lines);
}

export async function startWrite(): Promise<void> {
  if (!state.image || !state.device) return;
  const d = selectedDevice();
  const ok = await startJob('write', {
    image: state.image.path, device: state.device, verify: state.opts.verify,
    persist: state.opts.persist, eject: state.opts.eject, expect: state.opts.expect,
    force_internal: !!d && !d.removable,
  });
  if (ok) setState('step', 3);
}

export function resetWrite(keepImage: boolean): void {
  batch(() => {
    setState({ step: keepImage && state.image ? 1 : 0, job: null, reached: 0, startError: '', logText: '', showLog: false, device: '' });
    setState('opts', 'confirm', '');
  });
}

// ── telefony ────────────────────────────────────────────────────────────────
export async function refreshPhones(): Promise<void> {
  try {
    const r = await api.phones();
    if (!r.ok) return;
    batch(() => {
      setState({ phones: r.phones, phoneTools: { fastboot: r.fastboot, adb: r.adb } });
      if (state.phone && !r.phones.some((p) => p.serial === state.phone)) setState('phone', '');
      if (!state.phone && r.phones.length === 1) setState('phone', r.phones[0].serial);
    });
  } catch { /* urządzenie właśnie się odłączyło */ }
}

export async function setPackage(path: string): Promise<void> {
  const r = await api.pkg(path);
  batch(() => {
    if (r.ok) setState({ pkgPath: path, pkg: r, pkgError: '' });
    else setState({ pkgPath: '', pkg: null, pkgError: r.error ?? 'error' });
  });
}

export async function choosePackage(): Promise<void> {
  const p = await pickPackage();
  if (p) await setPackage(p);
}

export async function startFlash(): Promise<void> {
  await startJob('flash', { package: state.pkgPath, serial: state.phone });
}

// ── formatowanie ────────────────────────────────────────────────────────────
export async function startFormat(): Promise<void> {
  const d = state.devices.find((x) => x.path === state.fmt.device);
  await startJob('format', { device: state.fmt.device, fs: state.fmt.fs, label: state.fmt.label, force_internal: !!d && !d.removable });
}

// ── start ───────────────────────────────────────────────────────────────────
export async function boot(): Promise<void> {
  if (!hasSilver()) return;
  onJob(applyJob);
  onDrop((p) => { if (p.path && !isBusy()) { setState('tab', 'write'); void setImage(p.path); } });
  try { setState('info', await api.info()); } catch { /* brak backendu */ }
  await Promise.all([loadCatalog(), refreshDevices(), refreshPhones()]);
  try {
    const s = await api.state();
    if (s.ok && s.state && s.state.status === 'running') applyJob(s.state);
  } catch { /* brak aktywnego zadania */ }
  setInterval(() => {
    if (isBusy()) return;
    if (state.tab === 'phones') void refreshPhones();
    else if (state.tab === 'tools' || state.step === 1) void refreshDevices();
  }, 2500);
}

export { produce };
