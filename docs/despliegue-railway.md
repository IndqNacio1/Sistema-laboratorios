# Publicar el laboratorio en Railway

La aplicación puede abrir el servidor central desde Electron. PostgreSQL, MongoDB y los PDF permanecen en Railway; cada computadora necesita únicamente el instalador y conexión a internet. El modo local anterior sigue disponible.

## Servicios

Crear un proyecto de Railway con tres servicios:

1. **Postgres**: base de datos con volumen persistente, accesible por la red privada.
2. **MongoDB**: base de auditoría con autenticación y volumen persistente, accesible por la red privada.
3. **laboratorio**: código de este repositorio, directorio raíz del repositorio y Dockerfile incluido. Generar un dominio HTTPS público únicamente para este servicio.

En laboratorio, adjuntar un volumen montado en `/data`. Los PDF se guardan en `/data/resultados`, fuera del contenedor reemplazable. Configurar el healthcheck en `/api/health`, un tiempo de arranque de 120 segundos y una sola réplica. El comando de inicio del Dockerfile aplica migraciones, crea el primer administrador si hace falta y levanta API e interfaz.

El Dockerfile excluye archivos `.env`, resultados locales y configuración privada. Este despliegue crea el esquema en una base vacía: no copia los pacientes, usuarios ni documentos del equipo local.

## Variables del servicio laboratorio

| Variable | Valor |
| --- | --- |
| `DATABASE_URL` | Referencia a `Postgres.DATABASE_URL`, conexión privada de Railway |
| `MONGO_URI` | Referencia a la conexión autenticada de MongoDB; incluir la base de auditoría y `authSource=admin` cuando corresponda |
| `JWT_SECRET` | Valor aleatorio privado de al menos 32 caracteres, estable entre despliegues |
| `RESULTS_DIR` | `/data/resultados` |
| `TRUST_PROXY` | `1`, para el proxy HTTPS de Railway |
| `BOOTSTRAP_ADMIN_EMAIL` | Correo del administrador inicial |
| `BOOTSTRAP_ADMIN_PASSWORD` | Contraseña nueva privada de 12 caracteres o más |

`NODE_ENV=production` viene del Dockerfile. Railway proporciona `PORT`. No exponer las bases con dominios públicos ni colocar sus credenciales en Electron o en variables `VITE_*`. `DATABASE_SSL=true` habilita validación TLS para proveedores que la requieran; no desactivar la verificación de certificados.

Retirar las variables `BOOTSTRAP_ADMIN_*` después del primer arranque confirmado. No cambian una cuenta ya existente. Configurar aparte `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` y `SMTP_FROM` para notificaciones y recuperación reales; no usar `SMTP_TEST_MODE=true` en la entrega.

## Comprobar el despliegue

1. Esperar a que Railway confirme el despliegue sano.
2. Abrir `https://<dominio>/api/health`; debe indicar `estatus: OK` y base conectada.
3. Abrir `https://<dominio>` e iniciar sesión con el administrador inicial.
4. Consultar Estado del sistema y confirmar ambas bases conectadas.
5. Crear datos de prueba, subir un PDF y comprobar su descarga después de reiniciar el servicio.

No migrar información clínica real a una cuenta personal de alojamiento sin acordar con el laboratorio la cuenta, los permisos y los respaldos de destino. Para trasladar datos existentes se necesita una migración coordinada de PostgreSQL, MongoDB y archivos PDF; publicar el código por sí solo no los copia.

## Preparar el instalador conectado

Una vez conocido y verificado el dominio, escribirlo en `desktop/deployment.json`:

```json
{ "SERVER_URL": "https://<dominio-del-laboratorio>" }
```

La dirección es pública y no incluye contraseñas. Generar una versión nueva del instalador con `npm run desktop:dist`. Una instalación nueva abre ese servidor directamente. Un perfil que ya usa el modo local conserva su configuración: cambiarlo desde Laboratorio → Conexión y configuración → Servidor del laboratorio, escribir el dominio y guardar. La configuración remota guarda únicamente el tipo de conexión y la dirección.

Publicar el instalador en GitHub Releases después de verificarlo. Mantener PostgreSQL, MongoDB y el volumen de resultados respaldados y revisar el costo del alojamiento en la cuenta propietaria.

## Referencias

- [Dockerfiles en Railway](https://docs.railway.com/builds/dockerfiles).
- [Volúmenes persistentes](https://docs.railway.com/volumes).
- [Dominio HTTPS público](https://docs.railway.com/networking/public-networking).
- [Autenticación del CLI](https://docs.railway.com/cli/login).

La configuración `railway.json` anterior está en retirada; esta preparación usa Dockerfile y ajustes del servicio en Railway.

## Estado de esta preparación

Se verificaron localmente las migraciones 001–005 sobre una base temporal con nombre distinto a `laboratorio_db`, su repetición sin duplicar registros, la creación única del administrador, el servidor en modo producción y el inicio de sesión desde Electron remoto. La interfaz de conexión remota no solicita ni guarda contraseñas de bases de datos.

El acceso a Railway y la prueba de publicación se completaron. Después, por indicación del usuario, se retiró el dominio público y se detuvieron los despliegues. El proyecto y los volúmenes se conservan; no reactivar servicios ni publicar un instalador conectado hasta recibir confirmación expresa.

`desktop/deployment.json` vuelve a tener la dirección vacía. Los ejecutables NSIS 0.3.0 de la prueba de publicación no se deben distribuir: su empaquetado final quedó pendiente y el servidor está retirado. La distribución local actual se prepara en formato MSI, según la [guía del instalador](instalador-windows.md), sin dominio preconfigurado.
