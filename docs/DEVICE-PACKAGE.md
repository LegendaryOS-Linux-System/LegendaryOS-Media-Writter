# Paczka urządzenia (`*.lmwpkg.tar.xz`)

Format, którym Media Writer flashuje telefony. Katalog albo archiwum tar (`.tar.xz`, `.tar.zst`) z plikiem `flash.hk` i obrazami.

```
[package]
-> name     => LegendaryOS Phones — Pixel 3a
-> version  => 0.3.0
-> arch     => aarch64
-> method   => fastboot            ! fastboot | adb-sideload
-> products => [sargo, bonito]    ! `fastboot getvar product` MUSI być na tej liście

[options]
-> wipe   => true                 ! fastboot -w po flashowaniu (kasuje dane użytkownika)
-> reboot => system               ! system | bootloader | none
-> slot   => all                  ! opcjonalnie: all | a | b

[flash]                           ! kolejność wpisów = kolejność flashowania
-> boot   => boot.img
-> dtbo   => dtbo.img
-> vbmeta => vbmeta.img --disable-verity --disable-verification
-> system => system.img

[sha256]                          ! WYMAGANE dla każdego pliku z [flash]
-> boot.img   => <64 znaki hex>
-> system.img => <64 znaki hex>
```

Reguły: nazwy partycji `[a-z0-9_]`, ścieżki względne bez `..`, archiwum bez ścieżek bezwzględnych. Dla `adb-sideload` `[flash]` zawiera jeden wpis (`sideload => ota.zip`).

Bootloader musi być **już odblokowany** przez właściciela — Media Writer tego nie robi.

Nazewnictwo wydań, które rozpoznaje katalog: `legendaryos-<edycja>-<wersja>-<arch>.lmwpkg.tar.xz` + `.sha256` obok.

**Status**: format i flashowanie są przetestowane z atrapą fastboot (`tests/run.sh`). Generowanie paczek przez LegendaryOS-Builder jeszcze nie istnieje (patrz `LegendaryOS/docs/PHONES.md`).
