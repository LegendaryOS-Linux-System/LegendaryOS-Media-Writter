# LegendaryOS Media Writer

Program do nagrywania LegendaryOS na pendrive **oraz (wersja wstępna) instalacji przez kabel USB na telefonie**.
Napisany w H#, GUI z oficjalnej biblioteki **`gui` z bit.io** (`use "bit -> gui"`, zależność w `Bit.hk`).

## Co się zmieniło względem oryginału (`original/`)
- Usunięto nieistniejącą zależność `use "hlib -> lgui"`. Funkcje `lgui::ui_*` nie istniały w żadnym repozytorium.
- GUI korzysta z `gui` z bit.io przez fasadę `.hlib`: `use "bit -> gui"` + `[dependencies] -> gui => newest`.
- Stary kod się nie kompilował (m.in. operator `and` - w H# jest `&&`).
- Polecenia uruchamiane są z listą argumentów (`App_task_run`), bez sklejania stringów dla shella.

## Funkcje
- **Nośnik USB**: wybór ISO (także lista znalezionych w katalogach domowych), lista pendrive'ów (dysk systemowy
  i dyski z zamontowanym `/`, `/boot`, `/home` są ukryte i dodatkowo sprawdzane tuż przed zapisem), opcjonalna suma
  SHA-256, zapis `dd` z paskiem postępu, weryfikacja `cmp`, anulowanie, `pkexec` gdy nie jesteś rootem.
- **Telefon**: wykrywanie `fastboot`/`adb`, sprawdzenie odblokowania bootloadera, `adb reboot bootloader`,
  instalacja GSI przez fastboot (vbmeta → fastbootd → opcjonalny wipe → system → reboot). To baza pod LegendaryOS Mobile.
- **Dziennik**: pełny log wykonywanych poleceń.

## Budowanie
Wymagane: `h#` 1.1+, `bit` 0.5+, `hackerc`, `cargo` (jednorazowo, do fasady gui), `clang` (cel glibc w h#).

    ./scripts/build.sh

Ręcznie: `bit install gui`, potem `BIT_SEL_FFI=1 BIT_FFI_TARGET=x86_64-unknown-linux-gnu bit hlib build gui`, potem `bit build`.
Cel to `linux-x86_64-gnu` (ustawiony w `Bit.hk`), bo `gui` używa `dlopen` (Wayland/X11), co nie działa w statycznym musl.

## Testy
- `./scripts/unit-tests.sh` - testy jednostkowe logiki (`tests/logic_test.h#`).
- `./scripts/selftest.sh` - test całości w trybie headless na plikach i atrapach `fastboot`/`adb`.

## Uwaga
Zapis na prawdziwy nośnik i flashowanie prawdziwego telefonu nie były testowane na sprzęcie, tylko na plikach i atrapach.
Zakładka Telefon jest wstępna: flashowanie może uszkodzić urządzenie, używaj na własne ryzyko.
