BEGIN;
CREATE TABLE IF NOT EXISTS laboratorio.sesiones_revocadas (
    token_hash char(64) PRIMARY KEY,
    expires_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS sesiones_revocadas_expira ON laboratorio.sesiones_revocadas(expires_at);
INSERT INTO laboratorio.schema_migrations(version) VALUES ('004_sesiones_revocadas') ON CONFLICT DO NOTHING;
COMMIT;
