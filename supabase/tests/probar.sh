#!/usr/bin/env bash
# Prueba el esquema en una base de datos temporal. Usa las variables PG* habituales.
set -euo pipefail
cd "$(dirname "$0")"
bd="bingus_prueba_$$"
createdb "$bd"
trap 'dropdb "$bd"' EXIT
sql() { psql -X -q -v ON_ERROR_STOP=1 -d "$bd" "$@"; }
sql -f entorno.sql
for m in ../migrations/*.sql; do sql -1 -f "$m"; done
sql -o /dev/null -f reglas.sql -f individual.sql
echo "Base de datos: todas las reglas y permisos correctos."
