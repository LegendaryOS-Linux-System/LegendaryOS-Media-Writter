#!/bin/sh
# Testy backendu (H#) — bez roota i bez prawdziwych nośników: cel zapisu to zwykły plik (LMW_ALLOW_FILE_TARGET=1),
# fastboot/adb są podstawione skryptami-atrapami. Wymaga: h# (kompilator), xz, bash, sha256sum, tar.
# Użycie: sh tests/run.sh
set -u
HERE=$(cd "$(dirname "$0")" && pwd)
ROOT=$(dirname "$HERE")
W=$(mktemp -d)
trap 'rm -rf "$W"' EXIT
PASS=0; FAIL=0
ok()   { PASS=$((PASS+1)); echo "  ✓ $1"; }
bad()  { FAIL=$((FAIL+1)); echo "  ✗ $1"; }
check(){ if [ "$1" = 0 ]; then ok "$2"; else bad "$2"; fi; }

echo "== kompilacja rdzenia (bez GUI)"
mkdir -p "$W/src" && cp "$ROOT"/src/sys.h# "$ROOT"/src/jsn.h# "$ROOT"/src/disk.h# "$ROOT"/src/img.h# "$ROOT"/src/job.h# \
  "$ROOT"/src/writer.h# "$ROOT"/src/hk.h# "$ROOT"/src/fboot.h# "$ROOT"/src/catalog.h# "$ROOT"/src/cli.h# "$W/src/" \
  && cp "$HERE/cli_main.h#" "$W/src/main.h#"
( cd "$W/src" && h# compile main.h# -o "$W/lmw" >"$W/build.log" 2>&1 )
[ -x "$W/lmw" ] || { cat "$W/build.log"; echo "kompilacja nieudana"; exit 1; }
ok "kompilacja"
L="$W/lmw"
export LMW_ALLOW_FILE_TARGET=1 XDG_CACHE_HOME="$W/cache" HOME="$W"

head -c 12000000 /dev/urandom > "$W/a.img"
printf '\125\252' | dd of="$W/a.img" bs=1 seek=510 conv=notrunc 2>/dev/null
xz -k -f "$W/a.img"
( cd "$W" && sha256sum a.img > a.img.sha256 )

echo "== obrazy"
"$L" inspect "$W/a.img" | grep -q '"hybrid":true'; check $? "MBR 55AA rozpoznany jako bootowalny"
"$L" inspect "$W/a.img.xz" | grep -q '"comp":"xz".*"rawSize":12000000'; check $? "xz: rozmiar po rozpakowaniu"
"$L" inspect "$W/nie-ma.iso" >/dev/null 2>&1; [ $? -ne 0 ]; check $? "brak pliku → błąd"

echo "== zapis (cel: plik)"
: > "$W/t1.bin"; "$L" write "$W/a.img" "$W/t1.bin" --yes >"$W/o1" 2>&1
cmp -s "$W/a.img" "$W/t1.bin"; check $? "plain: zawartość identyczna"
grep -q "zweryfikowano" "$W/o1"; check $? "plain: weryfikacja odczytem zwrotnym"
grep -q "sha256 obrazu zgodny" "$W/o1"; check $? "plain: suma z pliku .sha256 obok obrazu użyta automatycznie"
: > "$W/t2.bin"; "$L" write "$W/a.img.xz" "$W/t2.bin" --yes >/dev/null 2>&1
cmp -s "$W/a.img" "$W/t2.bin"; check $? "xz: rozpakowanie w locie, zawartość identyczna"
: > "$W/t3.bin"; "$L" write "$W/a.img" "$W/t3.bin" --yes --sha256 0000000000000000000000000000000000000000000000000000000000000000 >"$W/o3" 2>&1
[ $? -ne 0 ] && grep -q "NIE ZGADZA" "$W/o3" && [ ! -s "$W/t3.bin" ]; check $? "zła suma → odmowa i nic nie zapisano"
head -c 3000000 "$W/a.img.xz" > "$W/bad.img.xz"; : > "$W/t4.bin"
"$L" write "$W/bad.img.xz" "$W/t4.bin" --yes >"$W/o4" 2>&1
[ $? -ne 0 ] && [ ! -s "$W/t4.bin" ]; check $? "uszkodzone xz → odmowa przed zapisem"
"$L" write "$W/a.img" "$W/t1.bin" --dry-run 2>&1 | grep -q "dry-run"; check $? "dry-run niczego nie zapisuje"

echo "== bezpieczeństwo"
ROOTDEV=$(lsblk -rnp -o PATH,MOUNTPOINT 2>/dev/null | awk '$2=="/"{print $1}' | head -n 1)
TOP=$(lsblk -rnp -o PKNAME "$ROOTDEV" 2>/dev/null | head -n 1); [ -z "$TOP" ] && TOP="$ROOTDEV"
if [ -n "$TOP" ]; then
  "$L" write "$W/a.img" "$TOP" --yes >"$W/o5" 2>&1; [ $? -ne 0 ] && grep -q "zablokowany" "$W/o5"
  check $? "dysk z systemem ($TOP) zawsze zablokowany, nawet z --yes i --force-internal"
  "$L" write "$W/a.img" "$TOP" --yes --force-internal >"$W/o6" 2>&1; grep -q "zablokowany" "$W/o6"
  check $? "--force-internal nie przełamuje blokady dysku systemowego"
fi
LMW_ALLOW_FILE_TARGET=0 "$L" write "$W/a.img" "$W/t1.bin" --yes 2>&1 | grep -q "zwykłym plikiem"; check $? "plik jako cel działa tylko w trybie testowym"
"$L" write "$W/a.img" "/dev/sda;rm -rf /" --yes 2>&1 | grep -q "niepoprawna"; check $? "wstrzyknięcie w ścieżce urządzenia odrzucone"

echo "== telefony (atrapy fastboot)"
mkdir -p "$W/bin" "$W/pkg"
cat > "$W/bin/fastboot" <<'SH'
#!/bin/sh
echo "$@" >> "$FB_LOG"
case "$*" in
  *"getvar product"*) echo "product: sargo" >&2; echo "Finished" >&2;;
  *"getvar unlocked"*) echo "unlocked: ${FB_UNLOCKED:-yes}" >&2;;
  devices*) printf 'ABC123\tfastboot\n';;
esac
exit 0
SH
chmod +x "$W/bin/fastboot"
echo boot > "$W/pkg/boot.img"; echo sys > "$W/pkg/system.img"
B=$(sha256sum "$W/pkg/boot.img" | cut -d' ' -f1); S=$(sha256sum "$W/pkg/system.img" | cut -d' ' -f1)
cat > "$W/pkg/flash.hk" <<HK
[package]
-> name => Test
-> version => 0.1.0
-> arch => aarch64
-> method => fastboot
-> products => [sargo, bonito]
[options]
-> wipe => true
-> reboot => system
[flash]
-> boot => boot.img
-> system => system.img
[sha256]
-> boot.img => $B
-> system.img => $S
HK
export FB_LOG="$W/fb.log"; : > "$FB_LOG"
PATH="$W/bin:$PATH" "$L" flash "$W/pkg" --serial ABC123 --yes >"$W/f1" 2>&1; check $? "flash: poprawna paczka przechodzi"
grep -q "flash boot" "$FB_LOG" && grep -q "flash system" "$FB_LOG" && grep -q " -w" "$FB_LOG" && grep -q "reboot" "$FB_LOG"; check $? "flash: partycje, wipe i reboot we właściwej kolejności"
! grep -q "flashing unlock" "$FB_LOG"; check $? "flash: nigdy nie wywołuje 'flashing unlock'"
: > "$FB_LOG"; FB_UNLOCKED=no PATH="$W/bin:$PATH" "$L" flash "$W/pkg" --serial ABC123 --yes >"$W/f2" 2>&1
[ $? -ne 0 ] && ! grep -q "flash " "$FB_LOG"; check $? "flash: zablokowany bootloader → odmowa, nic nie flashowane"
sed -i 's/\[sargo, bonito\]/[inny]/' "$W/pkg/flash.hk"
: > "$FB_LOG"; PATH="$W/bin:$PATH" "$L" flash "$W/pkg" --serial ABC123 --yes >"$W/f3" 2>&1
[ $? -ne 0 ] && ! grep -q "flash " "$FB_LOG"; check $? "flash: urządzenie spoza listy paczki → odmowa"
sed -i 's/\[inny\]/[sargo]/' "$W/pkg/flash.hk"; echo tamper >> "$W/pkg/boot.img"
: > "$FB_LOG"; PATH="$W/bin:$PATH" "$L" flash "$W/pkg" --serial ABC123 --yes >"$W/f4" 2>&1
[ $? -ne 0 ] && ! grep -q "flash " "$FB_LOG"; check $? "flash: zmieniony plik (zła suma) → odmowa przed flashowaniem"
sed -i 's/-> boot => boot.img/-> boot => ..\/boot.img/' "$W/pkg/flash.hk"
PATH="$W/bin:$PATH" "$L" flash "$W/pkg" --serial ABC123 --yes 2>&1 | grep -q "niedozwolona"; check $? "flash: ścieżka z '..' odrzucona"

echo
echo "wynik: $PASS ok, $FAIL błędów"
[ "$FAIL" = 0 ] || exit 1
# frontend (opcjonalnie, gdy jest node_modules)
if [ -d "$ROOT/frontend/node_modules" ]; then
  echo "== frontend"; ( cd "$ROOT/frontend" && node build.mjs >/dev/null && node test/run.mjs ) || exit 1
fi
