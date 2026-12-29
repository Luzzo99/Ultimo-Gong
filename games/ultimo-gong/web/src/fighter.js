// One complete boxer: body, hair, eyes, mouthguard, gloves, boots and trunks on a rig.
import * as THREE from 'three';
import { boxerGeometry, carve, MORPHS, pushes } from './mesh.js';
import { Rig } from './rig.js';
import { bootMaterial, bootsGeometry, gloveGeometry, gloveMaterial, gloveShadow, mittGeometry, mittMaterial, shortsGeometry, shortsMaterial, trousers, trousersGeometry, worn } from './gear.js';
import { eyeGeometry, eyeMaterial, FACE_UV, groomSkin, makeHair, makeSkin, trim, wearKit } from './skin.js';
import { wearInk } from './ink.js';
import { HAND, handGeometry, windTo, wound, wrapMaterial, wrapShadow, wristOf } from './hands.js';
import { LEAST, ORDER, SHADE } from './quality.js';

const ident = new THREE.Matrix4(), m1 = new THREE.Matrix4(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), e1 = new THREE.Euler();
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
/** How thick a forearm is where the cuff of the glove sits, round its own axis: at the wrist and at the cuff's opening, in the glove's own metres
 *  (k: the size of the glove). The padding inside the cuff closes on that. */
export function forearm(geometry, J, k) {
  const p = geometry.attributes.position.array, h = J.handL, ax = v1.subVectors(J.foreL, h).normalize(), at = 0.105 * k, near = [], far = [];
  for (let i = 0; i < p.length; i += 3) {
    const x = p[i] - h.x, y = p[i + 1] - h.y, z = p[i + 2] - h.z, t = x * ax.x + y * ax.y + z * ax.z; if (t < 0 || t > at + 0.012) continue;
    const r = Math.hypot(x - ax.x * t, y - ax.y * t, z - ax.z * t); if (r < 0.07) (t < 0.025 ? near : t > at - 0.02 ? far : []).push(r);
  }
  const part = (a, f, d) => (a.length ? a.sort((m, n) => m - n)[Math.floor((a.length - 1) * f)] : d);
  return { wrist: clamp(part(near, 0.5, 0.024), 0.019, 0.032) / k, mouth: clamp(part(far, 0.35, 0.028), 0.022, 0.040) / k };
}
/** The wrist bends, the glove with it: the axis and the angle by which the cuff turns to stay round the forearm, in the glove's own space.
 *  to: where the forearm points there, from the elbow to the wrist (+Z when the wrist is straight). Up to 40 degrees the cuff follows all the
 *  way; a fist aimed farther round than a wrist can go (a hook on its target) takes the cuff only part of the way. */
export function cuffBend(to, out) {
  const a = Math.acos(clamp(to.z, -1, 1)), L = Math.hypot(to.x, to.y);
  return L > 1e-4 ? out.set(-to.y / L, to.x / L, 0, a < 0.7 ? a : Math.min(1.25, 0.7 + (a - 0.7) * 0.4)) : out.set(1, 0, 0, 0);
}

// The shadow of every animated mesh is drawn with one material of their own. With the renderer's shared one its program was looked up again
// each time an animated mesh followed a still one in the shadow pass: several times a picture, each with its heap of throwaway objects.
const SKIN_SHADOW = new THREE.MeshDepthMaterial();
/** A material whose shadow has holes: the renderer already keeps a shadow material apart for each of those. */
const cutout = (m) => m.alphaToCoverage === true || (!!(m.map || m.alphaMap) && m.alphaTest > 0) || (!!m.displacementMap && m.displacementScale !== 0);

const GUARD = '#e9e6e0'; // a gum shield like any other
/** When something of this part of a scene is drawn over whatever is already there (a sky without depth), its place in the order of drawing. */
const paintedOver = (part) => { let k = -Infinity; part.traverse((o) => { if (o.isMesh && o.material.depthTest === false && !o.material.transparent && o.material.colorWrite) k = Math.max(k, o.renderOrder); }); return k; };
/** The same piece, even if somebody has written it down twice. */
const alike = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b);

export class Fighter {
  constructor(id, look, { level = 1, hairLayers = 9, shadow = true, far = false, skin = null } = {}) {
    if (LEAST.on) { level = 0; hairLayers = Math.min(hairLayers, 3); }
    this.id = id;
    this.look = look;
    this.group = new THREE.Group();
    this.group.matrixAutoUpdate = false;
    const cut = look.clothes ? 0 : look.cut ?? 1;
    const { geometry, J, eye, height } = boxerGeometry(id, level, cut), own = look.face ? { by: look.face, at: pushes(geometry) } : null; this.own = own; if (own) carve(geometry, own.by, own.at); // his face, before anything is measured on it
    this.J = J;
    this.height = height;
    this.rig = new Rig(J);
    this.group.userData.rig = this.rig; // whoever has the scene finds the boxers that stand in it
    /** Near things are drawn before what they hide: first what he wears, then his skin, then what lies on or in it. Against the rest of the scene: see order(). */
    const layer = (o, k) => { o.userData.layer = k; o.renderOrder = ORDER.boxer + k; return o; };
    const skinned = (g, m, cast = shadow) => {
      const s = new THREE.SkinnedMesh(g, m);
      s.bindMode = THREE.DetachedBindMode;
      s.bind(this.rig.skeleton, ident);
      s.frustumCulled = false;
      s.castShadow = cast; if (!cutout(m)) s.customDepthMaterial = SKIN_SHADOW;
      s.receiveShadow = true;
      s.matrixAutoUpdate = false;
      this.group.add(s);
      return s;
    };
    const rigid = (g, m, cast = shadow, n = 0) => {
      const s = n ? new THREE.InstancedMesh(g, m, n) : new THREE.Mesh(g, m);
      s.matrixAutoUpdate = false;
      s.castShadow = cast;
      s.receiveShadow = true;
      s.frustumCulled = false;
      this.group.add(s);
      return s;
    };
    if (look.clothes) look = { ...look, clothes: { waist: J.pelvis.y + 0.06, shoulder: J.armL.x * 1.12, neck: J.neck.y + 0.022, ...look.clothes } };
    this.skinMat = skin || makeSkin(look, far); if (look.ink) wearInk(this.skinMat, look.ink, J); wearKit(this.skinMat, look, J);
    if (skin) skin.userData.u.uCut.value = skin.userData.L.cut = look.clothes ? 0 : look.cut ?? 1; // a skin handed on from another body: how far the muscles stand out is this one's
    this.body = layer(skinned(geometry, this.skinMat, shadow && !level), 0);
    this.morph = this.body.morphTargetInfluences;
    this.owned = [geometry, this.skinMat];
    const light = level ? boxerGeometry(id, 0, cut).geometry : geometry; if (own && light !== geometry) carve(light, own.by, own.at);
    if (level && shadow) { // the light mesh casts the shadow and nobody but the lamp sees it, the refined one is drawn
      const g = light.clone();
      g.morphAttributes = {};
      const sm = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false, shadowSide: THREE.FrontSide }); // cast by the side that the lamp sees: from the far side, as the renderer would, it shines through the arm on torn bits of the fold under it
      this.shade = skinned(g, sm); this.shade.receiveShadow = false; this.shade.layers.set(SHADE);
      this.owned.push(g, sm);
    }
    /** Hair on his head: made now, or the first time that a bald and shaved one lets something grow. */
    this.grow = (body) => {
      const hair = makeHair(body, this.skinMat, J, hairLayers); if (!hair) return;
      this.hair = layer(skinned(hair.geometry, hair.material, false), 0.1);
      this.hair.morphTargetInfluences = this.morph;
      this.owned.push(hair.geometry, hair.material); this.at = null; // its place in the drawing: see order()
    };
    this.grow(light); this.layers = hairLayers;
    // Face anchors measured on this very face.
    const uv = geometry.attributes.uv, pos = geometry.attributes.position, part = geometry.attributes.part;
    this.face = {};
    for (const k in FACE_UV) {
      let best = 9, at = 0;
      for (let i = 0; i < uv.count; i++) { if (part.getX(i) < 0.5) continue; const d = (uv.getX(i) - FACE_UV[k][0]) ** 2 + (uv.getY(i) - FACE_UV[k][1]) ** 2; if (d < best) { best = d; at = i; } }
      this.face[k] = new THREE.Vector3().fromBufferAttribute(pos, at).sub(J.head);
    }
    this.eyes = layer(rigid(eyeGeometry(), eyeMaterial(look.eyes), false, 2), 0.2); this.eyes.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.owned.push(this.eyes); // both in one draw
    this.sockets = [1, -1].map((s) => new THREE.Vector3(eye[0] * s, eye[1], eye[2]).sub(J.head)); this.ball = eye[3] * 0.985;
    this.mouth = rigid(mouthguard(this.face.mouth), hollow(new THREE.MeshStandardMaterial({ color: look.guard || GUARD, roughness: 0.3, vertexColors: true })), false); layer(this.mouth, 0.2);
    const gm = look.mitts ? mittMaterial : gloveMaterial, gg = look.mitts ? mittGeometry : gloveGeometry;
    this.wear = { L: worn(), R: worn() }; // how each glove sits on its arm: see gear.js
    if (look.mitts) this.rig.wrist = null; // a coach holds the pads up with his wrists bent back
    this.gloveMat = { L: gm(look.gloves, this.wear.L), R: gm(look.gloves, this.wear.R) }; // one each: they glow separately
    this.gloves = { L: layer(rigid(gg(1), this.gloveMat.L), -0.2), R: layer(rigid(gg(-1), this.gloveMat.R), -0.2) };
    this.gloveSize = 0.5 + 0.5 * (this.rig.len.handL / 0.1158);
    if (!look.mitts) { const c = (this.cuff = forearm(light, J, this.gloveSize)); for (const s of 'LR') { this.wear[s].uFit.value.set(c.wrist, c.mouth); const d = (this.gloves[s].customDepthMaterial = gloveShadow(this.wear[s])); this.owned.push(d); } }
    const bm = bootMaterial(look.boots);
    { const g = bootsGeometry(id); this.owned.push(g); this.boots = [layer(skinned(g, bm), -0.2)]; } // both in one draw
    this.trunks = layer(skinned(look.clothes ? trousersGeometry(id, light) : shortsGeometry(id), shortsMaterial(look.clothes ? trousers(look.clothes) : look.shorts)), -0.2);
    this.trunks.geometry.computeBoundingBox();
    { const b = this.trunks.geometry.boundingBox; this.skinMat.userData.u.uTrunks.value.set(b.min.y, b.max.y - 0.035); } // hidden thighs shrink a little under the cloth
    this.owned.push(bm, this.gloveMat.L, this.gloveMat.R, this.trunks.geometry, this.trunks.material, this.mouth.geometry, this.mouth.material);
    this.gaze = { x: 0, y: 0 };
    this.squash = { L: 0, R: 0 };
    this.bare = false; this.wraps = null; // the bandaged hands are made the first time they are asked for
  }

  /** What he has on his hands: 'gloves', or 'wraps' (bare fists in a bandage, its colours in look.wraps: see hands.js). The rest of him stays as it
   *  is, and this.gloves, this.gloveMat go on being what is on his hands. The first 'wraps' costs some milliseconds: ask for it while loading. */
  hands(kind) {
    const on = kind === 'wraps'; if (on === this.bare) return this; if (this.look.mitts) this.rig.wrist = on ? { free: 0.3, max: 0.6, turns: 3 } : null; // without the pads a coach has the wrists of anybody else
    if (on && !this.wraps) {
      const { look, rig, J } = this, k = rig.len.handL / HAND, at = wristOf(boxerGeometry(this.id, 0, look.clothes ? 0 : look.cut ?? 1).geometry, J, rig.gloveL, k), W = (this.wraps = { k, wear: { L: wound(), R: wound() }, geo: {}, mat: {}, shadow: {} });
      for (const s of 'LR') { W.geo[s] = handGeometry(s === 'L' ? 1 : -1, at); W.mat[s] = wrapMaterial(look.wraps, this.skinMat, W.wear[s]); W.shadow[s] = wrapShadow(W.wear[s]); this.owned.push(W.geo[s], W.mat[s], W.shadow[s]); }
    }
    if (on) { const g = this.gloves; this.leather = { k: this.gloveSize, wear: this.wear, geo: { L: g.L.geometry, R: g.R.geometry }, mat: this.gloveMat, shadow: { L: g.L.customDepthMaterial, R: g.R.customDepthMaterial } }; }
    const H = on ? this.wraps : this.leather; this.bare = on; this.gloveSize = H.k; this.wear = H.wear; this.gloveMat = H.mat;
    for (const s of 'LR') Object.assign(this.gloves[s], { geometry: H.geo[s], material: H.mat[s], customDepthMaterial: H.shadow[s] });
    return this;
  }

  /**
   * Another haircut, colour of hair or beard, on the same head and with the same material: see groomSkin. The same hair again costs nothing, a colour only the picture of the head;
   * a cut makes the shells again too. It takes a good part of a tenth of a second on a phone: to be asked for something that has been chosen, not for every line that goes by.
   */
  groom(look) {
    const was = this.look, cut = (l) => JSON.stringify([l.hair.style, l.hair.len, l.beard]), key = (l) => JSON.stringify([l.hair, l.beard, l.browCol]); if (key(look) === key(was)) return false;
    groomSkin(this.skinMat, look); if (!this.body0) { this.body0 = boxerGeometry(this.id, 0, look.clothes ? 0 : look.cut ?? 1).geometry; if (this.own) carve(this.body0, this.own.by, this.own.at); }
    if (!this.hair) this.grow(this.body0); else {
      const old = this.hair.geometry, now = trim(this.hair, this.body0, this.skinMat, this.J, this.layers, cut(look) !== cut(was)); if (now !== old) this.hair.visible = !!now;
      if (now && now !== old) { this.owned[this.owned.indexOf(old)] = now; this.hair.geometry = now; old.dispose(); }
    }
    return true;
  }

  /** New clothes on the same body, and what goes with them: gloves, trunks, boots, bandages, gum shield, hair and beard, a drawing on the skin. Only what is not the same is done again. */
  dress(look) {
    if (look === this.look) return;
    const bare = this.bare; this.hands('gloves');
    const was = this.look, swap = (old, now) => { const i = this.owned.indexOf(old); if (i >= 0) this.owned[i] = now; old.dispose(); return now; };
    if (!alike(look.gloves, was.gloves)) for (const s of 'LR') this.gloves[s].material = this.gloveMat[s] = swap(this.gloveMat[s], (look.mitts ? mittMaterial : gloveMaterial)(look.gloves, this.wear[s]));
    if (!alike(look.shorts, was.shorts) && !look.clothes) { const old = this.trunks.material, t = old.userData.u.uCloth.value; this.trunks.material = swap(old, shortsMaterial(look.shorts)); t.dispose(); }
    if (!alike(look.boots, was.boots)) { const m = swap(this.boots[0].material, bootMaterial(look.boots)); for (const b of this.boots) b.material = m; }
    if (this.wraps && !alike(look.wraps, was.wraps)) for (const s of 'LR') this.wraps.mat[s] = swap(this.wraps.mat[s], wrapMaterial(look.wraps, this.skinMat, this.wraps.wear[s]));
    if (look.guard !== was.guard) this.mouth.material.color.set(look.guard || GUARD);
    if ((look.ink || '') !== (was.ink || '')) wearInk(this.skinMat, look.ink, this.J);
    if (!alike(look.socks, was.socks) || !alike(look.band, was.band)) wearKit(this.skinMat, look, this.J);
    if (look.hair && !look.clothes) this.groom(look);
    this.look = look; if (bare) this.hands('wraps');
  }

  set(name, w) { this.morph[MORPHS.indexOf(name)] = w; }
  /** Tension of the muscles of his left and right side: 0 at rest, 1 flexed. */
  flex(l, r) { this.skinMat.userData.u.uFlex.value.set(l, r); }
  /** The cloth of the trunks left behind by the hips, in metres. */
  swing(v) { this.trunks.material.userData.u.uSway.value.set(v.x, v.y, v.z, Math.min(0.012, Math.hypot(v.x, v.y, v.z) * 0.3)); }

  /** What stands close to his skin and takes light from it: his fists, forearms and head, and the nearest fist of whoever is in front of him. x, y, z in the world, w how thick. */
  near() {
    const N = this.skinMat.userData.u.uNear.value, r = this.rig, k = r.scale, P = this.group.parent, bare = this.bare ? 0.05 : 0.088 * this.gloveSize; let n = 0, best = 1, next = 1; N[5].w = 0;
    for (const s of 'LR') { v1.copy(r.p['hand' + s]).lerp(r.anchor['fist' + s], 0.62); N[n++].set(v1.x, v1.y, v1.z, bare); v1.copy(r.p['fore' + s]).lerp(r.p['hand' + s], 0.45); N[n++].set(v1.x, v1.y, v1.z, 0.052 * k); }
    v1.copy(r.anchor.head); N[4].set(v1.x, v1.y, v1.z, 0.098 * k);
    if (P) for (const o of P.children) { const q = o.userData.rig; if (!q || q === r) continue; for (const s of 'LR') { v1.copy(q.p['hand' + s]).lerp(q.anchor['fist' + s], 0.62); const d = v1.distanceTo(r.anchor.head); if (d < best) { next = best; best = d; N[5].set(v1.x, v1.y, v1.z, 0); } else if (d < next) next = d; } }
    N[5].w = 0.085 * Math.min(1, (next - best) * 8); // it fades out before the other fist becomes the nearest one: nothing jumps from one to the other
  }

  /** Boxers are drawn before the hall that they hide, unless the place has a sky that is painted over whatever is there: then after that. */
  order() {
    const P = this.group.parent; let at = ORDER.boxer; if (P) for (const o of P.children) { const k = (o.userData.sky ??= paintedOver(o)); if (k >= at && o.visible) at = k + 1; }
    if (at === this.at) return; this.at = at; for (const o of this.group.children) if (o.userData.layer !== undefined) o.renderOrder = at + o.userData.layer;
  }

  /** Pushes the solved rig into every mesh. */
  sync() {
    const r = this.rig.commit(), hp = r.p.head, hq = r.q.head;
    q1.setFromEuler(e1.set(this.gaze.x, this.gaze.y, 0)).premultiply(hq); v2.setScalar(this.ball);
    for (let i = 0; i < 2; i++) this.eyes.setMatrixAt(i, m1.compose(v1.copy(this.sockets[i]).applyQuaternion(hq).add(hp), q1, v2));
    this.eyes.instanceMatrix.needsUpdate = true; this.order(); this.near();
    this.mouth.matrix.compose(hp, hq, v2.setScalar(1));
    this.mouth.matrixWorld.copy(this.mouth.matrix);
    for (const s of ['L', 'R']) {
      const g = this.gloves[s], k = this.gloveSize, sq = this.squash[s];
      q1.copy(r.q['hand' + s]).multiply(r['glove' + s]);
      g.matrix.compose(r.p['hand' + s], q1, v2.set(k * (1 + sq * 0.5), k * (1 + sq * 0.5), k * (1 - sq)));
      g.matrixWorld.copy(g.matrix);
      if (this.bare) windTo(this.wear[s], q1, r['glove' + s], r.q['twi' + s], r.q['fore' + s]);
      else cuffBend(v1.subVectors(r.p['hand' + s], r.p['fore' + s]).normalize().applyQuaternion(q2.copy(q1).invert()), this.wear[s].uBend.value);
    }
  }

  /** Gives its painted skin to the body that takes its place (see Cast.reshape): painting it is most of what a boxer costs to make. */
  handOver() { this.given = true; this.owned.splice(this.owned.indexOf(this.skinMat), 1); return { mat: this.skinMat, look: this.look }; }

  dispose() {
    for (const o of this.owned) o.dispose();
    if (!this.given) for (const k of ['uHead', 'uDmg']) this.skinMat.userData.u[k].value.dispose();
    this.trunks.material.userData.u.uCloth.value.dispose();
    if (this.hair) this.hair.material.userData.u.uHair.value.dispose();
    this.rig.skeleton.dispose();
    this.group.removeFromParent();
  }
}

/** Nothing shines in the dark behind a gum shield: there it is a metal as black as it is, which gives back no lamp. */
const hollow = (m) => { m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <metalnessmap_fragment>', 'float metalnessFactor = 1.0 - step(0.2, vColor.r);').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vColor.r < 0.2 ? 1.0 : roughness;'); }; m.customProgramCacheKey = () => 'mouth'; return m; };
/** Curved gum shield just behind the lips and the dark hollow behind it, in head space. */
function mouthguard(at) {
  const g = new THREE.BufferGeometry(), P = [], C = [], I = [], n = 14;
  const strip = (rows, w, col) => {
    const o = P.length / 3;
    for (const [dy, dz, wide = w, lit = 1] of rows) for (let i = 0; i <= n; i++) { const x = (i / n - 0.5) * wide, k = lit < 1 ? lit * (i % 2 ? 0.68 : 1) * (1 - 0.35 * (2 * i / n - 1) ** 2) : 1; P.push(x, at.y + dy, at.z - 0.0085 + dz - x * x * 20); C.push(...col.map((c) => c * k)); }
    for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < n; i++) { const a = o + r * (n + 1) + i, b = a + n + 1; I.push(a, a + 1, b + 1, a, b + 1, b); }
  };
  strip([[-0.0085, 0.0, 0.05, 0.50], [-0.0060, 0.0022, 0.05, 0.74], [-0.0005, 0.0022, 0.05, 0.66], [0.0085, 0.0, 0.05, 0.46]], 0.05, [1, 1, 1]); // the prints of the teeth, and the shadow of the lip on it: never under the 0.2 of hollow()
  strip([[-0.032, -0.020, 0.024], [-0.022, -0.012, 0.044], [-0.012, -0.008, 0.054], [0.012, -0.006]], 0.054, [0.05, 0.008, 0.01]); // as deep as a mouth opens and no more: it draws back and narrows as it goes down, or it comes out under a small chin
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}
