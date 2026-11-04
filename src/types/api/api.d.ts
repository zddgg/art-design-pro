/**
 * API 接口类型定义模块
 *
 * 提供所有后端接口的类型定义
 *
 * ## 主要功能
 *
 * - 通用类型（分页参数、响应结构等）
 * - 认证类型（登录、用户信息等）
 * - 系统管理类型（用户、角色等）
 * - 全局命名空间声明
 *
 * ## 使用场景
 *
 * - API 请求参数类型约束
 * - API 响应数据类型定义
 * - 接口文档类型同步
 *
 * ## 注意事项
 *
 * - 在 .vue 文件使用需要在 eslint.config.mjs 中配置 globals: { Api: 'readonly' }
 * - 使用全局命名空间，无需导入即可使用
 *
 * ## 使用方式
 *
 * ```typescript
 * const params: Api.Auth.LoginParams = { userName: 'admin', password: '123456' }
 * const response: Api.Auth.UserInfo = await fetchUserInfo()
 * ```
 *
 * @module types/api/api
 * @author Art Design Pro Team
 */

declare namespace Api {
  /** 通用类型 */
  namespace Common {
    /** 分页参数 */
    interface PaginationParams {
      /** 当前页码 */
      current: number
      /** 每页条数 */
      size: number
      /** 总条数 */
      total: number
    }

    /** 通用搜索参数 */
    type CommonSearchParams = Pick<PaginationParams, 'current' | 'size'>

    /** 分页响应基础结构 */
    interface PaginatedResponse<T = any> {
      records: T[]
      current: number
      size: number
      total: number
    }

    /** 启用状态 */
    type EnableStatus = '1' | '2'
  }

  /** 认证类型 */
  namespace Auth {
    /** 登录参数 */
    interface LoginParams {
      userName: string
      password: string
    }

    /** 登录响应 */
    interface LoginResponse {
      token: string
      refreshToken: string
    }

    /** 用户信息 */
    interface UserInfo {
      buttons: string[]
      roles: string[]
      userId: number
      userName: string
      email: string
      avatar?: string
    }
  }

  /** 系统管理类型 */
  namespace SystemManage {
    /** 用户列表 */
    type UserList = Api.Common.PaginatedResponse<UserListItem>

    /** 用户列表项 */
    interface UserListItem {
      id: number
      avatar: string
      status: string
      userName: string
      userGender: string
      nickName: string
      userPhone: string
      userEmail: string
      userRoles: string[]
      createBy: string
      createTime: string
      updateBy: string
      updateTime: string
    }

    /** 用户搜索参数 */
    type UserSearchParams = Partial<
      Pick<UserListItem, 'id' | 'userName' | 'userGender' | 'userPhone' | 'userEmail' | 'status'> &
        Api.Common.CommonSearchParams
    >

    /** 角色列表 */
    type RoleList = Api.Common.PaginatedResponse<RoleListItem>

    /** 角色列表项 */
    interface RoleListItem {
      roleId: number
      roleName: string
      roleCode: string
      description: string
      enabled: boolean
      createTime: string
    }

    /** 角色搜索参数 */
    type RoleSearchParams = Partial<
      Pick<RoleListItem, 'roleId' | 'roleName' | 'roleCode' | 'description' | 'enabled'> &
        Api.Common.CommonSearchParams & {
          startTime: string | null
          endTime: string | null
        }
    >
  }

  /** 动态 Tab 微前端壳系统 */
  namespace DyDashboard {
    /** 版本状态机 */
    type ReleaseStatus = 'UPLOADING' | 'READY' | 'PUBLISHED' | 'ARCHIVED' | 'FAILED'

    /** 标准角色码 */
    type CanonicalRole = 'TAB_ADMIN' | 'TAB_VIEWER' | 'PLATFORM_ADMIN'

    /** 用户侧 Tab 列表项（GET /api/tabs） */
    interface TabListItem {
      /** Tab 唯一标识 */
      key: string
      /** Tab 名称 */
      name: string
      /** 排序值 */
      sortOrder: number
      /** 内容接口地址 */
      contentUrl: string
      /** 当前发布版本号（release_no） */
      version: number
    }

    /** 管理端 Tab 完整配置（GET /admin/api/tabs） */
    interface TabConfig {
      id: number
      key: string
      name: string
      sortOrder: number
      /** 允许访问的标准角色，空数组 = 公开 */
      allowedRoles: CanonicalRole[]
      enabled: boolean
      /** 当前发布版本号，null = 未发布 */
      currentReleaseNo: number | null
      currentReleaseId: number | null
      createdAt: string
      updatedAt: string
      /** 软删标记 */
      deleted: boolean
    }

    /** Tab 新建/编辑参数 */
    type TabConfigParams = Partial<
      Pick<TabConfig, 'key' | 'name' | 'sortOrder' | 'allowedRoles' | 'enabled'>
    >

    /** 版本记录（tab_release） */
    interface TabRelease {
      id: number
      tabKey: string
      releaseNo: number
      /** OSS 对象键 tabs/{tab_key}/{release_no}/index.html */
      ossKey: string
      /** SHA-256 内容哈希 */
      contentHash: string
      /** 文件大小（字节） */
      fileSize: number
      status: ReleaseStatus
      uploadedBy: string
      uploadedAt: string
      publishedAt: string | null
      note: string
    }

    /** 上传结果 */
    interface UploadReleaseResult {
      releaseNo: number
      /** 扫描告警（不阻断） */
      warnings: string[]
    }

    /** 角色映射（role_mapping） */
    interface RoleMapping {
      id: number
      /** 来源系统标识：feishu / dingtalk / ... */
      source: string
      sourceRole: string
      canonicalRole: CanonicalRole
      createdAt: string
    }

    /** 用户身份（user_identity） */
    interface UserIdentity {
      source: string
      sourceSubject: string
    }

    /** 用户账号（user_account + 关联数据） */
    interface AdminUser {
      id: number
      platformSubject: string
      displayName: string
      /** 1 正常 0 禁用 */
      status: 0 | 1
      identities: UserIdentity[]
      canonicalRoles: CanonicalRole[]
      grantedBy: string
      grantedAt: string
      createdAt: string
    }

    /** 认证交换响应（POST /api/auth/callback） */
    interface AuthCallbackResponse {
      token: string
      user: {
        platformSubject: string
        displayName: string
      }
      canonicalRoles: CanonicalRole[]
    }
  }
}
