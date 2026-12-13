import React, { useRef, useState } from 'react';
const input = 'mt-1 block w-full rounded border border-slate-300 bg-white px-3 py-2';
export default function OperationForm({ title, fields, submit, initial = {}, onSaved }) {
  const defaults = () => Object.fromEntries(fields.map((f) => [f.name, initial[f.name] ?? f.value ?? (f.type === 'items' ? [] : f.type === 'counts' ? {} : '')]));
  const [draft, setDraft] = useState(defaults), [error, setError] = useState(''), [notice, setNotice] = useState(''), [saving, setSaving] = useState(false);
  const busy = useRef(false), requestId = useRef(null);
  const change = (key, value) => { requestId.current = null; setDraft((v) => ({ ...v, [key]: value })); setError(''); setNotice(''); };
  async function save(event) {
    event.preventDefault(); if (busy.current) return;
    busy.current = true; setSaving(true); setError(''); setNotice('');
    try { requestId.current ||= crypto.randomUUID(); await submit({ ...draft, solicitudId: requestId.current }); requestId.current = null; setNotice('Guardado correctamente.'); setDraft(defaults()); onSaved?.(); }
    catch (failure) { setError(failure.message); }
    finally { busy.current = false; setSaving(false); }
  }
  return <section className="space-y-3 rounded-xl border bg-white p-5"><h2 className="font-semibold">{title}</h2><form onSubmit={save}><fieldset disabled={saving} className="grid gap-4 text-sm sm:grid-cols-2">
    {fields.map((f) => f.type === 'items' ? <div key={f.name} className="space-y-2 sm:col-span-2"><p>{f.label}</p>{draft[f.name].map((row, index) => <div key={index} className="flex flex-wrap items-end gap-2"><label className="min-w-0 flex-1">Insumo<select aria-label={f.label + ' insumo ' + (index + 1)} required className={input} value={row.productoId || ''} onChange={(e) => change(f.name, draft[f.name].map((v, i) => i === index ? { ...v, productoId: e.target.value } : v))}><option value="">Seleccionar</option>{f.options.map((v) => <option key={v.value} value={v.value}>{v.label}</option>)}</select></label><label>Cantidad<input required type="number" min={f.allowZero ? '0' : '0.001'} step="0.001" max="999999999.999" className={input} value={row.cantidad || ''} onChange={(e) => change(f.name, draft[f.name].map((v, i) => i === index ? { ...v, cantidad: e.target.value } : v))} /></label><button type="button" className="px-2 py-2 underline" onClick={() => change(f.name, draft[f.name].filter((_, i) => i !== index))}>Quitar</button></div>)}<button type="button" className="underline" onClick={() => change(f.name, [...draft[f.name], { productoId: '', cantidad: '' }])}>Agregar insumo</button></div>
      : f.type === 'counts' ? <div className="sm:col-span-2" key={f.name}><p className="mb-2">{f.label}</p><div className="grid grid-cols-3 gap-3 sm:grid-cols-4">{['1000', '500', '200', '100', '50', '20', '10', '5', '2', '1', '0.50'].map((value) => <label key={value}>${value}<input type="number" min="0" max="1000000" step="1" className={input} value={draft[f.name][value] || ''} onChange={(e) => change(f.name, { ...draft[f.name], [value]: Number(e.target.value) })} /></label>)}</div></div>
        : <label key={f.name} className={f.wide ? 'sm:col-span-2' : ''}>{f.label}{f.options ? <select aria-label={f.label} required={!f.optional} className={input} value={draft[f.name]} onChange={(e) => change(f.name, e.target.value)}><option value="">Seleccionar</option>{f.options.map((v) => <option key={v.value} value={v.value}>{v.label}</option>)}</select> : <input autoComplete={f.type === 'password' ? 'new-password' : undefined} type={f.type || 'text'} required={!f.optional} min={f.min} max={f.max} step={f.step} maxLength={f.maxLength || 500} className={input} value={draft[f.name]} onChange={(e) => change(f.name, e.target.value)} />}</label>)}
    <button disabled={saving} className="self-end rounded bg-sky-700 px-4 py-2 text-white disabled:opacity-50">{saving ? 'Guardando...' : title}</button>
  </fieldset></form>{error && <p role="alert" className="text-sm text-red-800">{error}</p>}{notice && <p role="status" className="text-sm text-emerald-800">{notice}</p>}</section>;
}
