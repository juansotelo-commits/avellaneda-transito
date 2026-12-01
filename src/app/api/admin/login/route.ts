import { NextRequest, NextResponse } from 'next/server';
import { COOKIE_NAME, createAdminToken, getAdminCredentials, safeEqual, verifyPassword } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

const fail = async () => {
  // Una pequeña espera en cada intento fallido hace mucho más lenta la prueba de contraseñas.
  await new Promise((r) => setTimeout(r, 600));
  return NextResponse.json({ error: 'Credenciales inválidas' }, { status: 401 });
};

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body?.password === 'string' ? body.password : '';
  if (!email || !password) return fail();

  const main = getAdminCredentials();
  let session: { email: string; userId: string | null } | null = null;

  // 1) Administrador principal (variables de Vercel).
  if (main && safeEqual(email, main.email.trim().toLowerCase())) {
    if (!safeEqual(password, main.password)) return fail();
    session = { email: main.email, userId: null };
  } else {
    // 2) Cuenta de empleado.
    const user = await prisma.adminUser.findUnique({ where: { email } });
    if (!user || !user.active || !verifyPassword(password, user.passwordHash)) return fail();
    await prisma.adminUser.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
    session = { email: user.email, userId: user.id };
  }

  const token = createAdminToken(session);
  if (!token) {
    return NextResponse.json({ error: 'El acceso de Admin no está configurado en el servidor' }, { status: 503 });
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE_NAME, token, {
    httpOnly: true, sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/', maxAge: 60 * 60 * 12,
  });
  return res;
}
