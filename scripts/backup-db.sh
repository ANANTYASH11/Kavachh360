#!/usr/bin/env bash
set -euo pipefail

# Daily PostgreSQL backup script for CCTV Wallah
# Schedule via cron: 0 2 * * * /path/to/scripts/backup-db.sh

BACKUP_DIR="${BACKUP_DIR:-./backups}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"
TIMESTAMP="$(date -u +%Y%m%d_%H%M%S)"
BACKUP_FILE="${BACKUP_DIR}/cctv_wallah_${TIMESTAMP}.sql.gz"

if [[ -z "${DATABASE_URL:-}" ]]; then
  echo "ERROR: DATABASE_URL is not set." >&2
  exit 1
fi

mkdir -p "${BACKUP_DIR}"
pg_dump "${DATABASE_URL}" --no-owner --no-acl | gzip > "${BACKUP_FILE}"
echo "Created local backup: ${BACKUP_FILE}"

# Optional S3-compatible upload when AWS CLI & S3_BUCKET are configured
if [[ -n "${S3_BUCKET:-}" ]] && command -v aws >/dev/null 2>&1; then
  S3_ARGS=()
  if [[ -n "${S3_ENDPOINT:-}" ]]; then
    S3_ARGS+=(--endpoint-url "${S3_ENDPOINT}")
  fi
  aws s3 cp "${BACKUP_FILE}" "s3://${S3_BUCKET}/db-backups/cctv_wallah_${TIMESTAMP}.sql.gz" "${S3_ARGS[@]}"
  echo "Uploaded backup to s3://${S3_BUCKET}/db-backups/"
fi

# Prune backups older than RETENTION_DAYS
find "${BACKUP_DIR}" -name "cctv_wallah_*.sql.gz" -type f -mtime "+${RETENTION_DAYS}" -delete
