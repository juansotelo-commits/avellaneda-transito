// Prepara la base de datos durante el build (por ejemplo, en Vercel):
//   1. Crea o actualiza las tablas según prisma/schema.prisma (prisma db push).
//   2. Carga los datos iniciales de Avellaneda si faltan (prisma/seed.ts).
//
// - Si no hay DATABASE_URL, no hace nada y el build sigue normalmente.
// - Si falla la actualización de tablas, frena la publicación (queda la versión anterior).
//   Si falla la carga de datos iniciales, solo avisa en el log.
// - prisma db push NO borra datos: si un cambio del esquema implicara perder
//   datos, se niega y hay que resolverlo a mano.
// - Para saltear este paso, definir SKIP_DB_PREPARE=1.

import { spawnSync } from 'node:child_process';

const log = (msg) => console.log(`[prepare-db] ${msg}`);

if (process.env.SKIP_DB_PREPARE === '1') {
  log('SKIP_DB_PREPARE=1: no se toca la base.');
  process.exit(0);
}

if (!process.env.DATABASE_URL) {
  log('No hay DATABASE_URL configurada: se publica la web sin base de datos.');
  process.exit(0);
}

// Para crear tablas conviene una conexión directa (sin pooler), si el proveedor la ofrece.
const directUrl =
  process.env.DATABASE_URL_UNPOOLED ||
  process.env.POSTGRES_URL_NON_POOLING ||
  process.env.DATABASE_URL;
const env = { ...process.env, DATABASE_URL: directUrl };

function run(label, args) {
  log(`${label}...`);
  const result = spawnSync('npx', args, { stdio: 'inherit', env });
  if (result.status !== 0) {
    log(`AVISO: falló "${label}". La web se publica igual; revisá el log de arriba.`);
    return false;
  }
  return true;
}

// Si las tablas no se pueden actualizar, se frena la publicación: así Vercel deja en línea la
// versión anterior (que coincide con la base) en vez de publicar código que espera columnas
// que no existen. El seed, en cambio, sigue siendo no bloqueante.
if (!run('Creando/actualizando tablas', ['prisma', 'db', 'push', '--skip-generate'])) {
  log('ERROR: la base no se pudo actualizar. Se cancela la publicación para no romper la web.');
  process.exit(1);
}
run('Cargando datos iniciales', ['tsx', 'prisma/seed.ts']);
