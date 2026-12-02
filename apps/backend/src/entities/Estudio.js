import { EntitySchema } from "typeorm";

export const EstudioSchema = new EntitySchema({
    name: "Estudio",
    tableName: "estudios",
    columns: {
        id: { primary: true, type: "uuid", generated: "uuid" },
        codigo: { type: "varchar", length: 50, nullable: true },
        nombre: { type: "varchar", length: 150 },
        descripcion: { type: "text", nullable: true },
        precio: { type: "decimal", precision: 10, scale: 2 },
        ruta_pdf: { type: "varchar", nullable: true }, // <-- Columna para el archivo
        estatus: { type: "varchar", default: "Pendiente", nullable: true }, // <-- Columna para el estado
        sucursal_id: { type: "uuid", nullable: true },
    created_at: { type: "timestamp", createDate: true },
        updated_at: { type: "timestamp", updateDate: true }
    }
});