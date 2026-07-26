# GraphEditor

基于 **Vue 3 + TypeScript + AntV G6 4.x** 的**关系图编辑器组件内核**。它只负责画布渲染、节点/边的增删改、撤销/重做与增量持久化等核心能力；围绕画布的**上层 UI（工具栏、侧边栏、右键菜单、tooltip 等）由使用者自行实现的外壳（Shell）负责**。仓库内的 [`src/views/GraphDemo.vue`](src/views/GraphDemo.vue) 提供了一份**完整的参考外壳样例**，演示如何基于本组件的 Props / Emits / Expose API 拼出可用界面——它不是组件的一部分，可直接替换为你自己的外壳。

所有写操作均经过**命令系统**，天然支持撤销 / 重做，并通过**存储适配器**实现增量持久化（含乐观锁冲突检测）。

> 组件级详细文档（Props / Emits / 完整 API）见 [`src/components/GraphEditor/README.md`](src/components/GraphEditor/README.md)。

---

## 设计定位：内核与外壳分离

```
┌──────────────────────────────────────────────────┐
│  你的外壳 Shell（自行实现，GraphDemo 为参考样例）    │
│   工具栏 · 侧边栏 · 右键浮动菜单 · tooltip · 搜索框  │
│         │  Props / 监听 Emits / 调用 Expose API      │
└─────────┬──────────────────────────────────────────┘
          │
┌─────────▼──────────────────────────────────────────┐
│  GraphEditor 组件内核（本仓库核心，无外壳）           │
│   画布渲染 · 节点/边编辑 · 撤销/重做 · 搜索/路径       │
│   力导向 · 导出 · 网格 · 缩略图 · 缩放控件 · 增量同步  │
│         │  command / operationQueue                  │
└─────────┬──────────────────────────────────────────┘
          │
┌─────────▼──────────────────────────────────────────┐
│  StorageAdapter（你实现 load/save，可接任意后端）      │
└─────────────────────────────────────────────────────┘
```

**组件内核提供**（开箱即用，无需外壳）：

- 画布渲染、节点 / 边增删改、克隆、固定位置（pin）、网格吸附
- 撤销 / 重做（命令栈，上限 50）、Shift 多选、批量操作（一次撤销）
- 力导向布局、居中适配、缩略图、缩放控件、网格背景开关
- 节点模糊搜索、BFS 最短路径高亮、PNG 导出
- 拖拽建边、节点拖拽、键盘快捷键（Ctrl+Z/Y、Delete、Ctrl+A、Esc）
- 加载中 / 空状态插槽、未保存指示器

**外壳由你实现**（组件只暴露接口，不渲染这些 UI）：

- 顶部工具栏（添加节点/边、撤销/重做、居中、力导向、清空、搜索框、路径搜索等）
- 侧边栏（节点/边详情编辑、批量操作面板）
- 右键浮动菜单（监听 `contextmenu` emit 渲染）
- 节点 tooltip（监听 `nodeHover` emit 渲染）
- 模式切换、形状切换等控制项

---

## 特性

### 组件内核能力

- **双模式**：`edit`（可编辑）/ `display`（只读展示），交互行为自动切换。
- **节点编辑**：增 / 删 / 改、克隆、固定位置（pin，脱离力导向）、矩形 / 圆形 / 菱形切换、网格吸附。
- **自定义节点形状**：内置 `rect` / `circle` / `diamond`，并通过 `customNodeTypes` 扩展点支持注入任意形状（见「自定义节点形状」）。
- **边编辑**：增 / 删 / 改、反转方向、同方向去重、反向自动转为双向边；线型支持直线 / 二次 / 三次贝塞尔。
- **撤销 / 重做**：全局统一命令栈（上限 50 步），`Ctrl+Z` / `Ctrl+Y`。
- **批量操作**：Shift 多选，批量填充色、批量删除，聚合为一条组合命令「一次撤销」。
- **布局与视图**：力导向布局、居中适配、缩略图、缩放控件、网格背景开关。
- **搜索与路径**：节点模糊搜索（高亮一跳邻居并居中）、BFS 最短路径高亮。
- **导出**：画布导出为 PNG（dataURL）。
- **增量持久化**：所有变更以 `Operation` 形式防抖（500ms）同步，失败指数退避重试，409 冲突回调刷新。

### 外壳层（由使用者实现，GraphDemo 为样例）

- 顶部工具栏、侧边栏、右键浮动菜单、节点 tooltip、搜索 / 路径输入框等所有围绕画布的 UI。

---

## 技术栈

| 类别 | 选型 |
|------|------|
| 框架 | Vue 3.5（`<script setup>` SFC） |
| 语言 | TypeScript 5.7（strict 模式） |
| 图引擎 | AntV G6 4.8 |
| 构建 | Vite 6（Dev Server 端口 `5174`，别名 `@` → `src`） |
| 样式 | SCSS |
| 工具库 | lodash-es |
| 测试 | Vitest 3 |

---

## 快速开始

环境要求：Node.js ≥ 18（Vite 6 要求）。

```bash
# 安装依赖
npm install

# 启动开发服务器（默认 http://localhost:5174，加载 GraphDemo 参考外壳）
npm run dev

# 类型检查 + 生产构建（产物输出到 dist/）
npm run build

# 预览构建产物
npm run preview

# 运行单元测试
npm run test

# 监听模式运行测试
npm run test:watch
```

---

## 项目结构

```
graph-editor/
├── index.html                 # 入口 HTML，挂载 #app，加载 src/main.ts
├── vite.config.ts             # Vite 配置（别名、dev 端口、vitest 配置）
├── tsconfig.json              # TS 配置（strict，paths: @/* → src/*）
├── env.d.ts                   # .vue 模块与 vite/client 类型声明
└── src/
    ├── main.ts                # Vue 应用入口
    ├── App.vue                # 根组件，渲染 GraphDemo
    ├── views/
    │   └── GraphDemo.vue      # ★ 参考外壳样例（演示如何包组件：工具栏 + 侧栏 + 右键菜单 + tooltip）
    └── components/
        └── GraphEditor/       # ★ 组件内核（纯组件，无外壳，可被任意外壳复用）
            ├── GraphEditor.vue          # 主组件（编排：组合各 composable、事件分发）
            ├── README.md                # 组件级详细文档（Props/Emits/API）
            ├── composables/
            │   ├── useGraphInstance.ts  # G6 实例管理（创建/渲染/读取/视图工具）
            │   ├── useCommandManager.ts # 命令模式（撤销/重做历史栈 + 操作队列）
            │   ├── useGraphSync.ts      # 数据同步（防抖/重试/409 冲突）
            │   ├── graphConfig.ts       # 共享常量与默认配置（样式/布局/模式/节点类型）
            │   ├── gridOverlay.ts       # 网格背景叠加层（CSS 渐变 + 坐标吸附）
            │   ├── registerGraphNodes.ts# rect/circle/diamond 增强 + createEditorNodeConfig 扩展工厂（可注入自定义形状）
            │   └── commands/            # 命令实现
            │       ├── index.ts
            │       ├── AddNodeCommand / DeleteNodeCommand / UpdateNodeCommand
            │       ├── AddEdgeCommand / DeleteEdgeCommand / UpdateEdgeCommand / ReverseEdgeCommand
            │       ├── CloneNodeCommand
            │       └── CompositeCommand  # 组合命令（批量一次撤销）
            ├── types/
            │   ├── graph.ts             # NodeData / EdgeData / GraphData 等数据模型
            │   ├── operations.ts        # Operation 与 ICommand 命令接口
            │   └── adapter.ts           # StorageAdapter 存储适配器接口
            ├── utils/
            │   ├── idGenerator.ts       # ID 生成器
            │   └── patch.ts             # Operation → 全量数据（applyOperations，不可变）
            ├── styles/
            │   └── index.scss           # 组件样式
            └── __tests__/
                └── useCommandManager.spec.ts  # 命令管理器单元测试
```

---

## 架构设计

组件内核按**职责分离**拆成多个 composable，核心数据流如下：

```
      外壳 Shell（你实现，GraphDemo 为样例）
            │  调用暴露的 API（addNode / updateEdge / undo ...）
            ▼
   GraphEditor.vue（编排层）
       │                         │
       ▼                         ▼
 useCommandManager        useGraphInstance
 （命令 / 历史栈）          （G6 渲染 / 数据读写）
       │                         │
       ▼                         │
  Command.execute()  ──► 直接修改 G6 模型
       │
       ▼
  推入 operationQueue（Operation 增量）
       │
       ▼
   useGraphSync（防抖 500ms → 重试 → 409 冲突）
       │
       ▼
   StorageAdapter.save(operations, version)
```

### 1. 命令模式（撤销 / 重做）

所有数据修改都必须通过 `ICommand` 执行，命令实现 `execute()` / `undo()` / `toOperation()` / `description`：

- 节点：`AddNode / DeleteNode / UpdateNode / CloneNode`
- 边：`AddEdge / DeleteEdge / UpdateEdge / ReverseEdge`
- `CompositeCommand` 将多条命令聚合为一条，支持**批量操作一次撤销**。

`useCommandManager` 维护 `undoStack` / `redoStack`（上限 `MAX_HISTORY = 50`），命令执行时把其增量 `Operation` 推入 `operationQueue`，供同步层消费。

### 2. 存储适配器（持久化解耦 + 乐观锁）

组件不关心数据怎么存，只依赖 `StorageAdapter` 接口：

```ts
interface StorageAdapter {
  load(): Promise<GraphData>
  save(operations: Operation[], version?: number): Promise<void>
  saveFull?(data: GraphData): Promise<void>
}
```

- `useGraphSync` 监听 `operationQueue`，**防抖 500ms** 后调用 `save`，避免频繁写。
- 失败按**指数退避**重试（基数 1000ms，最多 3 次）。
- 服务端返回 **409** 视为乐观锁冲突（version 不匹配），触发 `onConflict` 回调由外部 `load()` 刷新。
- `patch.ts` 的 `applyOperations(data, ops)` 以**不可变**方式（cloneDeep）把增量合并到全量数据，适配器可借此在本地落地。

### 3. 节点增强与可注入形状（基于 G6 内置形状）

`registerGraphNodes.ts` 对 G6 内置 `rect` / `circle` / `diamond` 做增强：额外绘制 4 个连接锚点、文字标签，并统一处理 `hover / selected / search-highlight / path-highlight` 高亮态。之所以必须自定义注册，是因为拖拽建边依赖锚点命中检测，内置类型不含这些锚点。

同一份 `createEditorNodeConfig` 工厂**已导出**为扩展点：外壳只需提供几何差异（`EditorNodeOptions`），经 `props.customNodeTypes` 注入即可获得自带锚点 + 高亮的新形状，无需 fork 内核。详见[组件文档「自定义节点形状」](src/components/GraphEditor/README.md#自定义节点形状扩展点)。

### 4. 网格与吸附

`gridOverlay.ts` 以 CSS `repeating-linear-gradient` 绘制网格背景；新建节点坐标自动吸附 `gridSize`（默认 20px，`0` 关闭）。

---

## 外壳开发指南

外壳就是一个普通的 Vue 组件，把 `<GraphEditor>` 包起来，通过三类接口与它交互：

1. **Props** 控制内核行为：`mode`、`storage`、`nodeShape`、`gridSize`、`showMinimap`、`showZoomControls`、`showTooltip` 等。
2. **Emits** 让外壳响应内核事件：`nodeClick` / `update:selectedNodeId` / `selectionChange` / `contextmenu` / `nodeHover` / `dataChange` / `ready` / `loading`。
3. **Expose API**（通过 `ref`）让外壳主动驱动内核：`addNode` / `updateNode` / `deleteItems` / `undo` / `redo` / `searchNode` / `findPath` / `exportImage` 等。

### 最小外壳示例

```vue
<template>
  <div class="my-shell">
    <!-- 工具栏：调用内核暴露的 API -->
    <header class="toolbar">
      <button @click="editor?.addNode({ label: '新节点' })">+ 节点</button>
      <button :disabled="!canUndo" @click="editor?.undo()">撤销</button>
      <button :disabled="!canRedo" @click="editor?.redo()">重做</button>
    </header>

    <!-- 画布内核：监听事件，构建你自己的 UI -->
    <GraphEditor
      ref="editor"
      mode="edit"
      :storage="storage"
      @node-click="onNodeClick"
      @selection-change="onSelectionChange"
      @contextmenu="onContextMenu"
      @node-hover="onNodeHover"
    />

    <!-- 右键菜单：由外壳渲染（监听 contextmenu） -->
    <ul v-if="menu" class="menu" :style="{ left: menu.x + 'px', top: menu.y + 'px' }">
      <li @click="editor?.addNodeAtClient(menu.x, menu.y)">在此新建节点</li>
      <li v-if="menu.id" @click="editor?.deleteItems([menu.id])">删除</li>
    </ul>

    <!-- tooltip：由外壳渲染（监听 nodeHover） -->
    <div v-if="hover" class="tooltip" :style="{ left: hover.x + 'px', top: hover.y + 'px' }">
      {{ hover.label }}：{{ JSON.stringify(hover.properties) }}
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import GraphEditor from '@/components/GraphEditor/GraphEditor.vue'
import type { StorageAdapter } from '@/components/GraphEditor/types/adapter'

const editor = ref<InstanceType<typeof GraphEditor> | null>(null)
const canUndo = ref(false)
const canRedo = ref(false)
const menu = ref<{ x: number; y: number; id: string | null } | null>(null)
const hover = ref<{ x: number; y: number; label: string; properties: Record<string, unknown> } | null>(null)

// 实现你自己的存储适配器（见下「存储适配器示例」）
const storage: StorageAdapter = { /* load / save */ }

function onNodeClick(data: { id: string }) {
  /* 点击节点 */
}
function onSelectionChange(p: { nodes: string[]; edges: string[] }) {
  // 据选择集合切换工具栏可用态（如撤销按钮）
}
function onContextMenu(p: { x: number; y: number; itemType: string; id: string | null }) {
  menu.value = { x: p.x, y: p.y, id: p.id }
}
function onNodeHover(p: { id: string; label: string; properties: Record<string, unknown>; x: number; y: number } | null) {
  hover.value = p
}
</script>
```

> 完整、功能丰富的外壳参考见 [`src/views/GraphDemo.vue`](src/views/GraphDemo.vue)：实现了工具栏、侧边栏、右键菜单、tooltip、搜索框、路径搜索与状态持久化等。

### 外壳开发约定

- **不要修改组件内核**来适配你的 UI；用 Props / Emits / Expose API 扩展。
- 所有数据写操作都应通过内核的 Expose API（而非直接操作 G6），以保证撤销/重做与增量同步一致。
- `tooltip` 与右键菜单**必须**由外壳渲染：内核只发 `nodeHover` / `contextmenu` 事件，不渲染这些 DOM。
- 选择态由内核维护并通过 `selectionChange` / `update:selectedNodeId` 广播，外壳据此驱动批量工具栏与详情面板，不要自行维护一份选择状态。

### 自定义节点形状（注入扩展点）

若内置的 `rect` / `circle` / `diamond` 不满足业务，可经 `props.customNodeTypes` 注入任意形状，无需修改内核。核心是内核导出的 `createEditorNodeConfig` 工厂——你只需提供几何差异（主形状类型、尺寸、锚点位置、标签位置），内核自动注册并复用锚点 + 四态高亮，注入的形状与内置节点一样支持拖拽建边与搜索/路径高亮。

```vue
<script setup lang="ts">
import GraphEditor from '@/components/GraphEditor/GraphEditor.vue'
import { createEditorNodeConfig, type EditorNodeOptions }
  from '@/components/GraphEditor/composables/registerGraphNodes'

const hex: EditorNodeOptions = {
  typeName: 'graph-editor-hexagon',  // 同时作为 node.type / nodeShape 取值
  mainShapeName: 'node-hex',
  mainShapeType: 'path',
  defaultSize: 50,
  geometry: (size) => ({ /* 六边形 path + 四锚点 */ }),
}
const customNodeTypes = { [hex.typeName]: hex }
</script>

<template>
  <GraphEditor mode="edit" :storage="storage" :custom-node-types="customNodeTypes" node-shape="graph-editor-hexagon" />
</template>
```

> 完整类型说明、最小可运行示例与注意事项见[组件文档「自定义节点形状」](src/components/GraphEditor/README.md#自定义节点形状扩展点)。

---

## 核心组件 API 概览

> 完整 Props / Emits / 方法签名见 [`src/components/GraphEditor/README.md`](src/components/GraphEditor/README.md)。

**Props（节选）**：`mode`（edit/display）、`storage`（StorageAdapter，必填）、`layout`、`nodeShape`（rect/circle/diamond/自定义 typeName）、`customNodeTypes`（注入自定义形状）、`gridSize`、`showMinimap`、`showZoomControls`、`showTooltip` 等。

**Expose API（父组件通过 `ref` 调用，均经命令系统可撤销）**：

| 分组 | 方法 |
|------|------|
| 节点 | `addNode` / `addNodeAtClient` / `updateNode` / `updateNodes` / `deleteNode` / `cloneNode` / `pinNode` / `unpinNode` |
| 边 | `addEdge` / `updateEdge` / `updateEdges` / `reverseEdge` |
| 选择/批量 | `selectAll` / `clearSelection` / `getSelectedItems` / `deleteItems` |
| 形状/样式 | `setNodeShape` / `setEdgeType` |
| 搜索/路径 | `searchNode` / `findPath`（BFS）/ `clearPath` |
| 视图/历史/导出 | `getAllData` / `fitView` / `forceLayout` / `undo` / `redo` / `clear` / `refresh` / `exportImage` / `toggleGrid` |

**快捷键（编辑模式，内核内置）**：`Ctrl+Z` 撤销 · `Ctrl+Y` 重做 · `Delete` 删除选中 · `Ctrl+A` 全选 · `Esc` 取消选中 · `Shift` 框选 / 多选点击。

---

## 存储适配器示例

`localStorage` 实现（参考外壳即采用此方式）：

```ts
import { applyOperations } from '@/components/GraphEditor/utils/patch'
import type { StorageAdapter } from '@/components/GraphEditor/types/adapter'

const STORAGE_KEY = 'my-graph-data'

const adapter: StorageAdapter = {
  async load() {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : { nodes: [], edges: [] }
  },
  async save(operations, version) {
    const raw = localStorage.getItem(STORAGE_KEY)
    let data = raw ? JSON.parse(raw) : { nodes: [], edges: [] }

    if (version !== undefined && data.version !== version) {
      const err = new Error('数据冲突') as Error & { status: number }
      err.status = 409
      throw err
    }
    data = applyOperations(data, operations)
    data.version = (data.version || 0) + 1
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  },
}
```

实际业务中将 `load` / `save` 替换为后端接口（如 `axios.get('/api/graph')` / `axios.post('/api/graph/operations')`）即可，组件其余逻辑无需改动。

---

## 开发约定

- 路径别名 `@` 指向 `src`，import 统一使用 `@/...`。
- 任一层次的写操作**必须**走命令系统（`commands/`）并经 `useCommandManager.execute`，以保证撤销/重做与增量同步一致。
- `Operation` 是同步层的最小单位；新增命令类型时同步维护 `ICommand.toOperation()` 与 `patch.ts` 的合并逻辑。
- 样式使用 SCSS，组件样式作用域隔离（`scoped`）。
- 单元测试文件命名为 `*.spec.ts`，置于对应模块附近或 `__tests__/`。
- **GraphEditor 是纯内核**：围绕画布的 UI（工具栏 / 侧栏 / 右键菜单 / tooltip）属于外壳，由使用者实现；`src/views/GraphDemo.vue` 仅为参考样例，不应视为组件的一部分。

---

## License

私有项目，仅供内部使用与学习。
