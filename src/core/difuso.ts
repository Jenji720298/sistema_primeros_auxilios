/**
 * Primitivas difusas y defuzzificación.
 * Réplica de la semántica de skfuzzy (membership/generatemf.py y defuzzify/defuzz.py),
 * sin dependencias externas, para que el motor corra en Vercel/Edge.
 */

export function trimf(x: number, [a, b, c]: [number, number, number]): number {
  if (x === b) return 1;
  if (a !== b && a < x && x < b) return (x - a) / (b - a);
  if (b !== c && b < x && x < c) return (c - x) / (c - b);
  return 0;
}

export function trapmf(
  x: number,
  [a, b, c, d]: [number, number, number, number],
): number {
  if (x < a || x > d) return 0;
  if (x <= b) return trimf(x, [a, b, b]);
  if (x >= c) return trimf(x, [c, c, d]);
  return 1;
}

/** Interpolación lineal equivalente a numpy.interp con left=right=0. */
export function interpMembership(
  x: number[],
  mf: number[],
  xx: number,
): number {
  if (xx < x[0] || xx > x[x.length - 1]) return 0;

  let i = 0;
  while (i < x.length - 2 && xx > x[i + 1]) i += 1;

  const x1 = x[i];
  const x2 = x[i + 1];
  if (x2 === x1) return mf[i + 1];
  return mf[i] + ((mf[i + 1] - mf[i]) * (xx - x1)) / (x2 - x1);
}

/**
 * Puntos donde la función de pertenencia cruza el nivel de corte (activation).
 * Equivale a skfuzzy.fuzzy_ops._interp_universe_fast para corte > 0.
 */
export function cortesUniverso(
  x: number[],
  mf: number[],
  corte: number,
): number[] {
  const puntos: number[] = [];
  for (let i = 0; i < mf.length - 1; i += 1) {
    const cruza = mf[i] >= corte !== mf[i + 1] >= corte;
    if (cruza) {
      puntos.push(
        x[i] +
          ((corte - mf[i]) * (x[i + 1] - x[i])) / (mf[i + 1] - mf[i]),
      );
    }
  }
  return puntos;
}

/** Centro de gravedad, mismo cálculo por trapezos que skfuzzy.defuzz(..., 'centroid'). */
export function defuzzCentroid(x: number[], mf: number[]): number {
  let sumaMomentoArea = 0;
  let sumaArea = 0;

  for (let i = 1; i < x.length; i += 1) {
    const x1 = x[i - 1];
    const x2 = x[i];
    const y1 = mf[i - 1];
    const y2 = mf[i];

    if ((y1 === 0 && y2 === 0) || x1 === x2) continue;

    let momento: number;
    let area: number;
    if (y1 === y2) {
      momento = 0.5 * (x1 + x2);
      area = (x2 - x1) * y1;
    } else if (y1 === 0) {
      momento = (2 / 3) * (x2 - x1) + x1;
      area = 0.5 * (x2 - x1) * y2;
    } else if (y2 === 0) {
      momento = (1 / 3) * (x2 - x1) + x1;
      area = 0.5 * (x2 - x1) * y1;
    } else {
      momento =
        ((2 / 3) * (x2 - x1) * (y2 + 0.5 * y1)) / (y1 + y2) + x1;
      area = 0.5 * (x2 - x1) * (y1 + y2);
    }

    sumaMomentoArea += momento * area;
    sumaArea += area;
  }

  return sumaArea > 0 ? sumaMomentoArea / sumaArea : 0;
}
