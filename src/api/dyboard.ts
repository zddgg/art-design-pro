/**
 * 动态看板（Dyboard）微前端壳系统 API
 *
 * 函数签名对应后端接口，对接 Spring Boot 后端：
 * - 用户侧：/api/dyboards（Bearer token 鉴权）
 * - 管理端：/admin/api/**（PLATFORM_ADMIN 角色）
 */
import request from '@/utils/http'

// ==================== 看板（用户侧） ====================

/** 获取当前用户可见看板列表（GET /api/dyboards） */
export function fetchDyboards(): Promise<{ dyboards: Api.DyBoard.DyboardListItem[] }> {
  return request.get<{ dyboards: Api.DyBoard.DyboardListItem[] }>({ url: '/api/dyboards' })
}

/**
 * 获取看板 HTML 内容（GET /api/dyboards/{key}/content?v=N）
 * 后端返回 text/html 原文（非 JSON 包装），HTTP 层已透传为字符串
 * @param dyboardKey 看板标识
 * @param version 版本号，仅用于前端缓存区分，服务端始终返回当前发布版本
 */
export function fetchDyboardContent(dyboardKey: string, version?: number): Promise<string> {
  return request.get<string>({
    url: `/api/dyboards/${dyboardKey}/content`,
    params: version !== undefined ? { v: version } : undefined,
    showErrorMessage: false
  })
}

// ==================== 管理端（§9.3） ====================

/** 看板列表（含配置详情，GET /admin/api/dyboards） */
export function fetchAdminDyboards(): Promise<Api.DyBoard.DyboardConfig[]> {
  return request.get<Api.DyBoard.DyboardConfig[]>({ url: '/admin/api/dyboards' })
}

/** 新建看板（POST /admin/api/dyboards） */
export function createDyboard(params: Api.DyBoard.DyboardConfigParams): Promise<void> {
  return request.post<void>({ url: '/admin/api/dyboards', params })
}

/** 修改看板（名称/排序/角色/启用，PUT /admin/api/dyboards/{key}） */
export function updateDyboard(key: string, params: Api.DyBoard.DyboardConfigParams): Promise<void> {
  return request.put<void>({ url: `/admin/api/dyboards/${key}`, params })
}

/** 删除看板（软删，DELETE /admin/api/dyboards/{key}） */
export function deleteDyboard(key: string): Promise<void> {
  return request.del<void>({ url: `/admin/api/dyboards/${key}` })
}

/** 版本列表（GET /admin/api/dyboards/{key}/releases） */
export function fetchReleases(dyboardKey: string): Promise<Api.DyBoard.DyboardRelease[]> {
  return request.get<Api.DyBoard.DyboardRelease[]>({
    url: `/admin/api/dyboards/${dyboardKey}/releases`
  })
}

/** 上传 HTML 新版本（multipart: file + note，POST /admin/api/dyboards/{key}/releases） */
export function uploadRelease(
  dyboardKey: string,
  file: File,
  note?: string
): Promise<Api.DyBoard.UploadReleaseResult> {
  const formData = new FormData()
  formData.append('file', file)
  if (note) formData.append('note', note)
  return request.post<Api.DyBoard.UploadReleaseResult>({
    url: `/admin/api/dyboards/${dyboardKey}/releases`,
    data: formData,
    timeout: 60000
  })
}

/** 发布 / 回滚（移动单指针，POST /admin/api/dyboards/{key}/releases/{releaseId}/publish） */
export function publishRelease(dyboardKey: string, releaseId: number): Promise<void> {
  return request.post<void>({
    url: `/admin/api/dyboards/${dyboardKey}/releases/${releaseId}/publish`
  })
}

/** 获取指定版本 HTML 内容（预览，管理员鉴权，返回 text/html 原文） */
export function fetchReleasePreview(dyboardKey: string, releaseNo: number): Promise<string> {
  return request.get<string>({
    url: `/admin/api/dyboards/${dyboardKey}/releases/${releaseNo}/content`,
    showErrorMessage: false
  })
}

// ==================== 看板角色（/admin/api/dyboards/roles） ====================

/**
 * 看板角色列表（独立于系统角色，按 sortOrder 升序）
 * 初始由后端种子化 5 个：AREA_MANAGER/TEAM_LEADER/SALES_PROMOTE/ECOLOGY/T2_AGENT
 */
export function fetchDyboardRoles(): Promise<Api.DyBoard.DyboardRoleItem[]> {
  return request.get<Api.DyBoard.DyboardRoleItem[]>({ url: '/admin/api/dyboards/roles' })
}

export type DyboardRoleUpsertParams = Omit<Api.DyBoard.DyboardRoleItem, 'id'>

/** 新建看板角色（POST /admin/api/dyboards/roles） */
export function createDyboardRole(params: DyboardRoleUpsertParams): Promise<void> {
  return request.post<void>({ url: '/admin/api/dyboards/roles', params })
}

/** 修改看板角色（PUT /admin/api/dyboards/roles/{id}） */
export function updateDyboardRole(id: number, params: DyboardRoleUpsertParams): Promise<void> {
  return request.put<void>({ url: `/admin/api/dyboards/roles/${id}`, params })
}

/** 删除看板角色（逻辑删除，DELETE /admin/api/dyboards/roles/{id}） */
export function deleteDyboardRole(id: number): Promise<void> {
  return request.del<void>({ url: `/admin/api/dyboards/roles/${id}` })
}
