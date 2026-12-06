(function () {
  const listeners = {};
  const devices = [
    { path: '/dev/sda', name: 'SanDisk Ultra Fit', vendor: 'SanDisk', model: 'Ultra Fit', size: 31914983424, sizeText: '29.7 GiB', tran: 'usb', kind: 'usb', removable: true, readonly: false, system: false, why: '', mounts: [], parts: 2, labels: 'Fedora-Live' },
    { path: '/dev/mmcblk0', name: 'SD64G', vendor: '', model: 'SD64G', size: 63000000000, sizeText: '58.6 GiB', tran: '', kind: 'sd', removable: true, readonly: false, system: false, why: '', mounts: [], parts: 1, labels: '' },
    { path: '/dev/nvme0n1', name: 'Samsung 980', vendor: '', model: 'Samsung 980', size: 512000000000, sizeText: '476.8 GiB', tran: 'nvme', kind: 'nvme', removable: false, readonly: false, system: true, why: '/boot/efi', mounts: ['/boot/efi'], parts: 3, labels: '' },
  ];
  const image = { ok: true, error: '', path: '/home/u/legendaryos-plasma-0.3.0-x86_64.iso.xz', name: 'legendaryos-plasma-0.3.0-x86_64.iso.xz', size: 2100000000, sizeText: '1.9 GiB', comp: 'xz', rawSize: 4400000000, rawSizeText: '4.1 GiB', kind: 'iso', hybrid: true, label: 'LEGENDARY', expected: 'a'.repeat(64) };
  const catalog = { editions: [{ id: 'plasma', name: 'LegendaryOS Plasma', summary: '' }, { id: 'xfce', name: 'LegendaryOS Xfce', summary: '' }, { id: 'phones', name: 'LegendaryOS Phones', summary: '' }],
    releases: [{ name: 'legendaryos-plasma-0.3.0-x86_64.iso.xz', edition: 'plasma', version: '0.3.0', arch: 'x86_64', kind: 'image', tag: 'v0.3.0', prerelease: false, date: '', url: 'https://x', size: 2100000000, sizeText: '1.9 GiB', sha256Url: '' }], source: 'online', error: '' };
  const steps = [{ id: 'inspect', label: 'Sprawdzanie' }, { id: 'source', label: 'Weryfikacja źródła' }, { id: 'unmount', label: 'Odmontowanie' }, { id: 'write', label: 'Zapis' }, { id: 'sync', label: 'Sync' }, { id: 'verify', label: 'Weryfikacja zapisu' }];
  const emit = (e, p) => (listeners[e] || []).forEach((cb) => cb(p));
  window.__calls = [];
  window.__emit = emit;
  window.silver = {
    version: 'mock',
    listen(e, cb) { (listeners[e] = listeners[e] || []).push(cb); return () => {}; },
    once() { return () => {}; },
    dialog: { open: async () => image.path },
    async invoke(cmd, args) {
      window.__calls.push({ cmd, args });
      switch (cmd) {
        case 'app_info': return { ok: true, version: '0.1.0', root: false, pkexec: true, home: '/home/u', downloads: '/tmp', arch: 'x86_64', tools: { xz: true, zstd: false, fastboot: false } };
        case 'list_devices': return { ok: true, devices: args && args.all ? devices : devices.filter((d) => d.removable) };
        case 'list_phones': return { ok: true, phones: [{ serial: 'ABC123', mode: 'fastboot', product: 'sargo', model: '', unlocked: 'yes' }], fastboot: true, adb: true };
        case 'inspect_image': return image;
        case 'package_info': return { ok: true, name: 'LegendaryOS Phones Pixel 3a', version: '0.1.0', arch: 'aarch64', method: 'fastboot', products: ['sargo', 'bonito'], wipe: true, files: 4 };
        case 'catalog_cached': return catalog;
        case 'plan_preview': return { ok: true, lines: ['xz -dc -T0 -- img | dd of=' + (args && args.device) + ' bs=4M'] };
        case 'job_state': return { ok: true, state: null };
        case 'job_log': return { ok: true, log: 'obraz: x → /dev/sda\nweryfikacja OK' };
        case 'job_cancel': return { ok: true };
        case 'job_start': {
          if (window.__failStart) return { ok: false, error: window.__failStart };
          setTimeout(() => {
            let i = 0;
            const tick = () => {
              i += 1;
              if (i <= 10) emit('job', { id: 'j1', kind: args.kind, status: 'running', step: 'write', stepIndex: 3, steps, label: 'Zapis na nośnik', pct: i * 10, done: i * 440000000, total: 4400000000, speed: 95000000, eta: 40 - i * 4, message: '' });
              else { emit('job', { id: 'j1', kind: args.kind, status: 'done', step: 'done', stepIndex: 0, steps, label: '', pct: 100, done: 0, total: 0, speed: 0, eta: -1, message: 'Gotowe', result: { written: 4400000000, device: args.params && args.params.device, verified: true } }); return; }
              setTimeout(tick, 30);
            };
            tick();
          }, 20);
          return { ok: true, id: 'j1' };
        }
        default: return { ok: false, error: 'unknown ' + cmd };
      }
    },
  };
})();
