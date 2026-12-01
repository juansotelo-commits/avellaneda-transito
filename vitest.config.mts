import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

// Pruebas automáticas: se corren con `npm test` y antes de cada publicación (ver "build" en package.json).
export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
    // Las pruebas no usan la base real: Prisma se reemplaza por un doble en memoria.
    env: { ADMIN_EMAIL: 'jefe@municipio.test', ADMIN_PASSWORD: 'clave-principal-de-prueba', ADMIN_JWT_SECRET: 'secreto-de-prueba-con-mas-de-16', IP_HASH_SALT: 'sal' },
  },
});
