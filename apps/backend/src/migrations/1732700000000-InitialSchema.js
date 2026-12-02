export class InitialSchema1732700000000 {
  name = "InitialSchema1732700000000";

  async up(queryRunner) {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp";`);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS sucursales (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        nombre VARCHAR(100) NOT NULL,
        direccion TEXT NOT NULL,
        telefono VARCHAR(20),
        activa BOOLEAN DEFAULT true,
        fecha_creacion TIMESTAMP DEFAULT NOW()
      );
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS usuarios (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        nombre VARCHAR(100) NOT NULL,
        correo VARCHAR(100) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        rol VARCHAR(50) DEFAULT 'recepcionista',
        activo BOOLEAN DEFAULT true,
        sucursal_id UUID REFERENCES sucursales(id) ON DELETE SET NULL,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS pacientes (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        nombre VARCHAR(100) NOT NULL,
        apellidos VARCHAR(100) NOT NULL,
        fecha_nacimiento DATE,
        telefono VARCHAR(20),
        sucursal_id UUID REFERENCES sucursales(id) ON DELETE SET NULL,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS estudios (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        codigo VARCHAR(50),
        nombre VARCHAR(150) NOT NULL,
        descripcion TEXT,
        precio NUMERIC(10, 2) NOT NULL,
        ruta_pdf VARCHAR(255),
        estatus VARCHAR(50) DEFAULT 'Pendiente',
        sucursal_id UUID REFERENCES sucursales(id) ON DELETE SET NULL,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS ventas (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        paciente_id UUID REFERENCES pacientes(id) ON DELETE SET NULL,
        usuario_id UUID REFERENCES usuarios(id) ON DELETE SET NULL,
        sucursal_id UUID REFERENCES sucursales(id) ON DELETE SET NULL,
        total NUMERIC(10, 2) NOT NULL,
        estado_pago VARCHAR(50) DEFAULT 'pendiente',
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS pagos (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        estudio_id UUID NOT NULL REFERENCES estudios(id) ON DELETE CASCADE,
        monto NUMERIC(10, 2) NOT NULL,
        metodo_pago VARCHAR(50) NOT NULL,
        estatus VARCHAR(50) DEFAULT 'Completado',
        fecha_pago TIMESTAMP DEFAULT NOW()
      );
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS inventario (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        nombre_item VARCHAR(150) NOT NULL,
        cantidad INT DEFAULT 0,
        unidad_medida VARCHAR(50) NOT NULL,
        fecha_caducidad DATE,
        sucursal_id UUID REFERENCES sucursales(id) ON DELETE SET NULL,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `);

    for (const tabla of ["usuarios", "pacientes", "estudios", "ventas", "inventario"]) {
      await queryRunner.query(`
        ALTER TABLE ${tabla}
        ADD COLUMN IF NOT EXISTS sucursal_id UUID REFERENCES sucursales(id) ON DELETE SET NULL;
      `);
    }
  }

  async down(queryRunner) {
    await queryRunner.query(`DROP TABLE IF EXISTS pagos;`);
    await queryRunner.query(`DROP TABLE IF EXISTS ventas;`);
    await queryRunner.query(`DROP TABLE IF EXISTS inventario;`);
    await queryRunner.query(`DROP TABLE IF EXISTS estudios;`);
    await queryRunner.query(`DROP TABLE IF EXISTS pacientes;`);
    await queryRunner.query(`DROP TABLE IF EXISTS usuarios;`);
    await queryRunner.query(`DROP TABLE IF EXISTS sucursales;`);
  }
}
