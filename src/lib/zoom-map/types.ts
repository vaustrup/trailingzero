// The options of ZoomMap.svelte. README.md explains them with examples.

/** A name from `palette`, any CSS colour, or null for the plain colour of the land. */
export type Colour = string | null;
type LonLat = [number, number];

export type Stop = {
  /** Where the camera looks. Leave out `at` and `km` for the overview. */
  at?: LonLat;
  /** How much of the world is in view, in km. */
  km?: number;
  /** Whose borders to draw when zoomed in: a key of `places`, or the first part of a layer's name. */
  place?: string;
  /** Codes of the countries crossed into so far, shown at the top right. */
  in?: string[];
  /** Numbers for your own drawings; they change gradually on the way to the next stop. */
  show?: Record<string, number>;
};

/** What a page's own drawings get to draw with. */
export type Pen = {
  cx: CanvasRenderingContext2D;
  W: number; H: number;
  /** Width of the view in degrees (the longer side) and in km. */
  ext: number; span: number;
  /** Line width of borders at this zoom, and how far the close-up borders have faded in (0 to 1). */
  thick: number; close: number;
  site?: string;
  ink: string; over: string; light: boolean;
  show: Record<string, number>;
  clamp(v: number, min?: number, max?: number): number;
  /** Longitude, latitude and km to pixels. */
  x(lon: number): number; y(lat: number): number; km(km: number, lat: number): number;
  layer(name: string, alpha?: number, lineWidth?: number): void;
  outlines(name: string, each: () => void): void;
  text(s: string, x: number, y: number, size?: number, alpha?: number): void;
  parallel(lat: number, alpha?: number): void;
  route(path: LonLat[], done: number, options?: { style?: 'dashed' | 'rail' }): void;
};

export type ZoomMapOptions = {
  /** One per card, in the same order. */
  stops: Stop[];
  /** Colour of each country, by two-letter code (ISO 3166-1). Countries that aren't here stay plain. */
  colours?: Record<string, Colour>;
  /** Names for colours. Later ones are drawn on top of earlier ones. */
  palette?: Record<string, string>;
  places?: Record<string, {
    /** Colours that differ from `colours` while the map is at this place. */
    colours?: Record<string, Colour>;
    /** Between which widths of the view, in degrees, the close-up borders fade in. */
    close?: [number, number];
    draw?(m: Pen): void;
    /** How visible the points' dots are close up (0 to 1). They are always there from further out. */
    dot?(m: Pen): number;
  }>;
  /** The clickable points on the overview. `id` is the card's; `label` moves the name (pixels right and down). */
  points?: { id: string; name: string; at: LonLat; label?: [number, number]; /** hide the dot below this many km */ above?: number }[];
  /** Names on the map: name, longitude, latitude, and between which widths of the view (km) it shows. */
  names?: [string, number, number, number, number, { small?: boolean; place?: string; fade?(m: Pen): number }?][];
  /** Short or different names for countries, by code. */
  labels?: Record<string, string>;
  /** The part of the world the overview shows, beside the text (wide) and above it (narrow). */
  overview?: { wide?: { lon: number; across: number }; narrow?: { lon: number; across: number }; y?: number; height?: number };
  /** Between which widths of the view, in degrees, the detailed world fades in ([21, 12] if not given). */
  detailed?: [number, number];
  /** Values of `show` for stops that don't set them (0 if not given). */
  defaults?: Record<string, number>;
  /** Your own drawings on top of the map, at every place. */
  draw?(m: Pen): void;
};
