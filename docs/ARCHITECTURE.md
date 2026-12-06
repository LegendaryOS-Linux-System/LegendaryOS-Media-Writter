# Architektura

```
┌──────────── okno Silver ────────────┐       ┌────────── backend H# ───────────┐
│ Solid.js (TypeScript)               │ invoke│ gui.h#  handlery (cienkie)      │
│  store.ts · widoki · i18n           │──────▶│  list_devices, inspect_image …  │
│  silver.listen('job')  ◀────────────│ emit  │  on_tick → zdarzenie „job”      │
└─────────────────────────────────────┘       └───────────────┬─────────────────┘
                                                              │ job_start: job.tsv + spawn
                                              ┌───────────────▼─────────────────┐
                                              │ pkexec <ta binarka> worker --job│  (root tylko dla write/format)
                                              │ cli::worker → writer / catalog /│
                                              │ fboot  → state.json (atomowo)   │
                                              └─────────────────────────────────┘
```

* **Jedna binarka, trzy role**: bez argumentów — GUI; z argumentami — CLI; `worker --job DIR` — wykonawca zadania (to, co GUI uruchamia przez `pkexec`).
* **GUI nigdy nie jest rootem.** Zadania uprzywilejowane (zapis, formatowanie) idą przez `pkexec`; reszta (pobieranie, hash, fastboot, katalog) działa jako użytkownik.
* **Kontrakt GUI ↔ worker to pliki** w `~/.cache/legendaryos-media-writer/jobs/<id>/`: `job.tsv` (wejście, `klucz⇥wartość`, tylko biała lista kluczy), `state.json` (stan, zapis atomowy tmp+rename), `cancel` (flaga anulowania), `log.txt`. Worker odmawia pracy, jeśli katalog zawiera dowiązania symboliczne.
* **Postęp** pochodzi z `dd status=progress` (zapis, odczyt zwrotny, hash) albo z rozmiaru pliku `.part` (pobieranie). Anulowanie zabija całą grupę procesów (`setsid` + `kill -- -PID`).
* **Moduły bez zależności od Silvera** (`sys jsn disk img job writer catalog fboot hk cli`) kompilują się samym `h#` — dzięki temu `tests/run.sh` testuje prawdziwy kod zapisu bez okna.

## Przepływ zapisu (`writer::write_image`)

1. **inspect** — format po magic (nie po rozszerzeniu), rozmiar po rozpakowaniu, MBR 55AA, walidacja celu (`disk::check_target`).
2. **source** — hash obrazu (i próbne rozpakowanie archiwum) *przed* ruszeniem nośnika; zła suma / uszkodzone `.xz` ⇒ nośnik nietknięty.
3. **unmount** + `wipefs -a`.
4. **write** — `dekompresor | dd bs=4M oflag=direct conv=fsync`.
5. **sync** — `sync`, `blockdev --flushbufs`, `--rereadpt`, `udevadm settle`.
6. **verify** — odczyt dokładnie tylu bajtów, ile zapisano, SHA-256 vs hash źródła.
7. **persist** (opcja) — `sfdisk --append` + `mkfs.ext4 -L LEGENDARY-STATE`.
8. **eject** (opcja) — `udisksctl power-off`, w razie braku `eject`.

## Frontend

`api.ts` (typy + wrapper `silver.invoke`; typy Silvera z npm: `@hackeros/silver-types`), `store.ts` (jeden magazyn Solid + logika zadań), `i18n.ts` (pl/en), widoki `WriteView` · `PhonesView` · `ToolsView`, wspólne `ui.tsx`. Interfejs nie używa natywnych `<select>`/`checkbox` (własne przełączniki i „chipy”), żeby nie zależeć od ich obsługi w silniku Silver.

## Dodawanie nowego typu celu

Nowy cel (np. Odin/Heimdall dla Samsunga) to: moduł w `src/` z funkcją `flash(job::Sink, …)`, rodzaj zadania w `cli::worker`, wpis w `gui::allowed_keys`, widok w `frontend/src`. Reszta (postęp, anulowanie, log, pkexec) jest wspólna.
