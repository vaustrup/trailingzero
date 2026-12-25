// The wind tunnel scene: a ball with real seams, and air streaming past it. Loaded only in the browser.
import {
  ACESFilmicToneMapping, AdditiveBlending, BufferAttribute, BufferGeometry, Color, DataTexture, DirectionalLight, DoubleSide, Euler, FloatType,
  CatmullRomCurve3, Group, HalfFloatType, InstancedBufferAttribute, InstancedBufferGeometry, LinearFilter, Matrix3, Matrix4, Mesh,
  MeshPhysicalMaterial, MeshStandardMaterial, NormalBlending, OrthographicCamera, PerspectiveCamera, PlaneGeometry, PMREMGenerator, RGBAFormat, Scene,
  ShaderMaterial, SphereGeometry, Vector2, Vector3, Vector4, WebGLCubeRenderTarget, WebGLRenderer, Quaternion, type Object3D
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ballIds, balls, narrowness, radius, unsettled, type BallId } from './drag';
import { flow, pathTable } from './flow';
import { laceSpot, lacing, seamSegments, strapSpot, type Segment } from './seams';
import { airFragment, airVertex, ballColor, ballCommon, ballNormal, ballOutline, ballRoughness, ballShape, laceColor, laceNormal, mapFragment, mapVertex, noise } from './shaders';

export type View = 'side' | 'angled';
export type Tunnel = {
  /** Settles once the first picture is on screen. */
  started: Promise<void>;
  set(next: Partial<{ ball: BallId; speed: number; view: View; playing: boolean; dark: boolean }>): void;
  /** Story only: the page has been scrolled to t. */
  scroll(t: number): void;
  /** For checks: draw frames back to back and report how long they take. */
  measure(frames: number): { ms: number; particles: number };
  destroy(): void;
};

/** Everything about one moment of the scroll-driven story. */
export type Pose = {
  /** The ball changes from `was` to `now` as `morph` goes from 0 to 1. */
  was: BallId; now: BallId; morph: number;
  /** Wind speed in m/s, and whether there is any, and the stretch of the tunnel that has air in it, from `tail` to
   *  `head` (the ball is at 0). */
  speed: number; wind: boolean; tail: number; head: number;
  /** How much the scene has to do with wind: 1 in the wind tunnel, down to 0 by the neighbouring scenes without any. */
  air: number;
  /** Camera: angles, half the width shown, how far behind the ball it looks, and 1 to look at a seam instead. */
  yaw: number; pitch: number; half: number; ahead: number; close: number;
  /** Where the ball is, for the wobble. */
  x: number; y: number;
  /** 1 at the very start, where the ball has to match its picture, then down to 0. */
  opening: number;
  /** 1: all the balls next to each other, each turned by `turn`. */
  row: number; turn: number;
};
export type Story = {
  /** The scene at scroll position t. */
  pose(t: number): Pose;
  /** Called with every picture; `under` holds the points below the balls in the row, as fractions of the canvas;
   *  `wind` is 1 while there is air at the ball, 0 when there is none. */
  shown(t: number, under: { id: BallId; x: number; y: number }[], wind: number): void;
};

/** The scene runs this many times slower than life. */
export const slowdown = 50;
const TAU = Math.PI * 2;

const views: Record<View, { yaw: number; pitch: number; target: Vector3; half: number }> = {
  side: { yaw: 0.16, pitch: 0.1, target: new Vector3(1.0, 0, 0), half: 4.1 },
  angled: { yaw: 1.02, pitch: 0.2, target: new Vector3(0.9, 0, 0), half: 2.9 }
};

// The patterns are in shaders.ts, one per `pattern` number. They follow the real balls, without logos or lettering.
// puff: how far the panels bulge out between the seams (in ball radii); grain: height of the surface texture
type Look = { pattern: number; base: string; seam: string; groove?: string; grain: number; rough: number; coat: number; grooveMm?: number; puff?: number; turn: [number, number, number] };
const white = '#f1efea';
const looks: Record<BallId, Look> = {
  tiento: { pattern: 0, base: '#87532b', seam: '#1d1008', groove: '#120a05', grain: 0.0035, rough: 0.7, coat: 0.04, grooveMm: 2.6, puff: 0.036, turn: [0.3, -0.35, 0.35] },
  telstar: { pattern: 1, base: '#ebe5d6', seam: '#2e2b28', grain: 0.0013, rough: 0.5, coat: 0.12, puff: 0.016, turn: [0.2, -0.3, 0.1] },
  teamgeist: { pattern: 2, base: white, seam: '#8d8b88', grain: 0.0005, rough: 0.36, coat: 0.4, turn: [0.75, 0.35, 0.95] },
  jabulani: { pattern: 3, base: white, seam: '#77756f', grain: 0.0009, rough: 0.42, coat: 0.25, turn: [-2.475, 0.712, -1.798] },
  brazuca: { pattern: 4, base: white, seam: '#08090c', grain: 0.0016, rough: 0.45, coat: 0.2, turn: [0.3, -0.4, 0.1] },
  trionda: { pattern: 5, base: white, seam: '#a5a39f', groove: '#1c1d22', grain: 0.0014, rough: 0.4, coat: 0.3, grooveMm: 1.29, turn: [0.5, 0.25, 0.2] }
};

/** A ball's seams, turned the way the ball sits in the tunnel, and the spot the close-up looks at. */
function placedSeams(id: BallId) {
  const turn = new Euler(...looks[id].turn), segs = seamSegments(id);
  for (const s of segs) { s.a = s.a.clone().applyEuler(turn); s.b = s.b.clone().applyEuler(turn); }
  if (id === 'tiento') return { segs, spot: new Vector3(0, 0, 1).applyEuler(turn) }; // the laces
  // where three panels meet, on the side facing the viewer
  const ends = new Map<string, { p: Vector3; n: number }>(), facing = new Vector3(-0.35, 0.3, 0.88);
  for (const s of segs) if (!s.kind) for (const p of [s.a, s.b]) {
    const k = p.toArray().map((x) => x.toFixed(3)).join(), e = ends.get(k);
    if (e) e.n++; else ends.set(k, { p, n: 1 });
  }
  const spot = [...ends.values()].filter((e) => e.n > 2).map((e) => e.p).sort((a, b) => b.dot(facing) - a.dot(facing))[0];
  return { segs, spot };
}

function surfaceMap(renderer: WebGLRenderer, segs: Segment[], size: number) {
  const data = new Float32Array(segs.length * 12);
  segs.forEach((s, i) => data.set([s.a.x, s.a.y, s.a.z, s.kind, s.b.x, s.b.y, s.b.z, s.width, s.left, s.right, s.from ?? 0, s.to ?? 0], i * 12));
  const tex = new DataTexture(data, 3, segs.length, RGBAFormat, FloatType);
  tex.needsUpdate = true;
  const target = new WebGLCubeRenderTarget(size, { type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter, generateMipmaps: false, depthBuffer: false });
  const mat = new ShaderMaterial({ vertexShader: mapVertex, fragmentShader: mapFragment, depthTest: false, depthWrite: false, toneMapped: false,
    uniforms: { segs: { value: tex }, count: { value: segs.length }, face: { value: new Matrix3() } } });
  const quad = new Mesh(new PlaneGeometry(2, 2), mat), scene = new Scene(), cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  quad.frustumCulled = false; scene.add(quad);
  // the direction each pixel of each cube face looks in (columns: image x, image y, forward)
  const faces = [
    [[0, 0, -1], [0, -1, 0], [1, 0, 0]], [[0, 0, 1], [0, -1, 0], [-1, 0, 0]], [[1, 0, 0], [0, 0, 1], [0, 1, 0]],
    [[1, 0, 0], [0, 0, -1], [0, -1, 0]], [[1, 0, 0], [0, -1, 0], [0, 0, 1]], [[-1, 0, 0], [0, -1, 0], [0, 0, -1]]];
  faces.forEach(([u, v, w], i) => {
    mat.uniforms.face.value.set(u[0], v[0], w[0], u[1], v[1], w[1], u[2], v[2], w[2]);
    renderer.setRenderTarget(target, i); renderer.render(scene, cam);
  });
  renderer.setRenderTarget(null);
  quad.geometry.dispose(); mat.dispose(); tex.dispose();
  return target;
}

/** The Tiento's lace: a flat leather strap, pulled tight from one eyelet to the one opposite. */
function laceGeometry() {
  const turn = new Euler(...looks.tiento.turn), n = 60, around = 28;
  return lacing.rows.map((u, i) => {
    const size = lacing.straps[i][2], at = (f: number, r: number) => strapSpot(i, f).multiplyScalar(r);
    // pulled tight just above the leather, which dips towards the slit, then straight down into the middle of each eyelet
    const half: [number, number][] = [[1, 0.93], [1, 0.96], [0.985, 0.982], [0.92, 0.9925], [0.75, 0.9955], [0.4, 0.9955]];
    const path = new CatmullRomCurve3([...half.map(([f, r]) => at(-f, r)), at(0, 0.995), ...half.toReversed().map(([f, r]) => at(f, r))], false, 'centripetal');
    const pos: number[] = [], strap: number[] = [], index: number[] = [], out = new Vector3();
    const across = laceSpot(u + 0.01, 0).sub(laceSpot(u - 0.01, 0)).normalize();
    for (let k = 0; k <= n; k++) {
      const f = k / n, c = path.getPointAt(f), along = path.getTangentAt(f);
      const side = across.clone().addScaledVector(along, -across.dot(along)).normalize();
      out.crossVectors(side, along).normalize(); if (out.dot(c) < 0) out.negate();
      const hole = Math.max(0, Math.abs(f * 2 - 1) - 0.62) / 0.38; // squeezed together where it goes into the eyelet
      const w = 0.029 * size * (1 - 0.4 * hole * hole), h = 0.0055 * (1 + 0.5 * hole);
      for (let j = 0; j <= around; j++) {
        const t = (j / around) * TAU, x = Math.cos(t), y = Math.sin(t), sx = Math.sign(x) * Math.abs(x) ** 0.45, sy = Math.sign(y) * Math.abs(y) ** 0.6;
        // the edges curl down a little
        const q = c.clone().addScaledVector(side, w * sx).addScaledVector(out, h * sy - 0.004 * sx * sx * (1 - hole)).applyEuler(turn);
        pos.push(q.x, q.y, q.z); strap.push(sx, f * 2 - 1, i);
        if (k < n && j < around) { const o = k * (around + 1) + j, m = o + around + 1; index.push(o, m, o + 1, m, m + 1, o + 1); }
      }
    }
    const geo = new BufferGeometry();
    geo.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    geo.setAttribute('strap', new BufferAttribute(new Float32Array(strap), 3)); // across (-1 to 1), along (-1 to 1), which bar
    geo.setIndex(index); geo.computeVertexNormals();
    return geo;
  });
}

/** How many lines the air has on a large screen. */
const allLines = 24000;

function airGeometry(count: number, segments: number) {
  const geo = new InstancedBufferGeometry(), pos: number[] = [], index: number[] = [];
  for (let i = 0; i <= segments; i++) pos.push(i / segments, 1, 0, i / segments, -1, 0);
  for (let i = 0; i < segments; i++) { const o = i * 2; index.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); }
  geo.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  geo.setIndex(index);
  // the same "random" numbers every time, so still pictures match
  let s = 7; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const seed = new Float32Array(count * 4), kind = new Float32Array(count * 2);
  const row = (b: number) => Math.sqrt(b / flow.widest);
  for (let i = 0; i < count; i++) {
    const pick = rnd();
    let r = rnd(), angle = rnd() * TAU, k = 1, light = 0.6; // air going round and round just behind the ball
    if (pick < 0.53) {
      // Air that arrives: seen from the side, equally dense at every height (the golden ratio spreads the heights evenly).
      // Close to the middle, the lines are kept near the axis, so that they all meet the ball.
      const y = (((i * 0.6180339887) % 1) * 2 - 1) * 2.7, z = (rnd() * 2 - 1) * (Math.abs(y) < 0.45 ? Math.sqrt(0.25 - y * y) : 0.5);
      r = row(Math.max(0.02, Math.hypot(y, z))); angle = Math.atan2(z, y); k = 0;
    } else if (pick < 0.86) { r = row(0.02 + 0.5 * Math.sqrt(rnd())); k = 0.25; light = 1; } // more lines for the wake only
    seed.set([r, angle, rnd(), rnd()], i * 4); kind.set([k, light], i * 2);
  }
  geo.setAttribute('seed', new InstancedBufferAttribute(seed, 4));
  geo.setAttribute('kind', new InstancedBufferAttribute(kind, 2));
  geo.instanceCount = count;
  return geo;
}

export function createTunnel(canvas: HTMLCanvasElement, start: { ball: BallId; speed: number; dark: boolean; playing: boolean; story?: Story }): Tunnel {
  const story = start.story;
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.toneMapping = ACESFilmicToneMapping;
  const small = Math.min(innerWidth, innerHeight) < 600 || matchMedia('(pointer: coarse)').matches;
  let count = small ? 9000 : allLines;
  let ratio = Math.min(devicePixelRatio, 2);

  const scene = new Scene(), camera = new PerspectiveCamera(30, 1, 0.05, 60);
  const pmrem = new PMREMGenerator(renderer), room = new RoomEnvironment();
  const env = pmrem.fromScene(room, 0.03); scene.environment = env.texture;
  pmrem.dispose();
  const key = new DirectionalLight('#ffffff', 2.6); scene.add(key);
  const usual = new Vector3(-4, 5, 4), grazing = new Vector3(); // close up, light skims the surface so the seams cast shade
  key.position.copy(usual);
  // only the laces cast a shadow
  renderer.shadowMap.enabled = true; key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 3; key.shadow.bias = -0.0015;
  Object.assign(key.shadow.camera, { left: -1.2, right: 1.2, top: 1.2, bottom: -1.2, near: 1, far: 14 });

  const state = { ...start, view: 'side' as View };

  // ---- ball
  const blank = () => ({ size: new Vector4(), more: new Vector4(), base: new Color(), seam: new Color(), groove: new Color(), upright: new Matrix3() });
  function makeSkin() {
    const surface = { wasMap: { value: null as unknown }, nowMap: { value: null as unknown }, was: { value: blank() }, now: { value: blank() },
      morph: { value: 1 }, ballNormalMatrix: { value: new Matrix3() } };
    const skin = new MeshPhysicalMaterial({ color: '#ffffff', clearcoat: 0.25, clearcoatRoughness: 0.35 });
    skin.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, surface);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${ballShape}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${ballOutline}`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nuniform mat3 ballNormalMatrix;\n${ballCommon}`)
        .replace('#include <color_fragment>', `#include <color_fragment>\n${ballColor}`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${ballRoughness}`)
        .replace('#include <normal_fragment_maps>', ballNormal);
    };
    const ball = new Mesh(sphere, skin), lace = makeLace(surface.morph);
    ball.receiveShadow = true; ball.add(lace.group);
    // worked out here, as three.js brings ball.normalMatrix up to date only after this call: a copy of it would light the
    // ball as in the frame before, and wrongly in the first one
    const inView = new Matrix4();
    ball.onBeforeRender = (_r, _s, cam) => { surface.ballNormalMatrix.value.getNormalMatrix(inView.multiplyMatrices(cam.matrixWorldInverse, ball.matrixWorld)); };
    return { surface, skin, ball, lace };
  }
  /** The laces, shown while the ball is (or is turning into, or out of) the Tiento. */
  function makeLace(morph: { value: number }) {
    const side = { value: 1 }, group = new Group(); // side 1: the Tiento is the old ball; -1: the new one
    const strap = new MeshStandardMaterial({ color: '#80552f', roughness: 0.6, envMapIntensity: 1, side: DoubleSide });
    strap.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, { morph, side });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 strap; varying vec3 vAt, vStrap;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position; vStrap = strap;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vAt, vStrap; uniform float morph, side;\n${noise}`)
        .replace('#include <color_fragment>', laceColor).replace('#include <normal_fragment_maps>', laceNormal);
    };
    for (const g of laces) { const m = new Mesh(g, strap); m.castShadow = true; group.add(m); }
    group.visible = false;
    return { group, strap, wear(was: BallId | undefined, now: BallId) {
      group.visible = now === 'tiento' || (was === 'tiento' && morph.value < 1);
      side.value = now === 'tiento' && was !== 'tiento' && morph.value < 1 ? -1 : 1;
      if (now === 'tiento' && (was === 'tiento' || morph.value >= 1)) side.value = 0;
    } };
  }
  const sphere = new SphereGeometry(1, 192, 128), laces = laceGeometry(), { surface, skin, ball, lace } = makeSkin(), holder = new Group();
  holder.add(ball); scene.add(holder);

  // surfaces already drawn, latest last; only a few are kept, as each takes tens of megabytes
  type Drawn = { map: WebGLCubeRenderTarget; spot: Vector3 };
  const drawn = new Map<BallId, Drawn>();
  function surfaceOf(id: BallId): Drawn {
    let d = drawn.get(id);
    if (d) drawn.delete(id);
    else { const { segs, spot } = placedSeams(id); d = { map: surfaceMap(renderer, segs, small ? 512 : 768), spot }; }
    drawn.set(id, d);
    if (drawn.size > (story ? ballIds.length : 3)) { const [old, o] = [...drawn][0]; o.map.dispose(); drawn.delete(old); }
    return d;
  }

  function useBall(id: BallId, atOnce: boolean) {
    const { map, spot } = surfaceOf(id);
    // the ball on show becomes the old one
    [surface.was.value, surface.now.value] = [surface.now.value, surface.was.value];
    surface.wasMap.value = surface.nowMap.value ?? map.texture; surface.nowMap.value = map.texture;
    dress(surface.now.value, id);
    surface.morph.value = atOnce ? 1 : 0;
    lookAt(spot);
  }
  function dress(now: ReturnType<typeof blank>, id: BallId) {
    const look = looks[id], b = balls[id], mm = (n: number) => n / 1000 / radius;
    now.size.set(mm(b.seamWidth), mm(b.seamDepth), mm(look.grooveMm ?? 0), look.grain);
    now.more.set(0, look.rough, look.puff ?? 0, look.pattern);
    now.base.set(look.base); now.seam.set(look.seam); now.groove.set(look.groove ?? look.seam);
    now.upright.setFromMatrix4(new Matrix4().makeRotationFromEuler(new Euler(...look.turn))).transpose(); // undoes the turn
  }
  /** Close up, the light skims the surface at this spot on the ball. */
  function lookAt(spot: Vector3) {
    grazing.set(-0.75, 0.75, -0.2).addScaledVector(spot, -grazing.dot(spot)).normalize().addScaledVector(spot, 0.3).multiplyScalar(7);
  }

  // ---- the story's last scene: every ball in two rows of three. The one in the tunnel takes the last place.
  const place = ballIds.map((_, i) => new Vector3((i % 3 - 1) * 2.7, i < 3 ? 1.65 : -1.35, 0));
  // Once they are in place, each ball turns slowly on an axis of its own: the axis, and the seconds a full turn takes.
  const spins = ([[[0.2, 1, 0.1], 26], [[1, 0.35, 0], -30], [[-0.5, 1, 0.3], -24], [[0.9, -0.5, 0.2], 28], [[0.3, 1, -0.5], 32], [[-0.8, 0.7, 0], 27]] as [[number, number, number], number][])
    .map(([axis, time]) => ({ axis: new Vector3(...axis).normalize(), time, angle: 0 }));
  let spinning = 0; // 0 to 1: how far the turning has got up to speed
  const upright = new Quaternion(), sway = new Quaternion(), spun = new Quaternion(), upwards = new Vector3(0, 1, 0);
  /** Turns a ball in the row: `scrolled` is the turn that the scroll gives it on its way in. */
  function spin(o: Object3D, i: number, scrolled: number, row: number) {
    const s = spins[i % spins.length];
    o.quaternion.slerpQuaternions(upright, spun.setFromAxisAngle(s.axis, s.angle), row).premultiply(sway.setFromAxisAngle(upwards, scrolled));
  }
  const others = !story ? [] : ballIds.slice(0, -1).map((id, i) => {
    const o = makeSkin();
    dress(o.surface.was.value, id); dress(o.surface.now.value, id); o.skin.clearcoat = looks[id].coat; o.lace.wear(id, id);
    o.ball.position.copy(place[i]); o.ball.visible = false; scene.add(o.ball);
    return { ...o, id };
  });
  const worn: { was?: BallId; now?: BallId } = {}, spot = new Vector3();

  // ---- air
  const filterable = renderer.extensions.has('OES_texture_float_linear');
  const wide = pathTable(flow.wide, !filterable), narrow = pathTable(flow.narrow, !filterable);
  const u = { wideTex: { value: wide }, narrowTex: { value: narrow }, uTime: { value: 40 }, uSwitched: { value: 0 }, uUnsettled: { value: 0 },
    uTrail: { value: 0.4 }, uWidth: { value: 0.002 }, uAspect: { value: 1 }, uDuration: { value: flow.duration },
    uBreak: { value: new Vector4(flow.wide.breakaway, flow.wide.wake, flow.narrow.breakaway, flow.narrow.wake) }, uLean: { value: new Vector2() }, uSpan: { value: new Vector2(-50, 50) },
    uCalm: { value: new Color() }, uStirred: { value: new Color() }, uPresence: { value: 1 }, uStrength: { value: 1 }, uStirStrength: { value: 1 } };
  const airSkin = new ShaderMaterial({ uniforms: u, vertexShader: airVertex, fragmentShader: airFragment, transparent: true, side: DoubleSide, depthWrite: false, toneMapped: false });
  const geo = airGeometry(count, 6), air = new Mesh(geo, airSkin);
  air.frustumCulled = false; scene.add(air);

  function useTheme(dark: boolean) {
    airSkin.blending = dark ? AdditiveBlending : NormalBlending;
    u.uCalm.value.set(dark ? '#9fb4c8' : '#3f4d5b'); u.uStirred.value.set(dark ? '#e8561f' : '#d2430f');
    const more = Math.sqrt(allLines / count);
    u.uStrength.value = (dark ? 0.34 : 0.6) * Math.min(more, 1.5); u.uStirStrength.value = (dark ? 0.3 : 0.62) * Math.min(more, 1.5);
    scene.environmentIntensity = dark ? 0.35 : 0.42; key.intensity = dark ? 2.4 : 2.6;
  }

  // ---- camera: eases between the views; dragging sideways turns it
  const cam = { yaw: views.side.yaw, pitch: views.side.pitch, half: views.side.half, target: views.side.target.clone() };
  let turn = 0, turnNow = 0, row = 0, opening = 0;
  function placeCamera() {
    const a = camera.aspect, halfV = Math.tan((camera.fov * Math.PI) / 360);
    // a tall, narrow screen shows a shorter stretch of the tunnel, so the ball doesn't shrink to nothing
    const half = cam.half * Math.min(1, 0.45 + 0.35 * a);
    let d = Math.max(half / (halfV * a), (cam.half * 0.42) / halfV);
    if (row) d += (Math.max(4.3 / (halfV * a * (!beside() ? 1 : canvas.clientHeight < 440 ? 0.5 : 0.6)), 3.3 / halfV) - d) * row;
    // How far away the camera is changes how the ball looks, not only its size. The opening is always seen from the same
    // distance, zoomed to the size it would have anyway, so that it matches the picture shown before it in every window.
    let zoom = 1;
    if (opening) { const to = d + (7 - d) * opening; zoom = Math.sqrt((to * to - 1) / (d * d - 1)); d = to; }
    if (camera.zoom !== zoom) { camera.zoom = zoom; camera.updateProjectionMatrix(); }
    const yaw = cam.yaw + turnNow, c = Math.cos(cam.pitch);
    camera.position.set(cam.target.x + d * c * Math.sin(yaw), cam.target.y + d * Math.sin(cam.pitch), cam.target.z + d * c * Math.cos(yaw));
    camera.lookAt(cam.target);
  }

  /** On wide screens the story's text sits on the left, so the scene moves over to the right. */
  // is the text next to the ball? (not on phones and tablets held upright, where it passes below a lower scene)
  const beside = () => !!story && canvas.clientWidth >= 640 && canvas.clientWidth > canvas.clientHeight * 1.2 && canvas.clientHeight > innerHeight * 0.7;

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(ratio); renderer.setSize(w, h, false);
    camera.aspect = w / h;
    if (beside()) camera.setViewOffset(w, h, -(h < 440 ? 0.22 : 0.17) * w, 0, w, h); else camera.clearViewOffset();
    camera.updateProjectionMatrix();
    u.uAspect.value = w / h; u.uWidth.value = 1.5 / h;
  }

  // ---- drawing
  let raf = 0, last = 0, visible = true, wobble = 0, prepared = false, drawnYet = false, begun = () => {};
  const started = new Promise<void>((done) => { begun = done; });
  let typical = 16, before: { gap: number; ratio: number; count: number } | null = null, settled = false, since = 0;
  let sw = narrowness(state.ball, state.speed), un = unsettled(state.ball, state.speed);
  const near = (a: number, b: number) => Math.abs(a - b) < 0.0005;

  /** Moves everything on by dt seconds; true while something is still easing into place. */
  function advance(dt: number, jump = false): boolean {
    if (story) return tell(dt, jump || !state.playing);
    const k = jump ? 1 : 1 - Math.exp(-dt * 4), v = views[state.view];
    const s = narrowness(state.ball, state.speed), n = unsettled(state.ball, state.speed);
    const shown = balls[state.ball].cd ? 1 : 0; // no measurements: no air to show
    const settling = !(near(sw, s) && near(cam.yaw, v.yaw) && near(cam.half, v.half) && near(turnNow, turn) && near(u.uPresence.value, shown) && surface.morph.value >= 1);
    surface.morph.value = jump ? 1 : Math.min(1, surface.morph.value + dt / 1.5);
    skin.clearcoat += (looks[state.ball].coat - skin.clearcoat) * k;
    u.uPresence.value += (shown - u.uPresence.value) * k;
    sw += (s - sw) * k; un += (n - un) * k;
    cam.yaw += (v.yaw - cam.yaw) * k; cam.pitch += (v.pitch - cam.pitch) * k; cam.half += (v.half - cam.half) * k; cam.target.lerp(v.target, k);
    turnNow += (turn - turnNow) * (jump ? 1 : 1 - Math.exp(-dt * 10));
    if (state.playing) { u.uTime.value += (dt * state.speed) / radius / slowdown; wobble += dt; }
    drift();
    placeCamera();
    return settling;
  }
  /** The state of the wake, and how it swings about. */
  function drift() {
    u.uSwitched.value = sw; u.uUnsettled.value = un;
    const lean = 0.1 + 0.9 * un;
    u.uLean.value.set(Math.sin(wobble * 1.3) + 0.6 * Math.sin(wobble * 2.17 + 1), Math.cos(wobble * 0.9) + 0.6 * Math.sin(wobble * 1.71)).multiplyScalar(0.22 * lean);
    u.uTrail.value = 0.28 + 0.4 * (state.speed / 35);
  }
  // ---- the story: scrolling sets the scene (ball, camera, wind speed). Only the air and the last scene's balls move on their own, and not at all
  // with reduced motion.
  let t = 0, tNow = 0, rate = 0; // where the scroll is, where the scene is, and how fast the scene is moving, in texts a second
  /** Lets the scene follow the scroll: it sets off and stops gently, and however quickly the reader scrolls, it takes
   *  about a second from one text to the next. Further behind, it goes faster, so it always catches up within some 2 to 3 seconds. */
  function follow(dt: number) {
    const time = 0.3, far = t - tNow, limit = 1.1 * Math.max(1, Math.abs(far)) ** 1.5 * time;
    const gap = Math.max(-limit, Math.min(limit, far)), k = 2 / time, x = k * dt, fade = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
    const pull = (rate - k * gap) * dt, next = tNow + gap + (pull - gap) * fade; // a critically damped spring
    rate = (rate - k * pull) * fade;
    if ((far > 0) === (next > t) || (Math.abs(t - next) < 0.0005 && Math.abs(rate) < 0.01)) { tNow = t; rate = 0; } else tNow = next;
  }
  // The air on show, from tail to head. It only ever moves the way it flows: it arrives from the left and leaves to the
  // right, never faster than this many ball radii a second, so that even a quick scroll shows it. When the reader scrolls
  // back, it doesn't run backwards but fades in and out with the scene.
  const pace = 3, left = -8, right = 11, span = { tail: left, head: left };
  let speedNow = 10, forward = true, faint = 0; // faint: how strongly the air shows, 0 to 1
  let old = false; // the air on show belongs to a scene that is over
  const some = () => span.head > left && span.tail < right;
  /** Moves the air on, and says whether there is more to come. */
  function blow(p: Pose, dt: number, jump: boolean): boolean {
    if (jump) { span.tail = p.wind ? p.tail : left; span.head = p.wind ? p.head : left; faint = p.wind ? 1 : 0; old = false; return false; }
    if (some() && (!p.wind || (!forward && span.tail > left + 1.5))) old = true;
    if (!some() || (old && faint < 0.02 && p.wind)) { // a fresh start: from the left, or everywhere at once when scrolling back
      old = false; span.tail = left; span.head = p.wind ? (forward ? left + 0.01 : right) : left; faint = p.wind && forward ? 1 : 0;
    }
    if (!some()) return false;
    const step = (from: number, to: number) => Math.min(from + pace * dt, Math.max(from, to));
    span.tail = step(span.tail, old ? right : forward ? p.tail : left); span.head = step(span.head, old ? right : p.head);
    // what is left of a scene goes on out to the right, but isn't carried into the next scene but one, or back
    const goal = old ? (p.wind || !forward || p.air < 0 ? 0 : 1) : forward ? 1 : p.air;
    faint += Math.max(-dt / 0.35, Math.min(dt / 0.35, goal - faint));
    if (old && !p.wind && faint <= 0) { span.tail = span.head = left; old = false; return false; }
    return old || faint !== goal || span.tail < (forward ? p.tail : left) || span.head < p.head;
  }
  function tell(dt: number, jump: boolean) {
    const before = tNow;
    if (jump) { tNow = t; rate = 0; } else if (tNow !== t) follow(dt);
    const p = story!.pose(tNow), mix = (a: number, b: number) => a + (b - a) * p.morph;
    if (worn.was !== p.was) { surface.wasMap.value = surfaceOf(p.was).map.texture; dress(surface.was.value, p.was); worn.was = p.was; }
    if (worn.now !== p.now) { surface.nowMap.value = surfaceOf(p.now).map.texture; dress(surface.now.value, p.now); worn.now = p.now; }
    surface.morph.value = p.morph; lace.wear(p.was, p.now);
    key.shadow.intensity = p.was === 'tiento' && p.now !== 'tiento' ? Math.max(0, 1 - p.morph * 6) : 1; // gone before the laces are
    skin.clearcoat = mix(looks[p.was].coat, looks[p.now].coat);
    lookAt(spot.copy(surfaceOf(p.was).spot).lerp(surfaceOf(p.now).spot, p.morph).normalize());
    Object.assign(cam, { yaw: p.yaw, pitch: p.pitch, half: p.half }); cam.target.set(p.ahead, 0, 0).lerp(spot, p.close);
    key.position.copy(usual).lerp(grazing, p.close);
    row = p.row; opening = p.opening;
    holder.position.set(p.x, p.y, 0).lerp(place[place.length - 1], row); 
    spinning = row > 0.995 && state.playing ? Math.min(1, spinning + dt / 1.5) : 0;
    for (const s of spins) s.angle = row > 0 ? (s.angle + (dt * spinning * TAU) / s.time) % TAU : 0;
    spin(holder, place.length - 1, p.turn * row, row);
    for (const [i, o] of others.entries()) {
      o.ball.visible = row > 0.01;
      if (!o.ball.visible) continue;
      o.surface.wasMap.value = o.surface.nowMap.value = surfaceOf(o.id).map.texture;
      o.ball.scale.setScalar(row); spin(o.ball, i, p.turn, row);
    }
    if (tNow !== before) forward = tNow > before;
    const moving = blow(p, dt, jump);
    const { tail, head } = span;
    air.visible = some() && faint > 0; u.uPresence.value = faint; u.uSpan.value.set(tail <= left ? -50 : tail, head >= right ? 50 : head);
    if (!old) speedNow = p.speed; // air on its way out keeps the speed it had
    if (state.playing) { u.uTime.value += (dt * speedNow) / radius / slowdown; wobble += dt; }
    if (!old) { sw = mix(narrowness(p.was, p.speed), narrowness(p.now, p.speed)); un = mix(unsettled(p.was, p.speed), unsettled(p.now, p.speed)); }
    state.speed = speedNow;
    drift();
    placeCamera(); camera.updateMatrixWorld();
    story!.shown(tNow, place.map((v, i) => { const q = spot.set(v.x, v.y - 1.12, 0).project(camera); return { id: ballIds[i], x: q.x / 2 + 0.5, y: 0.5 - q.y / 2 }; }),
      faint * Math.max(0, Math.min(1, (head + 3) / 3)) * Math.max(0, Math.min(1, (2 - tail) / 3)));
    return tNow !== t || (!jump && moving) || (state.playing && (air.visible || row > 0.995)); // nothing to redraw while the reader reads and nothing moves
  }
  function frame(now: number) {
    raf = 0;
    if (!visible) return;
    const gap = last ? now - last : 16, dt = Math.min(gap, 50) / 1000; last = now;
    const settling = advance(dt, !!story && !drawnYet); // the first picture shows the place where the reader is at once
    drawnYet = true;
    renderer.render(scene, camera); begun();
    // A device that can't keep up gets fewer pixels, then less air. If that doesn't help, the screen is simply
    // running slowly (power saving, for example), so the quality goes back up and stays there.
    if (!settled && state.playing && gap < 250) {
      typical += (gap - typical) * 0.05; since++;
      if (since > 90) {
        since = 0;
        if (before && typical > before.gap * 0.85) { settled = true; quality(before.ratio, before.count); }
        else if (typical > 24) {
          before = { gap: typical, ratio, count };
          if (ratio > 1.25) quality(Math.max(1.25, ratio * 0.7), count); else if (count > 4000) quality(ratio, Math.round(count * 0.6)); else settled = true;
        } else before = null;
      }
    }
    if ((state.playing && !story) || settling) request(); else last = 0;
  }
  function quality(r: number, n: number) {
    if (n !== count) { count = n; geo.instanceCount = n; useTheme(state.dark); }
    if (r !== ratio) { ratio = r; resize(); }
  }
  function request() { if (!raf && visible && prepared) raf = requestAnimationFrame(frame); }

  // ---- dragging (sideways only, so a finger can still scroll the page)
  let from: number | null = null;
  const down = (e: PointerEvent) => { from = e.clientX - turn * 260; canvas.setPointerCapture(e.pointerId); };
  const move = (e: PointerEvent) => { if (from !== null) { turn = Math.max(-0.8, Math.min(0.8, (e.clientX - from) / 260)); request(); } };
  const up = () => { from = null; };
  if (!story) {
    canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  }

  const sizes = new ResizeObserver(() => { resize(); request(); }); sizes.observe(canvas);
  const seen = new IntersectionObserver(([e]) => { visible = e.isIntersecting; last = 0; request(); }); seen.observe(canvas);

  if (!story) useBall(state.ball, true);
  useTheme(state.dark); resize(); advance(0, true);
  // let the graphics card prepare the shaders in the background, so the page doesn't freeze meanwhile
  const go = () => { if (gone) return; prepared = true; request(); };
  renderer.compileAsync(scene, camera).then(go, go);
  // draw the story's other balls one by one in quiet moments, so that scrolling doesn't have to wait for them
  let warm = 0, gone = false;
  const waiting = story ? [...ballIds] : [];
  const warmUp = () => { const id = waiting.shift(); if (id) { surfaceOf(id); warm = window.setTimeout(warmUp, 120); } };
  if (story) started.then(() => { if (!gone) warm = window.setTimeout(warmUp, 400); });

  return {
    started,
    set(next) {
      const { ball: b, dark, view } = next;
      const changed = !story && b && b !== state.ball;
      Object.assign(state, next);
      if (changed) useBall(b, !state.playing);
      if (dark !== undefined) useTheme(dark);
      if (view) turn = 0;
      // paused (or reduced motion): show the new state at once instead of easing into it
      if (!state.playing) advance(0, true);
      last = 0; request();
    },
    scroll(to) { t = to; if (!raf) last = 0; request(); },
    measure(frames) {
      const gl = renderer.getContext(), px = new Uint8Array(4), t = performance.now();
      for (let i = 0; i < frames; i++) { advance(1 / 60); renderer.render(scene, camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }
      return { ms: (performance.now() - t) / frames, particles: count };
    },
    destroy() {
      gone = true;
      cancelAnimationFrame(raf); clearTimeout(warm); visible = false; sizes.disconnect(); seen.disconnect();
      canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up); canvas.removeEventListener('pointercancel', up);
      drawn.forEach((d) => d.map.dispose());
      [wide, narrow, geo, airSkin, skin, lace.strap, ...laces, ...others.flatMap((o) => [o.skin, o.lace.strap]), sphere, env, renderer].forEach((x) => x.dispose()); room.dispose();
    }
  };
}
