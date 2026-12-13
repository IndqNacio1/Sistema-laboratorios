# Instalador de Windows 0.3.0

El formato principal de distribución es Windows Installer (`.msi`), para Windows de 64 bits. Incluye Electron, la interfaz y el backend; no necesita Node.js instalado en el equipo de destino.

## Generar

La validación ICE de WiX devolvió `LGHT1105` por la política de este equipo. Se solicitó elevación mediante el aviso UAC de Windows y se comprobó que el proceso tenía permisos de administrador; la validación siguió bloqueada. Repetir como administrador no resolvió el problema. La compilación final requiere un entorno autorizado o que el responsable de TI revise la política aplicable.

```powershell
npm ci
npm run desktop:dist
```

La salida es `release/Sistema-Laboratorios-0.3.0-Setup.msi`. El comando verifica la versión empaquetada, los archivos necesarios, la exclusión de archivos privados y el formato MSI; genera también el archivo `.msi.sha256`. Puede repetirse la verificación con `npm run desktop:verify`.

`electron-builder` queda fijado en 26.18.0 para reproducir la compilación. El destino NSIS sigue disponible con `npm run desktop:dist:nsis`, pero su construcción en este equipo fue bloqueada al ejecutar el auxiliar de generación del desinstalador. No distribuir los archivos `.exe` de menos de un megabyte producidos por una compilación fallida: son auxiliares incompletos.

## Instalar y abrir

1. Abrir el archivo `.msi` y completar el asistente de Windows Installer.
2. Abrir **Sistema de Laboratorios** desde Inicio o el acceso directo del escritorio.
3. En una instalación nueva aparece la configuración de conexión. No se incluye una dirección de Railway ni se conecta automáticamente a ese servicio.
4. Para uso local, PostgreSQL debe estar disponible y la base de destino debe existir; configurar servidor, puerto, usuario, contraseña y nombre de base. El sistema prepara sus tablas. MongoDB es un servicio separado para la auditoría.
5. Para una base vacía, indicar el correo y la contraseña del administrador inicial. Una base existente conserva sus cuentas.
6. Cuando se autorice publicar el servidor, seleccionar **Servidor del laboratorio** e indicar su dirección HTTPS. En ese modo las computadoras no necesitan bases de datos locales.

Si existe una instalación NSIS anterior, retirarla desde las aplicaciones instaladas de Windows antes de pasar al formato MSI. El MSI no administra la actualización de productos instalados por NSIS. Conservar respaldos de las bases, la configuración y los resultados.

## Datos y desinstalación

La configuración privada y los PDF se almacenan en el perfil de usuario de Electron, fuera de la carpeta de instalación. PostgreSQL y MongoDB administran sus datos aparte. El instalador no incluye contraseñas, pacientes, documentos clínicos ni la base local.

Desinstalar la aplicación desde las aplicaciones instaladas de Windows. Los datos externos no forman parte de los archivos del MSI y se conservan; esto no sustituye un respaldo.

## Firma y validación

El paquete no dispone de certificado de firma de código. La política de integridad de este equipo ha bloqueado ejecutables generados sin una firma admitida. Generar y verificar un MSI no demuestra que la empresa autorice ejecutar la aplicación instalada. La aceptación final requiere una prueba de instalación, inicio y desinstalación en un equipo autorizado, o el certificado admitido por la organización. No desactivar las protecciones de Windows.

La preparación del MSI y la corrección de su icono quedaron listas. La compilación actual no terminó por `LGHT1105`; todavía no hay un instalador MSI 0.3.0 aprobado para distribuir. No omitir la validación ICE para dar la compilación por terminada.

Railway permanece detenido por indicación del usuario. Esta generación de instalador no publica ni reactiva servicios.

Referencia: [destino MSI de electron-builder](https://www.electron.build/docs/msi/).
