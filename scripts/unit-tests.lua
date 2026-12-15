#!/bin/sh
# Testy jednostkowe logiki (parsery, walidacja, plany krokow).
set -e
cp tests/logic_test.h# src/logic_test.h#
trap 'rm -f src/logic_test.h#' EXIT
cd src && h# test logic_test.h#
