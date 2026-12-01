// Fotos de reportes: el celular las manda como "data URL" (JPEG reducido a 800 px de ancho).

const MAX_BYTES = 400_000; // ~550 KB en base64, el mismo límite que antes

export function parseDataUrl(value: string): { mimeType: string; bytes: Uint8Array<ArrayBuffer> } | null {
  const m = /^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(value);
  if (!m) return null;
  const buf = Buffer.from(m[2], 'base64');
  if (buf.length === 0 || buf.length > MAX_BYTES) return null;
  const bytes = new Uint8Array(new ArrayBuffer(buf.length));
  bytes.set(buf);
  return { mimeType: m[1] === 'image/jpg' ? 'image/jpeg' : m[1], bytes };
}
