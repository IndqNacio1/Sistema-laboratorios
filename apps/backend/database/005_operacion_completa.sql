BEGIN;
ALTER TABLE laboratorio.usuarios ADD COLUMN IF NOT EXISTS sesion_version integer NOT NULL DEFAULT 0;
ALTER TABLE laboratorio.cuentas ADD COLUMN IF NOT EXISTS sucursal_id uuid REFERENCES laboratorio.sucursales(id) DEFAULT '00000000-0000-4000-8000-000000000001', ADD COLUMN IF NOT EXISTS saldo_base numeric(12,2) NOT NULL DEFAULT 0;
UPDATE laboratorio.cuentas c SET saldo_base = saldo - COALESCE((SELECT sum(CASE WHEN m.cuenta_destino_id=c.id THEN m.monto ELSE m.monto_ajuste END) FROM laboratorio.movimientos_financieros m WHERE c.id IN(m.cuenta_id,m.cuenta_origen_id,m.cuenta_destino_id)),0);
ALTER TABLE laboratorio.estudios ADD COLUMN IF NOT EXISTS costo_registrado numeric(12,2), ADD COLUMN IF NOT EXISTS insumos_consumidos_at timestamptz;
UPDATE laboratorio.estudios e SET costo_registrado=s.costo FROM laboratorio.servicios s WHERE s.id=e.servicio_id AND e.costo_registrado IS NULL;
ALTER TABLE laboratorio.estudios ALTER COLUMN costo_registrado SET NOT NULL;
CREATE FUNCTION laboratorio.fijar_costo_estudio() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.costo_registrado IS NULL THEN SELECT costo INTO NEW.costo_registrado FROM laboratorio.servicios WHERE id=NEW.servicio_id; END IF; RETURN NEW; END; $$;
CREATE TRIGGER estudios_fijar_costo BEFORE INSERT ON laboratorio.estudios FOR EACH ROW EXECUTE FUNCTION laboratorio.fijar_costo_estudio();
ALTER TABLE laboratorio.estudios ADD CONSTRAINT estudios_costo_no_negativo CHECK(costo_registrado>=0);
ALTER TABLE laboratorio.pagos DROP CONSTRAINT IF EXISTS pagos_estudio_id_key;
ALTER TABLE laboratorio.pagos ADD COLUMN IF NOT EXISTS solicitud_id uuid UNIQUE, ADD COLUMN IF NOT EXISTS cuenta_id uuid REFERENCES laboratorio.cuentas(id);
ALTER TABLE laboratorio.movimientos_inventario ADD COLUMN IF NOT EXISTS estudio_id uuid REFERENCES laboratorio.estudios(id), ADD COLUMN IF NOT EXISTS documento_id uuid, ADD COLUMN IF NOT EXISTS saldo_inicial numeric(12,3), ADD COLUMN IF NOT EXISTS saldo_final numeric(12,3);
CREATE UNIQUE INDEX IF NOT EXISTS materiales_servicio_producto_unico ON laboratorio.materiales_servicio(servicio_id,producto_id);
CREATE UNIQUE INDEX IF NOT EXISTS movimiento_pago_unico ON laboratorio.movimientos_financieros(pago_id) WHERE pago_id IS NOT NULL;
CREATE TABLE laboratorio.documentos_inventario (
 id uuid PRIMARY KEY, tipo varchar(10) NOT NULL CHECK(tipo IN('compra','inicial')), concepto varchar(500) NOT NULL,
 usuario_id uuid NOT NULL REFERENCES laboratorio.usuarios(id), detalles jsonb NOT NULL,
 estado varchar(10) NOT NULL DEFAULT 'aplicado' CHECK(estado IN('aplicado','cancelado')), created_at timestamptz NOT NULL DEFAULT now(), cancelado_at timestamptz
);
ALTER TABLE laboratorio.movimientos_inventario ADD CONSTRAINT movimientos_documento_fk FOREIGN KEY(documento_id) REFERENCES laboratorio.documentos_inventario(id);
CREATE TABLE laboratorio.estados_cuenta (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), cuenta_id uuid NOT NULL REFERENCES laboratorio.cuentas(id), periodo char(7) NOT NULL,
 usuario_id uuid NOT NULL REFERENCES laboratorio.usuarios(id), saldo_inicial numeric(12,2) NOT NULL, ingresos numeric(12,2) NOT NULL,
 egresos numeric(12,2) NOT NULL, saldo_final numeric(12,2) NOT NULL, detalle jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(cuenta_id,periodo)
);
CREATE TABLE laboratorio.cortes_caja (
 id uuid PRIMARY KEY, usuario_id uuid NOT NULL REFERENCES laboratorio.usuarios(id), sucursal_id uuid NOT NULL REFERENCES laboratorio.sucursales(id),
 desde timestamptz NOT NULL, hasta timestamptz NOT NULL, fondo_inicial numeric(12,2) NOT NULL CHECK(fondo_inicial>=0),
 denominaciones jsonb NOT NULL, efectivo_declarado numeric(12,2) NOT NULL, vouchers_declarados numeric(12,2) NOT NULL,
 efectivo_esperado numeric(12,2) NOT NULL, vouchers_esperados numeric(12,2) NOT NULL,
 diferencia_efectivo numeric(12,2) NOT NULL, diferencia_vouchers numeric(12,2) NOT NULL
);
CREATE TABLE laboratorio.recuperaciones_cuenta (
 token_hash char(64) PRIMARY KEY, usuario_id uuid NOT NULL REFERENCES laboratorio.usuarios(id), expires_at timestamptz NOT NULL, usado_at timestamptz
);
CREATE INDEX recuperaciones_usuario ON laboratorio.recuperaciones_cuenta(usuario_id);
CREATE TABLE laboratorio.equipos_medicos (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), sucursal_id uuid NOT NULL REFERENCES laboratorio.sucursales(id), nombre varchar(150) NOT NULL,
 marca varchar(100) NOT NULL, modelo varchar(100) NOT NULL, serie varchar(100), observaciones varchar(2000),
 estatus varchar(10) NOT NULL DEFAULT 'activo' CHECK(estatus IN('activo','inactivo')), created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO laboratorio.schema_migrations(version) VALUES('005_operacion_completa');
COMMIT;
