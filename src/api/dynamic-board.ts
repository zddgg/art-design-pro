/**
 * 动态看板（DynamicBoard）微前端壳系统 API
 *
 * 函数签名对应后端接口，对接 Spring Boot 后端：
 * - 统一 POST + 动词化路径，参数全部放 body
 * - 管理端：/sys/dynamic-boards/**
 */
import request from '@/utils/http'

// ==================== 管理端 ====================

/** 看板列表（含配置详情，POST /sys/dynamic-boards/list，sortOrder 升序） */
export function fetchAdminDynamicBoards(): Promise<Api.DynamicBoard.DynamicBoardConfig[]> {
  return request.post<Api.DynamicBoard.DynamicBoardConfig[]>({ url: '/sys/dynamic-boards/list' })
}

/** 新建看板（POST /sys/dynamic-boards/create） */
export function createDynamicBoard(
  params: Api.DynamicBoard.DynamicBoardConfigParams
): Promise<void> {
  return request.post<void>({ url: '/sys/dynamic-boards/create', params })
}

/** 修改看板（名称/排序/角色/启用，POST /sys/dynamic-boards/update，key 为定位标识不可改） */
export function updateDynamicBoard(
  key: string,
  params: Api.DynamicBoard.DynamicBoardConfigParams
): Promise<void> {
  return request.post<void>({ url: '/sys/dynamic-boards/update', params: { key, ...params } })
}

/** 删除看板（软删，POST /sys/dynamic-boards/delete） */
export function deleteDynamicBoard(key: string): Promise<void> {
  return request.post<void>({ url: '/sys/dynamic-boards/delete', params: { key } })
}

/** 版本列表（POST /sys/dynamic-boards/releases/list，releaseNo 降序） */
export function fetchReleases(
  dynamicBoardKey: string
): Promise<Api.DynamicBoard.DynamicBoardRelease[]> {
  return request.post<Api.DynamicBoard.DynamicBoardRelease[]>({
    url: '/sys/dynamic-boards/releases/list',
    params: { boardKey: dynamicBoardKey }
  })
}

/** 上传 HTML 新版本（multipart form: boardKey + file + note，POST /sys/dynamic-boards/releases/upload） */
export function uploadRelease(
  dynamicBoardKey: string,
  file: File,
  note?: string
): Promise<Api.DynamicBoard.UploadReleaseResult> {
  const formData = new FormData()
  formData.append('boardKey', dynamicBoardKey)
  formData.append('file', file)
  if (note) formData.append('note', note)
  return request.post<Api.DynamicBoard.UploadReleaseResult>({
    url: '/sys/dynamic-boards/releases/upload',
    data: formData,
    timeout: 60000
  })
}

/** 发布 / 回滚（移动单指针，POST /sys/dynamic-boards/releases/publish） */
export function publishRelease(dynamicBoardKey: string, releaseId: number): Promise<void> {
  return request.post<void>({
    url: '/sys/dynamic-boards/releases/publish',
    params: { boardKey: dynamicBoardKey, releaseId }
  })
}

/** 获取指定版本 HTML 内容（预览，管理员鉴权，返回 text/html 原文） */
export function fetchReleasePreview(dynamicBoardKey: string, releaseNo: number): Promise<string> {
  return request.post<string>({
    url: '/sys/dynamic-boards/releases/preview',
    params: { boardKey: dynamicBoardKey, releaseNo },
    showErrorMessage: false
  })
}

// ==================== 看板角色（/sys/dynamic-boards/roles） ====================

/**
 * 看板角色列表（独立于系统角色，按 sortOrder 升序）
 */
export function fetchDynamicBoardRoles(): Promise<Api.DynamicBoard.DynamicBoardRoleItem[]> {
  return request.post<Api.DynamicBoard.DynamicBoardRoleItem[]>({
    url: '/sys/dynamic-boards/roles/list'
  })
}

export type DynamicBoardRoleUpsertParams = Omit<Api.DynamicBoard.DynamicBoardRoleItem, 'id'>

/** 新建看板角色（POST /sys/dynamic-boards/roles/create） */
export function createDynamicBoardRole(params: DynamicBoardRoleUpsertParams): Promise<void> {
  return request.post<void>({ url: '/sys/dynamic-boards/roles/create', params })
}

/** 修改看板角色（POST /sys/dynamic-boards/roles/update） */
export function updateDynamicBoardRole(
  id: number,
  params: DynamicBoardRoleUpsertParams
): Promise<void> {
  return request.post<void>({ url: '/sys/dynamic-boards/roles/update', params: { id, ...params } })
}

/** 删除看板角色（逻辑删除，POST /sys/dynamic-boards/roles/delete） */
export function deleteDynamicBoardRole(id: number): Promise<void> {
  return request.post<void>({ url: '/sys/dynamic-boards/roles/delete', params: { id } })
}
