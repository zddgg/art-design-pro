import { AppRouteRecord } from '@/types/router'

/**
 * 动态看板（动态 Tab 微前端壳系统）路由模块
 *
 * - console：用户侧壳页面（动态 Tab 栏 + iframe srcdoc 注入）
 * - admin/*：后台管理页（看板管理 / 版本管理 / 角色管理）
 */
export const dydashboardRoutes: AppRouteRecord = {
  name: 'Dydashboard',
  path: '/dydashboard',
  component: '/index/index',
  meta: {
    title: 'menus.dydashboard.title',
    icon: 'ri:layout-dashboard-line',
    roles: ['R_SUPER', 'R_ADMIN']
  },
  children: [
    {
      path: 'console',
      name: 'DyDashboardShell',
      component: '/dydashboard/shell',
      meta: {
        title: 'menus.dydashboard.shell',
        icon: 'ri:apps-line',
        keepAlive: false,
        fixedTab: true
      }
    },
    {
      path: 'board-manage',
      name: 'DyBoardManage',
      component: '/dydashboard/admin/board-manage',
      meta: {
        title: 'menus.dydashboard.boardManage',
        icon: 'ri:list-settings-line',
        keepAlive: false
      }
    },
    {
      path: 'version-manage',
      name: 'DyVersionManage',
      component: '/dydashboard/admin/version-manage',
      meta: {
        title: 'menus.dydashboard.versionManage',
        icon: 'ri:git-branch-line',
        keepAlive: false
      }
    },
    {
      path: 'role-manage',
      name: 'DyRoleManage',
      component: '/dydashboard/admin/role-manage',
      meta: {
        title: 'menus.dydashboard.roleManage',
        icon: 'ri:key-2-line',
        keepAlive: false
      }
    }
  ]
}
