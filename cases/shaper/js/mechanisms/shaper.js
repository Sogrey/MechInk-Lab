/* =========================================================================
   Mechanism: shaper — 牛头刨床主运动（摆动导杆 + 滑枕，10）.
   Driver theta = 曲柄转角. 曲柄转一圈，滑枕往复一次：工作行程慢、回程快。
   闭式运动学：曲柄销 → 导杆摆角 → 导杆上端 → 连杆 → 滑枕位置，全部由 theta 直接算出。
   ========================================================================= */
import { HUES, D2R, mod, smooth } from '../kit.js';

// ---------- 杆系常量（单位：模型米，比例自洽） ----------
const B = { y: -0.85, z: 0.35 };   // 导杆摆动中心
const O = { y: 0.55, z: 1.15 };    // 曲柄回转中心
const R = 0.62;                    // 曲柄半径
const LG = 2.3;                    // 导杆长度（B → 上端 C）
const Y_RAM = 1.0;                 // 滑枕导轨高度
const LD = 1.1;                    // 连杆长度（C → 滑枕铰点）

const C_ = { in: HUES.blue, pw: HUES.red, grey: HUES.grey, co: HUES.ochre };

/** 曲柄销位置 */
const pinAt = (theta) => ({ y: O.y + R * Math.sin(theta * D2R), z: O.z - R * Math.cos(theta * D2R) });

/** 导杆角度（从 B 指向曲柄销）与上端 C */
function guideAt(theta) {
  const p = pinAt(theta);
  const dy = p.y - B.y, dz = p.z - B.z;
  const L = Math.hypot(dy, dz);
  return { dy, dz, L, cy: B.y + LG * dy / L, cz: B.z + LG * dz / L };
}

/** 滑枕铰点（连杆与滑枕导线的交点，取导杆一侧） */
function ramAt(theta) {
  const g = guideAt(theta);
  const d = g.cy - Y_RAM;
  const t = Math.sqrt(Math.max(LD * LD - d * d, 1e-6));
  return { z: g.cz - t, y: Y_RAM, d, t };
}

/** 滑枕行程与工作/回程角度：采样求极值 */
const TURN = (() => {
  let zMax = -1e9, zMin = 1e9, zMaxA = 0, zMinA = 0;
  for (let a = 0; a < 360; a += 0.25) {
    const z = ramAt(a).z;
    if (z > zMax) { zMax = z; zMaxA = a; }
    if (z < zMin) { zMin = z; zMinA = a; }
  }
  const arcCW = mod(zMinA - zMaxA, 360);      // 从最右端走到最左端（工作方向 -z）
  const workArc = arcCW;
  return { zMax, zMin, stroke: zMax - zMin, start: zMaxA, workArc };
})();

const WORK_ARC = TURN.workArc;               // 工作行程所占曲柄角度（>180 才是慢行程）
const K_RATIO = WORK_ARC / (360 - WORK_ARC);  // 行程速比 K

/** 滑枕相对位置 0..1（0=右端回程起点，1=左端切到终点） */
const ramPos = (phi) => (TURN.zMax - ramAt(phi).z) / TURN.stroke;

/** 滑枕速度（× 曲柄销切向速度），用于曲线与读数 */
function ramSpeed(phi) {
  const e = 0.05;
  const dz = (ramAt(phi + e).z - ramAt(phi - e).z) / (2 * e * D2R);
  return dz;                                 // 单位：模型米 / 弧度
}
const SPEED_MAX = (() => {
  let m = 0;
  for (let a = 0; a < 360; a += 0.5) m = Math.max(m, Math.abs(ramSpeed(a)));
  return m || 1;
})();

export default {
  id: 'shaper',
  meta: {
    pageTitle: '牛头刨床是怎么工作的',
    fig: '图 10',
    caption: '牛头刨床主运动 · 摆动导杆 · 滑枕',
    title: '牛头刨床：去得慢，<em>回得快</em>',
    lede: '曲柄匀速转，导杆却一快一慢地摆：切削时慢慢推、空回时快速收。行程速比 K 就写在这副杆系的几何里。',
    titleBlock: { title: '牛头刨床主运动机构', dwg: 'SH-04-010' },
    alt: '牛头刨床摆动导杆机构的三维互动演示图',
    layout: 'sheet',
  },
  cycle: 360,
  start: Math.round(TURN.start + 1),
  phases: [
    { name: '工作行程', nick: '工', list: '工作', short: '工作', key: '慢推切削', color: C_.in,
      text: `滑枕带着刨刀向工件推进，导杆绕 B 慢摆。这一段曲柄转过 ${Math.round(WORK_ARC)}°，占去整圈的大半，所以速度低、切削力足——金属是被“挤”下来的，慢才有力。` },
    { name: '回程', nick: '回', list: '回程', short: '回程', key: '快速退回', color: C_.pw,
      text: `刨刀抬起后滑枕快速退回，只占 ${Math.round(360 - WORK_ARC)}°。同一圈里曲柄转得一样快，导杆的摆动却被“压缩”了，行程速比 K≈${K_RATIO.toFixed(2)}，空回时间省下来就是效率。` },
  ],
  bounds: () => [0, WORK_ARC],
  instances: { count: 1, label: '滑枕', short: '滑枕', offset: [0] },
  driver: {
    inputLabel: '曲柄转速',
    inputHint: '曲柄每分钟转多少圈。',
    input: 0.3,
    target: (x) => 10 + 110 * x,
    inputFormat: (x) => `${Math.round(10 + 110 * x)} 转/分`,
    inertia: 2,
    degPerSec: (rpm) => (rpm / 60) * 360,
  },
  speeds: [8, 4, 1],
  speed: 4,
  gauge: { max: 120, red: 100, minor: 5, major: 20, label: '曲柄转速', unit: '转/分', value: (s) => s.rate, readout: (v) => Math.round(v) },
  plot: { label: '滑枕速度 vs 曲柄转角', x: (phi) => phi / 360, y: (phi) => 0.5 + 0.45 * Math.abs(ramSpeed(phi)) / SPEED_MAX, yUnit: '速度', xTicks: ['0° 换向', '180°', '360°'], yMin: 1.5 },
  chart: { label: '往复循环', note: `一圈一往复：工作 ${Math.round(WORK_ARC)}°、回程 ${Math.round(360 - WORK_ARC)}°，K≈${K_RATIO.toFixed(2)}。拖动可回放。`, markers: [{ at: WORK_ARC, kind: 'tick' }] },
  layers: [{ key: 'frame', label: '机座与导轨', on: true }],
  view: { target: [0, 0.35, 0.15], dir: [8.4, 4.6, -9.4], radius: 3.6, radiusFigure: 3.7, radiusCompact: 4.4, minDist: 5, maxDist: 48,
    box: [[-0.5, -1.45, -0.9], [0.5, 2.0, 2.4]] },
  compactCallouts: [1, 3, 4, 5],

  build(kit) {
    const { THREE, part, ghost, M, markLine, lineMat, scene } = kit;
    const root = new THREE.Group();
    scene.add(root);
    const P3 = (y, z, x = 0) => new THREE.Vector3(x, y, z);

    /* ---------- 曲柄盘 + 曲柄销 ---------- */
    const crank = new THREE.Group();
    crank.position.set(0, O.y, O.z);
    root.add(crank);
    crank.add(part(kit.xCyl(R + 0.16, 0.16, 32), M.steel));
    const crankPin = part(kit.xCyl(0.08, 0.44, 18), M.steel);
    crankPin.position.set(0.06, 0, -R);        // 局部 u(0) = (y0, z-1)
    crank.add(crankPin);
    const crankMark = markLine(0.26, 0.18);
    crankMark.rotation.x = -Math.PI / 2;
    crankMark.position.x = 0.09;
    crank.add(crankMark);

    /* ---------- 摆动导杆（B 起，沿局部 +Y） ---------- */
    const guide = new THREE.Group();
    guide.position.set(0, B.y, B.z);
    root.add(guide);
    guide.add(part(new THREE.BoxGeometry(0.16, LG, 0.11).translate(0, LG / 2, 0), M.alloy));
    guide.add(part(new THREE.BoxGeometry(0.24, 0.16, 0.2).translate(0, 0.05, 0), M.dark));  // 摆动枢轴座

    /* ---------- 导杆上的滑块（跟着曲柄销走） ---------- */
    const block = new THREE.Group();
    root.add(block);
    block.add(part(new THREE.BoxGeometry(0.26, 0.34, 0.3), M.steel));

    /* ---------- 连杆（C → 滑枕） ---------- */
    const link = new THREE.Group();
    root.add(link);
    link.add(part(new THREE.BoxGeometry(0.1, LD, 0.08).translate(0, LD / 2, 0), M.steel));

    /* ---------- 滑枕（含刨刀） ---------- */
    const ram = new THREE.Group();
    ram.position.set(0, Y_RAM, 0);
    root.add(ram);
    ram.add(part(new THREE.BoxGeometry(0.34, 0.36, 0.95), M.alloy));
    ram.add(part(new THREE.BoxGeometry(0.34, 0.14, 0.22).translate(0, 0, -0.5), M.dark));   // 前端法兰
    const tool = part(new THREE.BoxGeometry(0.1, 0.34, 0.12), M.copper);
    tool.position.set(0, -0.34, -0.42);
    ram.add(tool);

    /* ---------- 导轨、工件台、机座 ---------- */
    const frame = new THREE.Group();
    root.add(frame);
    const guideShell = ghost(new THREE.BoxGeometry(0.6, 0.5, 2.5));
    guideShell.position.set(0, Y_RAM, -0.35);
    frame.add(guideShell);
    const table = part(new THREE.BoxGeometry(0.95, 0.1, 2.2), M.dark);
    table.position.set(0, 0.3, -0.3);
    frame.add(table);
    const work = part(new THREE.BoxGeometry(0.8, 0.16, 1.5), M.ceramic);
    work.position.set(0, 0.43, -0.35);
    frame.add(work);
    const base = part(new THREE.BoxGeometry(1.1, 0.12, 3.1), M.dark);
    base.position.set(0, -1.32, 0.55);
    frame.add(base);
    const standB = ghost(new THREE.BoxGeometry(0.5, 1.0, 0.5));
    standB.position.set(0, B.y - 0.5, B.z);
    frame.add(standB);
    const standO = ghost(new THREE.BoxGeometry(0.5, 1.3, 0.5));
    standO.position.set(0, O.y - 0.72, O.z);
    frame.add(standO);

    /* ---------- pose ---------- */
    function pose(theta) {
      crank.rotation.x = theta * D2R;
      const g = guideAt(theta);
      const phi = Math.atan2(g.dz, g.dy);          // 导杆从 +Y 起的摆角
      guide.rotation.x = phi;
      // 滑块在导杆上的位置
      const dist = Math.hypot(g.dy, g.dz);
      block.position.set(0, B.y + Math.cos(phi) * dist, B.z + Math.sin(phi) * dist);
      block.rotation.x = phi;
      // 连杆
      const r = ramAt(theta);
      const dyy = r.y - g.cy, dzz = r.z - g.cz;
      const phiL = Math.atan2(dzz, dyy);
      link.position.set(0.16, g.cy, g.cz);
      link.rotation.x = phiL;
      ram.position.z = r.z;
    }
    pose(0);

    return {
      root,
      pose,
      setLayer(key, on) { if (key === 'frame') { frame.visible = on; } },
      callouts: [
        { n: 1, name: '曲柄盘', at: (v) => v.set(-0.2, O.y + 0.62, O.z + 0.2) },
        { n: 2, name: '曲柄销', at: (v) => crankPin.localToWorld(v.set(0.2, 0, 0)) },
        { n: 3, name: '摆动导杆', at: (v) => guide.localToWorld(v.set(0.1, LG * 0.62, 0)) },
        { n: 4, name: '滑块（沿导杆滑动）', at: (v) => block.localToWorld(v.set(0.18, 0, 0)) },
        { n: 5, name: '连杆', at: (v) => link.localToWorld(v.set(0.1, LD * 0.5, 0)) },
        { n: 6, name: '滑枕（牛头）', at: (v) => ram.localToWorld(v.set(0.2, 0.2, 0.2)) },
        { n: 7, name: '刨刀', at: (v) => tool.localToWorld(v.set(0.06, -0.1, 0)) },
        { n: 8, name: '工件', at: (v) => v.set(0.42, 0.5, -1.1) },
        { n: 9, name: '导杆支点 B', at: (v) => v.set(0.3, B.y + 0.1, B.z) },
        { n: 10, name: '机座', at: (v) => v.set(0.5, -1.4, 1.7) },
      ],
      readouts: [
        { label: '曲柄转角', value: ({ phi }) => `${Math.round(mod(phi, 360))}°` },
        { label: '滑枕位置', value: ({ phi }) => `${(ramPos(phi) * 100).toFixed(0)}%（0 右端 → 100 左端）` },
        { label: '滑枕速度', value: ({ phi }) => `${(ramSpeed(phi) / SPEED_MAX).toFixed(2)}× 峰值` },
        { label: '行程速比 K', value: () => ({ text: `≈ ${K_RATIO.toFixed(2)}（慢进快回）`, cls: 'on' }) },
        { label: '当前行程', value: ({ phi }) => (mod(phi, 360) < WORK_ARC ? '工作（切削）' : { text: '回程（空返）', cls: 'on' }) },
      ],
    };
  },
};
