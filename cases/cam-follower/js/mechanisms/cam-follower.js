/* =========================================================================
   Mechanism: plate cam + roller follower — 盘形凸轮与滚子从动件.
   Driver theta = cam angle (deg), cycle 360. Profile in the YZ plane,
   cam axis along X. The profile point under the roller is at profile
   angle (90 - theta), so lift(theta) = s(theta) by construction.
   One closed form for the whole machine: no state, no wall time.
   ========================================================================= */
import { HUES, D2R, mod, smooth, clamp01 } from '../kit.js';

// ---------- 运动规律（示意平滑曲线） ----------
const RB = 0.78, LIFT = 0.55, ROLLER = 0.2, DEPTH = 0.26;
const s = (phi) => {
  const p = mod(phi, 360);
  if (p < 70) return 0;
  if (p < 180) return LIFT * smooth(70, 180, p);
  if (p < 260) return LIFT;
  if (p < 348) return LIFT * (1 - smooth(260, 348, p));
  return 0;
};
// 轮廓半径：Rprof(a) = RB + s(wrap(90 - a))
const Rprof = (a) => RB + s(90 - a);

const C = { in: HUES.blue, co: HUES.ochre, pw: HUES.red, grey: HUES.grey };

export default {
  id: 'cam-follower',
  meta: {
    pageTitle: '凸轮从动件是怎么工作的',
    fig: '图 05',
    caption: '盘形凸轮 · 滚子从动件 · 对心直动 · 剖视',
    title: '凸轮：把转动翻译成<em>可编程的往复</em>',
    lede: '凸轮轮廓是一段写死的程序：升程、停留、回程，全靠曲线半径说话。滚子从动件配复位弹簧，高速也不腾空。拖动模型可换角度。',
    titleBlock: { title: '盘形凸轮机构', dwg: 'CAM-FL-005' },
    alt: '盘形凸轮与滚子从动件的三维互动演示图',
    layout: 'sheet',
  },
  cycle: 360,
  start: 20,
  phases: [
    { name: '低位停留', nick: '停', list: '低位停', short: '低位停', key: '低位停留', color: C.grey,
      text: '基圆段顶着滚子：从动件停在最低位，电机照转而输出端毫无动作。凸轮的“暂停”是轮廓设计出来的，不需要任何离合。' },
    { name: '升程', nick: '升', list: '升程', short: '升程', key: '抬升', color: C.in,
      text: '轮廓半径开始变大，把滚子连同顶杆、横梁一起抬起。升程用平滑过渡曲线（示意），两端速度为零，避免硬冲击；复位弹簧同时被压缩蓄能。' },
    { name: '高位停留', nick: '顶停', list: '高位停', short: '高位停', key: '高位停留', color: C.co,
      text: '最大半径段：从动件停在最高位，弹簧压得最紧。这一停顿正是许多自动机械“在顶端做动作”的窗口——打印针、开关触点、注塑顶针都靠它。' },
    { name: '回程', nick: '回', list: '回程', short: '回程', key: '落回', color: C.pw,
      text: '轮廓半径收缩，被压瘪的弹簧把滚子按回凸轮——没有弹簧，高速时滚子会腾空脱开。回程转角 88°，比升程 110° 更短，落回快于升起。' },
    { name: '低位停留·尾', nick: '停尾', list: '低位停', short: '低位停', key: '低位停留', color: C.grey,
      text: '回到基圆段，一个循环收尾，又将从升程开始。五段颜色在时序图上首尾相接，拖动图可以逐段回放。' },
  ],
  bounds: () => [0, 70, 180, 260, 348],
  instances: { count: 1, label: '凸轮机构', short: '机构', offset: [0] },
  driver: {
    inputLabel: '凸轮转速',
    inputHint: '电机每分钟转多少圈。',
    input: 0.3,
    target: (x) => 6 + 54 * x,
    inputFormat: (x) => `${Math.round(6 + 54 * x)} 转/分`,
    inertia: 2,
    degPerSec: (rpm) => (rpm / 60) * 360,
  },
  speeds: [12, 4, 1],
  speed: 4,
  gauge: { max: 60, red: 50, minor: 2, major: 10, label: '凸轮转速', unit: '转/分', value: (st) => st.rate, readout: (v) => Math.round(v) },
  plot: { label: '从动件升程 vs 凸轮转角', x: (phi) => phi / 360, y: (phi) => s(phi) / LIFT, yUnit: '升程', xTicks: ['0°', '凸轮转角', '360°'], yMin: 1.5 },
  chart: { label: '升程循环', note: '升 110°、顶停 80°、回 88°、底停共 82°。曲线为平滑近似示意。拖动可回放。', markers: [{ at: 70, kind: 'tick' }, { at: 180, kind: 'tick' }, { at: 260, kind: 'tick' }, { at: 348, kind: 'tick' }] },
  layers: [{ key: 'frame', label: '机架与导轨', on: true }, { key: 'pitch', label: '基圆与理论曲线', on: true }],
  view: { target: [0.1, 0.75, 0], dir: [6.5, 3.5, -8], radius: 3.7, radiusFigure: 3.85, radiusCompact: 4.6, minDist: 6, maxDist: 48,
    box: [[-1.5, -1.95, -1.55], [1.5, 3.45, 1.55]] },
  compactCallouts: [1, 2, 3, 6, 11],

  build(kit) {
    const { THREE, part, ghost, M, markLine, lineMat, springGeometry, xCyl, scene } = kit;
    const root = new THREE.Group();
    scene.add(root);

    /* ---------- 凸轮（profile 在 YZ，轴向 X） ---------- */
    const cam = new THREE.Group();
    root.add(cam);
    const camPts = [];
    for (let k = 0; k <= 480; k++) {
      const a = k / 480 * 360;
      camPts.push(new THREE.Vector2(Rprof(a) * Math.cos(a * D2R), Rprof(a) * Math.sin(a * D2R)));
    }
    const camShape = new THREE.Shape(camPts);
    const hole = new THREE.Path(); hole.absarc(0, 0, 0.15, 0, Math.PI * 2, true);
    camShape.holes.push(hole);
    const camGeo = new THREE.ExtrudeGeometry(camShape, { depth: DEPTH, bevelEnabled: false, curveSegments: 8 });
    camGeo.rotateY(Math.PI / 2);
    camGeo.translate(-DEPTH / 2, 0, 0);
    cam.add(part(camGeo, M.steel));
    const tick = markLine(0.2, RB - 0.08);      // 指向低位起点（profile 102°）
    tick.rotation.x = (102 - 90) * D2R;
    tick.position.x = DEPTH / 2 + 0.015;
    cam.add(tick);

    /* ---------- 基圆圈 ---------- */
    const baseRing = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(
      Array.from({ length: 72 }, (_, k) => {
        const a = k / 72 * Math.PI * 2;
        return new THREE.Vector3(DEPTH / 2 + 0.02, Math.sin(a) * RB, -Math.cos(a) * RB);
      })), lineMat);

    /* ---------- 从动件：滚子 + 顶杆 + 横梁 + 弹簧 ---------- */
    const follower = new THREE.Group();
    root.add(follower);
    follower.add(part(xCyl(ROLLER, 0.42, 28), M.alloy));
    const stem = part(new THREE.CylinderGeometry(0.05, 0.05, 1.1, 16).translate(0, 0.55, 0), M.steel);
    follower.add(stem);
    const cross = part(new THREE.BoxGeometry(1.7, 0.2, 0.8), M.dark);
    cross.position.y = 1.1;
    follower.add(cross);
    const collar = part(new THREE.CylinderGeometry(0.17, 0.17, 0.12, 24), M.rubber);
    collar.position.y = 0.98;
    follower.add(collar);
    const SPRING_TOP = 3.05;
    const springMesh = part(springGeometry(0.16, 7, 0.02), M.steel, { edges: false });
    root.add(springMesh);
    const washer = part(new THREE.CylinderGeometry(0.24, 0.24, 0.05, 24), M.steel);
    washer.position.y = SPRING_TOP - 0.03;
    root.add(washer);

    /* ---------- 导轨 ---------- */
    const rails = new THREE.Group();
    root.add(rails);
    [-1.02, 1.02].forEach((x) => {
      const r = ghost(new THREE.BoxGeometry(0.26, 2.5, 0.9));
      r.position.set(x, 1.75, 0);
      rails.add(r);
    });

    /* ---------- 机架：底板 + 立柱 + 顶板 ---------- */
    const frame = new THREE.Group();
    root.add(frame);
    const plate = part(new THREE.BoxGeometry(3.3, 0.16, 3.2), M.dark);
    plate.position.y = -1.87;
    frame.add(plate);
    [-1.28, 1.28].forEach((x) => {
      const col = ghost(new THREE.BoxGeometry(0.3, 4.94, 0.3));
      col.position.set(x, 0.56, 0);
      frame.add(col);
    });
    const topPlate = part(new THREE.BoxGeometry(3.1, 0.2, 1.2), M.dark);
    topPlate.position.y = 3.14;
    frame.add(topPlate);

    /* ---------- 凸轮轴 + 轴承 ---------- */
    const shaft = part(xCyl(0.085, 2.6, 18), M.steel);
    shaft.position.y = 0;
    root.add(shaft);
    [-1.05, 1.05].forEach((x) => {
      const b = ghost(new THREE.BoxGeometry(0.34, 0.8, 0.34));
      b.position.set(x, -0.75, 0);
      root.add(b);
    });

    /* ---------- pose ---------- */
    function pose(theta, dt, st) {
      cam.rotation.x = theta * D2R;
      const p = mod(theta, 360);
      const lift = s(p);
      follower.position.y = RB + lift + ROLLER;
      // 弹簧：固定锚点向下压到卡圈
      const collarY = follower.position.y + 0.98;
      springMesh.position.y = collarY;
      springMesh.scale.y = Math.max(0.05, SPRING_TOP - collarY);
    }
    return {
      root,
      pose,
      setLayer(key, on) {
        if (key === 'frame') { frame.visible = on; rails.visible = on; shaft.visible = on; }
        if (key === 'pitch') baseRing.visible = on;
      },
      callouts: [
        { n: 1, name: '凸轮', at: (v) => v.set(0.28, -0.85, 0.95) },
        { n: 2, name: '滚子', at: (v) => follower.localToWorld(v.set(0.24, 0, 0)) },
        { n: 3, name: '顶杆', at: (v) => follower.localToWorld(v.set(0, 0.55, 0)) },
        { n: 4, name: '横梁', at: (v) => follower.localToWorld(v.set(-0.85, 1.14, 0.2)) },
        { n: 5, name: '复位弹簧', at: (v) => v.set(0, (follower.position.y + 0.98 + SPRING_TOP) / 2, 0.2) },
        { n: 6, name: '导轨', at: (v) => v.set(1.35, 2.2, 0.45) },
        { n: 7, name: '顶板', at: (v) => v.set(0.4, 3.24, 0.55) },
        { n: 8, name: '凸轮轴', at: (v) => v.set(1.45, 0, 0) },
        { n: 9, name: '基圆（RB）', at: (v) => { const a = 140 * D2R; return v.set(DEPTH / 2 + 0.02, Math.sin(a) * RB, -Math.cos(a) * RB); } },
        { n: 10, name: '标记线', at: (v) => tick.localToWorld(v.set(0, 0, 0)) },
        { n: 11, name: '轴承座', at: (v) => v.set(-1.05, -1.15, 0.25) },
        { n: 12, name: '底板', at: (v) => v.set(1.5, -1.98, 1.35) },
      ],
      readouts: [
        { label: '凸轮转角', value: ({ phi }) => `${Math.round(phi)}°` },
        { label: '从动件升程', value: ({ phi }) => `${s(phi).toFixed(2)} / 0.55` },
        { label: '升程进度', value: ({ phi }) => `${Math.round(s(phi) / LIFT * 100)}%` },
        { label: '运动状态', value: ({ phi }) => {
          const p = mod(phi, 360);
          if (p < 70 || p >= 348) return '低位停留';
          if (p < 180) return { text: '升程中', cls: 'on' };
          if (p < 260) return '高位停留';
          return { text: '回程中', cls: 'hot' };
        } },
        { label: '弹簧压缩', value: ({ phi }) => `${(LIFT - s(phi)).toFixed(2)}（0 至 0.55）` },
      ],
    };
  },
};
