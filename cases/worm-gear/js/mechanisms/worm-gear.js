/* =========================================================================
   Mechanism: worm drive — 蜗杆传动（阿基米德蜗杆示意）.
   Worm axis along X at y=0,z=0; wheel axis along Y, wheel disc in the
   XZ plane at the height of the worm, centre (0,0,1.26). Pitch radii:
   worm 0.30 (thread centre), wheel 0.96 (tooth centre). Single start,
   axial pitch 0.25 -> the wheel advances 15 deg per worm revolution
   (24:1). Lead angle atan(0.25/(2*pi*0.3)) ~ 7.6 deg < equivalent
   friction angle (示意 ~10 deg): self-locking.
   ========================================================================= */
import { HUES, D2R, mod, smooth } from '../kit.js';

const Z_W = 24;                  // 蜗轮齿数
const RW = 0.30;                 // 蜗杆螺纹中心半径
const RWHEEL = 0.96;             // 蜗轮齿中心半径
const PITCH = 0.25;              // 轴向齿距
const WORM_LEN = 1.3;            // 蜗杆螺纹段长
const CWZ = 1.26;                // 蜗轮中心 z
const CROSS_AT = 150;            // 标记螺纹与标记齿在接触区相遇
const B_WORM = 30;               // 蜗杆标记线本地 profile 角
const RATIO = 360 / Z_W;         // 每圈 15°

const C_ = { grey: HUES.grey, in: HUES.blue, pw: HUES.red, co: HUES.ochre };

export default {
  id: 'worm-gear',
  meta: {
    pageTitle: '蜗轮蜗杆是怎么工作的',
    fig: '图 07',
    caption: '阿基米德蜗杆 · 单头 / 24 齿 · 轴交角 90°',
    title: '蜗轮蜗杆：一次只肯<em>交出一个齿</em>',
    lede: '蜗杆转一整圈，蜗轮才前进 15°：减速比 24:1，两轴交错 90°。导程角 7.6° 小于当量摩擦角（示意），所以还能自锁——点“尝试反驱动”试试。',
    titleBlock: { title: '蜗杆传动', dwg: 'WRM-SG-007' },
    alt: '蜗轮蜗杆传动的三维互动演示图',
    layout: 'sheet',
  },
  cycle: 360,
  start: 20,
  phases: [
    { name: '空程·前', nick: '待', list: '空程', short: '空程', key: '空程', color: C_.grey,
      text: '标记螺纹还没到接触区，接力由别的螺纹面完成。转动的蜗杆上，螺纹看起来沿轴向“流动”——这正是它推动蜗轮的方式。' },
    { name: '啮入', nick: '入', list: '啮入', short: '啮入', key: '接触建立', color: C_.in,
      text: '标记螺纹的侧面转向蜗轮齿槽，接触压力在这一段建立；红色标记齿已在接触区等候。' },
    { name: '推进', nick: '推', list: '推进', short: '推进', key: '驱动 15°', color: C_.pw,
      text: '标记螺纹的侧面顶着标记齿，把蜗轮推过整整 15°——蜗杆转一整圈，蜗轮只前进一个齿。转动方向完全由螺纹旋向决定。' },
    { name: '啮出', nick: '出', list: '啮出', short: '啮出', key: '接触交班', color: C_.co,
      text: '标记螺纹滑出接触区，下一扣螺纹接手。24 齿的蜗轮要转 24 圈，才走完蜗杆一圈的“任务量”。' },
    { name: '空程·后', nick: '返', list: '空程·后', short: '空程', key: '空程', color: C_.grey,
      text: '回到空程。减速比 24:1——蜗杆转速再高，蜗轮也慢得从容。想反过来让它带动蜗杆？导程角 7.6° 太小，会被螺纹面楔住：这就是自锁。' },
  ],
  bounds: () => [0, 90, CROSS_AT, 210, 300],
  instances: { count: 1, label: '蜗杆传动', short: '传动', offset: [0] },
  driver: {
    inputLabel: '蜗杆转速',
    inputHint: '电机每分钟转多少圈。',
    input: 0.3,
    target: (x) => 12 + 48 * x,
    inputFormat: (x) => `${Math.round(12 + 48 * x)} 转/分`,
    inertia: 2,
    degPerSec: (rpm) => (rpm / 60) * 360,
  },
  speeds: [20, 8, 2],
  speed: 8,
  gauge: { max: 60, red: 50, minor: 2, major: 10, label: '蜗杆转速', unit: '转/分', value: (st) => st.rate, readout: (v) => Math.round(v) },
  plot: { label: '蜗轮转角 vs 蜗杆转角', x: (phi) => phi / 360, y: (phi) => mod(phi * RATIO, 360) / 360, yUnit: '圈', xTicks: ['0°', '蜗杆转角', '360°'], yMin: 1.5 },
  chart: { label: '传动循环', note: '红带是标记螺纹的推进段；灰带空程由其它螺纹接力。拖动可回放。', markers: [{ at: CROSS_AT, kind: 'tick' }] },
  layers: [{ key: 'frame', label: '机座与轴系', on: true }, { key: 'pitch', label: '节圆与接触弧', on: true }],
  actions: [{ label: '尝试反驱动蜗轮', run: (st) => { st.mech.backAt = st.theta; st.mech.backTill = st.theta + 100; } }],
  view: { target: [0.1, 0.15, 0.75], dir: [6, 7, -10], radius: 3.4, radiusFigure: 3.55, radiusCompact: 4.3, minDist: 6, maxDist: 48,
    box: [[-1.5, -1.15, -0.9], [1.5, 1.7, 2.5]] },
  compactCallouts: [1, 3, 5, 7, 9],

  build(kit, { state }) {
    const { THREE, part, ghost, M, markLine, lineMat, xCyl, flash, scene } = kit;
    const root = new THREE.Group();
    scene.add(root);
    state.mech.backTill = null;
    state.mech.backAt = null;

    /* ---------- 蜗杆（绕 X） ---------- */
    const worm = new THREE.Group();
    root.add(worm);
    worm.add(part(xCyl(0.24, 1.5, 32), M.steel));
    const helixPts = [];
    const turns = WORM_LEN / PITCH;
    const NPTS = Math.round(turns * 44);
    for (let k = 0; k <= NPTS; k++) {
      const al = k / NPTS * turns * 360;
      helixPts.push(new THREE.Vector3(-WORM_LEN / 2 + PITCH * (al / 360), RW * Math.sin(al * D2R), -RW * Math.cos(al * D2R)));
    }
    worm.add(part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(helixPts), NPTS * 2, 0.072, 12), M.alloy, { edges: false }));
    const tickW = markLine(0.12, 0.235);          // 本地 profile 角 B_WORM
    tickW.rotation.x = (B_WORM - 90) * D2R;       // markLine 以 +Y 为基准
    worm.add(tickW);

    /* ---------- 蜗轮（绕 Y，轮缘在 x=0 平面） ---------- */
    const wheel = new THREE.Group();
    wheel.position.set(0, 0, CWZ);
    root.add(wheel);
    wheel.add(part(new THREE.TorusGeometry(RWHEEL, 0.1, 14, 96).rotateX(Math.PI / 2), M.steel, { edges: false }));
    wheel.add(part(new THREE.CylinderGeometry(0.15, 0.15, 0.62, 24).translate(0, 0.45, 0), M.dark));
    const spokeLines = [];
    for (let k = 0; k < 8; k++) {
      const a = k / 8 * Math.PI * 2 + 0.18;
      spokeLines.push(new THREE.Vector3(0.18, 0.2, 0), new THREE.Vector3(Math.cos(a) * RWHEEL, 0.2, Math.sin(a) * RWHEEL));
    }
    wheel.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(spokeLines), lineMat));
    for (let k = 0; k < Z_W; k++) {
      const a = k / Z_W * Math.PI * 2;
      const t = part(new THREE.BoxGeometry(0.17, 0.34, 0.13).translate(RWHEEL - 0.085, 0, 0), M.alloy);
      t.rotation.y = -a;
      wheel.add(t);
    }
    const tickR = markLine(0.2, RWHEEL - 0.3);    // 蜗轮标记：指向 -Z（接触方向）
    tickR.rotation.x = -Math.PI / 2;
    tickR.position.y = 0.2;
    wheel.add(tickR);

    /* ---------- 输出轴（沿 Y，向上） ---------- */
    const outShaft = part(new THREE.CylinderGeometry(0.1, 0.1, 1.05, 18).translate(0, 1.3, 0), M.steel);
    outShaft.position.set(0, 0, CWZ);
    root.add(outShaft);

    /* ---------- 节圆 + 接触弧 ---------- */
    const pitchGrp = new THREE.Group();
    root.add(pitchGrp);
    const wormPitch = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(
      Array.from({ length: 60 }, (_, k) => { const a = k / 60 * Math.PI * 2; return new THREE.Vector3(0.2, RW * Math.sin(a), -RW * Math.cos(a)); })), lineMat);
    pitchGrp.add(wormPitch);
    const wheelPitch = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(
      Array.from({ length: 72 }, (_, k) => { const a = k / 72 * Math.PI * 2; return new THREE.Vector3(RWHEEL * Math.cos(a), 0.16, CWZ + RWHEEL * Math.sin(a)); })), lineMat);
    pitchGrp.add(wheelPitch);
    const arcMat = new THREE.LineBasicMaterial({ color: 0xe5482f, transparent: true, opacity: 0.55 });
    const contactArc = new THREE.Line(new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-0.45, 0.06, 0.35), new THREE.Vector3(0, 0.1, 0.2), new THREE.Vector3(0.45, 0.06, 0.35)]), arcMat);
    pitchGrp.add(contactArc);

    /* ---------- 接触闪光（在接触点 (0,0,0.3) 附近） ---------- */
    const spk = flash(0.001);
    spk.position.set(0, 0.02, 0.3);
    root.add(spk);

    /* ---------- 座架 ---------- */
    const frame = new THREE.Group();
    root.add(frame);
    frame.add((() => { const p = part(new THREE.BoxGeometry(2.6, 0.16, 4.1), M.dark); p.position.set(0, -1.02, 0.6); return p; })());
    [-0.95, 0.95].forEach((x) => {
      const col = ghost(new THREE.BoxGeometry(0.26, 1.05, 0.26));
      col.position.set(x, -0.44, 0);
      frame.add(col);
    });
    frame.add((() => { const s = ghost(new THREE.BoxGeometry(0.26, 1.95, 0.26)); s.position.set(0, -0.05, CWZ); return s; })());
    frame.add((() => { const c = part(new THREE.CylinderGeometry(0.17, 0.17, 0.1, 20), M.steel); c.position.set(0, 0.95, CWZ); return c; })());

    /* ---------- pose ---------- */
    function pose(theta, dt, st) {
      const p = mod(theta, 360);
      const m = st.mech;
      const active = m.backTill != null && theta < m.backTill;
      if (m.backTill != null && theta >= m.backTill) { m.backTill = null; m.backAt = null; }
      // 反驱动试验：蜗杆冻在扳动瞬间并颤抖，窗口末 12° 螺旋追平（全程连续）
      let thetaW = theta, wheelA = -(p - CROSS_AT) * RATIO * D2R;
      if (active) {
        const k = smooth(Math.max(m.backAt, m.backTill - 12), m.backTill, theta);
        thetaW = m.backAt + (theta - m.backAt) * k + Math.sin((theta - m.backAt) * 4 * D2R) * 2.4 * (1 - k);
        const frozen = -(mod(m.backAt, 360) - CROSS_AT) * RATIO * D2R;
        wheelA = frozen + (theta - m.backAt) * RATIO * D2R * k + Math.sin((theta - m.backAt) * 3.7 * D2R) * 1.8 * (1 - k);
      }
      worm.rotation.x = thetaW * D2R;
      wheel.rotation.y = wheelA;
      // 接触闪光：推进段最亮
      const th = smooth(CROSS_AT - 30, CROSS_AT, p) * (1 - smooth(CROSS_AT + 45, CROSS_AT + 75, p));
      spk.scale.setScalar(0.001 + 0.6 * th);
      arcMat.opacity = 0.3 + 0.55 * th;
    }
    return {
      root,
      pose,
      setLayer(key, on) {
        if (key === 'frame') frame.visible = on;
        if (key === 'pitch') pitchGrp.visible = on;
      },
      callouts: [
        { n: 1, name: '蜗杆（1 头）', at: (v) => v.set(-1.0, -0.6, -0.5) },
        { n: 2, name: '螺旋齿', at: (v) => v.set(0.6, 0.42, -0.2) },
        { n: 3, name: '蜗轮 24 齿', at: (v) => v.set(0, 0.4, CWZ + 0.5) },
        { n: 4, name: '输出轴（沿 Y）', at: (v) => v.set(0, 1.75, CWZ) },
        { n: 5, name: '标记螺纹（红线）', at: (v) => tickW.localToWorld(v.set(0, 0, 0)) },
        { n: 6, name: '标记齿（红线）', at: (v) => tickR.localToWorld(v.set(0, 0, 0)) },
        { n: 7, name: '接触弧（红）', at: (v) => v.set(0, 0.02, 0.02) },
        { n: 8, name: '蜗杆节圆', at: (v) => v.set(0.2, RW * 0.72, -RW * 0.7) },
        { n: 9, name: '支柱（蜗杆端）', at: (v) => v.set(-0.95, -0.95, 0.4) },
        { n: 10, name: '立柱（轮轴）', at: (v) => v.set(0, 0.4, CWZ - 0.05) },
        { n: 11, name: '底板', at: (v) => v.set(1.1, -1.12, 2.35) },
      ],
      readouts: [
        { label: '蜗杆转角', value: ({ phi }) => `${Math.round(phi)}°` },
        { label: '蜗轮转角', value: ({ phi }) => `${Math.round(mod(phi * RATIO, 360))}°（每圈 +15°）` },
        { label: '减速比', value: () => '24 : 1（单头）' },
        { label: '导程角 λ', value: () => '7.6° < 当量摩擦角（示意 10°）' },
        { label: '自锁', value: ({ s }) => {
          const active = s.mech.backTill != null && s.theta < s.mech.backTill;
          return active ? { text: '试验中：蜗杆只在原地颤抖', cls: 'hot' } : { text: '是（λ < φv）', cls: 'on' };
        } },
      ],
    };
  },
};
