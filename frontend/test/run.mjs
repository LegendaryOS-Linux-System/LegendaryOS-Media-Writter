import { createRequire } from 'module';
import { fileURLToPath } from 'url';
import path from 'path';
import fs from 'fs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, '..');
const shots = process.env.SHOTS_DIR || path.join(here, 'shots');
fs.mkdirSync(shots, { recursive: true });

const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${fs.readFileSync(path.join(root, 'style.css'), 'utf8')}</style></head><body><div id="root"></div>
<script>${fs.readFileSync(path.join(here, 'mock-silver.js'), 'utf8')}</script>
<script>${fs.readFileSync(path.join(root, 'dist/app.js'), 'utf8')}</script></body></html>`;

let failed = 0;
const ok = (c, m) => { if (c) console.log('  ✓', m); else { console.log('  ✗', m); failed++; } };

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 980, height: 700 }, locale: 'pl-PL' });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await page.setContent(html);
await page.waitForTimeout(400);
const text = () => page.evaluate(() => document.body.innerText);
const click = async (label) => { await page.locator(`button:has-text("${label}")`).first().click(); await page.waitForTimeout(150); };

console.log('Krok 1 — obraz');
ok((await text()).includes('LegendaryOS Plasma 0.3.0'), 'katalog pokazuje wydanie z cache');
await click('Własny plik');
await click('Wybierz plik');
await page.waitForTimeout(200);
let t = await text();
ok(t.includes('bootowalny') && t.includes('suma SHA-256 znaleziona'), 'obraz rozpoznany: bootowalny + suma obok pliku');
await page.screenshot({ path: path.join(shots, '1-obraz.png') });
await click('Dalej');

console.log('Krok 2 — nośnik');
t = await text();
ok(t.includes('SanDisk Ultra Fit') && t.includes('SD64G'), 'widać nośniki wymienne');
ok(!t.includes('Samsung 980'), 'dysk systemowy ukryty domyślnie');
ok((await page.locator('button:has-text("Dalej")').first().isDisabled()), 'Dalej zablokowane bez wyboru nośnika');
await page.locator('.item:has-text("SanDisk")').click();
await page.waitForTimeout(100);
await page.locator('.toggle-row:has-text("Pokaż także dyski wewnętrzne")').click();
await page.waitForTimeout(300);
t = await text();
ok(t.includes('zablokowany: /boot/efi'), 'dysk systemowy pokazany jako zablokowany po włączeniu "wszystkie"');
await page.locator('.item:has-text("Samsung")').click();
await page.waitForTimeout(100);
ok(await page.locator('.item.selected:has-text("SanDisk")').count() === 1, 'kliknięcie dysku systemowego nie zmienia wyboru');
await page.screenshot({ path: path.join(shots, '2-nosnik.png') });
await click('Dalej');

console.log('Krok 3 — opcje');
t = await text();
ok(t.includes('Opcje zapisu') && t.includes('Potwierdź zapis'), 'ekran opcji i potwierdzenia');
ok(t.includes('SanDisk Ultra Fit (/dev/sda'), 'ostrzeżenie wskazuje właściwy nośnik');
await click('Pokaż szczegóły');
ok((await text()).includes('dd of=/dev/sda'), 'równoważne polecenie widoczne');
await page.screenshot({ path: path.join(shots, '3-opcje.png') });
await click('Zapisz na nośnik');

console.log('Krok 4 — zapis');
await page.waitForTimeout(120);
t = await text();
ok(t.includes('Zapis na nośnik') && /\d+%/.test(t), 'pasek postępu i procenty');
await page.screenshot({ path: path.join(shots, '4-postep.png') });
await page.waitForTimeout(700);
t = await text();
ok(t.includes('Nośnik gotowy') && t.includes('Zweryfikowano'), 'ekran sukcesu po zakończeniu zadania');
await page.screenshot({ path: path.join(shots, '5-gotowe.png') });
const start = await page.evaluate(() => window.__calls.find((c) => c.cmd === 'job_start' && c.args.kind === 'write'));
ok(start && start.args.params.device === '/dev/sda' && start.args.params.verify === true && start.args.params.force_internal === false, 'job_start dostał poprawne parametry (bez force_internal)');
await click('Nowy zapis');
ok((await text()).includes('Wybierz obraz'), 'reset wraca do kroku 1');

console.log('Telefony');
await click('Telefony');
await page.waitForTimeout(200);
t = await text();
ok(t.includes('sargo') && t.includes('ABC123'), 'wykryto telefon w fastboot');
await click('Wybierz paczkę');
await page.waitForTimeout(200);
ok((await text()).includes('LegendaryOS Phones Pixel 3a'), 'paczka urządzenia wczytana');
ok(await page.locator('button:has-text("Zflashuj")').first().isDisabled(), 'flash zablokowany bez wpisania numeru seryjnego');
await page.locator('.danger-zone input').fill('ABC123');
await page.waitForTimeout(100);
ok(!(await page.locator('button:has-text("Zflashuj")').first().isDisabled()), 'flash odblokowany po wpisaniu numeru seryjnego');
await page.screenshot({ path: path.join(shots, '6-telefony.png') });

console.log('Narzędzia');
await click('Narzędzia');
await page.waitForTimeout(200);
t = await text();
ok(t.includes('Formatuj / przywróć nośnik'), 'zakładka narzędzi');
ok(await page.locator('button:has-text("Formatuj")').last().isDisabled(), 'formatowanie zablokowane bez wyboru nośnika');
await page.screenshot({ path: path.join(shots, '7-narzedzia.png') });

console.log('Język');
await page.locator('button.lang').click();
await page.waitForTimeout(100);
ok((await text()).includes('Format / restore media'), 'przełączenie na angielski');

console.log('Błąd startu zadania');
await page.evaluate(() => { window.__failStart = 'Dysk zablokowany'; });
await click('Write to media');
await page.waitForTimeout(100);
ok(errors.length === 0, 'brak błędów JS w konsoli' + (errors.length ? ': ' + errors.join(' | ') : ''));

await browser.close();
console.log(failed ? `\n${failed} nieudanych` : '\nWszystkie testy frontendu przeszły');
process.exit(failed ? 1 : 0);
