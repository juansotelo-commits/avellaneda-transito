import { NextResponse } from 'next/server';
import { verifyAdminSession } from '@/lib/auth';

// Quién está conectado y qué puede hacer (el Admin muestra u oculta secciones según esto).
export async function GET() {
  const session = await verifyAdminSession();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  return NextResponse.json({ email: session.email, name: session.name, role: session.role, area: session.area, isMain: session.userId === null });
}
