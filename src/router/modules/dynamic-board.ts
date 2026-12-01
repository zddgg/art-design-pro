import { AppRouteRecord } from '@/types/router'

/**
 * 动态看板（DynamicBoard）路由模块
 *
 * - 用户侧壳页面（Tab 栏 + iframe 注入）由独立壳项目承担，不在本工程内
 * - 本工程仅保留后台管理页：看板管理（含版本管理）/ 看板角色
 */
export const dynamicBoardRoutes: AppRouteRecord = {
  name: 'DynamicBoard',
  path: '/dynamic-board',
  component: '/index/index',
  meta: {
    title: 'menus.dynamicBoard.title',
    icon: 'ri:dashboard-3-line',
    roles: ['R_SUPER', 'R_ADMIN']
  },
  children: [
    {
      path: 'board-manage',
      name: 'DynamicBoardBoardManage',
      component: '/dynamic-board/board-manage',
      meta: {
        title: 'menus.dynamicBoard.boardManage',
        icon: 'ri:list-settings-line',
        keepAlive: false
      }
    },
    {
      path: 'role-manage',
      name: 'DynamicBoardRoleManage',
      component: '/dynamic-board/role-manage',
      meta: {
        title: 'menus.dynamicBoard.roleManage',
        icon: 'ri:key-2-line',
        keepAlive: false
      }
    }
  ]
}
