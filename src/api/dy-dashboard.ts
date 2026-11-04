/**
 * 动态 Tab 微前端壳系统 API
 *
 * 当前为假数据实现（内存 mock），函数签名与《动态看板项目设计.md》§9 接口一一对应。
 * 后端就绪后，将函数体替换为 request.get/post 调用即可，页面层无需改动。
 */
import * as mock from '@/mock/dy-dashboard'

// ==================== 认证（§9.1） ====================

/**
 * 来源系统登录交换（POST /api/auth/callback）
 * 壳页面启动时若 URL 携带 code/source，调用此接口换取壳 token
 */
export function fetchAuthCallback(
  code: string,
  source: string
): Promise<Api.DyDashboard.AuthCallbackResponse> {
  return mock.delay().then(() => ({
    token: `mock-jwt-${source}-${code.slice(0, 6)}-${Date.now().toString(36)}`,
    user: { platformSubject: 'u_10001', displayName: '张三' },
    canonicalRoles: mock.CURRENT_CANONICAL_ROLES
  }))
}

// ==================== Tab（用户侧，§9.2） ====================

/** 获取当前用户可见 Tab 列表（GET /api/tabs） */
export function fetchTabs(): Promise<{ tabs: Api.DyDashboard.TabListItem[] }> {
  return mock.delay().then(() => ({ tabs: mock.getVisibleTabs(mock.CURRENT_CANONICAL_ROLES) }))
}

/** 获取 Tab HTML 内容（GET /api/tabs/{key}/content?v=N），返回 HTML 文本 */
export function fetchTabContent(tabKey: string): Promise<string> {
  return mock.delay(320).then(() => {
    const content = mock.getTabContent(tabKey)
    if (content === null) {
      throw Object.assign(new Error('Tab 不存在或未发布'), { code: 'TAB_NOT_FOUND', status: 404 })
    }
    return content
  })
}

// ==================== 管理端（§9.3） ====================

/** Tab 列表（含配置详情） */
export function fetchAdminTabs(): Promise<Api.DyDashboard.TabConfig[]> {
  return mock.delay().then(() => mock.listTabs())
}

/** 新建 Tab */
export function createTab(params: Api.DyDashboard.TabConfigParams): Promise<void> {
  return mock.delay().then(() => mock.createTab(params))
}

/** 修改 Tab（名称/排序/角色/启用） */
export function updateTab(key: string, params: Api.DyDashboard.TabConfigParams): Promise<void> {
  return mock.delay().then(() => mock.updateTab(key, params))
}

/** 删除 Tab（软删） */
export function deleteTab(key: string): Promise<void> {
  return mock.delay().then(() => mock.deleteTab(key))
}

/** 版本列表 */
export function fetchReleases(tabKey: string): Promise<Api.DyDashboard.TabRelease[]> {
  return mock.delay().then(() => mock.listReleases(tabKey))
}

/** 上传 HTML 新版本（POST /admin/api/tabs/{key}/releases，multipart） */
export function uploadRelease(
  tabKey: string,
  file: { name: string; type: string; size: number; content: string }
): Promise<Api.DyDashboard.UploadReleaseResult> {
  return mock.delay(600).then(() => mock.uploadRelease(tabKey, file))
}

/** 发布 / 回滚（POST /admin/api/tabs/{key}/releases/{id}/publish） */
export function publishRelease(tabKey: string, releaseId: number): Promise<void> {
  return mock.delay().then(() => mock.publishRelease(tabKey, releaseId))
}

/** 获取指定版本 HTML 内容（预览，管理员鉴权） */
export function fetchReleasePreview(tabKey: string, releaseNo: number): Promise<string> {
  return mock.delay().then(() => {
    const content = mock.getReleaseContent(tabKey, releaseNo)
    if (content === null) throw new Error('版本内容不存在')
    return content
  })
}

/** 角色映射列表 */
export function fetchRoleMappings(): Promise<Api.DyDashboard.RoleMapping[]> {
  return mock.delay().then(() => mock.listRoleMappings())
}

/** 新建角色映射 */
export function createRoleMapping(
  params: Omit<Api.DyDashboard.RoleMapping, 'id' | 'createdAt'>
): Promise<void> {
  return mock.delay().then(() => mock.createRoleMapping(params))
}

/** 修改角色映射 */
export function updateRoleMapping(
  id: number,
  params: Omit<Api.DyDashboard.RoleMapping, 'id' | 'createdAt'>
): Promise<void> {
  return mock.delay().then(() => mock.updateRoleMapping(id, params))
}

/** 删除角色映射 */
export function deleteRoleMapping(id: number): Promise<void> {
  return mock.delay().then(() => mock.deleteRoleMapping(id))
}

/** 用户列表 */
export function fetchAdminUsers(): Promise<Api.DyDashboard.AdminUser[]> {
  return mock.delay().then(() => mock.listUsers())
}

/** 授予标准角色 */
export function grantUserRole(userId: number, role: Api.DyDashboard.CanonicalRole): Promise<void> {
  return mock.delay().then(() => mock.grantUserRole(userId, role))
}

/** 回收标准角色 */
export function revokeUserRole(userId: number, role: Api.DyDashboard.CanonicalRole): Promise<void> {
  return mock.delay().then(() => mock.revokeUserRole(userId, role))
}

/** 启用 / 禁用用户 */
export function setUserStatus(userId: number, status: 0 | 1): Promise<void> {
  return mock.delay().then(() => mock.setUserStatus(userId, status))
}

/** 已注册来源系统列表（GET /admin/api/auth-sources） */
export function fetchAuthSources(): Promise<string[]> {
  return mock.delay().then(() => mock.AUTH_SOURCES)
}
