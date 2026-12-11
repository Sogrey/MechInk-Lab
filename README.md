# MechInk Lab

[![Deploy to GitHub Pages](https://github.com/Sogrey/MechInk-Lab/actions/workflows/pages.yml/badge.svg)](https://github.com/Sogrey/MechInk-Lab/actions/workflows/pages.yml)

> Visualize mechanics with Inkworks Skill.

MechInk Lab 是 **Inkworks Skill** 的交互式 3D 机械原理示例仓库。
借助 Inkworks Skill，你可以快速生成可在浏览器直接运行的机械原理演示页：支持模型旋转、暂停、分步演示，拖动周期时序图同步联动零件运动与文字说明，适合机械教学、设备原理展示、产品可视化说明。

> 在线预览：https://sogrey.github.io/MechInk-Lab/ （首次使用需在 Settings > Pages 把 Source 设为 GitHub Actions）

## ✨ 特性
- 🎮 浏览器原生交互 3D，无需本地安装重型软件
- ⏱ 时序周期图拖动，运动阶段与解释文字同步
- 🔍 模型旋转、剖视、分步拆解，观察内部结构
- 📝 所有案例由 Inkworks Skill 生成，结构、标注、参数均可二次修改
- 📚 覆盖传动、连杆、流体阀门等常见机械原理

## 📦 示例列表
- ✅ 内燃机（直列四缸四冲程，点火顺序 1-3-4-2）
- ✅ 打气筒（杯形活塞 + 球式单向阀，送气起点随胎压后移）
- ✅ 曲柄滑块（旋转与往复互换，滑块速度比与摆角实时显示）
- ✅ 直齿轮副（20/32 外啮合，节点接触带与啮合线）
- ✅ 凸轮从动件（升程-停留-回程，复位弹簧与导轨）
- ✅ 四杆连杆（曲柄摇杆，急回特性 K≈1.24，传动角实时显示）
- ✅ 蜗轮蜗杆（单头 24 齿，减速 24:1，带“尝试反驱动”自锁演示）
- ✅ 外啮合齿轮泵（18/18 等径双轮，齿间容腔搬油，带走油相位与困油演示）
- ✅ 槽轮机构（四槽日内瓦，拨销转 90° 带一格，锁止弧停歇演示）
- ✅ 牛头刨床（摆动导杆 + 滑枕，工作行程/回程速比与速度曲线实时显示）

## 🚀 快速运行
1. 克隆仓库
```bash
git clone https://github.com/Sogrey/MechInk-Lab.git
cd MechInk-Lab
```
2. 启动静态文件服务（任选其一）
```bash
# Python
python -m http.server 8080
# Node
npx serve .
```
3. 浏览器打开 `http://localhost:8080`，选择对应案例预览。

> 性能提示：three.js 只在仓库根 `vendor/three/` 存一份，十个案例通过 importmap 共用；首次访问案例页时会有“正在装载 3D 图纸”遮罩，第二个案例起命中浏览器缓存，基本秒开。

> 提示：本项目仅为静态网页，不需要后端服务；压力、位移等读数为模型条件下演示值，工程使用前请自行核验。

## 🔄 部署
推送到 `main` 分支会触发 `.github/workflows/pages.yml`，自动构建并发布到 GitHub Pages。Pull Request 只校验站点文件，不会发布。

首次使用需要在仓库 `Settings > Pages > Build and deployment > Source` 选择 **GitHub Actions**；启用后再次推送，或在 Actions 页面手动运行 workflow 即可。

## 🧩 如何新增案例
1. 描述你的机械结构、运动流程、需要展示的关键阶段
2. 使用 Inkworks Skill 交给 AI 生成 3D 演示代码
3. 将生成页面放入 `cases/` 目录，更新首页导航与本 README 示例清单

## 📂 仓库目录结构
```
mechink-lab/
├── .github/workflows/pages.yml # GitHub Pages 自动部署
├── .nojekyll           # 关闭 Jekyll 处理
├── vendor/three/        # 十个案例共用的 three.js（约 1.3MB，避免每例重复携带）
├── index.html          # 首页导航
├── cases/              # 全部机械演示案例（共享根目录 vendor/three，页面有加载遮罩）
│   ├── engine-3d/      # 01 内燃机（含 standalone.html 单文件离线版）
│   ├── pump/           # 02 打气筒
│   ├── slider-crank/   # 03 曲柄滑块
│   ├── spur-gears/     # 04 直齿轮副
│   ├── cam-follower/   # 05 凸轮从动件
│   ├── four-bar/       # 06 四杆连杆
│   ├── worm-gear/      # 07 蜗轮蜗杆
│   ├── gear-pump/      # 08 外啮合齿轮泵
│   ├── geneva/         # 09 槽轮机构
│   └── shaper/         # 10 牛头刨床
├── assets/             # 公共样式与缩略图
└── README.md
```

## 📄 许可证
MIT License，可自由用于学习、教学与二次演示。商用场景请自行校验机械参数准确性。

## 🤝 关于 Inkworks Skill
Inkworks Skill 面向 AI 编程助手，专门用来制作交互式 3D 原理讲解网页。输入机械工作过程描述，即可产出带时序联动、标注说明的可视化演示页面。

> AI生成
