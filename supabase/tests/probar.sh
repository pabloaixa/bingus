#!/usr/bin/env bash
# Prueba el esquema en una base de datos temporal. Usa las variables PG* habituales.
set -euo pipefail
cd "$(dirname "$0")"
bd="bingus_prueba_$$"
createdb "$bd"
trap 'dropdb "$bd"' EXIT
sql() { psql -X -q -v ON_ERROR_STOP=1 -d "$bd" "$@"; }
sql -f entorno.sql
sql -1 -f ../migrations/0001_inicial.sql
sql -o /dev/null -f reglas.sql
echo "Base de datos: todas las reglas y permisos correctos."
