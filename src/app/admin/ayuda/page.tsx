import type { Metadata } from 'next';
import Link from 'next/link';
import LogoMark from '@/components/LogoMark';
import { BRAND } from '@/lib/brand';
import { AREAS } from '@/lib/work-status';
import { COVERAGE_LABEL } from '@/lib/coverage';

export const metadata: Metadata = { title: `Guía de uso del Admin · ${BRAND.name}` };

// Guía para quien usa el Admin (Municipio): tareas de todos los días, paso a paso y en lenguaje simple.

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-6 space-y-3 border-t border-vereda pt-6">
      <h2 className="font-sign font-bold text-[26px] leading-tight text-asfalto">{title}</h2>
      <div className="space-y-3 text-[16px] leading-relaxed text-asfalto-suave">{children}</div>
    </section>
  );
}

function Steps({ items }: { items: React.ReactNode[] }) {
  return (
    <ol className="space-y-2">
      {items.map((item, i) => (
        <li key={i} className="flex gap-3">
          <span aria-hidden="true" className="mt-0.5 w-6 h-6 shrink-0 rounded-full bg-asfalto text-white text-[13px] font-bold flex items-center justify-center">{i + 1}</span>
          <span className="text-asfalto">{item}</span>
        </li>
      ))}
    </ol>
  );
}

function Tip({ children }: { children: React.ReactNode }) {
  return <p className="rounded-xl bg-vereda/60 px-4 py-3 text-[15px] text-asfalto">{children}</p>;
}

const B = ({ children }: { children: React.ReactNode }) => <strong className="font-bold text-asfalto">{children}</strong>;

const CONTENTS = [
  ['zona', 'Qué zona cubre'],
  ['cuenta', 'Tu cuenta'],
  ['bandeja', 'Bandeja de reclamos'],
  ['cortes', 'Cargar un corte'],
  ['semaforos', 'Semáforos'],
  ['estacionar', 'Prohibido estacionar'],
  ['tablero', 'Tablero y Excel'],
  ['empleados', 'Cuentas de empleados'],
  ['dudas', 'Dudas frecuentes'],
] as const;

export default function AdminHelpPage() {
  return (
    <main className="min-h-dvh bg-white">
      <div className="bg-white border-b border-vereda">
        <div className="max-w-3xl mx-auto px-5 py-6 flex items-center gap-3">
          <LogoMark bare size={52} />
          <div className="leading-tight">
            <h1 className="font-sign font-bold text-[32px] text-asfalto">{'Guía de uso del Admin'}</h1>
            <p className="text-[15px] text-asfalto-suave">{`${BRAND.name}: lo que hace falta saber para el trabajo de todos los días`}</p>
          </div>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-5 py-8 space-y-8">
        <div className="flex flex-wrap gap-3">
          <Link href="/admin" className="px-4 py-2.5 rounded-xl bg-asfalto text-white text-[15px] font-bold">{'Ir al Admin'}</Link>
          <Link href="/" className="px-4 py-2.5 rounded-xl bg-vereda text-asfalto text-[15px] font-bold">{'Ver el mapa'}</Link>
        </div>

        <nav aria-label="Contenido" className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {CONTENTS.map(([id, label]) => (
            <a key={id} href={`#${id}`} className="px-3 py-2 rounded-lg border border-vereda text-[14px] font-semibold text-asfalto hover:bg-vereda/50">{label}</a>
          ))}
        </nav>

        <Section id="zona" title="Qué zona cubre">
          <p>
            La app cubre <B>{COVERAGE_LABEL}</B>. Un mismo Admin maneja todos los partidos: la bandeja, los semáforos, los cortes y el tablero incluyen todo.
          </p>
          <p>
            Cuando una búsqueda encuentra la misma esquina en dos partidos, el resultado dice de cuál es, por ejemplo «Mitre y Alsina (Avellaneda)» o «Mitre y Alsina (Quilmes)». Antes de publicar, fijate que sea la correcta.
          </p>
          <Tip>Los semáforos de Lanús, Quilmes y Lomas de Zamora arrancan sin estado. Se van completando con los reportes de los vecinos o marcándolos desde la sección Semáforos.</Tip>
        </Section>

        <Section id="cuenta" title="Tu cuenta">
          <p>
            Hay dos tipos de cuenta. El <B>administrador</B> puede hacer todo: cargar cortes, semáforos y tramos, borrar reportes falsos y crear cuentas.
            Un <B>empleado de área</B> ve los reclamos de su área y los que todavía no tienen área, los hace avanzar, deja notas, actualiza semáforos y ve el tablero.
          </p>
          <Steps items={[
            <>Entrá desde el mapa con el menú (☰) y <B>Acceso del Municipio</B>, o directo en <B>/admin</B>.</>,
            <>Si te dieron una contraseña temporal, cambiala en la barra de arriba con <B>Cambiar contraseña</B> (10 caracteres o más).</>,
            <>Al terminar en una computadora compartida, tocá <B>Salir</B>.</>,
          ]} />
          <Tip>La cuenta principal (la que está configurada en Vercel) no se puede bloquear ni borrar desde el Admin: así nadie queda afuera.</Tip>
        </Section>

        <Section id="bandeja" title="Bandeja de reclamos">
          <p>Cada reporte de un vecino entra a la bandeja con su ubicación, foto (si mandó) y un número de seguimiento. Arriba se ven cuántos hay en cada estado.</p>
          <Steps items={[
            <>Abrí un reclamo tocándolo. Con <B>Ver en el mapa</B> se abre la ubicación exacta.</>,
            <>Elegí el <B>Área responsable</B>. Si estaba en <B>Nuevo</B>, pasa solo a <B>Asignado</B>.</>,
            <>Cuando empiecen a trabajar, cambiá el estado a <B>En reparación</B>.</>,
            <>Al terminar, ponelo en <B>Resuelto</B>. Si era un semáforo, vuelve a figurar como funcionando en el mapa.</>,
            <>Usá las <B>notas internas</B> para dejar constancia (&quot;cuadrilla enviada&quot;, &quot;falta repuesto&quot;). Los vecinos no las ven.</>,
          ]} />
          <p>
            Si el reporte no corresponde (estaba repetido, no se pudo verificar), usá <B>Descartado</B>: deja de verse en el mapa pero queda registrado.
            <B> Eliminar falso</B> lo borra del todo; usalo solo para reportes inventados o con datos personales.
          </p>
          <Tip>El vecino ve el avance con su número en «Mis reportes»: Recibido → Asignado → En reparación → Resuelto. Ver que alguien lo atendió es lo que hace que vuelva a reportar.</Tip>
        </Section>

        <Section id="cortes" title="Cargar un corte">
          <Steps items={[
            <>En <B>Cargar corte manual</B>, escribí la dirección o la esquina (por ejemplo «Mitre 1400», «Hipólito Yrigoyen y 25 de Mayo» o «Calchaquí y Lamadrid») y tocá <B>Buscar</B>. Si aparecen varias opciones, elegí la correcta.</>,
            <>La avenida se elige sola. Si no es una avenida principal, queda como «Otra calle».</>,
            <>Escribí el motivo: «Obra de AySA», «Feria», «Choque».</>,
            <>Si es un corte programado, completá <B>Desde</B> y <B>Hasta</B>. Aparece en el mapa a la hora de inicio y se cierra solo a la hora de fin.</>,
            <>Tocá <B>Publicar corte verificado</B>.</>,
          ]} />
          <p>Los cortes programados se ven en <B>Cortes programados</B>, donde se pueden cancelar. Los vigentes, en <B>Cortes publicados por el Municipio</B>, con <B>Terminar corte</B> si se levantó antes.</p>
          <Tip>Los cortes del Municipio también se publican en el link de datos para Waze (<B>/api/waze</B>). Cuando el Municipio esté dado de alta en Waze for Cities, los conductores los van a ver en Waze sin instalar nada.</Tip>
        </Section>

        <Section id="semaforos" title="Semáforos">
          <Steps items={[
            <>En la sección <B>Semáforos</B>, buscá la esquina por calle («mitre alsina», «yrigoyen 25 de mayo»). Con <B>Solo con estado cargado</B> ves los que tienen un estado.</>,
            <>Cambiá el estado con el selector: Funcionando, Apagado, Tildado o Funcionamiento irregular.</>,
            <>Para agregar uno que falta, usá <B>Cargar semáforo manualmente</B>. Si esa esquina ya tiene semáforo, aparece un aviso amarillo: en general alcanza con marcar su estado ahí mismo.</>,
          ]} />
          <p>Con <B>Carteles con QR</B> se imprimen carteles para pegar en los postes (6 por hoja A4). El vecino escanea y reporta ese semáforo directamente.</p>
          <Tip>Los semáforos que marques con falla también salen en el link para Waze, como aviso de «semáforo con falla».</Tip>
        </Section>

        <Section id="estacionar" title="Prohibido estacionar">
          <Steps items={[
            <>En <B>Prohibido estacionar</B>, escribí la calle y las dos esquinas del tramo (por ejemplo «Av. Mitre», desde «Alsina» hasta «Berutti», o «Rivadavia» en Quilmes, desde «Sarmiento» hasta «Moreno»).</>,
            <>Si querés, agregá el horario («Lun a vie 7 a 20 h») y un detalle («Mano izquierda»).</>,
            <>Tocá <B>Buscar tramo</B>, revisá los metros y tocá <B>Guardar tramo</B>.</>,
          ]} />
          <Tip>La línea va en recta de esquina a esquina: si la calle hace curva, cargala en tramos cortos. En el mapa público puede tardar hasta 5 minutos en aparecer.</Tip>
        </Section>

        <Section id="tablero" title="Tablero y Excel">
          <p>
            Arriba de todo está el <B>Tablero</B>: reportes del período, cuántos siguen abiertos, el <B>tiempo típico de resolución</B> (la mitad de los reclamos se resuelve en ese tiempo o menos), reportes por semana y por tipo, una tabla por área y los semáforos con más reportes.
          </p>
          <p>Elegí el período (7, 30, 90 días o un año) y con <B>Descargar Excel</B> bajás todos los reportes de ese período, listos para abrir en Excel.</p>
        </Section>

        <Section id="empleados" title="Cuentas de empleados">
          <p>Solo los administradores ven esta sección.</p>
          <Steps items={[
            <>Completá nombre, email, rol y área, y tocá <B>Crear cuenta</B>.</>,
            <>Aparece una <B>contraseña temporal una sola vez</B>: pasásela al empleado por un canal privado.</>,
            <>Desde la lista podés cambiarle el área, generarle una contraseña nueva o desactivar la cuenta. Desactivar rige al instante.</>,
          ]} />
          <p>Áreas disponibles: {AREAS.join(', ')}.</p>
          <Tip>Cada cambio de estado y cada nota quedan registrados con el nombre y el email de quien lo hizo.</Tip>
        </Section>

        <Section id="dudas" title="Dudas frecuentes">
          <p><B>Un vecino dice que su número no aparece.</B> Puede que el reporte se haya eliminado por falso, o que lo haya escrito mal (son 6 letras y números, sin O ni I para no confundirlas).</p>
          <p><B>Asigné un reclamo al área equivocada.</B> Cambiá el área desde el mismo reclamo. Un empleado de área solo puede tomarlo para la suya o dejarlo sin asignar.</p>
          <p><B>Un vecino no puede mandar más reportes.</B> Hay un límite para frenar reportes falsos en cantidad: 5 cada 15 minutos y 20 por día desde una misma conexión. Se libera solo.</p>
          <p><B>Cargué un semáforo repetido.</B> Si quedó encima de otro, avisale al equipo técnico para unificarlos. El aviso amarillo al cargar ayuda a evitarlo.</p>
        </Section>
      </div>
    </main>
  );
}
