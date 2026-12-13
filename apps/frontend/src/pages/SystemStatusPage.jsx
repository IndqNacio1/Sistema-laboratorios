import React, { useEffect, useState } from 'react';
import AppShell from '../layouts/AppShell.jsx';
import { requestJson } from '../services/apiClient.js';
export default function SystemStatusPage() {
  const [data, setData] = useState(null), [error, setError] = useState(''), [revision, setRevision] = useState(0);
  useEffect(() => {
    const abort = new AbortController(); setData(null); setError('');
    requestJson('/reportes/estado', { signal: abort.signal }).then((value) => { if (!abort.signal.aborted) setData(value); }).catch((failure) => { if (!abort.signal.aborted) setError(failure.message); });
    return () => abort.abort();
  }, [revision]);
  const services = data ? [
    { name: 'PostgreSQL', status: data.postgres ? 'Conectado' : 'No disponible', description: 'Pacientes, estudios, usuarios, inventario y finanzas.' },
    { name: 'MongoDB', status: data.mongo ? 'Conectado' : 'No disponible', description: 'Historial de acciones de los usuarios. Si no está conectado, los eventos nuevos no se guardan en la bitácora.' },
    { name: 'Correo del laboratorio', status: { pruebas: 'Modo de pruebas', configurado: 'Configurado, entrega por verificar', sin_configurar: 'Sin configurar' }[data.correo], description: 'Notificaciones de resultados y recuperación de contraseña. El modo de pruebas no entrega correos reales.' },
  ] : [];
  return <AppShell title="Estado del sistema" subtitle="Administración"><section className="space-y-5 rounded-xl border bg-white p-5"><div className="flex items-center justify-between"><h2 className="font-semibold">Servicios del laboratorio</h2><button className="text-sm underline" onClick={() => setRevision((v) => v + 1)}>Actualizar estado</button></div>
    {error ? <p role="alert" className="text-red-800">{error}</p> : !data ? <p role="status">Consultando servicios...</p> : <><div className="grid gap-4 md:grid-cols-3">{services.map((service) => <article key={service.name} className="space-y-3 rounded-lg border p-4"><h3 className="font-semibold">{service.name}</h3><p className="text-sm font-medium">{service.status}</p><p className="text-sm text-slate-600">{service.description}</p></article>)}</div><p className="text-xs text-slate-500">Última consulta: {new Date(data.fecha).toLocaleString('es-MX')}</p></>}
    <p className="text-sm text-slate-600">En la aplicación de escritorio abre Laboratorio → Conexión y configuración para registrar los servidores y comprobar sus conexiones. La comprobación de SMTP no envía mensajes.</p>
  </section></AppShell>;
}
