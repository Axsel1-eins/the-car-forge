/* Die große Grafik, gebaut auf three.js: WebGPU, und wo es das nicht gibt, WebGL2.
   Gleiche Anschlüsse wie der einfache Zeichner in bild.js: netz(), setzeLinie(), groesse(), zeichne().
   Vier Stufen; die Physik ist in allen gleich, nur das Bild ändert sich. */
import * as T from 'three/webgpu';
import { Fn, atan, attribute, abs, normalLocal, step, distance, cameraPosition, cameraViewMatrix, clamp, dot, exp, float, floor, fog, fract, length, max, mix, mrt, normalView, normalWorld, normalWorldGeometry, normalize, output, pass, positionLocal, positionWorld, pow, reflect, renderOutput, screenUV, smoothstep, sin, texture, time, uniform, uniformArray, vec2, vec3, vec4, velocity, builtinAOContext, packNormalToRGB, unpackRGBToNormal, sample } from 'three/tsl';
import { CSMShadowNode } from 'three/addons/csm/CSMShadowNode.js'; import { taau } from 'three/addons/tsl/display/TAAUNode.js'; import { ao } from 'three/addons/tsl/display/GTAONode.js'; import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { STOFF } from './modelle.js'; import * as Muster from './texturen.js'; import { LACKFELD, lackiere, flanke } from './wagen.js';

/* masse: Bildpunkte je Seite im Verhältnis zum Schirm, schatten: Kantenlänge und Zahl der Stufen, ao: Umgebungsschatten */
export const STUFEN3 = [
  { name: 'Einfach', masse: .8, schatten: 1024, felder: 1, weit: 60, glatt: 0, ao: false, taau: false, glanz: false },
  { name: 'Mittel', masse: 1, schatten: 2048, felder: 2, weit: 110, glatt: 4, ao: false, taau: false, glanz: false },
  { name: 'Schön', masse: 1, schatten: 2048, felder: 3, weit: 190, glatt: 4, ao: true, taau: false, glanz: true },
  { name: 'Ultra', masse: 1, schatten: 4096, felder: 3, weit: 260, glatt: 4, ao: true, taau: false, glanz: true }
];
const F = (r, g, b) => new T.Color().setRGB(r, g, b, T.LinearSRGBColorSpace);
/* Tageszeiten: Richtung zur Lichtquelle, Farben von Himmel, Dunst und Wolken, Helligkeit des Bildes */
export const ZEITEN = {
  tag: { sonne: [-.45, .62, -.42], licht: F(1, .93, .82), stark: 5.2, zenit: F(.10, .27, .66), rand: F(.52, .69, .90), schein: F(1, .86, .62), wolke: F(1.25, 1.24, 1.22), unten: F(.52, .58, .68), decke: .50, stern: 0, umgebung: .72, belichtung: .86, dunst: 3400 },
  abend: { sonne: [-.80, .17, -.50], licht: F(1, .58, .28), stark: 4.6, zenit: F(.09, .15, .38), rand: F(.92, .50, .27), schein: F(1.5, .62, .20), wolke: F(1.6, .82, .46), unten: F(.30, .24, .34), decke: .46, stern: .1, umgebung: 1, belichtung: 1.0, dunst: 2600 },
  nacht: { sonne: [-.30, .88, .36], licht: F(.92, .97, 1), stark: 3.6, zenit: F(.0035, .006, .016), rand: F(.020, .026, .044), schein: F(.02, .024, .03), wolke: F(.03, .034, .045), unten: F(.012, .014, .02), decke: .42, stern: 1, umgebung: 5, belichtung: 1.0, dunst: 1900 }
};

export class Grafik {
  static async start(cv, { stufe = 2, webgl = false, zeitlich = false } = {}) { const g = new Grafik(cv, stufe, webgl); g.mitZeit = zeitlich; await g.R.init(); g.webgpu = !!g.R.backend.isWebGPUBackend; g.aufbau(); return g; }
  constructor(cv, stufe, webgl) {
    this.cv = cv; this.mass = 1; this.stufe = stufe; this.dreiecke = 0; this.linieN = 0; this.zeit = 'tag';
    this.R = new T.WebGPURenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance', forceWebGL: webgl, reversedDepthBuffer: true }); this.R.shadowMap.enabled = true; this.R.shadowMap.type = T.PCFShadowMap; this.R.toneMapping = T.NeutralToneMapping; this.R.info.autoReset = false;
  }
  bild({ n, d }, kanal = T.RGBAFormat) { const t = new T.DataTexture(d, n, n, kanal, T.UnsignedByteType); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = this.stufe > 1 ? 16 : this.stufe ? 8 : 4; t.needsUpdate = true; return t; }

  aufbau() {
    this.szene = new T.Scene(); this.kam = new T.PerspectiveCamera(52, 1, .1, 7000); this.kam.matrixAutoUpdate = true; const u = this.u = { sonne: uniform(new T.Vector3(0, 1, 0)), zenit: uniform(F(0, 0, 0)), rand: uniform(F(0, 0, 0)), schein: uniform(F(0, 0, 0)), wolke: uniform(F(0, 0, 0)), unten: uniform(F(0, 0, 0)), decke: uniform(.5), stern: uniform(0), dunst: uniform(3000), nass: uniform(0), nacht: uniform(0), glut: uniform(0), flecken: uniformArray(Array.from({ length: 4 }, () => new T.Vector4(0, 0, 0, 1))), licht: uniform(F(1, 1, 1)), lack: uniform(F(1, 0, 0)), wisch: uniform(0), hitze: uniform(0), feld: uniform(new T.Vector3(0, 0, 1)) };
    this.t = { rausch: this.bild(Muster.rauschen()), asphalt: this.bild(Muster.asphalt(this.stufe ? 1024 : 512)), rasen: this.bild(Muster.rasen()), kies: this.bild(Muster.kies()), karbon: this.bild(Muster.karbon()), licht: this.bild({ n: 4, d: new Uint8Array(16).fill(255) }, T.RedFormat) };
    /* ---- Himmel: Verlauf, Sonnenschein, Wolken mit heller Seite zur Sonne, nachts Sterne ---- */
    const verlauf = d => { const h = max(d.y, 0), s = max(dot(d, u.sonne), 0), c = mix(u.rand, u.zenit, pow(h, .42)); return c.add(u.schein.mul(pow(s, 6).mul(.10).add(pow(s, 90).mul(.35)).add(exp(h.mul(-7)).mul(pow(s, 3)).mul(.35)))); };
    this.himmel = Fn(([d, scheibe]) => {
      const c = verlauf(d).toVar(), q = d.xz.div(max(d.y, .02).add(.10)), w = p => { const a = texture(this.t.rausch, p.mul(.055)), b = texture(this.t.rausch, p.mul(.21).add(.37)); return a.r.mul(.62).add(b.b.mul(.27)).add(texture(this.t.rausch, p.mul(.83)).g.mul(.11)); }, n = w(q), m = w(q.add(u.sonne.xz.mul(.22))), dicht = smoothstep(u.decke, u.decke.add(.20), n), hell = clamp(n.sub(m).mul(3.2).add(.62), 0, 1), s = max(dot(d, u.sonne), 0);
      c.assign(mix(c, mix(u.unten, u.wolke, hell).add(u.schein.mul(pow(s, 10)).mul(.5)), dicht.mul(smoothstep(.015, .16, d.y)).mul(.92)));
      const g = d.mul(230), z = fract(sin(dot(floor(g), vec3(12.99, 78.23, 37.72))).mul(43758.55)); c.addAssign(vec3(.9, .95, 1).mul(smoothstep(.9975, 1, z)).mul(smoothstep(.5, .1, length(fract(g).sub(.5)))).mul(u.stern).mul(dicht.oneMinus()).mul(smoothstep(.02, .2, d.y)).mul(1.4));
      c.addAssign(u.schein.mul(smoothstep(.99990, .99996, s)).mul(60).mul(scheibe).mul(dicht.mul(.9).oneMinus()).mul(u.nacht.oneMinus())); return mix(c, u.rand.mul(.45).add(u.unten.mul(.12)), smoothstep(0, -.05, d.y));
    });
    const kugel = new T.Mesh(new T.SphereGeometry(6000, 48, 24), new T.MeshBasicNodeMaterial({ side: T.BackSide, depthWrite: false, fog: false })); kugel.material.colorNode = vec4(this.himmel(normalize(positionWorld.sub(cameraPosition)), float(1)), 1); kugel.frustumCulled = false; kugel.renderOrder = 9; this.kugel = kugel; this.szene.add(kugel);
    const probe = new T.Mesh(new T.SphereGeometry(50, 48, 24), new T.MeshBasicNodeMaterial({ side: T.BackSide })); probe.material.colorNode = vec4(this.himmel(normalize(positionLocal), float(0)), 1); this.probe = new T.Scene(); this.probe.add(probe);
    { const v = positionWorld.sub(cameraPosition), l = length(v), d = v.div(l), dichte = pow(l.div(u.dunst), 1.35).mul(exp(max(positionWorld.y.sub(30), 0).mul(-.006))); this.szene.fogNode = fog(verlauf(normalize(vec3(d.x, max(d.y, 0).add(.03), d.z))), exp(dichte.negate()).oneMinus()); }

    /* ---- Sonne oder Flutlicht mit Schatten in mehreren Feldern ---- */
    const l = this.sonne = new T.DirectionalLight(0xffffff, 1); l.castShadow = true; const st = STUFEN3[this.stufe]; l.shadow.mapSize.set(st.schatten, st.schatten); l.shadow.camera.near = .5; l.shadow.camera.far = 900; l.shadow.bias = -.00006; l.shadow.normalBias = .02; l.shadow.radius = 2.2;
    l.colorNode = u.licht.mul(mix(float(1), texture(this.t.licht, positionWorld.xz.sub(u.feld.xy).div(u.feld.z)).r.mul(1.15).add(.02), u.nacht)); this.karte = l.colorNode; this.szene.add(l, l.target);
    if (st.felder > 1) { this.felder = new CSMShadowNode(l, { cascades: st.felder, maxFar: st.weit, mode: 'practical', lightMargin: 220 }); this.felder.fade = true; l.shadow.shadowNode = this.felder; } else { const k = l.shadow.camera; k.left = k.bottom = -st.weit / 2; k.right = k.top = st.weit / 2; }
    this.stoffe(); this.setzeZeit(this.zeit, 0); this.kette();
    this.linieG = new T.BufferGeometry(); this.linieG.setAttribute('position', new T.BufferAttribute(new Float32Array(46 * 6 * 3), 3).setUsage(T.DynamicDrawUsage)); this.linieG.setAttribute('wert', new T.BufferAttribute(new Float32Array(46 * 6), 1).setUsage(T.DynamicDrawUsage)); const m = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, fog: false }), w = attribute('wert', 'float'); m.colorNode = vec4(mix(mix(vec3(1, .60, .02), vec3(.02, .62, .10), clamp(w, 0, 1)), vec3(1, .03, .01), smoothstep(-.01, -.5, w)), .6); this.linie = new T.Mesh(this.linieG, m); this.linie.frustumCulled = false; this.linie.visible = false; this.szene.add(this.linie);
  }

  /* ---- Stoffe ---- Farbe kommt aus dem Netz, Oberfläche aus den Bildern */
  stoffe() {
    const { u, t } = this, farb = attribute('color', 'vec3'), xz = positionWorld.xz, M = this.M = [], ist = this.stufe > 0, zur = n => cameraViewMatrix.transformDirection(n), gross = texture(t.rausch, xz.div(83)), mittel = texture(t.rausch, xz.div(17.3)), beule = (b, k) => normalize(normalWorld.add(vec3(b.g.sub(.5).mul(k), 0, b.b.sub(.5).mul(k))));
    let schatten = float(1); for (let i = 0; i < 4; i++) { const f = u.flecken.element(i), d = xz.sub(f.xy); schatten = schatten.mul(f.z.mul(exp(dot(d, d).div(f.w).negate())).oneMinus()); }
    { const a = texture(t.asphalt, xz.div(2.4)), b = texture(t.asphalt, xz.div(5.37).add(.31)), m = new T.MeshStandardNodeMaterial(), pf = smoothstep(.50, .66, mittel.g.mul(.55).add(gross.b.mul(.45))).mul(u.nass), feucht = u.nass.mul(.75).add(pf.mul(.25)); m.colorNode = farb.mul(a.r.mul(.72).add(b.r.mul(.34)).add(.56)).mul(gross.r.mul(.34).add(mittel.b.mul(.30)).add(.68)).mul(feucht.mul(.52).oneMinus()); m.roughnessNode = mix(a.a.mul(.95).add(.08), mix(float(.34), float(.035), pf), u.nass); m.normalNode = zur(normalize(mix(beule(a, float(.55)), normalWorld, max(pf, u.nass.mul(.45))))); m.metalnessNode = float(0); m.aoNode = schatten; M[STOFF.asphalt] = m; }
    { const a = texture(t.rasen, xz.div(1.7)), b = texture(t.rasen, xz.div(6.1).add(.4)), m = new T.MeshStandardNodeMaterial(), nah = exp(length(positionWorld.sub(cameraPosition)).div(-60)); m.colorNode = farb.mul(mix(b.r.mul(1.6).add(.45), a.r.mul(2.1).add(.18), nah.mul(.75).add(.1))).mul(gross.r.mul(.7).add(mittel.g.mul(.4)).add(.48)).mul(vec3(gross.g.mul(.28).add(.88), 1, .92)); m.roughnessNode = mix(float(.92), float(.6), u.nass); m.normalNode = zur(beule(a, nah.mul(1.4).add(.15))); m.aoNode = schatten; M[STOFF.wiese] = m; }
    { const a = texture(t.kies, xz.div(1.1)), m = new T.MeshStandardNodeMaterial(); m.colorNode = farb.mul(a.r.mul(1.5).add(.25)).mul(mittel.r.mul(.4).add(.8)).mul(u.nass.mul(.35).oneMinus()); m.roughnessNode = float(.93); m.normalNode = zur(beule(a, float(1.6))); m.aoNode = schatten; M[STOFF.kies] = m; }
    { const m = new T.MeshStandardNodeMaterial(); m.colorNode = farb.mul(mittel.r.mul(.22).add(.86)).mul(u.nass.mul(.25).oneMinus()); m.roughnessNode = mix(float(.72), float(.28), u.nass); m.aoNode = schatten; M[STOFF.matt] = m; }
    { const m = ist ? new T.MeshPhysicalNodeMaterial() : new T.MeshStandardNodeMaterial(); m.colorNode = farb; m.roughnessNode = float(ist ? .42 : .16); m.metalnessNode = float(.12); if (ist) { m.clearcoatNode = float(1); m.clearcoatRoughnessNode = float(.035); } m.envMapIntensity = 1; M[STOFF.lack] = m; }
    { const m = ist ? new T.MeshPhysicalNodeMaterial() : new T.MeshStandardNodeMaterial(), p = positionLocal, a = texture(t.karbon, vec2(p.x.add(p.y.mul(.7)), p.z.add(p.y.mul(.7))).mul(7.5)); m.colorNode = farb.mul(a.r.mul(2.1).add(.15)); m.roughnessNode = float(.42); m.aoNode = mix(float(.22), float(1), smoothstep(.02, .42, p.y)); if (ist) { m.clearcoatNode = float(.55); m.clearcoatRoughnessNode = float(.08); } M[STOFF.karbon] = m; }
    { const m = new T.MeshStandardNodeMaterial(); m.colorNode = farb; m.roughnessNode = float(.78); M[STOFF.gummi] = m; }
    { const m = new T.MeshStandardNodeMaterial(); m.colorNode = farb; m.roughnessNode = float(.28); m.metalnessNode = float(.95); M[STOFF.metall] = m; }
    { const m = new T.MeshStandardNodeMaterial(); m.colorNode = farb.mul(.3); m.emissiveNode = farb.mul(u.glut.mul(9).add(1.2)); M[STOFF.licht] = m; }
  }
  /* Lackierung und Reifenschrift: einmal gemalt, hier nach Ort und Richtung der Fläche aufgelegt */
  wagenStoffe(farben, anstrich, helm) {
    const { u, M } = this, farb = attribute('color', 'vec3'), fein = this.stufe > 0, p = positionLocal, n = normalLocal, bild = (c, wieder) => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = fein ? 16 : 4; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; if (wieder) t.wrapS = T.RepeatWrapping; return t; }, lackart = (rauh, metall = .12) => { const m = fein ? new T.MeshPhysicalNodeMaterial() : new T.MeshStandardNodeMaterial(); m.roughnessNode = float(fein ? rauh : rauh * .4); m.metalnessNode = float(metall); if (fein) { m.clearcoatNode = float(1); m.clearcoatRoughnessNode = float(.03); } return m; };
    u.lack.value.copy(F(...farben.lack)); const { x0, x1, hoch, breit } = LACKFELD, L = x1 - x0, G = 2 * hoch + breit, b = bild(lackiere(document.createElement('canvas'), anstrich, fein ? 4096 : 2048)); b.flipY = false;
    { const links = vec2(float(x1).sub(p.x).div(L), float(hoch).sub(p.y).div(G)), rechts = vec2(p.x.sub(x0).div(L), float(2 * hoch).sub(p.y).div(G)), oben = vec2(p.x.sub(x0).div(L), p.z.add(breit / 2 + 2 * hoch).div(G)), seite = abs(n.z).greaterThan(abs(n.y).mul(1.15)), ort = seite.select(n.z.lessThan(0).select(links, rechts), oben), m = lackart(.40, .10); m.aoNode = mix(float(.45), float(1), smoothstep(.02, .30, p.y)); const c = texture(b, ort).rgb, unten = smoothstep(-.45, -.7, n.y); m.colorNode = mix(mix(farb, c, step(distance(farb, u.lack), .03)), vec3(.012, .012, .014), unten); M[STOFF.lackiert] = m; }
    { const f = bild(flanke(document.createElement('canvas')), true), m = new T.MeshStandardNodeMaterial(), r = length(p.xy), w = atan(p.y, p.x).div(-2 * Math.PI), v = r.sub(.262).div(.062), k = texture(this.t.kies, vec2(w.mul(18), p.z.mul(9))).r; let s = vec4(0); for (let i = 0; i < 6; i++) s = s.add(texture(f, vec2(w.add(u.wisch.mul((i + .5) / 6 - .5)), v)).div(6)); const da = step(.7, abs(n.z)).mul(step(0, v)).mul(step(v, 1)), lauf = smoothstep(.75, .95, abs(n.z).oneMinus()); m.colorNode = mix(farb.mul(mix(float(1), k.mul(1.3).add(.55), lauf)), s.rgb.div(max(s.a, .01)), s.a.mul(da).mul(.92)); m.roughnessNode = mix(float(.55), float(.88), lauf); M[STOFF.reifen] = m; }
    { const m = new T.MeshStandardNodeMaterial(); m.colorNode = farb; m.roughnessNode = float(.03); m.metalnessNode = float(1); M[STOFF.spiegel] = m; }
    { const m = new T.MeshStandardNodeMaterial(); m.colorNode = farb.mul(texture(this.t.karbon, vec2(p.x.add(p.y), p.z.add(p.y)).mul(14)).r.mul(.5).add(.75)); m.roughnessNode = float(.9); M[STOFF.stoff] = m; }
    { const m = lackart(.3, .1), y = p.y.sub(helm[1]), x = p.x.sub(helm[0]), z = abs(p.z), band = (a, b, k) => smoothstep(k - .003, k, a).mul(smoothstep(b + .003, b, a)), schraeg = y.sub(x.mul(.45)); m.colorNode = mix(mix(mix(farb, vec3(.012, .014, .02), smoothstep(-.036, -.040, schraeg)), vec3(.85, .84, .80), smoothstep(-.036, -.033, schraeg).mul(smoothstep(-.020, -.023, schraeg))), u.lack, smoothstep(.030, .027, z).mul(step(.02, y))); M[STOFF.helm] = m; }
    { const m = lackart(.12, .85); m.colorNode = mix(vec3(.05, .02, .01), vec3(.75, .28, .05), smoothstep(-.09, .06, p.y.sub(helm[1]))); M[STOFF.visier] = m; }
    { const m = new T.MeshStandardNodeMaterial(), r = length(p.xy); m.colorNode = farb.mul(step(.5, fract(atan(p.y, p.x).mul(9).add(r.mul(30)))).mul(.12).add(.88)); m.roughnessNode = float(.45); m.metalnessNode = float(.3); m.emissiveNode = vec3(1, .16, .015).mul(u.hitze.mul(u.hitze).mul(5)); M[STOFF.scheibe] = m; }
    { const m = new T.MeshBasicNodeMaterial(); m.colorNode = farb; M[STOFF.schirm] = m; }
  }
  setzeSchirm(cv) { const t = this.schirm = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.flipY = false; const p = positionLocal, m = this.M[STOFF.schirm]; m.colorNode = texture(t, vec2(p.z.add(.048).div(.096), float(.052).sub(p.y).div(.048))).mul(1.3); m.needsUpdate = true; }
  /* Tageszeit und Nässe setzen; der Himmel wird dabei neu in die Umgebung gespiegelt */
  setzeZeit(z, nass = this.u.nass.value) {
    const o = ZEITEN[z] || ZEITEN.tag, u = this.u; this.zeit = z; u.sonne.value.set(...o.sonne).normalize(); for (const k of ['zenit', 'rand', 'schein', 'wolke', 'unten']) u[k].value.copy(o[k]); u.licht.value.copy(o.licht).multiplyScalar(o.stark); u.decke.value = o.decke; u.stern.value = o.stern; u.dunst.value = o.dunst; u.nacht.value = z === 'nacht' ? 1 : 0; u.nass.value = nass;
    if (nass > .5 && z !== 'nacht') { u.decke.value = .30; u.licht.value.multiplyScalar(.55); u.wolke.value.multiplyScalar(.72); u.dunst.value *= .6; }
    this.R.toneMappingExposure = o.belichtung; this.szene.environmentIntensity = o.umgebung; const P = this.P || (this.P = new T.PMREMGenerator(this.R)), alt = this.umgebung; this.umgebung = P.fromScene(this.probe, 0, .1, 100); this.szene.environment = this.umgebung.texture; alt?.dispose();
  }
  setzeMasten(masten, feld) { const t = this.bild(Muster.lichtkarte(masten, feld), T.RedFormat); t.wrapS = t.wrapT = T.ClampToEdgeWrapping; this.t.licht.dispose(); this.t.licht = t; this.u.feld.value.set(...feld); this.sonne.colorNode = this.u.licht.mul(mix(float(1), texture(t, positionWorld.xz.sub(this.u.feld.xy).div(this.u.feld.z)).r.mul(1.15).add(.02), this.u.nacht)); }

  /* ---- Bildkette: Tiefe und Normalen, Umgebungsschatten, Szene, zeitliches Hochrechnen, Leuchten ---- */
  kette() {
    const st = STUFEN3[this.stufe], zeitlich = this.mitZeit && st.ao, P = this.pipeline = new T.RenderPipeline(this.R), { szene, kam } = this; let bild;
    const haupt = pass(szene, kam, { samples: zeitlich ? 0 : st.glatt }); this.paesse = [haupt];
    if (st.ao) {
      const vor = pass(szene, kam); vor.transparent = false; vor.setMRT(mrt(zeitlich ? { output: packNormalToRGB(normalView), velocity } : { output: packNormalToRGB(normalView) })); const tempo = zeitlich && vor.getTextureNode('velocity'); vor.getTexture('output').type = T.UnsignedByteType; this.paesse.unshift(vor); const n = vor.getTextureNode(), tiefe = vor.getTextureNode('depth'), nor = sample(q => unpackRGBToNormal(n.sample(q))), a = this.ao = ao(tiefe, nor, kam); a.resolutionScale = this.stufe > 2 ? 1 : .5; a.radius.value = .7; a.scale.value = 1.15; a.samples.value = this.stufe > 2 ? 12 : 8; a.useTemporalFiltering = zeitlich; const at = a.getTextureNode(), px = vec2(1).div(vec2(at.size())), nimm = (x, y) => at.sample(screenUV.add(px.mul(vec2(x, y)))).r; haupt.contextNode = builtinAOContext(zeitlich ? at.sample(screenUV).r : nimm(-1, -1).add(nimm(1, -1)).add(nimm(-1, 1)).add(nimm(1, 1)).mul(.25));      // vier Proben mitteln genau das 4×4-Muster weg
      for (const p of this.paesse) p.setResolutionScale(zeitlich ? .8 : st.masse); bild = zeitlich ? this.zeitlich = taau(haupt, tiefe, tempo, kam) : haupt;
    } else { haupt.setResolutionScale(st.masse); bild = haupt; }
    if (st.glanz) { this.leuchten = bloom(bild, .10, .5, 1.1); bild = bild.add(this.leuchten); } P.outputNode = bild;
  }

  /* Netz auf die Grafikkarte: nach Stoff getrennt und in Felder geteilt, damit nur Sichtbares gezeichnet wird */
  netz(o, zelle = 0, beidseitig = false) {
    const { v, i: I } = o, m = new Map(), teile = []; for (let i = 0; i < I.length; i += 3) { const p = I[i] * 10, s = v[p + 9], k = zelle ? s + ',' + Math.floor(v[p] / zelle) + ',' + Math.floor(v[p + 2] / zelle) : s; let l = m.get(k); if (!l) m.set(k, l = { s, l: [] }); l.l.push(I[i], I[i + 1], I[i + 2]); }
    for (const { s, l } of m.values()) { const neu = new Map(), P = [], N = [], C = [], J = new Uint32Array(l.length); l.forEach((q, i) => { let k = neu.get(q); if (k === undefined) { neu.set(q, k = P.length / 3); const p = q * 10; P.push(v[p], v[p + 1], v[p + 2]); N.push(v[p + 3], v[p + 4], v[p + 5]); C.push(v[p + 6], v[p + 7], v[p + 8]); } J[i] = k; }); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(N), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(C), 3)); g.setIndex(new T.BufferAttribute(J, 1)); g.computeBoundingSphere(); teile.push({ g, s }); }
    return { teile, fest: !!zelle, beidseitig, kopien: [] };
  }
  kopie(netz, nr, wirft) { let q = netz.kopien[nr]; if (!q) { q = new T.Group(); q.matrixAutoUpdate = false; for (const { g, s } of netz.teile) { const m = new T.Mesh(g, this.M[s]); m.castShadow = wirft; m.receiveShadow = s !== STOFF.licht; m.matrixAutoUpdate = false; q.add(m); } netz.kopien[nr] = q; this.szene.add(q); } return q; }
  setzeLinie(P) { const n = P.length / 4, p = this.linieG.attributes.position, w = this.linieG.attributes.wert; for (let i = 0; i < n; i++) { p.setXYZ(i, P[i * 4], P[i * 4 + 1], P[i * 4 + 2]); w.setX(i, P[i * 4 + 3]); } p.needsUpdate = w.needsUpdate = true; this.linieG.setDrawRange(0, n); this.linieN = n; }
  groesse(dpr) { const c = this.cv, w = Math.max(1, c.clientWidth), h = Math.max(1, c.clientHeight), d = dpr * this.mass; if (this.gr !== w + ',' + h + ',' + d) { this.gr = w + ',' + h + ',' + d; this.R.setPixelRatio(d); this.R.setSize(w, h, false); this.kam.aspect = w / h; this.kam.updateProjectionMatrix(); this.felder?.updateFrustums?.(); } }
  zeichne(dinge, k, mitte, flecken, glut = 0) {
    const c = this.kam, zahl = new Map(); for (const d of dinge) { const nr = zahl.get(d.netz) || 0; zahl.set(d.netz, nr + 1); const q = this.kopie(d.netz, nr, !!d.wirft); q.visible = !d.weg; if (d.netz.fest && q.da) continue; q.da = true; q.matrix.fromArray(d.lage); q.matrixWorldNeedsUpdate = true; }
    const fov = k.winkel * 180 / Math.PI, nah = k.nah || .12; if (Math.abs(c.fov - fov) > 1e-3 || c.near !== nah) { c.fov = fov; c.near = nah; c.updateProjectionMatrix(); } c.position.set(...k.auge); c.up.set(...k.oben); c.lookAt(...k.ziel); c.updateMatrixWorld(); this.kugel.position.copy(c.position);
    if (!this.felder) { const l = this.sonne; l.target.position.set(...mitte); l.position.copy(this.u.sonne.value).multiplyScalar(300).add(l.target.position); l.target.updateMatrixWorld(); } else { const l = this.sonne; l.target.position.set(0, 0, 0); l.position.copy(this.u.sonne.value); }
    for (let i = 0; i < 4; i++) this.u.flecken.array[i].set(flecken[i * 4], flecken[i * 4 + 1], flecken[i * 4 + 2], flecken[i * 4 + 3]); this.u.glut.value = glut; this.linie.visible = this.linieN > 0; this.R.info.reset(); this.pipeline.render(); this.dreiecke = this.R.info.render.triangles;
  }
  geraet() { const b = this.R.backend, a = b.adapter?.info || b.device?.adapterInfo; if (this.webgpu) return 'WebGPU' + (a ? ', ' + [a.vendor, a.architecture, a.description].filter(Boolean).join(' ') : ''); const g = b.gl, x = g?.getExtension('WEBGL_debug_renderer_info'); return 'WebGL2, ' + (g ? g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER) : 'unbekannt'); }
}
