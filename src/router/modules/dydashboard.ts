import { AppRouteRecord } from '@/types/router'

/**
 * 动态看板（动态 Tab 微前端壳系统）路由模块
 *
 * - console：用户侧壳页面（动态 Tab 栏 + iframe srcdoc 注入）
 * - admin/*：后台管理页（Tab 管理 / 版本管理 / 角色映射 / 用户管理）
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
      path: 'tab-manage',
      name: 'DyTabManage',
      component: '/dydashboard/admin/tab-manage',
      meta: {
        title: 'menus.dydashboard.tabManage',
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
      path: 'role-mapping',
      name: 'DyRoleMapping',
      component: '/dydashboard/admin/role-mapping',
      meta: {
        title: 'menus.dydashboard.roleMapping',
        icon: 'ri:key-2-line',
        keepAlive: false
      }
    },
    {
      path: 'user-manage',
      name: 'DyUserManage',
      component: '/dydashboard/admin/user-manage',
      meta: {
        title: 'menus.dydashboard.userManage',
        icon: 'ri:user-settings-line',
        keepAlive: false
      }
    }
  ]
}
