/* =========================================================================
   Mechanism: crank-rocker four-bar — 曲柄摇杆机构.
   Mechanism plane = YZ, joint axes along X. Grashof: 0.9 + 2.6 = 3.5
   <= 2.0 + 1.55 = 3.55, so the shortest link (crank) rotates fully while
   the opposite link (rocker) swings 75.3 degrees between two toggles.
   Branch rule (verified numerically): the working branch always has
   C.y > 0 for this geometry. Toggle angles are scanned at module load.
   ========================================================================= */
import { HUES, D2R, mod } from '../kit.js';

// ---------- 几何 ----------
const R1 = 0.9, R2 = 2.0, R3 = 1.55;        // 曲柄 / 连杆 / 摇杆
const A = { y: 0, z: -1.3 }, D = { y: 0, z: 1.3 };
const u = (deg) => { const a = deg * D2R; return { y: Math.sin(a), z: -Math.cos(a) }; };

function candidates(theta) {
  const B = { y: A.y + R1 * u(theta).y, z: A.z + R1 * u(theta).z };
  const dx = D.y - B.y, dz = D.z - B.z;
  const d = Math.hypot(dx, dz);
  const a = (R2 * R2 - R3 * R3 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, R2 * R2 - a * a));
  const px = B.y + a * dx / d, pz = B.z + a * dz / d;
  return [
    { B, C: { y: px + h * (-dz) / d, z: pz + h * (dx) / d } },
    { B, C: { y: px - h * (-dz) / d, z: pz - h * (dx) / d } },
  ].map(x => ({ B: x.B, C: x.C }));
}
// 确定支：取 C.y 较大者（本几何中正确支恒在 y>0，数值验证过全周期）
function solveAt(theta) {
  const cs = candidates(mod(theta, 360));
  return cs[0].C.y >= cs[1].C.y ? cs[0] : cs[1];
}
const rhoRaw = (C) => { const dy = C.y - D.y, dz = C.z - D.z; return Math.atan2(dy, -dz) / D2R; };
const rhoU = (theta) => { let r = rhoRaw(solveAt(theta).C); if (r < T.rhoLo - 90) r += 360; return r; };
const gammaDeg = (B, C) => {   // 传动角：铰 C 处连杆与摇杆的夹角
  const v1x = B.y - C.y, v1z = B.z - C.z;
  const v2x = D.y - C.y, v2z = D.z - C.z;
  const cosg = (v1x * v2x + v1z * v2z) / (R2 * R3);
  return Math.acos(Math.max(-1, Math.min(1, cosg))) / D2R;
};

// ---------- 启动时扫描：极位角 / 摆角域 / K（固定几何 → 常量） ----------
const T = (() => {
  const rows = [];
  for (let t = 0; t < 360; t += 0.25) {
    let r = rhoRaw(solveAt(t).C);
    rows.push({ t, r });
  }
  for (let k = 1; k < rows.length; k++) {
    const d = rows[k].r - rows[k - 1].r;
    if (d > 180) rows[k].r -= 360; else if (d < -180) rows[k].r += 360;
  }
  const vals = rows.map(q => q.r);
  const hi = Math.max(...vals), lo = Math.min(...vals);
  const tHi = rows[vals.indexOf(hi)].t, tLo = rows[vals.indexOf(lo)].t;
  const riseLen = mod(tHi - tLo, 360), fallLen = 360 - riseLen;
  return { tHi, tLo, rhoHi: hi, rhoLo: lo, swing: hi - lo, riseLen, fallLen, K: Math.max(riseLen, fallLen) / Math.min(riseLen, fallLen) };
})();

const C_ = { in: HUES.blue, pw: HUES.red };

export default {
  id: 'four-bar',
  meta: {
    pageTitle: '四杆连杆是怎么工作的',
    fig: '图 06',
    caption: '曲柄摇杆 · Grashof 满足 · 0.9 / 2.0 / 1.55 / 2.6',
    title: '四杆连杆：慢去快回的<em>急回摆</em>',
    lede: '最短的杆转整圈（Grashof 条件），对面的杆只能摆动。两次摆动不对称：慢段 199°、快段 161°，行程速比系数 K≈1.24。拖动模型可换角度。',
    titleBlock: { title: '曲柄摇杆机构', dwg: 'FBK-CR-006' },
    alt: '曲柄摇杆四杆机构的三维互动演示图',
    layout: 'figure',
  },
  cycle: 360,
  start: 20,
  phases: [
    { name: '工作摆回', nick: '慢', list: '慢程', short: '慢程 199°', key: 'ρ 降', color: C_.in,
      text: '摇杆从上极限摆回下极限：这一段曲柄要转 199°。摆得慢而稳，适合让它去推负载做功——牛头刨床、颚式破碎机都把这一段当工作行程。' },
    { name: '急回摆出', nick: '快', list: '快程', short: '快程 161°', key: 'ρ 升', color: C_.pw,
      text: '从下极限摆回上极限只花 161°：同一 75.3° 摆角省下约两成时间。根源是两个极位不在一条直径上（极位夹角约 19°），这就是急回特性。' },
  ],
  bounds: () => [T.tHi, T.tLo],
  instances: { count: 1, label: '四杆机构', short: '机构', offset: [0] },
  driver: {
    inputLabel: '曲柄转速',
    inputHint: '电机每分钟转多少圈。',
    input: 0.3,
    target: (x) => 8 + 52 * x,
    inputFormat: (x) => `${Math.round(8 + 52 * x)} 转/分`,
    inertia: 2,
    degPerSec: (rpm) => (rpm / 60) * 360,
  },
  speeds: [12, 4, 1],
  speed: 4,
  gauge: { max: 60, red: 50, minor: 2, major: 10, label: '输入转速', unit: '转/分', value: (st) => st.rate, readout: (v) => Math.round(v) },
  plot: { label: '摇杆摆角 vs 曲柄转角', x: (phi) => phi / 360, y: (phi) => (rhoU(phi) - T.rhoLo) / T.swing, yUnit: '摆角', xTicks: ['0°', '曲柄转角', '360°'], yMin: 1.5 },
  chart: { label: '急回循环', note: '两段长度不同：快段 161° 比慢段省 19% 时间，这就是急回。刻度线是两个极位。拖动可回放。', markers: [{ at: () => T.tHi, kind: 'tick' }, { at: () => T.tLo, kind: 'tick' }] },
  layers: [{ key: 'frame', label: '机架与梁', on: true }],
  view: { target: [0.2, 0.35, 0.15], dir: [6.5, 4.5, -10], radius: 3.2, radiusFigure: 3.35, radiusCompact: 4.1, minDist: 5, maxDist: 48,
    box: [[-0.85, -1.35, -2.4], [0.9, 1.85, 3.3]] },
  compactCallouts: [1, 2, 3, 4, 9],

  build(kit) {
    const { THREE, part, ghost, M, markLine, lineMat, xCyl, scene } = kit;
    const root = new THREE.Group();
    scene.add(root);
    const XA = 0.36;                                    // 主杆系平面 x
    const XB = 0.68;                                    // 连杆错层 x：外移出机架梁（|x|≤0.18）与曲柄/摇杆扫掠层（0.21–0.51），由销 B/C 跨接，避免连杆贯穿梁体
    const aim = (g, from, to, x) => {
      g.position.set(x, from.y, from.z);
      g.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, to.y - from.y, to.z - from.z).normalize());
      return g;
    };
    // 杆件几何与官方示例一致：从 0（起始铰）跨到 len（末端铰），translate(len/2) 居中
    const mkBar = (len, mat) => {
      const g = new THREE.Group();
      g.add(part(new THREE.BoxGeometry(len, 0.17, 0.24).translate(len / 2, 0, 0), mat));
      return g;
    };

    /* ---------- 杆件 ---------- */
    const crank = mkBar(R1, M.steel);     // A → B 全长
    root.add(crank);
    const tick = markLine(0.22, 0.30);    // 转向标记：红色短线，贴在杆身中段
    tick.rotation.z = -Math.PI / 2;       // 沿曲柄杆身
    tick.position.set(0, 0.10, 0.02);
    crank.add(tick);
    const coupler = mkBar(R2, M.alloy);   // B → C 全长
    root.add(coupler);
    const rocker = mkBar(R3, M.dark);     // D → C 全长
    root.add(rocker);

    /* ---------- 机架梁 A–D（第四根杆） ---------- */
    root.add(part(new THREE.BoxGeometry(0.36, 0.3, 2.6), M.dark));

    /* ---------- 铰链销 ---------- */
    const pinB = part(xCyl(0.07, 0.70, 18), M.steel); root.add(pinB);
    const pinC = part(xCyl(0.07, 0.70, 18), M.alloy); root.add(pinC);
    // 铰 A / 铰 D 的固定销：向外伸长（x -0.45..0.51），穿机架梁、外侧由支柱托住，右端止于曲柄/摇杆层外缘（不进连杆层）
    [A, D].forEach((p) => {
      const pin = part(xCyl(0.075, 0.96, 18), M.steel);
      pin.position.set(0.03, p.y, p.z);
      root.add(pin);
    });

    /* ---------- 底座与支柱 ---------- */
    const frame = new THREE.Group();
    root.add(frame);
    const plate = part(new THREE.BoxGeometry(2.4, 0.15, 4.5), M.dark);
    plate.position.set(0.02, -1.2, 0.1);
    frame.add(plate);
    // 轴承座支柱放在 x=-0.35 外侧（外伸销下方），避开连杆层[-0.1,0.14]与曲柄层[0.24,0.48]的扫掠空间；
    // 柱顶 -0.055 与销底轻微搭接（销底 -0.075），视觉上托住外伸销，不与机架梁、运动件穿插
    [A, D].forEach((p) => {
      const col = ghost(new THREE.BoxGeometry(0.14, 1.07, 0.3));
      col.position.set(-0.35, -0.59, p.z);
      frame.add(col);
    });

    /* ---------- pose ---------- */
    function pose(theta, dt, st) {
      const { B, C } = solveAt(theta);
      aim(crank, A, B, XA);
      aim(coupler, B, C, XB);
      aim(rocker, D, C, XA);
      pinB.position.set(0.56, B.y, B.z);   // 跨接曲柄层 0.36 与连杆层 0.68，避开梁体
      pinC.position.set(0.56, C.y, C.z);
    }

    const st = () => solveAt(window.__sheet ? window.__sheet.state.theta : 0);
    return {
      root,
      pose,
      setLayer(key, on) { if (key === 'frame') frame.visible = on; },
      callouts: [
        { n: 1, name: '曲柄（0.9，最短杆）', at: (v, s) => { const q = solveAt(s.theta); return v.set(XA, q.B.y - 0.62, q.B.z + 0.28); } },
        { n: 2, name: '连杆（2.0）', at: (v, s) => { const q = solveAt(s.theta); return v.set(XB, (q.B.y + q.C.y) / 2 + 0.3, (q.B.z + q.C.z) / 2 - 0.45); } },
        { n: 3, name: '摇杆（1.55）', at: (v, s) => { const q = solveAt(s.theta); return v.set(XA, (q.C.y + D.y) / 2 + 0.14, (q.C.z + D.z) / 2 - 0.14); } },
        { n: 4, name: '机架梁（2.6，第四根杆）', at: (v) => v.set(0.4, -0.26, 1.86) },
        { n: 5, name: '铰 A（曲柄轴）', at: (v) => v.set(0.55, 0.12, A.z - 0.08) },
        { n: 6, name: '铰 B', at: (v) => pinB.localToWorld(v.set(0, 0, 0)) },
        { n: 7, name: '铰 C', at: (v) => pinC.localToWorld(v.set(0, 0, 0)) },
        { n: 8, name: '铰 D（摇杆轴）', at: (v) => v.set(XA + 0.5, D.y, D.z - 0.1) },
        { n: 9, name: '底板', at: (v) => v.set(1.0, -1.3, 1.95) },
        { n: 10, name: '支柱（外置轴承座）', at: (v) => v.set(-0.62, -0.95, -0.75) },
        { n: 11, name: '曲柄转向标记', at: (v) => tick.localToWorld(v.set(0, 0, 0)) },
      ],
      readouts: [
        { label: '曲柄转角', value: ({ phi }) => `${Math.round(phi)}°` },
        { label: '摇杆摆角', value: ({ phi }) => `${rhoU(phi).toFixed(1)}°（${T.rhoLo.toFixed(1)}–${T.rhoHi.toFixed(1)}）` },
        { label: '摆动方向', value: ({ phi }) => (mod(phi, 360) >= T.tHi && mod(phi, 360) < T.tLo ? 'ρ 降（工作慢程）' : { text: 'ρ 升（急回快程）', cls: 'on' }) },
        { label: '传动角 γ', value: ({ phi }) => { const q = solveAt(phi); const g = gammaDeg(q.B, q.C); return { text: `${g.toFixed(1)}°`, cls: g < 40 ? 'hot' : '' }; } },
        { label: '行程速比 K', value: () => `${T.K.toFixed(2)}（慢 ${Math.round(T.fallLen)}° / 快 ${Math.round(T.riseLen)}°）` },
      ],
    };
  },
};
