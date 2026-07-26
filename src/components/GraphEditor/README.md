# GraphEditor 关系图编辑器组件

基于 Vue 3 + TypeScript + AntV G6 4.x 的关系图编辑器组件。

> **组件定位**：GraphEditor 是一个**不含外壳的纯组件内核**，只负责画布渲染、节点/边编辑、撤销/重做与增量持久化等核心能力。围绕画布的上层 UI（工具栏、侧边栏、右键浮动菜单、节点 tooltip 等）由**使用者自行实现的外壳（Shell）负责**。仓库内 `src/views/GraphDemo.vue` 是一份**完整的参考外壳样例**，演示如何用本组件的 Props / Emits / Expose API 组装出可用界面；它不是组件的一部分，可直接替换为你自己的外壳。

## 快速开始

```bash
npm run dev
```

访问 `http://localhost:5174` 查看 Playground 演示页面。

## 基本使用

```vue
<template>
  <GraphEditor
    ref="graphRef"
    mode="edit"
    :storage="adapter"
    v-model:selected-node-id="selectedId"
    @node-click="handleNodeClick"
    @ready="handleReady"
  />
</template>

<script setup lang="ts">
import { ref } from 'vue'
import GraphEditor from '@/components/GraphEditor/GraphEditor.vue'
import type { StorageAdapter } from '@/components/GraphEditor/types/adapter'
import type { NodeData } from '@/components/GraphEditor/types/graph'

const selectedId = ref<string | null>(null)

// 实现 StorageAdapter
const adapter: StorageAdapter = {
  async load() {
    // 从后端 API 加载全量数据
    const res = await fetch('/api/graph')
    return res.json()
  },
  async save(operations, version) {
    // 增量保存操作到后端
    await fetch('/api/graph/operations', {
      method: 'POST',
      body: JSON.stringify({ operations, version }),
    })
  },
}

function handleNodeClick(data: NodeData, shift: boolean) {
  console.log('点击节点:', data, '是否 Shift 多选:', shift)
}

function handleReady(graph: unknown) {
  console.log('图实例就绪')
}
</script>
```

## Props

| Prop | 类型 | 默认值 | 必填 | 说明 |
|------|------|--------|------|------|
| `mode` | `'edit' \| 'display'` | - | ✅ | 编辑模式 / 展示模式 |
| `storage` | `StorageAdapter` | - | ✅ | 存储适配器，负责 `load` / `save` 增量操作 |
| `layout` | `Record<string, unknown>` | force 布局 | - | 自定义力导向布局配置 |
| `nodeKey` | `string` | `'id'` | - | 节点唯一键字段名 |
| `defaultData` | `GraphData` | - | - | 默认初始数据（首次加载无存储数据时使用） |
| `selectedNodeId` | `string \| null` | `null` | - | 选中节点 ID（支持 `v-model:selected-node-id`） |
| `showMinimap` | `boolean` | `true` | - | 是否显示缩略图 |
| `showZoomControls` | `boolean` | `true` | - | 是否显示缩放控件 |
| `gridSize` | `number` | `20` | - | 网格大小（px）；`0` 关闭网格；新建节点坐标自动吸附 |
| `nodeShape` | `string` | `'rect'` | - | 默认节点形状（全局统一）；内置 `'rect' \| 'circle' \| 'diamond'`，或经 `customNodeTypes` 注入的自定义形状 `typeName`。新建节点跟随此形状；节点数据自带 `type` 时优先使用自身类型 |
| `customNodeTypes` | `Record<string, EditorNodeOptions>` | - | - | **自定义节点形状扩展点**：外壳注入任意形状（key = G6 注册名，同时作为 `node.type` / `nodeShape` 取值）。经内核工厂注册后自动获得锚点 + 四态高亮，与内置节点一致支持拖拽建边与搜索/路径高亮（见「自定义节点形状」） |
| `showTooltip` | `boolean` | `true` | - | 是否在悬浮节点时 emit `nodeHover` 事件；**tooltip 的渲染由外壳完成**（见 `nodeHover`） |

## Emits

| 事件 | 参数 | 说明 |
|------|------|------|
| `nodeClick` | `(data: NodeData, shift: boolean)` | 节点点击，`shift` 为 true 表示本次是 Shift 多选点击，外壳可据此维护点击顺序以决定边方向 |
| `update:selectedNodeId` | `id: string \| null` | v-model 绑定；**仅单选时回填，多选 / 含边时为 `null`** |
| `selectionChange` | `{ nodes: string[]; edges: string[] }` | 选择集合变化（节点 + 边 id 列表），用于外壳批量操作 UI |
| `contextmenu` | `{ x: number; y: number; itemType: 'node' \| 'edge' \| 'blank'; id: string \| null }` | 右键请求；坐标为浏览器 `client` 坐标，外壳据此渲染浮动菜单 |
| `nodeHover` | `{ id: string; label: string; properties: Record<string, unknown>; x: number; y: number } \| null` | 节点悬浮提示；悬浮时携带节点数据与屏幕 `client` 坐标，离开节点时为 `null`。**组件只发事件，tooltip 由外壳渲染** |
| `dataChange` | `operations: Operation[]; version?: number` | 数据变更，携带增量操作与版本号 |
| `ready` | `graphInstance: Graph` | 图实例就绪 |
| `loading` | `status: boolean` | 加载状态 |

## Expose API（父组件通过 `ref` 调用）

所有写操作均经过命令系统，**可撤销 / 重做**，并自动触发增量保存（emit `dataChange`）。

### 节点操作

| 方法 | 参数 | 返回值 | 说明 |
|------|------|--------|------|
| `addNode(data)` | `Partial<NodeData> & { id?: string }` | `string` | 添加节点；坐标自动吸附 `gridSize`，形状跟随 `nodeShape` |
| `addNodeAtClient(clientX, clientY)` | `number, number` | `string` | 在画布**浏览器坐标**处新建节点（右键"在此新建"使用） |
| `updateNode(id, data)` | `string, Partial<NodeData>` | `void` | 更新单个节点（label / x / y / fx / fy / properties / style） |
| `updateNodes(ids, data)` | `string[], Partial<NodeData>` | `void` | 批量更新节点，聚合为一条组合命令，**一次撤销** |
| `deleteNode(id)` | `string` | `void` | 删除节点（连带其关联边一并删除） |
| `cloneNode(sourceId, offset?)` | `string, number = 40` | `string` | 克隆节点（带偏移），返回新节点 id |
| `pinNode(id)` | `string` | `void` | 固定节点到当前坐标（写入 fx/fy，不再受力导向影响） |
| `unpinNode(id)` | `string` | `void` | 解除固定，使节点重新受力导向布局影响 |

### 边操作

| 方法 | 参数 | 返回值 | 说明 |
|------|------|--------|------|
| `addEdge(data)` | `Partial<EdgeData> & { source: string; target: string }` | `string` | 添加边。**两点间同方向只允许一条**（已存在则直接返回其 id、不重复添加）；已存在反向边时**不新增**，而是把该反向边改为双向箭头（加 `startArrow`）后返回其 id；无任何改动返回 `''` |
| `updateEdge(id, data)` | `string, Partial<EdgeData>` | `void` | 更新单条边（type / label / **style**：stroke · lineWidth · lineDash · endArrow · startArrow） |
| `updateEdges(ids, data)` | `string[], Partial<EdgeData>` | `void` | 批量更新边，聚合为一条组合命令，**一次撤销** |
| `reverseEdge(id)` | `string` | `void` | 反转边方向（交换 source / target） |

### 选择 / 批量

| 方法 | 参数 | 返回值 | 说明 |
|------|------|--------|------|
| `selectAll()` | - | `void` | 选中全部节点与边（Ctrl+A） |
| `clearSelection()` | - | `void` | 清空选择（Esc / 点击空白） |
| `getSelectedItems()` | - | `{ nodes: NodeData[]; edges: EdgeData[] }` | 获取选中项完整数据 |
| `deleteItems(ids)` | `string[]` | `void` | 删除混合 id 列表（节点 + 边，自动去重）；聚合为组合命令，**一次撤销** |

### 形状 / 样式（全局）

| 方法 | 参数 | 返回值 | 说明 |
|------|------|--------|------|
| `setNodeShape(shape)` | `string` | `void` | 全局切换节点回退形状（`rect` / `circle` / `diamond` / 自定义 `typeName`）；仅影响未显式带 `type` 的节点 |
| `setEdgeType(type)` | `'line' \| 'quadratic' \| 'cubic'` | `void` | 全局切换所有边类型；仅对类型变化的边生成命令，**一次撤销** |

### 搜索 / 路径

| 方法 | 参数 | 返回值 | 说明 |
|------|------|--------|------|
| `searchNode(keyword)` | `string` | `number` | 按 label 模糊搜索；高亮匹配节点及其一跳邻居，居中首条；返回匹配数 |
| `findPath(startId, endId)` | `string, string` | `{ found: boolean; length: number; nodeIds: string[]; edgeIds: string[] }` | BFS 最短路径并高亮；起点 = 终点记为 0 跳 |
| `clearPath()` | - | `void` | 清除路径高亮 |

### 视图 / 历史 / 导出

| 方法 | 参数 | 返回值 | 说明 |
|------|------|--------|------|
| `getAllData()` | - | `GraphData` | 获取当前全量数据（含节点 / 边的 style） |
| `fitView(padding?)` | `number \| number[]` | `void` | 居中适配视图 |
| `forceLayout()` | - | `void` | 清除所有固定位置后重新力导向布局 |
| `undo()` | - | `void` | 撤销（Ctrl+Z） |
| `redo()` | - | `void` | 重做（Ctrl+Y） |
| `clear()` | - | `Promise<void>` | 清空画布（先持久化再清历史） |
| `refresh()` | - | `Promise<void>` | 重新加载数据（销毁并重初始化） |
| `exportImage(config?)` | `{ backgroundColor?: string; padding?: number \| number[] }` | `Promise<string>` | 导出当前画布为 PNG，返回 dataURL |
| `toggleGrid()` | - | `void` | 切换网格背景显示 |

## 自定义节点形状（扩展点）

内核内置 `rect` / `circle` / `diamond` 三种形状。如果你的业务需要一套全新的节点外观（如六边形、图片节点、状态机等），**无需 fork 内核**——只需提供几何差异，经 `props.customNodeTypes` 注入即可。内核会为你自动注册，并复用锚点 + 标签 + 四态高亮（hover / selected / search-highlight / path-highlight），从而与内置节点一样支持拖拽建边与搜索/路径高亮。

核心工厂已导出：

```ts
import { createEditorNodeConfig, type EditorNodeOptions } from '@/components/GraphEditor/composables/registerGraphNodes'
```

`EditorNodeOptions` 只需描述「几何差异」，其余逻辑由工厂共用：

| 字段 | 类型 | 说明 |
|------|------|------|
| `typeName` | `string` | 注册到 G6 的形状名（**同时作为 `node.type` / `nodeShape` 的取值**） |
| `mainShapeName` | `string` | 主形状的内部 name（用于 `findAllByName` 定位，任意唯一串即可） |
| `mainShapeType` | `string` | G6 基础形状类型，如 `rect` / `circle` / `path` / `marker` |
| `defaultSize` | `number` | 默认尺寸（矩形=高度，圆形/多边形=外接边长） |
| `geometry(size, label)` | `(size, label) => EditorNodeGeometry` | 给定尺寸/标签返回主形状属性、标签属性、四锚点位置 |

### 最小示例：注入一个三角形节点

```vue
<script setup lang="ts">
import GraphEditor from '@/components/GraphEditor/GraphEditor.vue'
import {
  createEditorNodeConfig,
  type EditorNodeOptions,
} from '@/components/GraphEditor/composables/registerGraphNodes'

const triangle: EditorNodeOptions = {
  typeName: 'graph-editor-triangle',
  mainShapeName: 'node-triangle',
  mainShapeType: 'path',
  defaultSize: 48,
  geometry: (size) => {
    const half = size / 2
    const path = [
      ['M', 0, -half], ['L', half, half], ['L', -half, half], ['Z'],
    ].map((s) => s.join(' ')).join(' ')
    return {
      mainAttrs: { path },
      labelAttrs: { x: 0, y: half / 2, fill: '#fff', textBaseline: 'middle' },
      anchorPositions: [
        { name: 'anchor-top', x: 0, y: -half },
        { name: 'anchor-bottom', x: 0, y: half },
        { name: 'anchor-left', x: -half, y: 0 },
        { name: 'anchor-right', x: half, y: 0 },
      ],
    }
  },
}

const customNodeTypes = { [triangle.typeName]: triangle }
</script>

<template>
  <GraphEditor
    mode="edit"
    :storage="adapter"
    :custom-node-types="customNodeTypes"
    node-shape="graph-editor-triangle"
  />
</template>
```

使用要点：

- **让节点使用自定义形状**：要么给节点数据写 `type: 'graph-editor-triangle'`（优先于 `nodeShape`），要么把 `node-shape` 设为该 `typeName`（作为全局回退形状）。
- **名称一致性**：`customNodeTypes` 的 key 必须与 `EditorNodeOptions.typeName` 一致，否则渲染时 `type` 解析不到注册名，节点会回退为默认矩形。
- **锚点命名**：`anchorPositions` 的 `name` 必须为 `anchor-top` / `anchor-bottom` / `anchor-left` / `anchor-right`——拖拽建边依赖命中这四个锚点。

## StorageAdapter 示例

### localStorage 实现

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

    // 版本冲突检测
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

### axios 实现

```ts
import axios from 'axios'
import type { StorageAdapter } from '@/components/GraphEditor/types/adapter'

const adapter: StorageAdapter = {
  async load() {
    const { data } = await axios.get('/api/graph')
    return data
  },
  async save(operations, version) {
    await axios.post('/api/graph/operations', { operations, version })
  },
}
```

## 快捷键（编辑模式）

| 快捷键 | 功能 |
|--------|------|
| `Ctrl+Z` | 撤销 |
| `Ctrl+Y` | 重做 |
| `Delete` | 删除选中节点/边 |
| `Ctrl+A` | 全选 |
| `Esc` | 取消选中 |
| `Shift+拖拽节点` | 连线 |

## 目录结构

```
GraphEditor/
├── GraphEditor.vue          # 主组件
├── composables/
│   ├── useGraphInstance.ts  # G6 实例管理
│   ├── useCommandManager.ts # 命令模式（撤销/重做）
│   ├── useGraphSync.ts      # 数据同步（防抖/重试）
│   ├── graphConfig.ts       # 节点/边类型、默认样式、布局、模式常量
│   ├── gridOverlay.ts       # 网格背景叠加层
│   ├── registerGraphNodes.ts# rect/circle/diamond 节点注册 + createEditorNodeConfig 扩展工厂（导出）
│   └── commands/            # 命令模式实现
│       ├── ICommand.ts      # 命令接口
│       ├── AddNodeCommand.ts / DeleteNodeCommand.ts
│       ├── UpdateNodeCommand.ts / AddEdgeCommand.ts / DeleteEdgeCommand.ts / UpdateEdgeCommand.ts
│       ├── CloneNodeCommand.ts / ReverseEdgeCommand.ts
│       └── CompositeCommand.ts # 组合命令（批量一次撤销）
├── types/
│   ├── graph.ts             # 图数据类型
│   ├── operations.ts        # 操作与命令类型
│   └── adapter.ts           # 存储适配器类型
├── utils/
│   ├── idGenerator.ts       # ID 生成器
│   └── patch.ts             # Operation → 全量数据
├── styles/
│   └── index.scss           # 样式
└── __tests__/
    └── useCommandManager.spec.ts
```

## 运行测试

```bash
npm run test
```
