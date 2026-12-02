# Contratos y Pruebas Ejecutables — API Sistema-laboratorios (INDQ)

Base URL local: http://localhost:3000/api

## 1. Salud del Servidor
curl -s http://localhost:3000/api/health

## 2. Autenticación y Cierre de Sesión
TOKEN=$(curl -s -X POST http://localhost:3000/api/auth/login -H "Content-Type: application/json" -d '{"correo":"admin@indq.mx","password":"Admin123*"}' | node -pe "JSON.parse(fs.readFileSync(0,'utf8')).token")

curl -s -X POST http://localhost:3000/api/auth/logout -H "Authorization: Bearer $TOKEN"

## 3. Pacientes (Paginado y Aislado por Sucursal)
curl -s "http://localhost:3000/api/pacientes?page=1&limit=10" -H "Authorization: Bearer $TOKEN"

curl -s -X POST http://localhost:3000/api/pacientes -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" -d '{"nombre":"Juan","apellidos":"Pérez","fecha_nacimiento":"1995-04-12","telefono":"6688112233"}'

## 4. Estudios Clínicos y Carga de PDF
curl -s -X POST http://localhost:3000/api/estudios -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" -d '{"codigo":"BH-01","nombre":"Biometría Hemática Completa","precio":350.00}'

curl -s -X POST http://localhost:3000/api/estudios/<ESTUDIO_UUID>/upload -H "Authorization: Bearer $TOKEN" -F "archivo=@./resultado.pdf;type=application/pdf"

## 5. Ventas, Pagos e Inventario
curl -s -X POST http://localhost:3000/api/ventas -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" -d '{"total":350.00,"estado_pago":"pagado"}'

curl -s -X POST http://localhost:3000/api/pagos -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" -d '{"estudio_id":"<ESTUDIO_UUID>","monto":350.00,"metodo_pago":"Tarjeta"}'

curl -s -X POST http://localhost:3000/api/inventarios -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" -d '{"nombre_item":"Tubos Vacutainer Lila","cantidad":50,"unidad_medida":"piezas"}'

## 6. Reportes Ejecutivos y Bitácora (Solo Administrador)
curl -s http://localhost:3000/api/reportes/resumen -H "Authorization: Bearer $TOKEN"
curl -s http://localhost:3000/api/reportes/auditoria -H "Authorization: Bearer $TOKEN"
