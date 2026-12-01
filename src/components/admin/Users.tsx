'use client';

import { useCallback, useEffect, useState } from 'react';
import { AREAS } from '@/lib/work-status';
import type { Me } from './AccountBar';

interface StaffUser {
  id: string; email: string; name: string; role: string; area: string | null; active: boolean;
  createdAt: string; lastLoginAt: string | null; createdBy: string;
}

const fmt = (iso: string | null) => iso
  ? new Date(iso).toLocaleString('es-AR', { timeZone: 'America/Argentina/Buenos_Aires', dateStyle: 'short', timeStyle: 'short' })
  : 'nunca';

// Cuentas de empleados (solo administradores). La contraseña temporal se muestra una sola vez.
export default function Users({ me }: { me: Me }) {
  const [users, setUsers] = useState<StaffUser[]>([]);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'AREA' | 'ADMIN'>('AREA');
  const [area, setArea] = useState<string>(AREAS[0]);
  const [error, setError] = useState<string | null>(null);
  const [shown, setShown] = useState<{ email: string; password: string } | null>(null);

  const load = useCallback(async () => {
    const res = await fetch('/api/admin/users', { cache: 'no-store' });
    if (res.ok) setUsers((await res.json()).users);
  }, []);
  useEffect(() => { queueMicrotask(() => { void load(); }); }, [load]);

  const create = async (e: React.FormEvent) => {
    e.preventDefault(); setError(null); setShown(null);
    const res = await fetch('/api/admin/users', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, email, role, area }) });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) { setError(d.error || 'No se pudo crear la cuenta.'); return; }
    setShown({ email: d.user.email, password: d.password });
    setName(''); setEmail('');
    void load();
  };
  const patch = async (u: StaffUser, body: Record<string, unknown>) => {
    setError(null);
    const res = await fetch('/api/admin/users', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: u.id, ...body }) });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) { setError(d.error || 'No se pudo guardar.'); return; }
    if (d.password) setShown({ email: u.email, password: d.password });
    void load();
  };

  return (
    <section className="bg-white p-4 rounded-2xl border border-vereda space-y-3">
      <h2 className="font-sign font-bold text-[22px] leading-tight text-asfalto">{`Cuentas de empleados (${users.filter((u) => u.active).length} activas)`}</h2>
      <p className="text-xs text-slate-500">
        {me.isMain
          ? 'Tu cuenta es la del administrador principal (configurada en Vercel): no aparece en esta lista y no se puede desactivar.'
          : 'El administrador principal (configurado en Vercel) no aparece en esta lista.'}
      </p>
      <form onSubmit={create} className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto_auto_auto] gap-2">
        <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Nombre y apellido" className="border rounded-lg p-2 text-sm" />
        <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className="border rounded-lg p-2 text-sm" />
        <select value={role} onChange={(e) => setRole(e.target.value as 'AREA' | 'ADMIN')} className="border rounded-lg p-2 text-sm font-bold">
          <option value="AREA">{'Empleado de área'}</option>
          <option value="ADMIN">Administrador</option>
        </select>
        <select value={area} onChange={(e) => setArea(e.target.value)} disabled={role === 'ADMIN'} className="border rounded-lg p-2 text-sm font-bold disabled:opacity-40">
          {AREAS.map((a) => <option key={a} value={a}>{a}</option>)}
        </select>
        <button className="px-3 py-2 rounded-lg bg-asfalto text-white text-xs font-bold">Crear cuenta</button>
      </form>
      {error && <p className="text-xs font-bold text-red-600">{error}</p>}
      {shown && (
        <div className="p-3 rounded-xl border border-emerald-300 bg-emerald-50 text-sm space-y-1">
          <p className="font-bold text-emerald-900">{'Contraseña temporal (se muestra una sola vez)'}</p>
          <p className="text-slate-800">{`Usuario: ${shown.email}`}</p>
          <p className="font-mono text-lg font-bold tracking-wider text-asfalto">{shown.password}</p>
          <p className="text-xs text-slate-600">{'Pásasela por un canal privado. Al entrar, el empleado puede cambiarla desde "Cambiar contraseña".'}</p>
          <button onClick={() => setShown(null)} className="text-xs font-bold underline">{'Ya la guardé'}</button>
        </div>
      )}
      <div className="divide-y border rounded-xl">
        {users.length === 0 && <p className="p-3 text-xs text-slate-500">{'Todavía no hay cuentas de empleados.'}</p>}
        {users.map((u) => (
          <div key={u.id} className={`p-3 flex flex-wrap items-center justify-between gap-2 ${u.active ? '' : 'opacity-50'}`}>
            <div className="min-w-0">
              <p className="font-bold text-sm text-asfalto">{u.name} <span className="text-xs font-normal text-slate-500">{u.email}</span></p>
              <p className="text-xs text-slate-500">{`${u.role === 'ADMIN' ? 'Administrador' : `Área ${u.area}`} · último ingreso: ${fmt(u.lastLoginAt)}${u.active ? '' : ' · desactivada'}`}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {u.role === 'AREA' && u.active && (
                <select value={u.area ?? ''} onChange={(e) => void patch(u, { area: e.target.value })} className="border rounded-lg px-2 py-1 text-xs font-bold">
                  {AREAS.map((a) => <option key={a} value={a}>{a}</option>)}
                </select>
              )}
              {u.active && (
                <button onClick={() => { if (window.confirm(`¿Generar una contraseña nueva para ${u.name}? La anterior deja de funcionar.`)) void patch(u, { resetPassword: true }); }}
                  className="px-2 py-1 rounded-lg bg-slate-100 text-slate-800 text-xs font-bold">{'Nueva contraseña'}</button>
              )}
              <button onClick={() => void patch(u, { active: !u.active })}
                className={`px-2 py-1 rounded-lg text-xs font-bold ${u.active ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-800'}`}>
                {u.active ? 'Desactivar' : 'Reactivar'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
