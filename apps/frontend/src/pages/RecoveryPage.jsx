import React, { useState } from 'react';
import OperationForm from '../components/OperationForm.jsx';
import { requestJson } from '../services/apiClient.js';
export default function RecoveryPage() {
  const [message, setMessage] = useState('');
  return <main className="mx-auto max-w-xl space-y-5 px-4 py-10"><h1 className="text-2xl font-semibold">Recuperar cuenta</h1><p className="text-sm text-slate-600">Solicita un código al correo de tu cuenta. Luego introdúcelo aquí con tu nueva contraseña.</p>
    <OperationForm title="Solicitar código" fields={[{ name: 'correo', label: 'Correo de la cuenta', type: 'email', maxLength: 100 }]} submit={async (b) => { const data = await requestJson('/auth/recuperar', { method: 'POST', body: b }); setMessage(data.mensaje); }} />
    {message && <p role="status" className="rounded bg-sky-50 p-3 text-sm">{message}</p>}
    <OperationForm title="Cambiar contraseña" fields={[{ name: 'codigo', label: 'Código del correo', maxLength: 64, wide: true }, { name: 'password', label: 'Nueva contraseña', type: 'password', maxLength: 72 }, { name: 'confirm', label: 'Confirmar contraseña', type: 'password', maxLength: 72 }]} submit={async (b) => { if (b.password !== b.confirm) throw new Error('Las contraseñas no coinciden.'); const data = await requestJson('/auth/restablecer', { method: 'POST', body: b }); setMessage(data.mensaje); }} />
    <a href="/login" className="inline-block text-sm underline">Volver al inicio de sesión</a>
  </main>;
}
