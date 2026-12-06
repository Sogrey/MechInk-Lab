/* =========================================================================
   Mechanism: slider-crank — 曲柄滑块（基础机构）.
   Driver theta = crank angle. One cycle = 360.
   phi 0 = slider at far end, 180 = at the near end.
   Closed form only: slider position from the crank angle, honest phases.
   ========================================================================= */
import { HUES, D2R, mod } from '../kit.js';

// ---------- constants + closed-form kinematics ----------
const R = 0.8;              // 曲柄半径
const L = 2.4;              // 连杆长度
const slideX = (a) => R * Math.cos(a * D2R) + Math.sqrt(L * L - (R * Math.sin(a * D2R)) ** 2);
const home = (a) => slideX(a) - (L - R);                    // 0..1.6，距近端
const tiltDeg = (a) => {                                    // 连杆摆角（相对滑块轨道）
  const s = Math.sin(a * D2R), c = Math.cos(a * D2R);
  return Math.abs(Math.atan2(-s, slideX(a) / R - c)) * 180 / Math.PI;
};
const speedRatio = (a) => {                                 // 滑块速度 / 曲柄销切速
  const s = Math.sin(a * D2R), c = Math.cos(a * D2R);
  const d = -R * s - (R * R * s * c) / Math.sqrt(L * L - (R * R * s * s));
  return Math.abs(d) / R;
};

const C = { in: HUES.blue, pw: HUES.red };

export default {
  id: 'slider-crank',
  meta: {
    pageTitle: '曲柄滑块是怎么工作的',
    fig: '图 03',
    caption: '曲柄滑块 · 基础机构 · 剖视',
    title: '曲柄滑块：旋转与往复之间的<em>翻译官</em>',
    lede: '曲柄连杆加滑块，是最基础的传动骨架。内燃机的活塞、压气机的柱塞、缝纫机的针，核心都是这一副骨头。拖动模型可换角度。',
    titleBlock: { title: '曲柄滑块机构', dwg: 'SC-01-003' },
    alt: '曲柄滑块机构的三维互动演示图',
    layout: 'sheet',
  },
  cycle: 360,
  start: 20,
  phases: [
    { name: '拉回', nick: '拉', list: '拉回', short: '拉回', key: '向轮运动', color: C.in,
      text: '从最远端出发，曲柄销扫过上半圈，连杆把滑块朝轮的方向拖回。两端（0° 与 180°）滑块速度为零，中段最快——活塞在止点换向就是同一回事。' },
    { name: '推出', nick: '推', list: '推出', short: '推出', key: '背轮运动', color: C.pw,
      text: '越过最近端后，曲柄销转下半圈，连杆把滑块重新推向外。回到最远端正好一圈，随后自动开始下一次往复。内燃机里，曲轴推活塞做排气与进气，用的正是同一副几何。' },
  ],
  bounds: () => [0, 180],
  instances: { count: 1, label: '滑块机构', short: '机构', offset: [0] },
  driver: {
    inputLabel: '转速',
    inputHint: '曲柄轮每分钟转多少圈。',
    input: 0.3,
    target: (x) => 10 + 110 * x,
    inputFormat: (x) => `${Math.round(10 + 110 * x)} 转/分`,
    inertia: 2,
    degPerSec: (rpm) => (rpm / 60) * 360,
  },
  speeds: [8, 4, 1],
  speed: 4,
  gauge: { max: 120, red: 100, minor: 5, major: 20, label: '转速', unit: '转/分', value: (s) => s.rate, readout: (v) => Math.round(v) },
  plot: { label: '滑块位移 vs 曲柄转角', x: (phi) => phi / 360, y: (phi) => home(phi) / 1.6, yUnit: '行程', xTicks: ['0° 远端', '180° 近端', '360° 远端'], yMin: 1.5 },
  chart: { label: '行程图', note: '180° 附近滑块换向（近端）。拖动可回放，两段颜色对应两个行程。', markers: [{ at: 180, kind: 'tick' }] },
  layers: [{ key: 'casing', label: '导轨与底座', on: true }],
  view: { target: [1.5, 0.1, 0.2], dir: [5, 4.5, -11], radius: 2.85, radiusFigure: 2.95, radiusCompact: 3.5, minDist: 4, maxDist: 48,
    box: [[-0.9, -1.55, -0.7], [4.3, 1.15, 0.9]] },
  compactCallouts: [1, 3, 4, 5, 6],

  build(kit) {
    const { THREE, part, ghost, M, markLine, lineMat, scene } = kit;
    const root = new THREE.Group();
    scene.add(root);
    const zCyl = (r, len, seg = 40) => new THREE.CylinderGeometry(r, r, len, seg).rotateX(Math.PI / 2);

    /* ---------- 曲柄轮（绕 Z） ---------- */
    const wheel = new THREE.Group();
    root.add(wheel);
    wheel.add(part(zCyl(R + 0.18, 0.16), M.steel));
    const spokes = [];
    for (let k = 0; k < 6; k++) {
      const a = k / 6 * Math.PI * 2 + 0.26;
      spokes.push(new THREE.Vector3(Math.cos(a) * 0.2, Math.sin(a) * 0.2, -0.07),
                  new THREE.Vector3(Math.cos(a) * (R - 0.14), Math.sin(a) * (R - 0.14), -0.07));
    }
    wheel.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(spokes), lineMat));
    const pin = part(zCyl(0.1, 0.5, 20), M.steel); pin.position.set(R, 0, 0.2); wheel.add(pin);
    const mark = markLine(0.3, 0.05); mark.rotation.z = -Math.PI / 2; mark.position.z = 0.11; wheel.add(mark);

    /* ---------- 连杆 ---------- */
    const rod = new THREE.Group();
    root.add(rod);
    rod.add(part(new THREE.BoxGeometry(L, 0.14, 0.1).translate(L / 2, 0, 0), M.steel));
    rod.position.z = 0.45;

    /* ---------- 滑块 + 导轨 ---------- */
    const block = part(new THREE.BoxGeometry(0.7, 0.5, 0.6), M.alloy);
    root.add(block);
    const guide = ghost(new THREE.BoxGeometry(2.7, 0.7, 0.8));   // 隐藏线外壳：导轨罩
    guide.position.set(2.4, 0, 0.45);
    root.add(guide);

    /* ---------- 轴承座 + 底座 ---------- */
    const stand = ghost(new THREE.BoxGeometry(0.55, 1.05, 0.55));
    stand.position.set(0, -0.78, 0.12);
    root.add(stand);
    const base = part(new THREE.BoxGeometry(4.6, 0.14, 1.5), M.dark);
    base.position.set(1.55, -1.42, 0.25);
    root.add(base);
    root.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(
      [new THREE.Vector3(-1.0, -1.36, 0.25), new THREE.Vector3(4.25, -1.36, 0.25)]), lineMat));

    /* ---------- pose ---------- */
    function pose(theta) {
      const a = theta * D2R;
      wheel.rotation.z = a;
      const px = R * Math.cos(a), py = R * Math.sin(a);
      const sx = slideX(theta);
      rod.position.x = px; rod.position.y = py;
      rod.rotation.z = Math.atan2(-py, sx - px);
      block.position.set(sx, 0, 0.45);
    }
    return {
      root,
      pose,
      setLayer(key, on) { if (key === 'casing') { guide.visible = on; stand.visible = on; base.visible = on; } },
      callouts: [
        { n: 1, name: '曲柄轮', at: (v) => v.set(-0.55, -0.8, 0.1) },
        { n: 2, name: '曲柄销', at: (v) => pin.localToWorld(v.set(0, 0, 0.28)) },
        { n: 3, name: '连杆', at: (v) => rod.localToWorld(v.set(L * 0.5, 0.08, 0)) },
        { n: 4, name: '滑块', at: (v) => block.localToWorld(v.set(0, 0.27, 0)) },
        { n: 5, name: '导轨', at: (v) => v.set(3.5, 0.42, 0.85) },
        { n: 6, name: '轮轴承座', at: (v) => v.set(0, -1.05, 0.42) },
        { n: 7, name: '底座', at: (v) => v.set(3.7, -1.5, 0.95) },
        { n: 8, name: '转向标记', at: (v) => mark.localToWorld(v.set(0, 0, 0)) },
      ],
      readouts: [
        { label: '曲柄转角', value: ({ phi }) => `${Math.round(phi)}°` },
        { label: '滑块行程', value: ({ phi }) => `${home(phi).toFixed(2)}（0 至 1.60）` },
        { label: '滑块速度比', value: ({ phi }) => `${speedRatio(phi).toFixed(2)}× 曲柄销` },
        { label: '运动方向', value: ({ phi }) => (mod(phi, 360) < 180 ? '拉回（向轮）' : { text: '推出（背轮）', cls: 'on' }) },
        { label: '连杆摆角', value: ({ phi }) => `${tiltDeg(phi).toFixed(1)}°` },
      ],
    };
  },
};
