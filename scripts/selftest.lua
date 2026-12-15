#!/bin/sh
# Autotest bez prawdziwego nosnika i telefonu: dd/cmp/sha256sum na plikach + falszywe fastboot/adb.
set -e
h# compile src/main.h# --target linux-x86_64-gnu -o /tmp/lmw-selftest
GUI_BACKEND=headless /tmp/lmw-selftest --selftest
