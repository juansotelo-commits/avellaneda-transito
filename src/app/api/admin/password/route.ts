import { NextRequest, NextResponse } from 'next/server';
import { hashPassword, verifyAdminSession, verifyPassword } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

// Cada empleado cambia su contraseña temporal por una propia.
// (La del administrador principal se cambia en las variables de Vercel.)
export async function POST(req: NextRequest) {
  const session = await verifyAdminSession();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  if (!session.userId) return NextResponse.json({ error: 'La contraseña del administrador principal se cambia en Vercel' }, { status: 400 });
  const { current, next } = await req.json().catch(() => ({}));
  if (typeof next !== 'string' || next.length < 10) return NextResponse.json({ error: 'La nueva contraseña tiene que tener al menos 10 caracteres' }, { status: 400 });
  const user = await prisma.adminUser.findUnique({ where: { id: session.userId } });
  if (!user || typeof current !== 'string' || !verifyPassword(current, user.passwordHash)) {
    await new Promise((r) => setTimeout(r, 600));
    return NextResponse.json({ error: 'La contraseña actual no es correcta' }, { status: 400 });
  }
  await prisma.adminUser.update({ where: { id: user.id }, data: { passwordHash: hashPassword(next) } });
  return NextResponse.json({ ok: true });
}
