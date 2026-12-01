'use client';

import { useState } from 'react';

export interface Me { email: string; name: string; role: 'ADMIN' | 'AREA'; area: string | null; isMain: boolean }

// Quién está conectado, cambiar la contraseña propia y salir.
export default function AccountBar({ me, onLoggedOut }: { me: Me; onLoggedOut: () => void }) {
  const [showPw, setShowPw] = useState(false);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const logout = async () => { await fetch('/api/admin/logout', { method: 'POST' }); onLoggedOut(); };
  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault(); setMsg(null);
    const res = await fetch('/api/admin/password', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ current, next }) });
    const d = await res.json().catch(() => ({}));
    if (res.ok) { setMsg({ ok: true, text: 'Listo, la contraseña quedó cambiada.' }); setCurrent(''); setNext(''); }
    else setMsg({ ok: false, text: d.error || 'No se pudo cambiar.' });
  };

  return (
    <div className="bg-white border rounded-2xl p-3 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <p className="text-slate-700">
          <span className="font-bold text-asfalto">{me.name}</span>
          {` · ${me.role === 'ADMIN' ? 'Administrador' : `Área ${me.area ?? ''}`} · ${me.email}`}
        </p>
        <div className="flex gap-2">
          <a href="/admin/ayuda" className="px-3 py-1.5 rounded-lg bg-vereda text-asfalto text-xs font-bold">{'Guía de uso'}</a>
          {!me.isMain && (
            <button onClick={() => setShowPw((v) => !v)} className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-800 text-xs font-bold">{'Cambiar contraseña'}</button>
          )}
          <button onClick={() => void logout()} className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-800 text-xs font-bold">Salir</button>
        </div>
      </div>
      {me.role === 'AREA' && (
        <p className="text-xs text-slate-500">{'Ves los reclamos de tu área y los que todavía no tienen área. Podés tomarlos, cambiar su estado y dejar notas.'}</p>
      )}
      {showPw && (
        <form onSubmit={changePassword} className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-2">
          <input type="password" value={current} onChange={(e) => setCurrent(e.target.value)} placeholder={'Contraseña actual'} autoComplete="current-password" className="border rounded-lg p-2 text-sm" />
          <input type="password" value={next} onChange={(e) => setNext(e.target.value)} placeholder={'Nueva (10 caracteres o más)'} autoComplete="new-password" minLength={10} className="border rounded-lg p-2 text-sm" />
          <button className="px-3 rounded-lg bg-asfalto text-white text-xs font-bold">Guardar</button>
          {msg && <p className={`sm:col-span-3 text-xs font-bold ${msg.ok ? 'text-emerald-700' : 'text-red-600'}`}>{msg.text}</p>}
        </form>
      )}
    </div>
  );
}
