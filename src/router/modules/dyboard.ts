import { AppRouteRecord } from '@/types/router'

/**
 * 动态看板（Dyboard）路由模块
 *
 * - 用户侧壳页面（Tab 栏 + iframe 注入）由独立壳项目承担，不在本工程内
 * - 本工程仅保留后台管理页：看板管理（含版本管理）/ 看板角色
 */
export const dyboardRoutes: AppRouteRecord = {
  name: 'Dyboard',
  path: '/dyboard',
  component: '/index/index',
  meta: {
    title: 'menus.dyboard.title',
    icon: 'ri:dashboard-3-line',
    roles: ['R_SUPER', 'R_ADMIN']
  },
  children: [
    {
      path: 'board-manage',
      name: 'DyBoardManage',
      component: '/dyboard/board-manage',
      meta: {
        title: 'menus.dyboard.boardManage',
        icon: 'ri:list-settings-line',
        keepAlive: false
      }
    },
    {
      path: 'role-manage',
      name: 'DyRoleManage',
      component: '/dyboard/role-manage',
      meta: {
        title: 'menus.dyboard.roleManage',
        icon: 'ri:key-2-line',
        keepAlive: false
      }
    }
  ]
}
