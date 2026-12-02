import { DataSource } from "typeorm";
import dotenv from "dotenv";

dotenv.config();

export const AppDataSource = new DataSource({
  type: "postgres",
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT) || 5432,
  username: process.env.DB_USER || "postgres",
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME || "laboratorio_db",
  synchronize: false,
  logging: process.env.NODE_ENV !== "test",
  entities: ["src/entities/*.js"],
  migrations: ["src/migrations/*.js"],
});