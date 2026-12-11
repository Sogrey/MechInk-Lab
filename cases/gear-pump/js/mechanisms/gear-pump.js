/* =========================================================================
   Mechanism: gear-pump — 外啮合齿轮泵（08）.
   Driver theta = 主动齿轮转角. One cycle = 360.
   两颗 18 齿等径齿轮反向啮合；齿间油腔把油从吸油口带到排油口。
   全部闭式运动学：齿轮转角、油团相位、油腔容积都由 theta 直接算出。
   ========================================================================= */
import { HUES, D2R, mod, smooth } from '../kit.js';

// ---------- 几何常量 ----------
const R = 0.6;                 // 齿轮节圆半径
const Z = 18;                  // 齿数
const DEPTH = 0.36;            // 齿宽（沿 X）
const TOOTH_H = 0.055;
const C1Z = -0.6, C2Z = 0.6;   // 两轮中心（沿 Z），中心距 = 2R
const CASING_R = 0.625;        // 泵体内腔半径（略大于齿顶）
const POCKET_R = 0.572;        // 油团所在半径（齿根与齿顶之间）
const HALF_PITCH = 180 / Z;    // 半齿距（度），两轮错开半个齿距才能啮合

// ---------- 相位边界（主动轮转角，deg） ----------
// 标记油团：0—46 吸油，46—314 携油，314—351 排油，351—360 困油
const B_SUCK_END = 46, B_PUSH = 314, B_TRAP = 351;
const MARK_A0 = 192;           // 标记油团初始轮廓角：0° 时刚进入吸油腔

const C = { in: HUES.blue, co: HUES.ochre, pw: HUES.red, grey: HUES.grey };

/** 标记油团随转角的位置分类（world 坐标判定，几何上真实） */
function zoneOf(y, z) {
  if (Math.abs(z) > 0.2) return 'carry';    // 贴着泵体内壁携油
  if (y < -0.09) return 'suck';            // 吸油腔：齿间容腔在扩大
  if (y > 0.09) return 'push';             // 排油腔：齿间容腔在缩小
  return 'trap';                            // 正压啮合点：困油
}

/** 标记油团的容积（无量纲，0..1）：吸油充满 → 携带 → 压出 → 困油压缩 */
function pocketVolume(phi) {
  const p = mod(phi, 360);
  if (p < B_SUCK_END) return 0.1 + 0.68 * smooth(0, B_SUCK_END, p);
  if (p < B_PUSH) return 0.78;
  if (p < B_TRAP) return 0.78 - 0.66 * smooth(B_PUSH, B_TRAP, p);
  return 0.12 - 0.08 * smooth(B_TRAP, 360, p);
}

export default {
  id: 'gear-pump',
  meta: {
    pageTitle: '齿轮泵是怎么工作的',
    fig: '图 08',
    caption: '外啮合齿轮泵 · 等径双轮 · 剖视',
    title: '齿轮泵：靠<em>齿间空隙</em>搬油',
    lede: '两颗 18 齿齿轮反向啮合，齿间空隙在吸油侧张开、在排油侧合拢——油就被这样一袋一袋地搬出去。拖动模型可换角度。',
    titleBlock: { title: '外啮合齿轮泵', dwg: 'GP-02-008' },
    alt: '外啮合齿轮泵的三维互动演示图',
    layout: 'sheet',
  },
  cycle: 360,
  start: 0,
  phases: [
    { name: '吸油', nick: '吸', list: '吸油', short: '吸油', key: '容腔张开', color: C.in,
      text: '齿间容腔经过啮合点下方，两齿逐渐分开，容积变大、压力变低，油在大气压推动下灌满这一格空隙。泵的吸油口就开在这段容腔张开的区域。' },
    { name: '携油', nick: '携', list: '携油', short: '携油', key: '贴壁输送', color: C.grey,
      text: '齿顶与泵体内壁贴紧，油被封闭在两齿之间，跟着齿轮一起绕外圈走。这一路既吸不进也漏不出，是最安静的运输段。' },
    { name: '排油', nick: '排', list: '排油', short: '排油', key: '容腔合拢', color: C.pw,
      text: '转过外圈来到上方，两齿重新咬合，容腔容积被挤小，油只能从排油口压出去。泵的输出压力就是靠这段合拢不断累积出来的。' },
    { name: '困油', nick: '困', list: '困油', short: '困油', key: '啮合点', color: C.co,
      text: '新旧两格容腔在啮合点短暂同时封闭，中间的油无处可去，压力骤升——这就是困油现象。实际泵体会开卸荷槽把这一小团油引走。' },
  ],
  bounds: () => [0, B_SUCK_END, B_PUSH, B_TRAP],
  instances: { count: 1, label: '齿轮泵', short: '泵', offset: [0] },
  driver: {
    inputLabel: '转速',
    inputHint: '主动齿轮每分钟转多少圈。',
    input: 0.3,
    target: (x) => 10 + 110 * x,
    inputFormat: (x) => `${Math.round(10 + 110 * x)} 转/分`,
    inertia: 2,
    degPerSec: (rpm) => (rpm / 60) * 360,
  },
  speeds: [8, 4, 1],
  speed: 4,
  gauge: { max: 120, red: 100, minor: 5, major: 20, label: '转速', unit: '转/分', value: (s) => s.rate, readout: (v) => Math.round(v) },
  plot: { label: '泵出流量 vs 转角', x: (phi) => phi / 360, y: (phi) => 0.5 + 0.46 * Math.cos(Z * phi * D2R), yUnit: '流量', xTicks: ['0°', '180°', '360°'], yMin: 1.5 },
  chart: { label: '搬油循环', note: '一格油腔每转搬一次油：张开—封闭—合拢—困油。拖动可回放。', markers: [{ at: B_SUCK_END, kind: 'tick' }, { at: B_PUSH, kind: 'tick' }, { at: B_TRAP, kind: 'tick' }] },
  layers: [{ key: 'casing', label: '泵体与盖板', on: true }, { key: 'flow', label: '流向与路径', on: true }],
  view: { target: [0, 0, 0.05], dir: [8.2, 5.2, -9.6], radius: 3.35, radiusFigure: 3.45, radiusCompact: 4.2, minDist: 5, maxDist: 46,
    box: [[-0.45, -1.9, -1.35], [0.45, 1.9, 1.35]] },
  compactCallouts: [1, 2, 4, 5, 9],

  build(kit) {
    const { THREE, part, ghost, M, markLine, lineMat, ghostLine, stream, scene } = kit;
    const root = new THREE.Group();
    scene.add(root);
    const P3 = (y, z, x = 0) => new THREE.Vector3(x, y, z);
    const u = (deg) => { const a = deg * D2R; return { y: Math.sin(a), z: -Math.cos(a) }; };

    /* ---------- 齿轮 ---------- */
    const g1 = new THREE.Group();                     // 主动轮
    g1.position.set(0, 0, C1Z);
    root.add(g1);
    g1.add(part(kit.gearGeometry(R, Z, DEPTH, 0.13, TOOTH_H), M.steel));
    const mark1 = markLine(0.16, R - 0.26); mark1.rotation.x = -Math.PI / 2; mark1.position.x = DEPTH / 2 + 0.015; g1.add(mark1);

    const g2 = new THREE.Group();                     // 从动轮
    g2.position.set(0, 0, C2Z);
    root.add(g2);
    g2.add(part(kit.gearGeometry(R, Z, DEPTH, 0.13, TOOTH_H), M.alloy));
    const mark2 = markLine(0.16, R - 0.26); mark2.rotation.x = -Math.PI / 2; mark2.position.x = DEPTH / 2 + 0.015; g2.add(mark2);

    /* ---------- 齿间油团（跟着齿轮转，颜色随所处腔室变化） ---------- */
    const MAT = {
      suck: new THREE.MeshBasicMaterial({ color: C.in, transparent: true, opacity: 0.92 }),
      carry: new THREE.MeshBasicMaterial({ color: C.grey, transparent: true, opacity: 0.72 }),
      push: new THREE.MeshBasicMaterial({ color: C.pw, transparent: true, opacity: 0.92 }),
      trap: new THREE.MeshBasicMaterial({ color: C.co, transparent: true, opacity: 0.95 }),
    };
    const disc = (r) => new THREE.CylinderGeometry(r, r, 0.02, 14).rotateZ(Math.PI / 2);  // 面朝 X
    const pockets = { 1: [], 2: [] };
    [[g1, 1, 0], [g2, 2, HALF_PITCH]].forEach(([grp, id, off]) => {
      for (let k = 0; k < Z; k++) {
        const a0 = k * (360 / Z) + off + 180 / Z;      // 每个齿槽中心
        const m = new THREE.Mesh(disc(0.042), MAT.carry);
        const uu = u(a0);
        m.position.set(DEPTH / 2 + 0.012, uu.y * POCKET_R, uu.z * POCKET_R);
        grp.add(m);
        pockets[id].push({ mesh: m, a0 });
      }
    });
    // 标记油团：放大一枚，作为讲解对象（初始位于啮合点）
    const mkU = u(MARK_A0);
    const markPocket = new THREE.Mesh(disc(0.062), MAT.suck);
    markPocket.position.set(DEPTH / 2 + 0.03, mkU.y * POCKET_R, mkU.z * POCKET_R);
    g1.add(markPocket);

    /* ---------- 泵体（8 字腔）+ 前后盖板 ---------- */
    const casing = new THREE.Group();
    root.add(casing);
    [C1Z, C2Z].forEach((cz) => {
      const c = ghost(new THREE.CylinderGeometry(CASING_R, CASING_R, DEPTH + 0.14, 32).rotateZ(Math.PI / 2));
      c.position.set(0, 0, cz);
      casing.add(c);
    });
    [-1, 1].forEach((sgn) => {
      const plate = ghost(new THREE.BoxGeometry(0.07, 1.42, 2.2));
      plate.position.set(sgn * (DEPTH / 2 + 0.09), 0, 0);
      casing.add(plate);
    });
    // 端面双圆（墨线）
    const ringYZ = (cz, r, x) => {
      const pts = Array.from({ length: 72 }, (_, k) => {
        const a = k / 72 * Math.PI * 2;
        return P3(Math.sin(a) * r, cz - Math.cos(a) * r, x);
      });
      return new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), lineMat);
    };
    casing.add(ringYZ(C1Z, CASING_R, DEPTH / 2 + 0.06), ringYZ(C2Z, CASING_R, DEPTH / 2 + 0.06));

    /* ---------- 吸油口 / 排油口 ---------- */
    const port = (y) => {
      const g = new THREE.Group();
      const tube = ghost(new THREE.CylinderGeometry(0.16, 0.16, 0.62, 18));
      tube.position.set(0, y * 0.0 + (y < 0 ? -1.02 : 1.02), 0);
      g.add(tube);
      return g;
    };
    const inlet = port(-1), outlet = port(1);
    casing.add(inlet, outlet);
    // 腔口着色（吸油蓝 / 排油红）
    const tint = (y, color) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.155, 0.5, 18),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.16, depthWrite: false }));
      m.position.set(0, y, 0);
      return m;
    };
    casing.add(tint(-1.02, C.in), tint(1.02, C.pw));

    /* ---------- 底板与支座 ---------- */
    const base = part(new THREE.BoxGeometry(1.5, 0.12, 2.8), M.dark);
    base.position.set(0, -1.62, 0);
    root.add(base);
    const stand = ghost(new THREE.BoxGeometry(0.62, 0.36, 1.9));
    stand.position.set(0, -1.36, 0);
    root.add(stand);

    /* ---------- 输入轴（沿 X 穿出前盖） ---------- */
    const shaft = part(kit.xCyl(0.09, 0.62, 18), M.steel);
    shaft.position.set(DEPTH / 2 + 0.42, 0, C1Z);
    root.add(shaft);

    /* ---------- 携油路径（虚线）+ 流线粒子 ---------- */
    const flow = new THREE.Group();
    root.add(flow);
    const arcPts = (cz, from, to, r) => {
      const n = 48, pts = [];
      for (let k = 0; k <= n; k++) {
        const a = from + (to - from) * (k / n);
        const uu = u(a);
        pts.push(P3(uu.y * r, cz + uu.z * r, -DEPTH / 2 - 0.02));
      }
      return pts;
    };
    // 主动轮：270° → 540°（外圈）；从动轮：反向 270° → 0°
    const path1 = arcPts(C1Z, 270, 540, POCKET_R);
    const path2 = arcPts(C2Z, 270, 0, POCKET_R);
    [path1, path2].forEach((pts) => {
      const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), ghostLine);
      l.computeLineDistances();
      flow.add(l);
    });
    const st1 = stream(path1, C.in, { count: 16, size: 4 });
    const st2 = stream(path2, C.in, { count: 16, size: 4 });
    flow.add(st1.points, st2.points);
    // 排出口红色粒子
    const outPts = [P3(0.55, 0.15), P3(0.9, 0.15), P3(1.25, 0.15), P3(1.55, 0.15)].map((v) => v.clone());
    const st3 = stream(outPts.map((v) => v.clone().setZ(0)), C.pw, { count: 10, size: 4 });
    flow.add(st3.points);

    /* ---------- pose ---------- */
    let last = null;
    function pose(theta) {
      // 主动轮正转，从动轮反向；两轮齿错开半个齿距，啮合点始终齿对槽
      g1.rotation.x = theta * D2R;
      g2.rotation.x = (HALF_PITCH - theta) * D2R;

      // 油团归腔着色
      const put = (list, center, spin) => {
        for (const p of list) {
          const a = p.a0 + spin * theta;
          const uu = u(a);
          const y = uu.y * POCKET_R, z = center + uu.z * POCKET_R;
          p.mesh.material = MAT[zoneOf(y, z)];
        }
      };
      put(pockets[1], C1Z, 1);
      put(pockets[2], C2Z, -1);
      const am = MARK_A0 + theta, um = u(am);
      markPocket.material = MAT[zoneOf(um.y * POCKET_R, C1Z + um.z * POCKET_R)];

      // 流线随转角推进（与齿轮同速）
      if (last != null) {
        const d = mod(theta - last, 360) / 240;
        st1.advance(d); st2.advance(d); st3.advance(d * 0.6);
      }
      last = theta;
    }
    pose(0);

    return {
      root,
      pose,
      setLayer(key, on) {
        if (key === 'casing') { casing.visible = on; stand.visible = on; base.visible = on; }
        if (key === 'flow') flow.visible = on;
      },
      callouts: [
        { n: 1, name: '主动齿轮 18 齿', at: (v) => v.set(DEPTH / 2 + 0.05, u(200).y * R, C1Z + u(200).z * R) },
        { n: 2, name: '从动齿轮 18 齿', at: (v) => v.set(DEPTH / 2 + 0.05, u(340).y * R, C2Z + u(340).z * R) },
        { n: 3, name: '泵体（8 字内腔）', at: (v) => v.set(0, 0, C1Z - CASING_R - 0.05) },
        { n: 4, name: '吸油口（低压）', at: (v) => v.set(0.2, -1.3, 0.2) },
        { n: 5, name: '排油口（高压）', at: (v) => v.set(0.2, 1.3, 0.2) },
        { n: 6, name: '啮合点（高低压分界）', at: (v) => v.set(DEPTH / 2 + 0.05, 0, 0) },
        { n: 7, name: '前盖板', at: (v) => v.set(DEPTH / 2 + 0.12, 0.55, -0.95) },
        { n: 8, name: '输入轴', at: (v) => v.set(DEPTH / 2 + 0.55, 0, C1Z) },
        { n: 9, name: '标记油团（齿间容腔）', at: (v) => markPocket.localToWorld(v.set(0, 0, 0)) },
        { n: 10, name: '携油路径（贴壁外圈）', at: (v) => v.set(0, -POCKET_R * 0.72, C1Z - POCKET_R * 0.72) },
      ],
      readouts: [
        { label: '主动轮转角', value: ({ phi }) => `${Math.round(phi)}°` },
        { label: '标记油团', value: ({ phi }) => {
          const am = MARK_A0 + phi, um = u(am);
          const z = zoneOf(um.y * POCKET_R, C1Z + um.z * POCKET_R);
          return { suck: '吸油腔 · 充油', carry: '携油 · 贴壁外圈', push: { text: '排油腔 · 压出', cls: 'on' }, trap: { text: '困油区 · 压力骤升', cls: 'on' } }[z];
        } },
        { label: '油腔容积', value: ({ phi }) => `${Math.round(pocketVolume(phi) * 100)}%` },
        { label: '两轮转向', value: () => ({ text: '相反（外啮合）', cls: 'on' }) },
        { label: '瞬时流量', value: ({ phi }) => `${(1 + 0.06 * Math.cos(Z * phi * D2R)).toFixed(2)}× 均值` },
      ],
    };
  },
};
