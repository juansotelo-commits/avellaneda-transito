import type { CorridorSeed } from '@/lib/avellaneda-network';

// Más avenidas de Avellaneda y dos puentes al Riachuelo, con su recorrido de OpenStreetMap
// (© colaboradores de OpenStreetMap, licencia ODbL): las manos de cada avenida se unieron en una
// línea central y se recortó a lo que queda dentro del partido. Generado el 1/12/2026.
export const EXTRA_CORRIDORS: CorridorSeed[] = [
  { code: 'AV_YRIGOYEN', name: 'Av. Hipólito Yrigoyen', category: 'AVENIDA_PRINCIPAL', isCabaAccess: false,
    centerLat: -34.66873, centerLng: -58.38025,
    coordinates: [[-58.38584, -34.68348], [-58.38271, -34.67634], [-58.38096, -34.6705], [-58.38025, -34.66873], [-58.3749, -34.66091], [-58.37357, -34.65932], [-58.37204, -34.65788]] },
  { code: 'AV_LARRALDE', name: 'Av. Crisólogo Larralde', category: 'AVENIDA_PRINCIPAL', isCabaAccess: false,
    centerLat: -34.6919, centerLng: -58.35229,
    coordinates: [[-58.37125, -34.676], [-58.3673, -34.67941], [-58.35722, -34.68758], [-58.35229, -34.6919], [-58.33991, -34.7023], [-58.33663, -34.70459], [-58.32213, -34.71629]] },
  { code: 'AV_GALICIA', name: 'Av. Galicia', category: 'AVENIDA_PRINCIPAL', isCabaAccess: false,
    centerLat: -34.6768, centerLng: -58.38298,
    coordinates: [[-58.39081, -34.67057], [-58.38298, -34.6768]] },
  { code: 'AV_ONSARI', name: 'Av. Fabián Onsari', category: 'AVENIDA_PRINCIPAL', isCabaAccess: false,
    centerLat: -34.70394, centerLng: -58.31734,
    coordinates: [[-58.33655, -34.72043], [-58.31734, -34.70394]] },
  { code: 'AV_RAMON_FRANCO', name: 'Av. Ramón Franco', category: 'AVENIDA_PRINCIPAL', isCabaAccess: false,
    centerLat: -34.69471, centerLng: -58.32145,
    coordinates: [[-58.32863, -34.69501], [-58.32842, -34.69522], [-58.32819, -34.69525], [-58.32704, -34.69505], [-58.32145, -34.69471], [-58.32088, -34.69484], [-58.31036, -34.69812], [-58.30658, -34.70001], [-58.3049, -34.70062]] },
  { code: 'AV_DEBENEDETTI', name: 'Av. Agustín Debenedetti', category: 'AVENIDA_PRINCIPAL', isCabaAccess: false,
    centerLat: -34.64812, centerLng: -58.34341,
    coordinates: [[-58.34429, -34.67679], [-58.34341, -34.64812]] },
  { code: 'AV_MADARIAGA', name: 'Av. Gral. Joaquín Madariaga', category: 'AVENIDA_PRINCIPAL', isCabaAccess: false,
    centerLat: -34.69305, centerLng: -58.35658,
    coordinates: [[-58.36396, -34.70057], [-58.36164, -34.69841], [-58.35658, -34.69305], [-58.34651, -34.68454], [-58.34368, -34.68243]] },
  { code: 'AV_RIVADAVIA', name: 'Av. Pres. Bernardino Rivadavia', category: 'AVENIDA_PRINCIPAL', isCabaAccess: false,
    centerLat: -34.67052, centerLng: -58.39069,
    coordinates: [[-58.397, -34.67458], [-58.39489, -34.67269], [-58.3942, -34.67192], [-58.39277, -34.67074], [-58.39248, -34.67063], [-58.39069, -34.67052], [-58.38776, -34.66804], [-58.38747, -34.66793], [-58.38474, -34.66706], [-58.38241, -34.66719], [-58.38056, -34.66855]] },
  { code: 'PUENTE_PUEYRREDON_VIEJO', name: 'Puente Pueyrredón viejo (Acceso CABA)', category: 'ACCESO_CABA', isCabaAccess: true,
    centerLat: -34.65746, centerLng: -58.37282,
    coordinates: [[-58.37391, -34.65655], [-58.37282, -34.65746]] },
  { code: 'PUENTE_VICTORINO', name: 'Puente Victorino de la Plaza (Acceso CABA)', category: 'ACCESO_CABA', isCabaAccess: true,
    centerLat: -34.6611, centerLng: -58.38822,
    coordinates: [[-58.38829, -34.66028], [-58.38822, -34.6611]] },
];
