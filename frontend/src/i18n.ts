import { createSignal } from 'solid-js';

export type Lang = 'pl' | 'en';

const pl = {
  appTitle: 'LegendaryOS Media Writer',
  tabWrite: 'Zapis na nośnik', tabPhones: 'Telefony', tabTools: 'Narzędzia',
  stepSource: 'Obraz', stepTarget: 'Nośnik', stepOptions: 'Opcje', stepWrite: 'Zapis',
  srcTitle: 'Wybierz obraz LegendaryOS', srcSub: 'Pobierz oficjalne wydanie albo wskaż własny plik ISO / IMG.',
  srcCatalog: 'Pobierz wydanie', srcFile: 'Własny plik',
  refresh: 'Odśwież', offlineCache: 'Dane z pamięci podręcznej (brak sieci)', noReleases: 'Brak opublikowanych wydań — użyj własnego pliku.',
  download: 'Pobierz', downloading: 'Pobieranie…', pickFile: 'Wybierz plik…', dropHint: 'albo upuść plik ISO / IMG / .xz tutaj',
  imageReady: 'Obraz gotowy', bootable: 'bootowalny', notBootable: 'brak MBR — tylko VM / płyta', checksumFound: 'suma SHA-256 znaleziona obok pliku',
  noChecksum: 'brak sumy kontrolnej obok pliku — możesz ją wkleić w opcjach',
  compressed: 'skompresowany ({c}), po rozpakowaniu {s}', plain: 'surowy obraz',
  next: 'Dalej', back: 'Wstecz', cancel: 'Anuluj', close: 'Zamknij',
  tgtTitle: 'Wybierz nośnik docelowy', tgtSub: 'Pokazuję tylko nośniki wymienne. Dysk z działającym systemem jest zawsze zablokowany.',
  tgtNone: 'Nie wykryto nośnika. Podłącz pendrive lub kartę SD — lista odświeża się sama.',
  showInternal: 'Pokaż także dyski wewnętrzne (ryzykowne)', internal: 'wewnętrzny', removable: 'wymienny', systemLocked: 'zablokowany: {w}',
  mounted: 'zamontowany', parts: 'partycji: {n}', readonly: 'tylko do odczytu', tooSmall: 'za mały na ten obraz',
  optTitle: 'Opcje zapisu', optVerify: 'Weryfikuj zapis', optVerifyHint: 'Po zapisie odczytaj nośnik i porównaj sumę SHA-256. Wykrywa podróbki o fałszywej pojemności.',
  optEject: 'Wysuń po zakończeniu', optEjectHint: 'Bezpiecznie odłącz nośnik, gdy skończę.',
  optPersist: 'Partycja danych (persistence)', optPersistHint: 'Eksperymentalne: dodatkowa partycja ext4 „LEGENDARY-STATE” za obrazem.', optOff: 'wyłączona',
  optSha: 'Oczekiwana suma SHA-256 obrazu', optShaHint: 'Opcjonalnie. Jeśli podasz, zapis zostanie przerwany przy niezgodności.',
  optCmd: 'Równoważne polecenie', showCmd: 'Pokaż szczegóły', hideCmd: 'Ukryj szczegóły',
  cfmTitle: 'Potwierdź zapis', cfmWarn: 'Wszystkie dane na {d} zostaną nieodwracalnie skasowane.', cfmType: 'Aby kontynuować, wpisz {p}',
  cfmWrite: 'Zapisz na nośnik', needAuth: 'Zostaniesz poproszony o hasło administratora.',
  noPkexec: 'Brak pkexec — uruchom aplikację jako root.',
  running: 'W toku', done: 'Gotowe', failed: 'Niepowodzenie', cancelled: 'Anulowano',
  speed: 'Prędkość', eta: 'Pozostało', elapsed: 'Czas', stop: 'Zatrzymaj', log: 'Dziennik', hideLog: 'Ukryj dziennik',
  doneTitle: 'Nośnik gotowy', doneSub: 'Zapisano {w} na {d}.', doneVerified: 'Zweryfikowano odczytem zwrotnym.', doneEject: 'Możesz bezpiecznie wyjąć nośnik.',
  failTitle: 'Coś poszło nie tak', again: 'Spróbuj ponownie', newWrite: 'Nowy zapis', openFolder: 'Pokaż plik',
  warnLabel: 'Uwaga',
  phTitle: 'Telefony i urządzenia z kablem', phSub: 'Podłącz telefon w trybie fastboot (bootloader) i wskaż paczkę urządzenia LegendaryOS.',
  phNone: 'Nie wykryto urządzenia. Uruchom telefon w trybie bootloadera i podłącz kablem USB.',
  phNoTool: 'Brak narzędzia fastboot/adb — zainstaluj pakiet android-tools.',
  phPkg: 'Paczka urządzenia', phPick: 'Wybierz paczkę…', phDownload: 'Pobierz z wydań', phProducts: 'Obsługiwane urządzenia', phMethod: 'Metoda', phWipe: 'kasuje dane użytkownika',
  phLocked: 'Bootloader jest zablokowany — odblokuj go samodzielnie (Media Writter tego nigdy nie robi).', phMismatch: 'To urządzenie nie jest na liście paczki.',
  phConfirm: 'Wpisz numer seryjny {s}, aby potwierdzić', phFlash: 'Zflashuj urządzenie', phMode: 'tryb', phUnlocked: 'bootloader odblokowany',
  phReleases: 'Paczki z wydań',
  toolFormat: 'Formatuj / przywróć nośnik', toolFormatSub: 'Wyczyść pendrive po LegendaryOS i przywróć go do zwykłego użytku.',
  fsLabel: 'System plików', labelLabel: 'Etykieta', fmtGo: 'Formatuj', fmtDone: 'Nośnik sformatowany',
  toolAbout: 'O programie', aboutText: 'Napisany w H# + Silver + TypeScript + Solid.js. Backend: {v}. Ten sam rdzeń obsługuje wiersz poleceń: legendaryos-media-writer --help.',
  needRoot: 'Wymaga uprawnień', toolsMissing: 'Brakujące narzędzia opcjonalne: {t}',
  language: 'Język',
} as const;

const en: Record<keyof typeof pl, string> = {
  appTitle: 'LegendaryOS Media Writer',
  tabWrite: 'Write to media', tabPhones: 'Phones', tabTools: 'Tools',
  stepSource: 'Image', stepTarget: 'Media', stepOptions: 'Options', stepWrite: 'Write',
  srcTitle: 'Choose a LegendaryOS image', srcSub: 'Download an official release or pick your own ISO / IMG file.',
  srcCatalog: 'Download a release', srcFile: 'Own file',
  refresh: 'Refresh', offlineCache: 'Showing cached data (offline)', noReleases: 'No published releases yet — use your own file.',
  download: 'Download', downloading: 'Downloading…', pickFile: 'Choose file…', dropHint: 'or drop an ISO / IMG / .xz file here',
  imageReady: 'Image ready', bootable: 'bootable', notBootable: 'no MBR — VM / disc only', checksumFound: 'SHA-256 found next to the file',
  noChecksum: 'no checksum next to the file — you can paste one in options',
  compressed: 'compressed ({c}), {s} unpacked', plain: 'raw image',
  next: 'Next', back: 'Back', cancel: 'Cancel', close: 'Close',
  tgtTitle: 'Choose the target media', tgtSub: 'Only removable media are shown. The disk running your system is always locked.',
  tgtNone: 'No media detected. Plug in a USB stick or SD card — the list refreshes by itself.',
  showInternal: 'Also show internal disks (risky)', internal: 'internal', removable: 'removable', systemLocked: 'locked: {w}',
  mounted: 'mounted', parts: 'partitions: {n}', readonly: 'read-only', tooSmall: 'too small for this image',
  optTitle: 'Write options', optVerify: 'Verify the write', optVerifyHint: 'Read the media back and compare SHA-256. Catches fake-capacity drives.',
  optEject: 'Eject when finished', optEjectHint: 'Safely power off the media when done.',
  optPersist: 'Data partition (persistence)', optPersistHint: 'Experimental: extra ext4 partition “LEGENDARY-STATE” after the image.', optOff: 'off',
  optSha: 'Expected image SHA-256', optShaHint: 'Optional. If given, the write aborts on mismatch.',
  optCmd: 'Equivalent command', showCmd: 'Show details', hideCmd: 'Hide details',
  cfmTitle: 'Confirm write', cfmWarn: 'All data on {d} will be permanently erased.', cfmType: 'To continue, type {p}',
  cfmWrite: 'Write to media', needAuth: 'You will be asked for the administrator password.',
  noPkexec: 'pkexec is missing — run the app as root.',
  running: 'Running', done: 'Done', failed: 'Failed', cancelled: 'Cancelled',
  speed: 'Speed', eta: 'Remaining', elapsed: 'Elapsed', stop: 'Stop', log: 'Log', hideLog: 'Hide log',
  doneTitle: 'Media ready', doneSub: 'Wrote {w} to {d}.', doneVerified: 'Verified by read-back.', doneEject: 'You can safely remove the media.',
  failTitle: 'Something went wrong', again: 'Try again', newWrite: 'New write', openFolder: 'Show file',
  warnLabel: 'Note',
  phTitle: 'Phones and cable-connected devices', phSub: 'Connect the phone in fastboot (bootloader) mode and pick a LegendaryOS device package.',
  phNone: 'No device detected. Boot the phone into its bootloader and connect it with a USB cable.',
  phNoTool: 'fastboot/adb not found — install the android-tools package.',
  phPkg: 'Device package', phPick: 'Choose package…', phDownload: 'Download from releases', phProducts: 'Supported devices', phMethod: 'Method', phWipe: 'erases user data',
  phLocked: 'The bootloader is locked — unlock it yourself (Media Writer never does).', phMismatch: 'This device is not in the package’s list.',
  phConfirm: 'Type the serial number {s} to confirm', phFlash: 'Flash device', phMode: 'mode', phUnlocked: 'bootloader unlocked',
  phReleases: 'Packages from releases',
  toolFormat: 'Format / restore media', toolFormatSub: 'Wipe a stick that held LegendaryOS and make it a normal drive again.',
  fsLabel: 'File system', labelLabel: 'Label', fmtGo: 'Format', fmtDone: 'Media formatted',
  toolAbout: 'About', aboutText: 'Written in H# + Silver + TypeScript + Solid.js. Backend: {v}. The same core powers the command line: legendaryos-media-writer --help.',
  needRoot: 'Needs privileges', toolsMissing: 'Missing optional tools: {t}',
  language: 'Language',
};

export type Key = keyof typeof pl;
const dicts: Record<Lang, Record<Key, string>> = { pl: pl as Record<Key, string>, en };

function initial(): Lang {
  try {
    const s = localStorage.getItem('lmw.lang');
    if (s === 'pl' || s === 'en') return s;
  } catch { /* brak storage */ }
  try { return (navigator.language || 'pl').toLowerCase().startsWith('pl') ? 'pl' : 'en'; } catch { return 'pl'; }
}

const [lang, setLangSig] = createSignal<Lang>(initial());
export { lang };
export function setLang(l: Lang): void {
  setLangSig(l);
  try { localStorage.setItem('lmw.lang', l); } catch { /* ignoruj */ }
}

export function t(key: Key, vars?: Record<string, string | number>): string {
  let s = dicts[lang()][key] ?? key;
  if (vars) for (const k of Object.keys(vars)) s = s.split(`{${k}}`).join(String(vars[k]));
  return s;
}
