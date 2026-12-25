// Measured drag of World Cup balls, held still (no spin) in a wind tunnel at the University of Tsukuba.
//
// [2026] Goff, Hong, Leung & Asai, "Trionda: Enhanced Surface Roughness Relative to Previous FIFA World Cup Match
//        Balls", Applied Sciences 16(6), 2808, https://doi.org/10.3390/app16062808 (CC BY 4.0). Figure 7
//        (orientation B) for Jabulani, Brazuca and Trionda; table 2 for the size of their seams.
// [2014] Hong & Asai, "Effect of panel shape of soccer ball on its flight characteristics", Scientific Reports 4,
//        5068, https://doi.org/10.1038/srep05068. Figure 3 (orientation A) for a Teamgeist 2 and for a conventional
//        32-panel ball, which stands in for the Telstar.
//
// The values are read off the charts: good to about 0.005 for [2026] and 0.01 for [2014].

export type BallId = 'tiento' | 'telstar' | 'teamgeist' | 'jabulani' | 'brazuca' | 'trionda';

export type Ball = {
  id: BallId;
  name: string;
  year: number;
  panels: number;
  /** Total seam length in metres; seam width and depth in millimetres. */
  seamLength: number | null;
  seamWidth: number;
  seamDepth: number;
  /** False where seam width and depth are our estimate, not a measurement. */
  seamsMeasured: boolean;
  /** Drag coefficient at each of `speeds`; null if we know of no measurements. */
  cd: number[] | null;
  /** The ball that was really in the wind tunnel, if it wasn't this one. */
  standIn?: string;
};

/** Wind speeds of the measurements, m/s. */
export const speeds = [7.06, ...Array.from({ length: 28 }, (_, i) => 7.9 + i * 0.9963)];

export const balls: Record<BallId, Ball> = {
  tiento: {
    id: 'tiento', name: 'Tiento', year: 1930, panels: 12, seamLength: null, seamWidth: 3, seamDepth: 1.6, seamsMeasured: false, cd: null
  },
  telstar: {
    // seam length: the total for a 32-panel ball given for the Teamgeist's predecessors, 400.5 cm
    id: 'telstar', name: 'Telstar', year: 1970, panels: 32, seamLength: 4.0, seamWidth: 4.5, seamDepth: 1.2, seamsMeasured: false,
    standIn: 'a modern 32-panel ball',
    cd: [0.615, 0.597, 0.535, 0.498, 0.441, 0.352, 0.295, 0.237, 0.203, 0.159, 0.155, 0.153, 0.156, 0.158, 0.163, 0.16, 0.162,
      0.166, 0.164, 0.168, 0.167, 0.173, 0.178, 0.178, 0.183, 0.185, 0.191, 0.189, 0.195]
  },
  teamgeist: {
    id: 'teamgeist', name: 'Teamgeist', year: 2006, panels: 14, seamLength: 3.39, seamWidth: 3, seamDepth: 0.8, seamsMeasured: false,
    standIn: 'its 2008 successor, the Teamgeist 2',
    cd: [0.532, 0.521, 0.502, 0.484, 0.462, 0.441, 0.415, 0.362, 0.318, 0.276, 0.247, 0.219, 0.2, 0.184, 0.175, 0.173, 0.18,
      0.19, 0.195, 0.203, 0.204, 0.206, 0.207, 0.208, 0.209, 0.21, 0.215, 0.217, 0.214]
  },
  jabulani: {
    id: 'jabulani', name: 'Jabulani', year: 2010, panels: 8, seamLength: 1.98, seamWidth: 2.2, seamDepth: 0.5, seamsMeasured: true,
    cd: [0.485, 0.478, 0.468, 0.466, 0.465, 0.466, 0.466, 0.465, 0.42, 0.324, 0.277, 0.266, 0.25, 0.233, 0.216, 0.187, 0.166,
      0.154, 0.139, 0.13, 0.124, 0.14, 0.135, 0.148, 0.14, 0.141, 0.152, 0.16, 0.168]
  },
  brazuca: {
    id: 'brazuca', name: 'Brazuca', year: 2014, panels: 6, seamLength: 3.32, seamWidth: 4, seamDepth: 1.4, seamsMeasured: true,
    cd: [0.472, 0.459, 0.411, 0.448, 0.376, 0.321, 0.235, 0.169, 0.148, 0.154, 0.161, 0.17, 0.168, 0.17, 0.17, 0.172, 0.176,
      0.18, 0.177, 0.181, 0.187, 0.191, 0.191, 0.19, 0.191, 0.188, 0.186, 0.185, 0.183]
  },
  trionda: {
    id: 'trionda', name: 'Trionda', year: 2026, panels: 4, seamLength: 2.5, seamWidth: 5.1, seamDepth: 1.3, seamsMeasured: true,
    cd: [0.556, 0.527, 0.419, 0.296, 0.188, 0.172, 0.198, 0.216, 0.199, 0.204, 0.195, 0.2, 0.197, 0.198, 0.202, 0.205, 0.204,
      0.21, 0.211, 0.211, 0.209, 0.208, 0.223, 0.21, 0.231, 0.229, 0.211, 0.211, 0.222]
  }
};
/** Oldest first. */
export const ballIds = Object.keys(balls) as BallId[];

export const minSpeed = speeds[0];
export const maxSpeed = speeds[speeds.length - 1];

/** Ball radius in metres (the study's balls are 0.22 m across). */
export const radius = 0.11;
const airDensity = 1.2; // kg/m³, about 20 °C at sea level
const area = Math.PI * radius * radius;

/** Drag coefficient at a speed in m/s: straight lines between the measurements, as in the studies. */
export function dragCoefficient(ball: BallId, v: number): number {
  const cd = balls[ball].cd;
  if (!cd) return NaN;
  if (v <= speeds[0]) return cd[0];
  for (let i = 1; i < speeds.length; i++) {
    if (v <= speeds[i]) return cd[i - 1] + ((cd[i] - cd[i - 1]) * (v - speeds[i - 1])) / (speeds[i] - speeds[i - 1]);
  }
  return cd[cd.length - 1];
}

/** Drag force in newtons. */
export const dragForce = (ball: BallId, v: number) => 0.5 * airDensity * v * v * area * dragCoefficient(ball, v);

/** The drag coefficient from which on we draw the widest wake. Our choice: just below the level at which the Jabulani's
 *  stays until its wake starts to narrow. */
export const wideDrag = 0.46;
/** The lowest drag coefficient of all the balls: the narrowest wake we draw. */
export const leastDrag = Math.min(...ballIds.flatMap((id) => balls[id].cd ?? []));

/** How narrow to draw the wake, from 0 (widest) to 1 (narrowest), on the same scale for every ball. Most of the drag comes
 *  from the low pressure in the wake. If that pressure stayed the same, the drag would grow with the area of the wake's
 *  cross-section, so its radius follows the square root of the drag coefficient. (In reality the pressure changes too.) */
export function narrowness(ball: BallId, v: number): number {
  if (!balls[ball].cd) return 0;
  const radius = (cd: number) => Math.sqrt(Math.min(1, cd / wideDrag));
  return (1 - radius(dragCoefficient(ball, v))) / (1 - radius(leastDrag));
}

/** How far a ball's wake is on its way from wide (0) to its own narrowest (1), where the drag coefficient is lowest. */
export function switched(ball: BallId, v: number): number {
  const cd = balls[ball].cd;
  if (!cd) return 0;
  const low = Math.min(...cd);
  return v >= speeds[cd.indexOf(low)] ? 1 : Math.min(1, Math.max(0, (wideDrag - dragCoefficient(ball, v)) / (wideDrag - low)));
}

/** The speed, in m/s, at which a ball's drag coefficient is lowest: here, its wake is narrowest. */
export const lowestAt = (ball: BallId) => { const cd = balls[ball].cd!; return speeds[cd.indexOf(Math.min(...cd))]; };

/** The speeds, in m/s, between which a ball's wake goes from wide to narrow. */
export function narrowing(ball: BallId): [number, number] {
  const all = Array.from({ length: 400 }, (_, i) => minSpeed + ((maxSpeed - minSpeed) * i) / 399);
  return [all.find((v) => { const f = switched(ball, v); return f > 0.02 && f < 1; })!, lowestAt(ball)];
}

/** How unsettled the flow is: highest halfway from the wide to the narrow wake. For the drawing only, not a measurement. */
export const unsettled = (ball: BallId, v: number) => { const s = switched(ball, v); return 4 * s * (1 - s); };
