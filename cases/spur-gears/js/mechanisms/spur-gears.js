/* =========================================================================
   Mechanism: spur gear pair — 直齿轮副（外啮合）.
   Two parallel shafts along X; profiles live in the YZ plane.
   Driver theta = input gear angle. z1 = 20 drives z2 = 32, so output
   turns the other way at 20/32 of the speed. One marked tooth pair
   meshes once per input revolution; the bands in the chart are that pair.
   ========================================================================= */
import { HUES, D2R, mod, smooth, clamp01 } from '../kit.js';

// ---------- geometry ----------
const Z1 = 20, Z2 = 32;                    // 齿数
const R1 = 0.72, R2 = 1.152;               // 节圆半径（crest 节圆，齿根向内 0.05）
const DEPTH = 0.24;                        // 齿宽
// 中心连线方向：主动轮上 5 号齿中心所在的射向（约 +Y）
const THETA_M = (5 + 0.25) * (360 / Z1);   // 94.5°
const u = (deg) => { const a = deg * D2R; return { y: Math.sin(a), z: -Math.cos(a) }; };
const c1 = { y: -0.93, z: -0.2 };                        // 主动轮中心
const c2 = { y: c1.y + (R1 + R2) * u(THETA_M).y, z: c1.z + (R1 + R2) * u(THETA_M).z };
// 基准偏置：phi = 120 时标记齿对恰好在节点上对齐
const OFF1 = -120;                                       // g1 附加角
const B2 = ((THETA_M + 180) - 0.75 * (360 / Z2));        // g2 附加角（空槽 0 对准节点）
const ratio = Z1 / Z2;                                   // 0.625

// 接触区（示意）：啮入/节点/啮出的转角带
const ENGAGE = [106, 148];                               // 标记齿对接触带
const CROSS = 120;                                       // 接触点扫过节点

const C = { grey: HUES.grey, in: HUES.blue, pw: HUES.red, co: HUES.ochre };

// 从动轮当前角（度，带基准）
const outAngle = (phi) => mod(B2 - (phi - CROSS) * ratio, 360);

export default {
  id: 'spur-gears',
  meta: {
    pageTitle: '直齿轮啮合是怎么工作的',
    fig: '图 04',
    caption: '直齿圆柱齿轮副 · 外啮合 · 20/32',
    title: '直齿轮：把旋转<em>原样交给</em>下一根轴',
    lede: '主动轮 20 齿、从动轮 32 齿：转向相反，转速降到 62.5%。接触点几乎不动——就在两节圆相切的节点上。拖动模型可换角度。',
    titleBlock: { title: '直齿轮副', dwg: 'GEA-SP-004' },
    alt: '直齿轮副啮合传动的三维互动演示图',
    layout: 'sheet',
  },
  cycle: 360,
  start: 30,
  phases: [
    { name: '空程·前', nick: '待', list: '空程', short: '空程', key: '空程', color: C.grey,
      text: '标记齿对还没进入接触区。两齿面之间留着侧隙，主动轮空转极小角度也不会带动从动轮；实际的传动由别的齿对在节点附近接力完成。' },
    { name: '啮入', nick: '入', list: '啮入', short: '啮入', key: '接触趋近', color: C.in,
      text: '标记齿对沿啮合线进入接触：先是主动齿根一侧推向从动齿顶，接触点从啮合线远端向节点移动，齿面压力迅速建立。' },
    { name: '节点传递', nick: '传', list: '传递', short: '传递', key: '节点接触', color: C.pw,
      text: '接触点扫过节点——两节圆的切点。这一瞬间两轮表面速度完全一致，相当于纯滚动，扭矩沿着接触法线传递，齿面被压出一小片接触斑。' },
    { name: '啮出', nick: '出', list: '啮出', short: '啮出', key: '接触远离', color: C.co,
      text: '接触点越过节点后移向脱离端，两齿面开始相对滑动。滑动的方向使被动齿顶一侧磨损更快，所以实际齿轮都要润滑。' },
    { name: '空程·后', nick: '返', list: '空程·后', short: '空程', key: '空程', color: C.grey,
      text: '标记齿对脱开，回到空程。主动轮每转 18°（一个齿距的圆心角）就有下一对齿接班；同一圈里 20 个齿轮番接过载荷，32 齿的从动轮只转 11.25°。' },
  ],
  bounds: () => [0, ENGAGE[0] - 14, CROSS, 134, 210],
  instances: { count: 1, label: '齿轮副', short: '副', offset: [0] },
  driver: {
    inputLabel: '输入转速',
    inputHint: '电机带动主动轮每分钟转多少圈。',
    input: 0.25,
    target: (x) => 6 + 60 * x,
    inputFormat: (x) => `${Math.round(6 + 60 * x)} 转/分`,
    inertia: 2,
    degPerSec: (rpm) => (rpm / 60) * 360,
  },
  speeds: [12, 4, 1],
  speed: 4,
  gauge: { max: 70, red: 58, minor: 2, major: 10, label: '输入转速', unit: '转/分', value: (s) => s.rate, readout: (v) => Math.round(v) },
  plot: { label: '从动轮转角 vs 主动轮转角', x: (phi) => phi / 360, y: (phi) => mod(-(phi - CROSS) * ratio, 360) / 360,
    yUnit: '圈', xTicks: ['0°', '主动轮转角', '360°'], yMin: 1.5 },
  chart: { label: '啮合循环', note: '标记齿对每圈啮合一次；灰色空程由其它齿对接力。拖动可回放。', markers: [{ at: CROSS, kind: 'tick' }] },
  layers: [{ key: 'frame', label: '机座与轴系', on: true }, { key: 'pitch', label: '节圆与啮合线', on: true }],
  view: { target: [0.15, 0.05, -0.05], dir: [8, 3, -6], radius: 3.45, radiusFigure: 3.6, radiusCompact: 4.3, minDist: 6, maxDist: 48,
    box: [[-1.85, -2.15, -1.65], [1.75, 2.25, 1.45]] },
  compactCallouts: [1, 2, 3, 5, 9],

  build(kit, { state }) {
    const { THREE, part, ghost, M, gearGeometry, markLine, lineMat, xCyl, ghostLine, scene } = kit;
    const root = new THREE.Group();
    scene.add(root);
    const P3 = (y, z, x = 0) => new THREE.Vector3(x, y, z);

    /* ---------- 齿轮（profile 在 YZ 平面，轴向沿 X） ---------- */
    const g1 = new THREE.Group();
    g1.position.copy(P3(c1.y, c1.z));
    root.add(g1);
    g1.add(part(gearGeometry(R1, Z1, DEPTH, 0.16, 0.05), M.steel));
    const tick1 = markLine(0.14, R1 - 0.2); tick1.rotation.x = (THETA_M - 90) * D2R; tick1.position.x = DEPTH / 2 + 0.012; g1.add(tick1);

    const g2 = new THREE.Group();
    g2.position.copy(P3(c2.y, c2.z));
    root.add(g2);
    g2.add(part(gearGeometry(R2, Z2, DEPTH, 0.2, 0.05), M.alloy));
    const tick2 = markLine(0.16, R2 - 0.3); tick2.rotation.x = (0.25 * (360 / Z2) - 90) * D2R; tick2.position.x = DEPTH / 2 + 0.012; g2.add(tick2);

    /* ---------- 节圆 / 中心连线 / 啮合线（YZ 平面） ---------- */
    const ringYZ = (cx, r) => new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(
      Array.from({ length: 72 }, (_, k) => {
        const a = k / 72 * Math.PI * 2;
        return P3(cx.y + Math.sin(a) * r, cx.z - Math.cos(a) * r, DEPTH / 2 + 0.015);
      })), lineMat);
    const pitchRings = new THREE.Group();
    pitchRings.add(ringYZ(c1, R1), ringYZ(c2, R2));

    const cLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints([
      P3(c1.y - u(THETA_M).y * 0.4, c1.z - u(THETA_M).z * 0.4), P3(c2.y + u(THETA_M).y * 0.4, c2.z + u(THETA_M).z * 0.4)]), ghostLine);
    cLine.computeLineDistances();
    pitchRings.add(cLine);

    const pDot = P3(c1.y + u(THETA_M).y * R1, c1.z + u(THETA_M).z * R1);      // 节点（世界系）
    const tang = u(THETA_M + 90), press = 25;
    const actDir = u(THETA_M + 90 + press);                                     // 啮合线方向
    const actMat = new THREE.LineBasicMaterial({ color: 0xe5482f, transparent: true, opacity: 0.62 });
    const actLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints([
      P3(pDot.y - actDir.y * 0.85, pDot.z - actDir.z * 0.85), P3(pDot.y + actDir.y * 0.85, pDot.z + actDir.z * 0.85)]), actMat);
    pitchRings.add(actLine);

    /* 接触点（沿啮合线移动） */
    const conGroup = new THREE.Group();
    root.add(conGroup);
    const contactDot = part(new THREE.SphereGeometry(0.055, 16, 12), new THREE.MeshBasicMaterial({ color: 0xd98e04 }));
    contactDot.position.copy(pDot);
    conGroup.add(contactDot);
    const heatDot = part(new THREE.SphereGeometry(0.105, 16, 12), new THREE.MeshBasicMaterial({ color: 0xe5482f, transparent: true, opacity: 0.3, depthWrite: false }));
    conGroup.add(heatDot);

    /* ---------- 轴系 + 电机 + 机座 ---------- */
    const shafts = new THREE.Group();
    root.add(shafts);
    shafts.add(part(xCyl(0.09, 2.3, 20), M.steel));
    shafts.children.at(-1).position.set(-0.15, c1.y, c1.z);
    const outShaft = part(xCyl(0.11, 2.5, 20), M.steel); outShaft.position.set(0.1, c2.y, c2.z); shafts.add(outShaft);
    const motor = new THREE.Group();
    motor.position.set(-1.5, c1.y, c1.z);
    root.add(motor);
    motor.add(part(xCyl(0.34, 0.55, 28), M.dark));
    motor.add(part(new THREE.CircleGeometry(0.3, 28).rotateY(Math.PI / 2).translate(-0.28, 0, 0), M.rubber, { outline: false }));

    const stands = new THREE.Group();
    root.add(stands);
    [[-1.05, c1.y, c1.z], [1.05, c1.y, c1.z], [-1.05, c2.y, c2.z], [1.05, c2.y, c2.z]].forEach(([x, wy, wz]) => {
      const h = wy + 1.33;                       // 从底板顶面(-1.33)到轴心
      const s = ghost(new THREE.BoxGeometry(0.32, h, 0.32));
      s.position.set(x, (wy - 1.33) / 2, wz);
      stands.add(s);
    });
    const plate = part(new THREE.BoxGeometry(3.3, 0.14, 3.5), M.dark);
    plate.position.set(-0.05, -1.4, 0.05);
    stands.add(plate);

    /* ---------- pose ---------- */
    function pose(theta) {
      g1.rotation.x = mod(theta + OFF1, 360) * D2R;
      g2.rotation.x = outAngle(theta) * D2R;
      // 接触点沿啮合线：进入端 → 节点 → 脱离端
      const phi = mod(theta, 360);
      let s = null;
      if (phi >= ENGAGE[0] && phi <= ENGAGE[1]) {
        s = -0.22 + (phi - ENGAGE[0]) / (ENGAGE[1] - ENGAGE[0]) * 0.44;
      }
      if (s == null) {
        contactDot.visible = heatDot.visible = false;
      } else {
        contactDot.visible = heatDot.visible = true;
        contactDot.position.set(0, pDot.y + actDir.y * s, pDot.z + actDir.z * s);
        heatDot.position.copy(contactDot.position);
        const hot = smooth(CROSS - 7, CROSS, phi) * (1 - smooth(CROSS + 22, CROSS + 40, phi));
        heatDot.scale.setScalar(1 + hot * 1.6);
      }
    }
    return {
      root,
      pose,
      setLayer(key, on) {
        if (key === 'frame') { shafts.visible = on; motor.visible = on; stands.visible = on; }
        if (key === 'pitch') pitchRings.visible = on;
      },
      callouts: [
        { n: 1, name: '主动轮 20 齿', at: (v) => v.set(0, c1.y + u(224).y * 0.9, c1.z + u(224).z * 0.9) },
        { n: 2, name: '从动轮 32 齿', at: (v) => v.set(0, c2.y + u(148).y * 1.4, c2.z + u(148).z * 1.4) },
        { n: 3, name: '节点（节圆切点）', at: (v) => v.copy(pDot).addScaledVector(new THREE.Vector3(0, 0, 0), 0) },
        { n: 4, name: '啮合线（25° 压力角）', at: (v) => v.set(0, pDot.y + actDir.y * 0.72, pDot.z + actDir.z * 0.72) },
        { n: 5, name: '中心连线', at: (v) => v.set(0, c1.y + u(THETA_M).y * 1.5, c1.z + u(THETA_M).z * 1.5) },
        { n: 6, name: '节圆', at: (v) => v.set(0, c1.y + u(42).y * R1, c1.z + u(42).z * R1) },
        { n: 7, name: '输入轴', at: (v) => v.set(-1.3, c1.y, c1.z) },
        { n: 8, name: '输出轴', at: (v) => v.set(1.25, c2.y, c2.z) },
        { n: 9, name: '电机', at: (v) => v.set(-1.95, c1.y, c1.z) },
        { n: 10, name: '轴承座', at: (v) => v.set(1.05, c2.y - 0.6, c2.z + 0.3) },
        { n: 11, name: '底板', at: (v) => v.set(1.35, -1.48, 1.4) },
        { n: 12, name: '接触点', at: (v) => contactDot.localToWorld(v.set(0, 0, 0)) },
      ],
      readouts: [
        { label: '主动轮转角', value: ({ phi }) => `${Math.round(phi)}°` },
        { label: '从动轮转角', value: ({ phi }) => `${Math.round(mod(-(phi - CROSS) * ratio, 360))}°（反向）` },
        { label: '传动比', value: () => '20 : 32（减速 1.6×）' },
        { label: '转向', value: () => ({ text: '相反', cls: 'on' }) },
        { label: '接触点', value: ({ phi }) => (phi >= ENGAGE[0] && phi <= ENGAGE[1] ? { text: `啮合线上 ${(((phi - ENGAGE[0]) / (ENGAGE[1] - ENGAGE[0])) * 100).toFixed(0)}%`, cls: 'on' } : '空程（其它齿对接力）') },
      ],
    };
  },
};
