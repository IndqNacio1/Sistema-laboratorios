BEGIN;
ALTER TABLE laboratorio.estudios
  ADD COLUMN IF NOT EXISTS ruta_pdf varchar(100),
  ADD COLUMN IF NOT EXISTS resultado_subido_por uuid REFERENCES laboratorio.usuarios(id),
  ADD COLUMN IF NOT EXISTS resultado_subido_at timestamptz;
INSERT INTO laboratorio.schema_migrations(version) VALUES ('003_resultados_pdf') ON CONFLICT DO NOTHING;
COMMIT;
