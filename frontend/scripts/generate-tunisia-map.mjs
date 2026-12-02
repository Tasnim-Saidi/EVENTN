// Genere src/data/tunisiaMap.js : vrai contour de la Tunisie (Natural Earth 10m via world-atlas)
// projete en Mercator dans un viewBox 600x780, + pays voisins et graticule.
//   npm i -D world-atlas d3-geo topojson-client   puis   node scripts/generate-tunisia-map.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { geoMercator, geoPath, geoGraticule } from 'd3-geo';
import { feature } from 'topojson-client';

const W = 600, H = 780;
const topo = JSON.parse(readFileSync(new URL('../node_modules/world-atlas/countries-10m.json', import.meta.url)));
const pays = feature(topo, topo.objects.countries).features;
const parNom = (n) => pays.find((f) => f.properties.name === n);

const tunisie = parNom('Tunisia');
const projection = geoMercator().fitExtent([[75, 70], [525, 715]], tunisie);
const arrondi = (d) => d.replace(/(\d+\.\d{2})\d+/g, '$1');

// On decoupe au cadre du viewBox + marge (le bord du decoupage reste hors de l'image)
projection.clipExtent([[-80, -80], [W + 80, H + 80]]);
const chemin = geoPath(projection).digits?.(1) ?? geoPath(projection);

const voisins = ['Algeria', 'Libya', 'Italy', 'Malta'].map((nom) => ({
  id: nom.toLowerCase(),
  d: arrondi(chemin(parNom(nom)) || ''),
})).filter((v) => v.d);

const graticule = geoGraticule().step([1, 1]).extent([[5, 28], [15, 40]]);
const [tx, ty] = projection.translate();
const scale = projection.scale();

const sortie = `// FICHIER GENERE par scripts/generate-tunisia-map.mjs - ne pas modifier a la main.
// Source : Natural Earth 10m (domaine public) via world-atlas.
export const MAP_W = ${W};
export const MAP_H = ${H};
const SCALE = ${scale};
const TX = ${tx};
const TY = ${ty};

// [longitude, latitude] -> { x, y } dans le viewBox, et en pourcentage du cadre
export function project([lon, lat]) {
  const lam = (lon * Math.PI) / 180;
  const phi = (lat * Math.PI) / 180;
  const x = TX + SCALE * lam;
  const y = TY - SCALE * Math.log(Math.tan(Math.PI / 4 + phi / 2));
  return { x, y, left: (x / MAP_W) * 100, top: (y / MAP_H) * 100 };
}

export const TUNISIA_PATH = ${JSON.stringify(arrondi(chemin(tunisie)))};
export const NEIGHBORS = ${JSON.stringify(voisins)};
export const GRATICULE_PATH = ${JSON.stringify(arrondi(chemin(graticule())))};
`;
writeFileSync(new URL('../src/data/tunisiaMap.js', import.meta.url), sortie);

// controle : la formule manuelle doit egaler d3
const [dx, dy] = projection([10.18, 36.8]);
const mx = tx + scale * (10.18 * Math.PI / 180);
const my = ty - scale * Math.log(Math.tan(Math.PI / 4 + (36.8 * Math.PI / 180) / 2));
console.log('controle Tunis d3=', dx.toFixed(2), dy.toFixed(2), ' formule=', mx.toFixed(2), my.toFixed(2));
console.log('tailles', sortie.length, 'octets;', 'polygones Tunisie:', tunisie.geometry.type, tunisie.geometry.coordinates.length);
