/* =========================================================================
   Mechanism: geneva — 槽轮机构（日内瓦机构，09）.
   Driver theta = 主动拨盘转角. One cycle = 360（拨盘转一圈，槽轮分度一次）.
   四槽槽轮：拨盘每转一圈，拨销进槽把槽轮推过 90°，其余时间由锁止弧卡住。
   全部闭式：拨销位置由 theta 直接算出，槽轮角度只由拨销几何决定。
   ========================================================================= */
import { HUES, D2R, mod, smooth } from '../kit.js';

// ---------- 几何常量 ----------
const SLOTS = 4;
const D = 1.5;                       // 中心距（拨盘轴 → 槽轮轴）
const R_PIN = D * Math.sin(Math.PI / SLOTS);  // 拨销半径 = 1.0607
const RW = 0.95;                     // 槽轮半径
const R0 = 0.30;                     // 槽底半径
const WS = 0.075;                    // 槽半宽
const DEPTH = 0.16;                  // 槽轮板厚
const LOCK_R = 0.535;                 // 锁止弧半径（拨盘锁止盘，离槽轮外缘留 0.015 间隙）
const ENGAGE_MID = 180;              // 啮合发生在 theta=180 附近
const HALF_SWEEP = 180 / SLOTS;      // 45°：拨销扫槽半角

const C = { in: HUES.blue, co: HUES.ochre, pw: HUES.red, grey: HUES.grey };

/** 拨销相对槽轮中心的方向角（度，u 角约定：y=sin,z=-cos） */
function pinDir(theta) {
  const a = theta * D2R;
  return Math.atan2(R_PIN * Math.sin(a), D + R_PIN * Math.cos(a)) / D2R;
}

/** 槽轮转角（度，连续累计；每个拨盘周期倒退 90°） */
function wheelAngle(theta) {
  const rev = Math.floor(theta / 360);
  const t = mod(theta, 360);
  const base = -90 * rev;
  if (t > ENGAGE_MID - HALF_SWEEP && t < ENGAGE_MID + HALF_SWEEP) {
    return base + (pinDir(theta) - HALF_SWEEP);
  }
  return base + (t <= ENGAGE_MID - HALF_SWEEP ? 0 : -90);
}

/** 槽轮是否在转动 */
const isIndexing = (theta) => {
  const t = mod(theta, 360);
  return t > ENGAGE_MID - HALF_SWEEP && t < ENGAGE_MID + HALF_SWEEP;
};

/** 分度进度 0..1（用于读数与曲线） */
function indexProgress(phi) {
  const t = mod(phi, 360);
  const a = ENGAGE_MID - HALF_SWEEP, b = ENGAGE_MID + HALF_SWEEP;
  if (t <= a) return 0;
  if (t >= b) return 1;
  return smooth(a, b, t);
}

export default {
  id: 'geneva',
  meta: {
    pageTitle: '槽轮机构是怎么工作的',
    fig: '图 09',
    caption: '槽轮机构（日内瓦） · 四槽 · 单拨销',
    title: '槽轮：把连续转动<em>切成停顿</em>',
    lede: '拨盘一直转，槽轮却走一格停三格——拨销进槽时推它 90°，其余时间锁止弧把它按住。电影放映机、自动装配线的分度盘都靠这一手。',
    titleBlock: { title: '槽轮机构', dwg: 'GV-03-009' },
    alt: '四槽槽轮机构的三维互动演示图',
    layout: 'sheet',
  },
  cycle: 360,
  start: 90,
  phases: [
    { name: '锁止停留', nick: '锁', list: '锁止', short: '锁止', key: '锁止弧卡住', color: C.grey,
      text: '拨销在槽外，拨盘上的锁止弧贴着槽轮外缘，两者之间只能滑动。槽轮被按住不动——这一段占掉整圈的 75%，正是“走一格停三格”的来源。' },
    { name: '拨销入槽', nick: '入', list: '入槽', short: '入槽', key: '进槽', color: C.in,
      text: '拨销从槽口切线方向切入径向槽。此刻锁止弧刚好脱开，槽轮开始获得转动约束：槽壁推着槽轮转，转速由零缓慢升起。' },
    { name: '拨动分度', nick: '拨', list: '分度', short: '分度', key: '推过 90°', color: C.pw,
      text: '拨销沿槽滑动，把槽轮推过 90°。槽轮的角速度先快后慢——分度中段的转速最高，所以槽轮的惯性载荷也是这时最大。' },
    { name: '出槽复位', nick: '出', list: '出槽', short: '出槽', key: '拨销脱离', color: C.co,
      text: '拨销滑到槽底后沿切线离开，槽轮被新的锁止弧重新按住。分度结束，等待拨盘转到下一圈再来一次。' },
  ],
  bounds: () => [0, ENGAGE_MID - HALF_SWEEP, ENGAGE_MID, ENGAGE_MID + HALF_SWEEP],
  instances: { count: 1, label: '槽轮机构', short: '槽轮', offset: [0] },
  driver: {
    inputLabel: '拨盘转速',
    inputHint: '主动拨盘每分钟转多少圈。',
    input: 0.3,
    target: (x) => 10 + 110 * x,
    inputFormat: (x) => `${Math.round(10 + 110 * x)} 转/分`,
    inertia: 2,
    degPerSec: (rpm) => (rpm / 60) * 360,
  },
  speeds: [8, 4, 1],
  speed: 4,
  gauge: { max: 120, red: 100, minor: 5, major: 20, label: '拨盘转速', unit: '转/分', value: (s) => s.rate, readout: (v) => Math.round(v) },
  plot: { label: '槽轮分度进度 vs 拨盘转角', x: (phi) => phi / 360, y: (phi) => indexProgress(phi), yUnit: '进度', xTicks: ['0° 锁止', '180° 拨动', '360°'], yMin: 1.5 },
  chart: { label: '分度循环', note: '拨盘一圈 = 一次分度：锁止 270°，分度 90°。拖动可回放。', markers: [{ at: 135, kind: 'tick' }, { at: 180, kind: 'tick' }, { at: 225, kind: 'tick' }] },
  layers: [{ key: 'frame', label: '机座与轴', on: true }],
  view: { target: [0, -0.05, 0.55], dir: [7.6, 5.2, -9.2], radius: 3.5, radiusFigure: 3.6, radiusCompact: 4.3, minDist: 5, maxDist: 46,
    box: [[-0.5, -1.5, -1.35], [0.5, 1.35, 2.6]] },
  compactCallouts: [1, 2, 3, 5],

  build(kit) {
    const { THREE, part, ghost, M, markLine, lineMat, ghostLine, scene } = kit;
    const root = new THREE.Group();
    scene.add(root);

    /* ---------- 槽轮板：圆形 + 4 条径向槽（Shape 多边形） ---------- */
    const shape = new THREE.Shape();
    const PT = (r, aDeg) => { const a = aDeg * D2R; return { x: r * Math.cos(a), y: r * Math.sin(a) }; };
    const base = 360 / SLOTS;
    const dRim = Math.asin(WS / RW) / D2R;
    const dBot = Math.asin(WS / R0) / D2R;
    let first = true;
    for (let i = 0; i < SLOTS; i++) {
      const a0 = 45 + base * i;
      const N = PT(RW, a0 - dRim), E = PT(RW, a0 + dRim);
      const n = PT(R0, a0 - dBot), e = PT(R0, a0 + dBot);
      if (first) { shape.moveTo(N.x, N.y); first = false; } else { shape.lineTo(N.x, N.y); }
      shape.lineTo(n.x, n.y);
      shape.absarc(0, 0, R0, (a0 - dBot) * D2R, (a0 + dBot) * D2R, false);
      shape.lineTo(E.x, E.y);
      // 外缘圆弧：从 E 走到下一槽的 N
      const aNext = a0 + base - dRim;
      shape.absarc(0, 0, RW, (a0 + dRim) * D2R, aNext * D2R, false);
    }
    shape.closePath();
    const hole = new THREE.Path();
    hole.absarc(0, 0, 0.16, 0, Math.PI * 2, true);
    shape.holes.push(hole);
    const wheelGeo = new THREE.ExtrudeGeometry(shape, { depth: DEPTH, bevelEnabled: false, curveSegments: 12 });
    wheelGeo.rotateY(Math.PI / 2);
    wheelGeo.translate(-DEPTH / 2, 0, 0);

    const wheel = new THREE.Group();
    wheel.position.set(0, 0, D);
    root.add(wheel);
    wheel.add(part(wheelGeo, M.steel));
    // 分度标记线（槽轮上的红色短线，肉眼可数）
    const wMark = markLine(0.2, RW - 0.26);
    wMark.rotation.x = 45 * D2R;
    wMark.position.x = DEPTH / 2 + 0.012;
    wheel.add(wMark);

    /* ---------- 主动拨盘：带缺口的锁止盘 + 拨销 ---------- */
    const drv = new THREE.Group();
    root.add(drv);
    const notch = 34;                                    // 缺口半角（度）
    const dShape = new THREE.Shape();
    dShape.moveTo(0, 0);
    const aStart = (notch) * D2R, aEnd = (360 - notch) * D2R;
    dShape.absarc(0, 0, LOCK_R, aStart, aEnd, false);
    dShape.closePath();
    const dShapeHole = new THREE.Path();
    dShapeHole.absarc(0, 0, 0.09, 0, Math.PI * 2, true);
    dShape.holes.push(dShapeHole);
    const dGeo = new THREE.ExtrudeGeometry(dShape, { depth: 0.14, bevelEnabled: false, curveSegments: 24 });
    dGeo.rotateY(Math.PI / 2);
    dGeo.translate(-0.07, 0, 0);
    drv.add(part(dGeo, M.alloy));
    // 曲柄臂 + 拨销
    const arm = part(new THREE.BoxGeometry(0.1, 0.13, R_PIN).translate(0, 0, -R_PIN / 2), M.steel);
    arm.position.z = 0;
    drv.add(arm);
    const pinG = part(kit.xCyl(0.06, 0.34, 18), M.copper);
    pinG.position.set(0.04, 0, -R_PIN);
    drv.add(pinG);

    /* ---------- 轴与轴承座 ---------- */
    const shaftW = part(kit.xCyl(0.1, DEPTH + 0.5, 18), M.steel);
    shaftW.position.set(0, 0, D);
    root.add(shaftW);
    const shaftD = part(kit.xCyl(0.07, 0.5, 18), M.steel);
    shaftD.position.set(-0.26, 0, 0);
    root.add(shaftD);
    const stands = new THREE.Group();
    root.add(stands);
    [[0, D], [0, 0]].forEach(([y, z]) => {
      const s = ghost(new THREE.BoxGeometry(0.5, 0.9, 0.5));
      s.position.set(0, -0.62, z);
      stands.add(s);
    });
    const basePlate = part(new THREE.BoxGeometry(1.1, 0.12, 3.0), M.dark);
    basePlate.position.set(0, -1.12, 0.6);
    stands.add(basePlate);

    /* ---------- 锁止弧提示：拨盘锁止盘的虚线外圆 ---------- */
    const lockRing = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(
      Array.from({ length: 48 }, (_, k) => {
        const a = k / 48 * Math.PI * 2;
        return new THREE.Vector3(-0.07 + 0.01, Math.sin(a) * LOCK_R, -Math.cos(a) * LOCK_R);
      })), ghostLine);
    lockRing.computeLineDistances();
    root.add(lockRing);

    /* ---------- pose ---------- */
    function pose(theta) {
      drv.rotation.x = theta * D2R;
      wheel.rotation.x = wheelAngle(theta) * D2R;
    }
    pose(90);

    return {
      root,
      pose,
      setLayer(key, on) { if (key === 'frame') { stands.visible = on; } },
      callouts: [
        { n: 1, name: '主动拨盘', at: (v) => v.set(-0.3, -0.36, 0.3) },
        { n: 2, name: '拨销', at: (v) => pinG.localToWorld(v.set(0.1, 0, 0)) },
        { n: 3, name: '锁止弧', at: (v) => v.set(0.5, LOCK_R * 0.72, 0.5) },
        { n: 4, name: '槽轮（4 槽）', at: (v) => v.set(DEPTH / 2 + 0.04, RW * 0.5, D - RW * 0.5) },
        { n: 5, name: '径向槽', at: (v) => v.set(DEPTH / 2 + 0.04, -0.5, D + 0.3) },
        { n: 6, name: '槽轮轴', at: (v) => v.set(DEPTH / 2 + 0.2, 0, D) },
        { n: 7, name: '底板', at: (v) => v.set(0.4, -1.2, 1.4) },
        { n: 8, name: '分度标记', at: (v) => wMark.localToWorld(v.set(0, 0, 0)) },
      ],
      readouts: [
        { label: '拨盘转角', value: ({ phi }) => `${Math.round(phi)}°` },
        { label: '槽轮转角', value: ({ phi }) => `${Math.round(mod(wheelAngle(phi), 360))}°（每圈 -90°）` },
        { label: '槽轮状态', value: ({ phi }) => (isIndexing(phi) ? { text: '分度中', cls: 'on' } : '锁止停留') },
        { label: '停留占比', value: () => '75%（270° / 360°）' },
        { label: '分度方式', value: () => '四槽 · 单拨销 · 90° 步进' },
      ],
    };
  },
};
