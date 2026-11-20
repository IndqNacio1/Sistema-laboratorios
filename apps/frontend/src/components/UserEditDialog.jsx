import React, { useEffect, useRef, useState } from 'react';

const input = 'mt-1 w-full rounded border border-slate-300 bg-white px-3 py-2 text-sm';
const roleNames = { administrador: 'Administrador', supervisor: 'Supervisor', operativo: 'Operativo', recepcion: 'Recepción' };

export default function UserEditDialog({ user, options, saving, error, onSave, onClose }) {
  const dialog = useRef(null);
  const [form, setForm] = useState({ ...user });
  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);
  const change = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  const branches = options.sucursales.some((branch) => branch.id === user.sucursalId)
    ? options.sucursales : [...options.sucursales, { id: user.sucursalId, nombre: user.sucursalNombre + ' (inactiva)' }];

  function submit(event) {
    event.preventDefault();
    if (form.estatus !== user.estatus && !window.confirm(
      form.estatus === 'inactivo' ? '¿Desactivar esta cuenta? Perderá el acceso al sistema.' : '¿Activar esta cuenta?',
    )) return;
    onSave(form);
  }

  return (
    <dialog ref={dialog} aria-labelledby="user-edit-title" onCancel={(event) => {
      event.preventDefault();
      if (!saving) onClose();
    }} className="m-auto max-h-[90dvh] w-[calc(100%_-_2rem)] max-w-xl overflow-y-auto rounded bg-white p-5 shadow-xl backdrop:bg-black/40">
      <h3 id="user-edit-title" className="text-lg font-semibold">Editar usuario</h3>
      <form onSubmit={submit} className="mt-4 space-y-4">
        <fieldset disabled={saving} className="grid gap-4 text-sm sm:grid-cols-2">
          <label>Nombres<input required maxLength={100} name="nombre" value={form.nombre} onChange={change} className={input} /></label>
          <label>Apellidos<input maxLength={100} name="apellidos" value={form.apellidos} onChange={change} className={input} /></label>
          <label className="sm:col-span-2">Correo<input required type="email" maxLength={100} name="correo" value={form.correo} onChange={change} className={input} /></label>
          <label>Rol<select aria-label="Rol del usuario" name="rol" value={form.rol} onChange={change} className={input}>
            {options.roles.map((role) => <option key={role} value={role}>{roleNames[role]}</option>)}
          </select></label>
          <label>Sucursal<select aria-label="Sucursal del usuario" name="sucursalId" value={form.sucursalId} onChange={change} className={input}>
            {branches.map((branch) => <option key={branch.id} value={branch.id}>{branch.nombre}</option>)}
          </select></label>
          <label>Estado<select aria-label="Estado del usuario" name="estatus" value={form.estatus} onChange={change} className={input}>
            <option value="activo">Activo</option><option value="inactivo">Inactivo</option>
          </select></label>
        </fieldset>
        {form.estatus === 'inactivo' && <p className="text-sm text-amber-800">La cuenta desactivada perderá el acceso, incluida su sesión abierta.</p>}
        {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
        <div className="flex gap-3">
          <button disabled={saving} className="rounded bg-slate-900 px-4 py-2 text-sm text-white disabled:opacity-50">{saving ? 'Guardando...' : 'Guardar cambios'}</button>
          <button type="button" disabled={saving} onClick={onClose} className="rounded border px-4 py-2 text-sm">Cancelar</button>
        </div>
      </form>
    </dialog>
  );
}
