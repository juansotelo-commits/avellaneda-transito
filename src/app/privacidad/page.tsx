import type { Metadata } from 'next';
import Link from 'next/link';
import { BRAND } from '@/lib/brand';

export const metadata: Metadata = { title: `Privacidad · ${BRAND.name}` };

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="font-sign font-bold text-[22px] leading-tight text-asfalto">{title}</h2>
      <div className="text-sm text-slate-700 leading-relaxed space-y-2">{children}</div>
    </section>
  );
}

// Texto en lenguaje simple sobre qué datos usa la app. Debe revisarlo quien sea responsable
// del servicio (y el Municipio, si la adopta) antes de darlo por definitivo.
export default function PrivacidadPage() {
  return (
    <main className="min-h-dvh bg-white">
      <div className="max-w-2xl mx-auto p-5 sm:p-8 space-y-6">
        <Link href="/" className="text-[15px] font-semibold text-asfalto underline underline-offset-4">{"← Volver al mapa"}</Link>
        <h1 className="font-sign font-bold text-[34px] leading-tight text-asfalto">{`Privacidad en ${BRAND.name}`}</h1>
        <p className="text-sm text-slate-700">
          {'Esta app muestra cómo está el tránsito y recibe reportes de vecinos. Acá te contamos, sin vueltas, qué datos usa y para qué.'}
        </p>

        <Section title="Tu ubicación">
          <p>{'Si nos das permiso, el celular nos dice dónde estás para mostrarte el punto azul en el mapa. Esa ubicación se usa solo en tu teléfono: no se guarda ni se envía a nadie.'}</p>
          <p>{'Cuando mandás un reporte, sí se guarda la ubicación del problema que marcaste (la esquina o el punto del mapa), porque es lo que hace útil el reporte.'}</p>
        </Section>

        <Section title="Lo que mandás en un reporte">
          <p>{'El tipo de problema, el lugar, la descripción que escribas y la foto si elegís agregar una. Todo eso se ve públicamente en el mapa para que otros vecinos estén al tanto.'}</p>
          <p className="font-semibold">{'Por eso, no incluyas datos personales: ni nombres, ni teléfonos, ni caras o patentes reconocibles en las fotos.'}</p>
          <p>{'No te pedimos nombre, email ni cuenta para reportar.'}</p>
        </Section>

        <Section title="Para evitar reportes falsos">
          <p>{'Tu navegador guarda un identificador al azar, para que no se pueda votar dos veces el mismo reporte. No dice quién sos.'}</p>
          <p>{'También guardamos una versión cifrada de la dirección de tu conexión (IP), que no permite saber cuál es la real. Sirve solo para limitar cuántos reportes y votos se pueden mandar seguidos desde una misma conexión.'}</p>
        </Section>

        <Section title="Servicios que usa la app">
          <ul className="list-disc pl-5 space-y-1">
            <li>{'El mapa se dibuja con CARTO y OpenStreetMap: tu navegador les pide las imágenes del mapa.'}</li>
            <li>{'El buscador de direcciones consulta a Photon (Komoot) con el texto que escribís.'}</li>
            <li>{'El tránsito en vivo viene de TomTom: lo consulta nuestro servidor, no tu teléfono.'}</li>
            <li>{'Las esquinas se ubican con el servicio Georef de datos.gob.ar.'}</li>
            <li>{'La app y sus datos están alojados en Vercel y Neon.'}</li>
          </ul>
          <p>{'No usamos publicidad ni herramientas para seguirte entre sitios, y no vendemos datos.'}</p>
        </Section>

        <Section title="Cuánto tiempo se guardan">
          <p>{'Los reportes se guardan mientras sirvan para seguir el problema y para hacer estadísticas de tránsito. Los reportes falsos o con datos personales se borran.'}</p>
        </Section>

        <Section title="Tus derechos">
          <p>{'Según la Ley 25.326 de Protección de Datos Personales, podés pedir ver, corregir o borrar los datos que te involucren. La Agencia de Acceso a la Información Pública es el organismo de control de esa ley.'}</p>
        </Section>

        <p className="text-xs text-slate-500">{'Última actualización: diciembre de 2026.'}</p>
      </div>
    </main>
  );
}
