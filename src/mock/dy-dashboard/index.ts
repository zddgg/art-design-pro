/**
 * 动态看板 - 内存 Mock 数据库
 *
 * 模拟后端接口的数据层，接口字段与《动态看板项目设计.md》§6/§9 对齐。
 * 数据保存在模块级变量中，页面刷新后重置；管理页的增删改会实时生效。
 */
import { TAB_HTML_CONTENT } from './html'

/** 模拟网络延迟 */
export function delay(ms = 260): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/** 生成模拟的当前登录用户标准角色 */
export const CURRENT_CANONICAL_ROLES: Api.DyDashboard.CanonicalRole[] = ['TAB_ADMIN', 'TAB_VIEWER']

// ==================== Tab 配置 ====================

let nextTabId = 4
const tabs: Api.DyDashboard.TabConfig[] = [
  {
    id: 1,
    key: 'sales',
    name: '销售报表',
    sortOrder: 1,
    allowedRoles: [],
    enabled: true,
    currentReleaseNo: 7,
    currentReleaseId: 101,
    createdAt: '2026-09-01 10:00:00',
    updatedAt: '2026-10-28 15:30:00',
    deleted: false
  },
  {
    id: 2,
    key: 'ops',
    name: '运营监控',
    sortOrder: 2,
    allowedRoles: ['TAB_VIEWER', 'TAB_ADMIN'],
    enabled: true,
    currentReleaseNo: 3,
    currentReleaseId: 102,
    createdAt: '2026-09-12 14:20:00',
    updatedAt: '2026-10-30 09:12:00',
    deleted: false
  },
  {
    id: 3,
    key: 'admin',
    name: '系统管理',
    sortOrder: 9,
    allowedRoles: ['TAB_ADMIN'],
    enabled: true,
    currentReleaseNo: 2,
    currentReleaseId: 103,
    createdAt: '2026-09-12 14:25:00',
    updatedAt: '2026-10-20 11:00:00',
    deleted: false
  }
]

// ==================== 版本记录 ====================

let nextReleaseId = 104

const releases: Api.DyDashboard.TabRelease[] = [
  {
    id: 101,
    tabKey: 'sales',
    releaseNo: 7,
    ossKey: 'tabs/sales/7/index.html',
    contentHash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    fileSize: 48213,
    status: 'PUBLISHED',
    uploadedBy: 'zhangsan',
    uploadedAt: '2026-10-28 15:20:00',
    publishedAt: '2026-10-28 15:30:00',
    note: '双十一活动数据看板'
  },
  {
    id: 100,
    tabKey: 'sales',
    releaseNo: 6,
    ossKey: 'tabs/sales/6/index.html',
    contentHash: 'ca978112ca1bbdcafac231b39a23dc4da786eff8147c4e72b9807785afee48bb',
    fileSize: 45110,
    status: 'ARCHIVED',
    uploadedBy: 'zhangsan',
    uploadedAt: '2026-10-12 09:40:00',
    publishedAt: '2026-10-12 09:45:00',
    note: '增加区域分布图'
  },
  {
    id: 102,
    tabKey: 'ops',
    releaseNo: 3,
    ossKey: 'tabs/ops/3/index.html',
    contentHash: '3f79bb7b435b05321651daefd374cdc681dc06fa2a65dc6a1ea4c7a2c5e2d3ef',
    fileSize: 39872,
    status: 'PUBLISHED',
    uploadedBy: 'lisi',
    uploadedAt: '2026-10-30 09:05:00',
    publishedAt: '2026-10-30 09:12:00',
    note: '新增文件服务监控'
  },
  {
    id: 98,
    tabKey: 'ops',
    releaseNo: 2,
    ossKey: 'tabs/ops/2/index.html',
    contentHash: '2c26b46b68ffc68ff99b453c1d30413413422d706483bfa0f98a5e886266e7ae',
    fileSize: 36204,
    status: 'ARCHIVED',
    uploadedBy: 'lisi',
    uploadedAt: '2026-09-20 16:00:00',
    publishedAt: '2026-09-20 16:05:00',
    note: '初始版本'
  },
  {
    id: 99,
    tabKey: 'ops',
    releaseNo: 4,
    ossKey: 'tabs/ops/4/index.html',
    contentHash: 'bd7bd4fdb4bbdb4db4bdb4bdb4bdb4bdb4bdb4bdb4bdb4bdb4bdb4bdb4bdb4bd',
    fileSize: 40128,
    status: 'READY',
    uploadedBy: 'lisi',
    uploadedAt: '2026-11-02 10:30:00',
    publishedAt: null,
    note: '待发布：增加告警声音提醒'
  },
  {
    id: 103,
    tabKey: 'admin',
    releaseNo: 2,
    ossKey: 'tabs/admin/2/index.html',
    contentHash: 'ae4f2c33a1d4c95b6f8e1a2d3c4b5a697887766555444333222111000fffefed',
    fileSize: 28450,
    status: 'PUBLISHED',
    uploadedBy: 'wangwu',
    uploadedAt: '2026-10-20 10:55:00',
    publishedAt: '2026-10-20 11:00:00',
    note: '增加灰度发布开关'
  }
]

/** 上传后新增版本的 HTML 内容（tabKey/releaseNo → html），模拟 OSS 对象 */
const uploadedContents = new Map<string, string>()

// ==================== 角色映射 ====================

let nextMappingId = 5

const roleMappings: Api.DyDashboard.RoleMapping[] = [
  {
    id: 1,
    source: 'feishu',
    sourceRole: '运营组成员',
    canonicalRole: 'TAB_VIEWER',
    createdAt: '2026-09-01 10:00:00'
  },
  {
    id: 2,
    source: 'feishu',
    sourceRole: '运营管理员',
    canonicalRole: 'TAB_ADMIN',
    createdAt: '2026-09-01 10:00:00'
  },
  {
    id: 3,
    source: 'dingtalk',
    sourceRole: 'data_viewer',
    canonicalRole: 'TAB_VIEWER',
    createdAt: '2026-09-15 11:30:00'
  },
  {
    id: 4,
    source: 'dingtalk',
    sourceRole: 'data_admin',
    canonicalRole: 'TAB_ADMIN',
    createdAt: '2026-09-15 11:30:00'
  }
]

/** 来源系统列表（GET /admin/api/auth-sources） */
export const AUTH_SOURCES = ['feishu', 'dingtalk', 'wecom']

// ==================== 用户 ====================

const users: Api.DyDashboard.AdminUser[] = [
  {
    id: 1,
    platformSubject: 'u_10001',
    displayName: '张三',
    status: 1,
    identities: [
      { source: 'feishu', sourceSubject: 'ou_zhangsan001' },
      { source: 'dingtalk', sourceSubject: 'dt_zhangsan' }
    ],
    canonicalRoles: ['TAB_ADMIN', 'PLATFORM_ADMIN'],
    grantedBy: 'system',
    grantedAt: '2026-09-01 10:05:00',
    createdAt: '2026-09-01 10:05:00'
  },
  {
    id: 2,
    platformSubject: 'u_10002',
    displayName: '李四',
    status: 1,
    identities: [{ source: 'feishu', sourceSubject: 'ou_lisi002' }],
    canonicalRoles: ['TAB_VIEWER'],
    grantedBy: '张三',
    grantedAt: '2026-09-10 14:00:00',
    createdAt: '2026-09-10 14:00:00'
  },
  {
    id: 3,
    platformSubject: 'u_10003',
    displayName: '王五',
    status: 1,
    identities: [{ source: 'dingtalk', sourceSubject: 'dt_wangwu' }],
    canonicalRoles: ['TAB_ADMIN'],
    grantedBy: '张三',
    grantedAt: '2026-09-12 09:30:00',
    createdAt: '2026-09-12 09:30:00'
  },
  {
    id: 4,
    platformSubject: 'u_10004',
    displayName: '赵六',
    status: 1,
    identities: [{ source: 'feishu', sourceSubject: 'ou_zhaoliu004' }],
    canonicalRoles: [],
    grantedBy: '',
    grantedAt: '',
    createdAt: '2026-10-01 18:20:00'
  },
  {
    id: 5,
    platformSubject: 'u_10005',
    displayName: '钱七',
    status: 0,
    identities: [{ source: 'wecom', sourceSubject: 'wx_qianqi' }],
    canonicalRoles: ['TAB_VIEWER'],
    grantedBy: '张三',
    grantedAt: '2026-10-15 10:00:00',
    createdAt: '2026-10-15 10:00:00'
  }
]

// ==================== HTML 扫描（§13.2） ====================

/** 扫描规则：命中即产生告警（不阻断上传） */
const SCAN_RULES: Array<{ pattern: RegExp; message: string }> = [
  { pattern: /<script[^>]+src=["']https?:\/\//i, message: 'script 标签引用了外部绝对地址' },
  { pattern: /<link[^>]+href=["']https?:\/\//i, message: 'link 标签引用了外部绝对地址' },
  { pattern: /\beval\s*\(/, message: '检测到 eval() 调用' },
  { pattern: /document\.write\s*\(/, message: '检测到 document.write() 调用' },
  { pattern: /document\.cookie/, message: '检测到 document.cookie 访问' },
  { pattern: /localStorage|sessionStorage/, message: '检测到 Web Storage 直接读写' }
]

/**
 * 扫描 HTML 内容，返回告警列表（不阻断）
 */
export function scanHtml(content: string): string[] {
  return SCAN_RULES.filter((rule) => rule.pattern.test(content)).map((rule) => rule.message)
}

/** 计算 SHA-256（模拟 content_hash 字段） */
export async function sha256Hex(content: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(content))
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

// ==================== 用户侧（§9.2） ====================

/**
 * 获取当前用户可见 Tab 列表（模拟 GET /api/tabs，服务端已按角色过滤）
 */
export function getVisibleTabs(roles: string[]): Api.DyDashboard.TabListItem[] {
  return tabs
    .filter((tab) => !tab.deleted && tab.enabled && tab.currentReleaseNo !== null)
    .filter(
      (tab) => tab.allowedRoles.length === 0 || tab.allowedRoles.some((r) => roles.includes(r))
    )
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((tab) => ({
      key: tab.key,
      name: tab.name,
      sortOrder: tab.sortOrder,
      contentUrl: `/api/tabs/${tab.key}/content`,
      version: tab.currentReleaseNo as number
    }))
}

/**
 * 获取 Tab 当前发布版本的 HTML 内容（模拟 GET /api/tabs/{key}/content）
 * @returns null 表示 Tab 不存在或未发布（对应 404）
 */
export function getTabContent(tabKey: string): string | null {
  const tab = tabs.find((t) => t.key === tabKey && !t.deleted)
  if (!tab || tab.currentReleaseNo === null) return null
  return (
    uploadedContents.get(`${tabKey}/${tab.currentReleaseNo}`) ?? TAB_HTML_CONTENT[tabKey] ?? null
  )
}

// ==================== 管理端：Tab CRUD（§9.3） ====================

export async function listTabs(): Promise<Api.DyDashboard.TabConfig[]> {
  return tabs.filter((t) => !t.deleted).sort((a, b) => a.sortOrder - b.sortOrder)
}

export async function createTab(params: Api.DyDashboard.TabConfigParams): Promise<void> {
  if (tabs.some((t) => t.key === params.key && !t.deleted)) {
    throw new Error(`Tab 标识 "${params.key}" 已存在`)
  }
  const now = new Date().toLocaleString('zh-CN', { hour12: false }).replaceAll('/', '-')
  tabs.push({
    id: nextTabId++,
    key: params.key!,
    name: params.name!,
    sortOrder: params.sortOrder ?? 0,
    allowedRoles: params.allowedRoles ?? [],
    enabled: params.enabled ?? true,
    currentReleaseNo: null,
    currentReleaseId: null,
    createdAt: now,
    updatedAt: now,
    deleted: false
  })
}

export async function updateTab(
  key: string,
  params: Api.DyDashboard.TabConfigParams
): Promise<void> {
  const tab = tabs.find((t) => t.key === key && !t.deleted)
  if (!tab) throw new Error('Tab 不存在')
  if (params.name !== undefined) tab.name = params.name
  if (params.sortOrder !== undefined) tab.sortOrder = params.sortOrder
  if (params.allowedRoles !== undefined) tab.allowedRoles = params.allowedRoles
  if (params.enabled !== undefined) tab.enabled = params.enabled
  tab.updatedAt = new Date().toLocaleString('zh-CN', { hour12: false }).replaceAll('/', '-')
}

/** 软删 Tab */
export async function deleteTab(key: string): Promise<void> {
  const tab = tabs.find((t) => t.key === key && !t.deleted)
  if (!tab) throw new Error('Tab 不存在')
  tab.deleted = true
}

// ==================== 管理端：版本管理（§7.3/§7.4） ====================

export async function listReleases(tabKey: string): Promise<Api.DyDashboard.TabRelease[]> {
  return releases.filter((r) => r.tabKey === tabKey).sort((a, b) => b.releaseNo - a.releaseNo)
}

/** 获取指定版本的 HTML 内容（预览用，READY/PUBLISHED/ARCHIVED 均可） */
export function getReleaseContent(tabKey: string, releaseNo: number): string | null {
  return uploadedContents.get(`${tabKey}/${releaseNo}`) ?? TAB_HTML_CONTENT[tabKey] ?? null
}

/**
 * 上传新版本（模拟 POST /admin/api/tabs/{key}/releases）
 * 校验 MIME/大小 → 扫描告警 → 状态置 READY
 */
export async function uploadRelease(
  tabKey: string,
  file: { name: string; type: string; size: number; content: string }
): Promise<Api.DyDashboard.UploadReleaseResult> {
  const tab = tabs.find((t) => t.key === tabKey && !t.deleted)
  if (!tab) throw new Error('Tab 不存在')

  // MIME 校验
  if (file.type !== 'text/html' && !file.name.endsWith('.html')) {
    throw new Error('仅支持 text/html 类型文件')
  }
  // 大小校验（≤5MB）
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('文件大小超过 5MB 上限')
  }

  const warnings = scanHtml(file.content)
  const contentHash = await sha256Hex(file.content)
  const releaseNo =
    Math.max(0, ...releases.filter((r) => r.tabKey === tabKey).map((r) => r.releaseNo)) + 1
  const now = new Date().toLocaleString('zh-CN', { hour12: false }).replaceAll('/', '-')

  releases.push({
    id: nextReleaseId++,
    tabKey,
    releaseNo,
    ossKey: `tabs/${tabKey}/${releaseNo}/index.html`,
    contentHash,
    fileSize: file.size,
    status: 'READY',
    uploadedBy: 'zhangsan',
    uploadedAt: now,
    publishedAt: null,
    note: ''
  })
  uploadedContents.set(`${tabKey}/${releaseNo}`, file.content)

  return { releaseNo, warnings }
}

/**
 * 发布 / 回滚（同一动作：移动单指针，§7.4）
 * 目标版本必须为 READY 或 ARCHIVED
 */
export async function publishRelease(tabKey: string, releaseId: number): Promise<void> {
  const tab = tabs.find((t) => t.key === tabKey && !t.deleted)
  if (!tab) throw new Error('Tab 不存在')

  const target = releases.find((r) => r.id === releaseId && r.tabKey === tabKey)
  if (!target) throw new Error('版本不存在')
  if (target.status !== 'READY' && target.status !== 'ARCHIVED') {
    throw new Error(`版本状态为 ${target.status}，仅 READY/ARCHIVED 版本可发布`)
  }

  const now = new Date().toLocaleString('zh-CN', { hour12: false }).replaceAll('/', '-')
  const previous = releases.find((r) => r.id === tab.currentReleaseId)
  if (previous && previous.status === 'PUBLISHED') {
    previous.status = 'ARCHIVED'
  }
  target.status = 'PUBLISHED'
  target.publishedAt = now
  tab.currentReleaseId = target.id
  tab.currentReleaseNo = target.releaseNo
  tab.updatedAt = now
}

// ==================== 管理端：角色映射 ====================

export async function listRoleMappings(): Promise<Api.DyDashboard.RoleMapping[]> {
  return [...roleMappings]
}

export async function createRoleMapping(
  params: Omit<Api.DyDashboard.RoleMapping, 'id' | 'createdAt'>
): Promise<void> {
  const exists = roleMappings.some(
    (m) => m.source === params.source && m.sourceRole === params.sourceRole
  )
  if (exists) throw new Error('该来源角色映射已存在')
  roleMappings.push({
    id: nextMappingId++,
    ...params,
    createdAt: new Date().toLocaleString('zh-CN', { hour12: false }).replaceAll('/', '-')
  })
}

export async function updateRoleMapping(
  id: number,
  params: Omit<Api.DyDashboard.RoleMapping, 'id' | 'createdAt'>
): Promise<void> {
  const mapping = roleMappings.find((m) => m.id === id)
  if (!mapping) throw new Error('映射不存在')
  mapping.source = params.source
  mapping.sourceRole = params.sourceRole
  mapping.canonicalRole = params.canonicalRole
}

export async function deleteRoleMapping(id: number): Promise<void> {
  const index = roleMappings.findIndex((m) => m.id === id)
  if (index === -1) throw new Error('映射不存在')
  roleMappings.splice(index, 1)
}

// ==================== 管理端：用户管理 ====================

export async function listUsers(): Promise<Api.DyDashboard.AdminUser[]> {
  return [...users]
}

/** 手工授予标准角色 */
export async function grantUserRole(
  userId: number,
  role: Api.DyDashboard.CanonicalRole
): Promise<void> {
  const user = users.find((u) => u.id === userId)
  if (!user) throw new Error('用户不存在')
  if (!user.canonicalRoles.includes(role)) {
    user.canonicalRoles.push(role)
    user.grantedBy = 'zhangsan'
    user.grantedAt = new Date().toLocaleString('zh-CN', { hour12: false }).replaceAll('/', '-')
  }
}

/** 回收标准角色 */
export async function revokeUserRole(
  userId: number,
  role: Api.DyDashboard.CanonicalRole
): Promise<void> {
  const user = users.find((u) => u.id === userId)
  if (!user) throw new Error('用户不存在')
  user.canonicalRoles = user.canonicalRoles.filter((r) => r !== role)
}

/** 启用 / 禁用用户 */
export async function setUserStatus(userId: number, status: 0 | 1): Promise<void> {
  const user = users.find((u) => u.id === userId)
  if (!user) throw new Error('用户不存在')
  user.status = status
}
