import crypto from 'crypto';
import type { NextRequest } from 'next/server';

// Límites para frenar reportes y votos falsos en cantidad.
// Son generosos a propósito: en celulares, muchas personas comparten la misma IP (la de la compañía).
export const LIMITS = {
  reportsPer15Min: 5,
  reportsPerDay: 20,
  sameReportMeters: 100, // mismo tipo de reporte, cerca y reciente: se toma como repetido
  sameReportMinutes: 30,
  votesPerReportPerIp: 3,
  votesPerHour: 30,
};

// Huella de la conexión: se guarda la IP cifrada (no se puede volver atrás a la IP real).
export function clientFingerprint(req: NextRequest): string {
  const forwarded = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  const ip = forwarded || req.headers.get('x-real-ip') || 'sin-ip';
  const salt = process.env.IP_HASH_SALT || process.env.ADMIN_JWT_SECRET || 'dev-local-salt';
  return crypto.createHmac('sha256', salt).update(ip).digest('base64url').slice(0, 32);
}

export const minutesAgo = (min: number) => new Date(Date.now() - min * 60_000);
