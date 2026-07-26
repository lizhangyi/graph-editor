/**
 * graphConfig —— G6 图实例的共享常量与默认配置
 * 从 useGraphInstance 抽出，避免单个文件职责混杂、体积过大。
 * @module composables/graphConfig
 */

import G6 from '@antv/g6'

/** 网格 overlay 的 CSS 类名 */
export const GRID_CLASS = 'g6-grid-overlay'

/** 节点默认样式 */
export const DEFAULT_NODE_STYLE = {
  fill: '#4B7BEC',
  stroke: '#3B6BDB',
  lineWidth: 1,
}

/** 边默认样式 */
export const DEFAULT_EDGE_STYLE = {
  stroke: '#A3B1C6',
  lineWidth: 1.5,
  endArrow: {
    path: G6.Arrow.triangle(6, 8, 0),
    fill: '#A3B1C6',
  },
}

/**
 * 节点类型名（均基于 G6 内置形状增强，并非从零自定义的形状）：
 *  - RECT_NODE_TYPE：以内置 rect 为主形状，额外绘制连接锚点与标签、处理高亮态
 *  - CIRCLE_NODE_TYPE：以内置 circle 为主形状，同上
 *  - DIAMOND_NODE_TYPE：以内置 path 绘制的菱形，同上（作为内置扩展形状示例）
 * 使用者也可自行 G6.registerNode + 经 props.customNodeTypes 注入任意自定义形状。
 */
export const RECT_NODE_TYPE = 'graph-editor-rect'
export const CIRCLE_NODE_TYPE = 'graph-editor-circle-node'
export const DIAMOND_NODE_TYPE = 'graph-editor-diamond'

/**
 * 节点形状类型。
 * 内核内置 'rect' | 'circle' | 'diamond'，其余任意自定义形状由使用者通过
 * props.customNodeTypes 注入，并以该形状的 typeName（注册到 G6 的名称）表示。
 * 故此处用 string 而非联合字面量，保证可扩展。
 */
export type NodeShape = string

/**
 * node.type / props.nodeShape 到 G6 节点类型名的解析映射。
 * 内置形状的简写（rect/circle/diamond）在此归一为注册名；自定义形状则直接透传
 * typeName（即外壳经 customNodeTypes 注入时传入的 key 即为 G6 注册名）。
 */
export const NODE_TYPE_TO_SHAPE: Record<string, string> = {
  rect: RECT_NODE_TYPE,
  circle: CIRCLE_NODE_TYPE,
  diamond: DIAMOND_NODE_TYPE,
}

/** 将 node.type 或 nodeShape 简写解析为实际 G6 节点类型名；未知值原样透传 */
export function resolveNodeType(type: string | undefined): string {
  if (!type) return RECT_NODE_TYPE
  return NODE_TYPE_TO_SHAPE[type] || type
}

/**
 * 预设形状集合（语义简写 + 内部注册名）。
 * 用于区分「可随全局形状切换的预设形状」与「自定义注入后锁定的形状」：
 * 预设形状在 setNodeShape 时跟随切换，自定义形状保持不变。
 */
const PRESET_SHAPE_VALUES = new Set<string>([
  'rect', 'circle', 'diamond',
  RECT_NODE_TYPE, CIRCLE_NODE_TYPE, DIAMOND_NODE_TYPE,
])

/** 是否为预设形状（rect/circle/diamond 及其内部名）；自定义注入形状返回 false */
export function isPresetShape(type: string | undefined): boolean {
  return type ? PRESET_SHAPE_VALUES.has(type) : false
}

/** G6 内部注册名 -> 语义简写（自定义形状原样返回） */
const SHAPE_TO_SEMANTIC: Record<string, string> = {
  [RECT_NODE_TYPE]: 'rect',
  [CIRCLE_NODE_TYPE]: 'circle',
  [DIAMOND_NODE_TYPE]: 'diamond',
}

/** 将 G6 内部类型名还原为语义简写；未知值原样透传 */
export function toSemanticType(g6Type: string | undefined): string {
  if (!g6Type) return 'rect'
  return SHAPE_TO_SEMANTIC[g6Type] || g6Type
}

/** 默认力导向布局 */
export const DEFAULT_LAYOUT = {
  type: 'force',
  preventOverlap: true,
  nodeStrength: -200,
  edgeStrength: 0.1,
  nodeSize: 40,
  linkDistance: 200,
}

/** 默认节点配置（默认形状为矩形，基于内置 rect 增强） */
export const DEFAULT_NODE = {
  type: RECT_NODE_TYPE,
  size: [80, 40] as [number, number],
}

/** 默认边配置 */
export const DEFAULT_EDGE = {
  type: 'line',
  style: DEFAULT_EDGE_STYLE,
  labelCfg: {
    autoRotate: true,
    style: {
      fill: '#666',
      fontSize: 11,
      background: {
        fill: '#ffffff',
        padding: [2, 4, 2, 4],
        radius: 2,
      },
    },
  },
}

/** 边的高亮状态样式（搜索 / 路径定位时高亮与目标相连的连线） */
export const EDGE_STATE_STYLES = {
  'search-highlight': {
    stroke: '#FFB400',
    lineWidth: 3,
    shadowColor: '#FFB400',
    shadowBlur: 8,
  },
  'path-highlight': {
    stroke: '#22C55E',
    lineWidth: 3,
    shadowColor: '#22C55E',
    shadowBlur: 8,
  },
}

/**
 * 编辑模式交互（字符串与对象混用；brush-select 用 shift 触发框选）
 * 注意：create-edge 与 drag-node 冲突，连线功能在 GraphEditor.vue 中手动实现
 */
export const EDIT_MODES = [
  'drag-canvas',
  'zoom-canvas',
  'drag-node',
  {
    type: 'brush-select',
    trigger: 'shift',
    brushStyle: {
      fill: '#4B7BEC',
      fillOpacity: 0.1,
      stroke: '#4B7BEC',
    },
  } as unknown as string,
]

/** 展示（只读）模式交互 */
export const DISPLAY_MODES = [
  'drag-canvas',
  'zoom-canvas',
]
