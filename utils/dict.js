// 全局字典映射
export const dict = {
  // 工厂 factory
  factory: {
    1580: '衣柜厂',
    1220: '橱柜厂',
  },
  // 状态 state
  state: {
    0: { text: '初始', type: 'primary', action: '开始', color: '#00492D' },
    1: { text: '执行中', type: 'warning', action: '配板', color: '#f9ae3d' },
    2: { text: '完成', type: 'success', action: '托盘出库', color: '#5ac725' },
  },
  //人工配板映射
  manualAction: {
    0: { text: '开始', type: 'primary', action: '开始' },
    1: { text: '配板', type: 'warning', action: '配板' },
    2: { text: '托盘出库', type: 'success', action: '托盘出库' },
    N: { text: '详情', type: 'error', action: '详情' },
  },
}

// 全局过滤器（Vue2 专用）
export function filters(Vue) {
  // 工厂名称映射
  Vue.filter('factoryName', val => {
    if (!val) return val
    return dict.factory[val] || val
  })

  // 状态名称映射
  Vue.filter('stateName', val => {
    if (val === undefined || val === null) return val
    return dict.state[val].text || val
  })
  // 状态类型映射
  Vue.filter('stateType', val => {
    if (val === undefined || val === null) return val
    return dict.state[val].type || val
  })
  //状态动作映射
  Vue.filter('stateAction', val => {
    if (val === undefined || val === null) return val
    return dict.state[val].action || val
  })
  //状态颜色映射
  Vue.filter('stateColor', val => {
    if (val === undefined || val === null) return val
    return dict.state[val].color || val
  })
  //人工配板映射
  Vue.filter('manualActionText', item => {
    if (item.lackMaterial !== 'Y') return dict.manualAction['N'].text
    return dict.manualAction[item.state].text
  })
  Vue.filter('manualActionType', item => {
    if (item.lackMaterial !== 'Y') return dict.manualAction['N'].type
    return dict.manualAction[item.state].type
  })
}
