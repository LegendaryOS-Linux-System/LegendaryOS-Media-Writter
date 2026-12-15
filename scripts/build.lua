#!/bin/sh
# Buduje LegendaryOS Media Writer z oficjalna biblioteka gui z bit.io.
set -e
bit install gui                                    # biblioteka GUI (HackerScript) z bit.io
# fasada C-ABI dla H# (wymaga cargo); target glibc, bo gui uzywa dlopen
BIT_SEL_FFI=1 BIT_FFI_TARGET=x86_64-unknown-linux-gnu bit hlib build gui
bit build
