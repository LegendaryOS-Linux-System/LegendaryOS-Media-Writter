# Bezpieczeństwo

Narzędzie, które kasuje nośniki, musi zakładać, że użytkownik się pomyli. Zasady:

1. **Dysk systemowy jest nietykalny.** `disk::check_target` odrzuca dysk, którego dowolna partycja (także przez LVM/crypt/RAID, przez łańcuch `PKNAME`) jest zamontowana w `/`, `/boot*`, `/usr`, `/var`, `/home`, `/system`, `/state`, `/packages`, `/tools`, `[SWAP]` albo w punktach nośnika live (`/run/initramfs`, `/run/live`, `/cdrom`…). `--force-internal` **tego nie omija**.
2. **Domyślnie tylko nośniki wymienne** (RM/HOTPLUG/USB). Dyski wewnętrzne wymagają jawnego „pokaż wszystkie” i wpisania ścieżki urządzenia.
3. **Walidacja dwukrotna**: w GUI (zanim pojawi się okno hasła) i ponownie w workerze jako root — worker nie ufa GUI.
4. **Nic nie trafia do powłoki bez cytowania** (`sys::sq`); ścieżki urządzeń przechodzą przez `safe_dev`, numery seryjne i nazwy partycji przez białe listy.
5. **Obraz sprawdzany przed zapisem**: suma SHA-256 pliku i próbne rozpakowanie — uszkodzony obraz nie dotyka nośnika.
6. **Obraz leżący na dysku docelowym** jest odrzucany (`findmnt`).
7. **Odczyt zwrotny** po zapisie (domyślnie włączony).
8. **Pobieranie tylko po https**, nazwy plików z białej listy znaków, plik bez sumy SHA-256 jest usuwany i odrzucany.
9. **Telefony**: nigdy `fastboot flashing unlock`; urządzenie musi być na liście `products` z paczki; każdy plik musi mieć sumę w `[sha256]`; flagi tylko `--disable-verity` / `--disable-verification`; potwierdzenie numerem seryjnym.
10. **Katalog zadania z dowiązaniami symbolicznymi** ⇒ worker odmawia (ochrona przed podmianą plików stanu przez root).

Znane ograniczenia: anulowanie w trakcie zapisu zostawia nośnik niekompletny (komunikat to mówi); `LMW_ALLOW_FILE_TARGET=1` (tryb testowy, cel = plik) nie jest przekazywany przez `pkexec`.
