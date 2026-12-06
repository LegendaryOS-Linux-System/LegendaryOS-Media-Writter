# LegendaryOS Media Writer

Narzędzie do **zapisu LegendaryOS na inne urządzenia i nośniki**: pendrive, karty SD, dyski USB — a docelowo także **telefony** podłączone kablem. Coś jak Fedora Media Writer, ale „na sterydach” i skrojone pod LegendaryOS.

Napisane w całości w **H# + Bit.hk + Silver + TypeScript + Solid.js**: backend w H#, okno w Silverze, interfejs w Solid.js.

## Co potrafi

| | |
|---|---|
| **Zapis obrazu** | ISO / IMG, także skompresowane `.xz` `.zst` `.gz` `.bz2` — rozpakowanie w locie, bez miejsca na dysku |
| **Pobieranie wydań** | katalog edycji (plasma, xfce, gnome, cosmic, blue, server, phones) z GitHub Releases, wznawianie, **obowiązkowa** weryfikacja SHA-256 |
| **Weryfikacja zapisu** | po zapisie odczyt zwrotny nośnika i porównanie SHA-256 — wykrywa podróbki o fałszywej pojemności |
| **Bezpieczeństwo** | dysk z działającym systemem / nośnik live jest **zawsze zablokowany**, domyślnie tylko nośniki wymienne |
| **Partycja danych** | opcjonalna partycja ext4 `LEGENDARY-STATE` za obrazem (*eksperymentalne*) |
| **Formatowanie** | przywrócenie nośnika do zwykłego użytku (FAT32 / exFAT / ext4) |
| **Telefony** | flashowanie *paczek urządzenia* (`flash.hk`) przez fastboot / adb sideload — z kontrolą urządzenia, sum i bootloadera |
| **CLI** | ten sam rdzeń z wiersza poleceń: `legendaryos-media-writer write obraz.iso /dev/sdX` |

## Użycie

```sh
legendaryos-media-writer                       # okno graficzne
legendaryos-media-writer devices               # nośniki (--all, --json)
legendaryos-media-writer write LegendaryOS.iso.xz /dev/sdb --persist 8G --eject
legendaryos-media-writer write obraz.iso /dev/sdb --dry-run     # pokaż, co się stanie
legendaryos-media-writer format /dev/sdb --fs exfat --label DANE
legendaryos-media-writer phones                # urządzenia fastboot/adb
legendaryos-media-writer flash paczka.lmwpkg.tar.xz --serial ABC123
legendaryos-media-writer doctor                # czego brakuje w systemie
```

Zapis na urządzenie blokowe wymaga roota. GUI uruchamia zadanie przez `pkexec` (hasło administratora), CLI — przez `sudo`.

## Budowa

```sh
bit install
bit build --release        # hook: npm → frontend/dist/app.js → tools/embed.py → src/assets_gen.h#
```

Wymagania: `h#` + `bit`, Node.js ≥ 18 (tylko do budowy frontendu), `python3`, pakiety systemowe Silvera (SDL/X11). Gotowa binarka jest **jednym plikiem** — frontend jest w niej wbudowany.

Testy: `sh tests/run.sh` (backend, bez roota — cel zapisu to zwykły plik; fastboot to atrapa) oraz `cd frontend && npm test` (prawdziwy Chromium z atrapą backendu). Praca nad interfejsem: `bit watch` + `LMW_DEV=1 legendaryos-media-writer` (hot reload).

## Struktura

```
src/        backend H#   sys · jsn · disk · img · job · writer · catalog · fboot · hk · cli · gui · main
frontend/   TypeScript + Solid.js (api · store · i18n · widoki), esbuild
tools/      embed.py — odpowiednik `silver embed`
packaging/  polkit, .desktop, ikona
docs/       ARCHITECTURE · SAFETY · DEVICE-PACKAGE
tests/      run.sh + cli_main.h#
```

Szczegóły: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/SAFETY.md](docs/SAFETY.md), [docs/DEVICE-PACKAGE.md](docs/DEVICE-PACKAGE.md).

## Stan prac (szczerze)

* **Sprawdzone**: zapis plain i `.xz` na plik docelowy z odczytem zwrotnym (identyczna zawartość), blokady bezpieczeństwa, wykrywanie uszkodzonego archiwum i złej sumy, cały przebieg flashowania z atrapą fastboot, kompilacja i uruchomienie pełnej aplikacji (Silver, backend X11), pobieranie wydania przez proces roboczy.
* **Niesprawdzone** (brak sprzętu w środowisku testowym): zapis na *prawdziwy* pendrive przez `pkexec`, partycja danych (`sfdisk --append`), `udisksctl power-off`, flashowanie prawdziwego telefonu. Przed użyciem na ważnych danych przetestuj na zapasowym nośniku.
* **Do zrobienia po stronie LegendaryOS**: krok buildera tworzący `*.lmwpkg.tar.xz` dla telefonów (dziś `phones` to tylko rootfs/OCI) oraz hak initramfs live montujący partycję `LEGENDARY-STATE` jako `/state`.
