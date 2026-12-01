import { NextRequest, NextResponse } from 'next/server';
import { getAdminCredentials, hashPassword, isAdminRole, temporaryPassword, verifyAdminSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { AREAS } from '@/lib/work-status';

// Cuentas de empleados. Solo para administradores.
const forbidden = () => NextResponse.json({ error: 'Solo un administrador puede manejar cuentas' }, { status: 403 });

export async function GET() {
  const session = await verifyAdminSession();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  if (!isAdminRole(session)) return forbidden();
  const users = await prisma.adminUser.findMany({
    orderBy: [{ active: 'desc' }, { name: 'asc' }],
    select: { id: true, email: true, name: true, role: true, area: true, active: true, createdAt: true, lastLoginAt: true, createdBy: true },
  });
  return NextResponse.json({ users });
}

const parseRoleArea = (role: unknown, area: unknown) => {
  const r = role === 'ADMIN' ? 'ADMIN' : 'AREA';
  const a = typeof area === 'string' && (AREAS as readonly string[]).includes(area) ? area : null;
  return r === 'AREA' && !a ? null : { role: r, area: r === 'ADMIN' ? null : a };
};

export async function POST(req: NextRequest) {
  const session = await verifyAdminSession();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  if (!isAdminRole(session)) return forbidden();
  const body = await req.json().catch(() => ({}));
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const name = typeof body.name === 'string' ? body.name.trim().slice(0, 80) : '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !name) return NextResponse.json({ error: 'Completá nombre y un email válido' }, { status: 400 });
  const ra = parseRoleArea(body.role, body.area);
  if (!ra) return NextResponse.json({ error: 'Elegí el área del empleado' }, { status: 400 });
  const main = getAdminCredentials();
  if (main && main.email.trim().toLowerCase() === email) return NextResponse.json({ error: 'Ese email es el del administrador principal' }, { status: 400 });
  if (await prisma.adminUser.findUnique({ where: { email } })) return NextResponse.json({ error: 'Ya existe una cuenta con ese email' }, { status: 409 });

  const password = temporaryPassword();
  const user = await prisma.adminUser.create({
    data: { email, name, passwordHash: hashPassword(password), role: ra.role, area: ra.area, createdBy: session.email },
    select: { id: true, email: true, name: true },
  });
  // La contraseña temporal se devuelve una sola vez: no se guarda en texto en ningún lado.
  return NextResponse.json({ user, password }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const session = await verifyAdminSession();
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  if (!isAdminRole(session)) return forbidden();
  const body = await req.json().catch(() => ({}));
  const user = typeof body.id === 'string' ? await prisma.adminUser.findUnique({ where: { id: body.id } }) : null;
  if (!user) return NextResponse.json({ error: 'No existe' }, { status: 404 });
  if (user.id === session.userId && (body.active === false || body.role === 'AREA')) {
    return NextResponse.json({ error: 'No podés desactivarte ni quitarte el rol de administrador a vos mismo' }, { status: 400 });
  }
  const data: Record<string, unknown> = {};
  if (typeof body.active === 'boolean') data.active = body.active;
  if (body.role !== undefined || body.area !== undefined) {
    const ra = parseRoleArea(body.role ?? user.role, body.area !== undefined ? body.area : user.area);
    if (!ra) return NextResponse.json({ error: 'Elegí el área del empleado' }, { status: 400 });
    Object.assign(data, ra);
  }
  let password: string | undefined;
  if (body.resetPassword === true) { password = temporaryPassword(); data.passwordHash = hashPassword(password); }
  await prisma.adminUser.update({ where: { id: user.id }, data });
  return NextResponse.json({ ok: true, ...(password ? { password } : {}) });
}
