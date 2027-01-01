import { SITE_ORIGIN } from './seo';
import { stateName } from './states';

/**
 * Spanish test section (/es). Wording follows what people type in Search Console and
 * Google autocomplete: "renta de dompes para basura", "dumpster de basura", "contenedores".
 */
export const ES_HOME_PATH = '/es';
export const ES_DIRECTORY_PATH = '/es/renta-de-dompes';

export type EsCity = {
  state: string;
  city: string;
  name: string;
  abbr: string;
  /** Short summary for the page intro and the hub list. */
  summary: string;
  /** Main phrase in the heading: "Alquiler de dumpster" in Miami, "Renta de dompes" elsewhere. */
  term: string;
  /** SERP title. */
  searchTitle: string;
  pricing: string;
  permit: string;
  tips: string;
};

export type EsState = {
  state: string;
  abbr: string;
  name: string;
  cities: EsCity[];
};

/** Pricing, permit and tip copy mirrors the English city notes in D1. Update both together. */
export const ES_CITIES: readonly EsCity[] = [
  {
    state: 'ca',
    city: 'los-angeles',
    name: 'Los Ángeles',
    abbr: 'CA',
    summary: 'Mercado caro: lo común es $450–$900 o más. Las calles angostas complican la entrega.',
    term: 'Renta de dompes',
    searchTitle: 'Renta de Dompes en Los Ángeles, CA: Precios desde $450',
    pricing:
      'Los Ángeles es un mercado caro: lo común es pagar entre $450 y $900 o más. Lo que más sube el precio es la cuota del basurero y la distancia que recorre el camión. Pida siempre el precio total, con todo incluido.',
    permit:
      'Para poner el dompe en la calle necesita un permiso de la ciudad (Bureau of Street Services). Muchos vecindarios tienen reglas estrictas y horarios limitados. Si cabe en su entrada privada, por lo general se evita ese trámite.',
    tips: 'Hay muchas calles angostas y con restricciones de estacionamiento. Antes de reservar, confirme que el camión puede entrar y maniobrar.',
  },
  {
    state: 'tx',
    city: 'houston',
    name: 'Houston',
    abbr: 'TX',
    summary: 'Lo típico es $350–$650 por un dompe de 10 a 20 yardas con 1 o 2 toneladas incluidas.',
    term: 'Renta de dompes',
    searchTitle: 'Renta de Dompes en Houston, TX: Precios desde $350',
    pricing:
      'En Houston, un dompe residencial de 10 a 20 yardas cuesta normalmente entre $350 y $650, con 1 o 2 toneladas incluidas. Si se pasa del peso, la tonelada extra suele costar entre $50 y $100. Las cargas de puro concreto tienen otro precio.',
    permit:
      'Para ponerlo en la calle normalmente se necesita un permiso de la ciudad. En su entrada privada por lo general no. Si vive en una comunidad con HOA, revise sus reglas.',
    tips: 'Después de una tormenta la tierra queda blanda. Pida que pongan tablas de madera debajo de los rieles para proteger su entrada.',
  },
  {
    state: 'tx',
    city: 'dallas',
    name: 'Dallas',
    abbr: 'TX',
    summary: 'Calcule $325–$600 por los tamaños residenciales. Cuide el peso con techo y tierra.',
    term: 'Renta de dompes',
    searchTitle: 'Renta de Dompes en Dallas, TX: Precios desde $325',
    pricing:
      'En Dallas, calcule entre $325 y $600 por los tamaños residenciales más comunes. El límite de peso importa mucho si va a tirar material pesado, como tejas de techo o tierra.',
    permit:
      'Dallas pide permiso para poner un dompe en la calle o en cualquier espacio público. Confirme los requisitos con el departamento de Public Works antes de la entrega.',
    tips: 'Muchas compañías cubren todo el área de Dallas–Fort Worth, pero no todas llegan a cada código postal. Dé su ZIP desde el principio.',
  },
  {
    state: 'fl',
    city: 'miami',
    name: 'Miami',
    abbr: 'FL',
    summary: 'Suele costar $400–$750 por 10 a 20 yardas. La demanda sube en temporada de huracanes.',
    term: 'Alquiler de dumpster',
    searchTitle: 'Alquiler de Dumpster en Miami, FL: Precios desde $400',
    pricing:
      'En la costa los precios son más altos: el alquiler de un dumpster de 10 a 20 yardas en Miami suele costar entre $400 y $750. Después de una tormenta puede haber menos contenedores disponibles.',
    permit:
      'Las reglas cambian entre el condado de Miami-Dade y cada municipio. Para ponerlo en la calle muchas veces se necesita permiso, y en los condominios casi siempre hay que pedir la aprobación de la junta.',
    tips: 'En temporada de huracanes la demanda sube de golpe. Si pasó una tormenta, reserve lo antes posible.',
  },
  {
    state: 'nv',
    city: 'las-vegas',
    name: 'Las Vegas',
    abbr: 'NV',
    summary: 'Entre $325 y $575 por 10 a 20 yardas. Las HOA del valle son estrictas.',
    term: 'Renta de dompes',
    searchTitle: 'Renta de Dompes en Las Vegas, NV: Precios desde $325',
    pricing:
      'En Las Vegas, Henderson y North Las Vegas, un dompe residencial de 10 a 20 yardas cuesta normalmente entre $325 y $575, y uno de 30 a 40 yardas para construcción entre $450 y $725. La piedra, la grava y el concreto de albercas necesitan un dompe especial para material pesado.',
    permit:
      'Para ponerlo en la calle necesita un permiso (Encroachment o Barricade) de la ciudad de Las Vegas, del condado de Clark o de Henderson, según dónde viva. En su entrada privada normalmente no se necesita permiso de la ciudad.',
    tips: 'Las HOA de Summerlin, Green Valley y otras zonas suelen pedir aprobación por escrito y limitan los dompes en la calle. En verano pida la entrega por la mañana y tablas debajo de las ruedas, porque el asfalto se ablanda con el calor.',
  },
];

export function esStatePath(state: string): string {
  return `${ES_DIRECTORY_PATH}/${state.toLowerCase()}`;
}

export function esCityPath(c: { state: string; city: string }): string {
  return `${ES_DIRECTORY_PATH}/${c.state}/${c.city}`;
}

export function getEsStates(): EsState[] {
  const byState = new Map<string, EsState>();
  for (const city of ES_CITIES) {
    const existing = byState.get(city.state);
    if (existing) {
      existing.cities.push(city);
    } else {
      byState.set(city.state, {
        state: city.state,
        abbr: city.abbr,
        name: stateName(city.abbr),
        cities: [city],
      });
    }
  }
  return [...byState.values()].sort((a, b) => a.name.localeCompare(b.name));
}

export function getEsState(state: string): EsState | null {
  const s = state.toLowerCase();
  return getEsStates().find((st) => st.state === s) ?? null;
}

export function getEsCity(state: string, city: string): EsCity | null {
  const s = state.toLowerCase();
  const c = city.toLowerCase();
  return ES_CITIES.find((e) => e.state === s && e.city === c) ?? null;
}

/** English path to its Spanish counterpart. Both sides emit hreflang from this one map. */
const EN_TO_ES: ReadonlyMap<string, string> = new Map([
  ['/', ES_HOME_PATH],
  ['/dumpster-rental', ES_DIRECTORY_PATH],
  ['/guides/how-much-do-dumpster-rentals-cost', '/es/cuanto-cuesta-rentar-un-dompe'],
  ['/guides/dumpster-size-guide', '/es/medidas-de-dompes'],
  ['/guides/what-can-go-in-a-dumpster', '/es/que-se-puede-tirar-en-un-dompe'],
  ...getEsStates().map(
    (s) => [`/dumpster-rental/${s.state}`, esStatePath(s.state)] as [string, string],
  ),
  ...ES_CITIES.map(
    (c) => [`/dumpster-rental/${c.state}/${c.city}`, esCityPath(c)] as [string, string],
  ),
]);

const ES_TO_EN: ReadonlyMap<string, string> = new Map(
  [...EN_TO_ES].map(([en, es]) => [es, en] as [string, string]),
);

function normalizePath(path: string): string {
  return path.replace(/\/+$/, '') || '/';
}

export function isSpanishPath(path: string): boolean {
  return path === ES_HOME_PATH || path.startsWith(`${ES_HOME_PATH}/`);
}

export function spanishPathFor(enPath: string): string | null {
  return EN_TO_ES.get(normalizePath(enPath)) ?? null;
}

export function englishPathFor(esPath: string): string | null {
  return ES_TO_EN.get(normalizePath(esPath)) ?? null;
}

export type AlternateLink = { rel: 'alternate'; hrefLang: string; href: string };

/** hreflang links for a page that has a version in the other language, else an empty list. */
export function hreflangLinks(path: string): AlternateLink[] {
  const p = normalizePath(path);
  const en = ES_TO_EN.get(p) ?? (EN_TO_ES.has(p) ? p : null);
  if (!en) return [];
  const es = EN_TO_ES.get(en) as string;
  const url = (value: string) => `${SITE_ORIGIN}${value}`;
  return [
    { rel: 'alternate', hrefLang: 'en', href: url(en) },
    { rel: 'alternate', hrefLang: 'es', href: url(es) },
    { rel: 'alternate', hrefLang: 'x-default', href: url(en) },
  ];
}

/** Haulers whose own website says they serve customers in Spanish, by operator slug. */
export const SPANISH_SPEAKING_OPERATORS: ReadonlySet<string> = new Set([
  // paradawaste.com: "Hablamos Español" (checked 2026-12-28)
  'parada-waste',
]);

/** English lines a Spanish speaker can read out when a hauler has no Spanish-speaking staff. */
export const CALL_PHRASES: ReadonlyArray<{ es: string; en: string }> = [
  { es: '¿Habla español?', en: 'Do you speak Spanish?' },
  {
    es: '¿Cuánto cuesta un dompe de 20 yardas por 7 días, con todo incluido?',
    en: 'How much is a 20-yard dumpster for 7 days, all fees included?',
  },
  { es: '¿Cuántas toneladas incluye?', en: 'How many tons are included?' },
  { es: '¿Cuánto cobran por tonelada extra?', en: 'How much is each extra ton?' },
  { es: '¿Necesito permiso para ponerlo en la calle?', en: 'Do I need a permit to put it on the street?' },
];
