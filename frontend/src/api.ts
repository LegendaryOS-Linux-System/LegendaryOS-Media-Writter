export type DeviceKind = 'usb' | 'sd' | 'nvme' | 'sata' | 'virtual' | 'file' | 'other';

export interface Device {
  path: string; name: string; vendor: string; model: string;
  size: number; sizeText: string; tran: string; kind: DeviceKind;
  removable: boolean; readonly: boolean; system: boolean; why: string;
  mounts: string[]; parts: number; labels: string;
}

export interface ImageInfo {
  ok: boolean; error: string; path: string; name: string;
  size: number; sizeText: string; comp: string; rawSize: number; rawSizeText?: string;
  kind: string; hybrid: boolean; label: string; expected?: string;
}

export interface Edition { id: string; name: string; summary: string }

export interface Release {
  name: string; edition: string; version: string; arch: string; kind: 'image' | 'device';
  tag: string; prerelease: boolean; date: string; url: string; size: number; sizeText: string; sha256Url: string;
}

export interface Catalog { editions: Edition[]; releases: Release[]; source: string; error: string }

export interface Phone { serial: string; mode: string; product: string; model: string; unlocked: string }

export interface PackageInfo {
  ok: boolean; error?: string; name: string; version: string; arch: string;
  method: string; products: string[]; wipe: boolean; files: number;
}

export interface AppInfo {
  ok: boolean; version: string; root: boolean; pkexec: boolean; home: string; downloads: string; arch: string;
  tools: Record<string, boolean>;
}

export type JobStatus = 'running' | 'done' | 'error' | 'cancelled';

export interface JobState {
  id: string; kind: string; status: JobStatus; step: string; stepIndex: number;
  steps?: { id: string; label: string }[];
  label?: string; pct: number; done: number; total: number; speed: number; eta: number; elapsed?: number;
  message: string; result?: Record<string, any>;
}

export interface Ok { ok: boolean; error?: string }

declare const silver: SilverApi;

export const hasSilver = (): boolean => typeof silver !== 'undefined';

async function call<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
  return (await silver.invoke(cmd, args)) as T;
}

export const api = {
  info: () => call<AppInfo>('app_info'),
  devices: (all: boolean) => call<{ ok: boolean; devices: Device[] }>('list_devices', { all }),
  phones: () => call<{ ok: boolean; phones: Phone[]; fastboot: boolean; adb: boolean }>('list_phones'),
  inspect: (path: string) => call<ImageInfo>('inspect_image', { path }),
  pkg: (path: string) => call<PackageInfo>('package_info', { path }),
  catalog: () => call<Catalog>('catalog_cached'),
  plan: (p: Record<string, unknown>) => call<{ ok: boolean; lines: string[] }>('plan_preview', p),
  start: (kind: string, params: Record<string, unknown>) =>
    call<Ok & { id?: string }>('job_start', { kind, params }),
  cancel: () => call<Ok>('job_cancel'),
  state: () => call<{ ok: boolean; state: JobState | null }>('job_state'),
  log: (id: string) => call<{ ok: boolean; log: string }>('job_log', { id }),
  open: (path: string) => call<Ok>('open_path', { path }),
};

export const onJob = (cb: (s: JobState) => void): (() => void) => silver.listen<JobState>('job', cb);
export const onDrop = (cb: (p: { path?: string }) => void): (() => void) => silver.listen('silver://drop', cb);

export const pickImage = (): Promise<string | null> =>
  silver.dialog.open({ title: 'LegendaryOS image', description: 'ISO / IMG', pattern: '*.iso;*.img;*.raw;*.xz;*.zst;*.gz;*.bz2' });
export const pickPackage = (): Promise<string | null> =>
  silver.dialog.open({ title: 'LegendaryOS device package', description: 'lmwpkg', pattern: '*.tar;*.xz;*.zst;*.tgz;*.lmwpkg' });
