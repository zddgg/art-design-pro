<!-- 用户管理：查看用户与身份关联、手工授予/回收标准角色、启用禁用 -->
<template>
  <div class="user-manage-page art-full-height">
    <ElCard class="art-table-card">
      <ArtTableHeader :columns="[]" :loading="loading" @refresh="loadData" />

      <ArtTable :loading="loading" :data="list" :columns="columns" />

      <!-- 授予角色弹窗 -->
      <ElDialog
        v-model="grantDialogVisible"
        title="调整标准角色"
        width="440px"
        :close-on-click-modal="false"
      >
        <p class="grant-user">
          用户：<b>{{ currentUser?.displayName }}</b>
          <span class="grant-subject">（{{ currentUser?.platformSubject }}）</span>
        </p>
        <ElCheckboxGroup v-model="selectedRoles">
          <ElCheckbox
            v-for="role in CANONICAL_ROLES"
            :key="role.value"
            :value="role.value"
            :label="role.label"
          />
        </ElCheckboxGroup>
        <template #footer>
          <ElButton @click="grantDialogVisible = false">取消</ElButton>
          <ElButton type="primary" :loading="grantLoading" @click="handleGrantSubmit"
            >保存</ElButton
          >
        </template>
      </ElDialog>
    </ElCard>
  </div>
</template>

<script setup lang="ts">
  import ArtButtonTable from '@/components/core/forms/art-button-table/index.vue'
  import { fetchAdminUsers, grantUserRole, revokeUserRole, setUserStatus } from '@/api/dy-dashboard'
  import { ElMessage, ElMessageBox, ElSwitch, ElTag } from 'element-plus'
  import type { ColumnOption } from '@/types'

  defineOptions({ name: 'DyUserManage' })

  const CANONICAL_ROLES: Array<{ value: Api.DyDashboard.CanonicalRole; label: string }> = [
    { value: 'TAB_ADMIN', label: 'TAB_ADMIN（管理员）' },
    { value: 'TAB_VIEWER', label: 'TAB_VIEWER（查看者）' },
    { value: 'PLATFORM_ADMIN', label: 'PLATFORM_ADMIN（平台管理员）' }
  ]

  const list = ref<Api.DyDashboard.AdminUser[]>([])
  const loading = ref(false)

  /** 授予角色弹窗 */
  const grantDialogVisible = ref(false)
  const grantLoading = ref(false)
  const currentUser = ref<Api.DyDashboard.AdminUser | null>(null)
  const selectedRoles = ref<Api.DyDashboard.CanonicalRole[]>([])

  const columns: ColumnOption[] = [
    { type: 'index', width: 60, label: '序号' },
    {
      prop: 'displayName',
      label: '用户',
      width: 180,
      formatter: (row: Api.DyDashboard.AdminUser) =>
        h('div', { class: 'user-cell' }, [
          h('span', { class: 'user-name' }, row.displayName),
          h('span', { class: 'user-subject' }, row.platformSubject)
        ])
    },
    {
      prop: 'identities',
      label: '关联身份',
      formatter: (row: Api.DyDashboard.AdminUser) =>
        h(
          'div',
          row.identities.map((identity) =>
            h(
              ElTag,
              { size: 'small', type: 'info', class: 'mr-1' },
              () => `${identity.source}: ${identity.sourceSubject}`
            )
          )
        )
    },
    {
      prop: 'canonicalRoles',
      label: '标准角色',
      width: 260,
      formatter: (row: Api.DyDashboard.AdminUser) =>
        row.canonicalRoles.length
          ? h(
              'div',
              row.canonicalRoles.map((role) =>
                h(ElTag, { size: 'small', class: 'mr-1' }, () => role)
              )
            )
          : h('span', { class: 'no-role' }, '无角色（不可见任何 Tab）')
    },
    {
      prop: 'status',
      label: '状态',
      width: 100,
      formatter: (row: Api.DyDashboard.AdminUser) =>
        h(ElSwitch, {
          modelValue: row.status === 1,
          onChange: (value: string | number | boolean) => handleToggleStatus(row, Boolean(value))
        })
    },
    { prop: 'grantedAt', label: '最近授权时间', width: 180 },
    {
      prop: 'operation',
      label: '操作',
      width: 130,
      fixed: 'right',
      formatter: (row: Api.DyDashboard.AdminUser) =>
        h('div', [
          h(ArtButtonTable, {
            type: 'edit',
            title: '调整角色',
            onClick: () => showGrantDialog(row)
          }),
          h(ArtButtonTable, { type: 'view', title: '查看详情', onClick: () => showDetail(row) })
        ])
    }
  ]

  const loadData = async () => {
    loading.value = true
    try {
      list.value = await fetchAdminUsers()
    } finally {
      loading.value = false
    }
  }

  /** 启用/禁用 */
  const handleToggleStatus = async (row: Api.DyDashboard.AdminUser, enabled: boolean) => {
    try {
      await setUserStatus(row.id, enabled ? 1 : 0)
      row.status = enabled ? 1 : 0
      ElMessage.success(enabled ? '已启用' : '已禁用')
    } catch (error: any) {
      ElMessage.error(error?.message || '操作失败')
    }
  }

  /** 打开授予角色弹窗 */
  const showGrantDialog = (row: Api.DyDashboard.AdminUser) => {
    currentUser.value = row
    selectedRoles.value = [...row.canonicalRoles]
    grantDialogVisible.value = true
  }

  /** 提交角色调整：与当前角色做差量授予/回收 */
  const handleGrantSubmit = async () => {
    if (!currentUser.value) return
    grantLoading.value = true
    try {
      const userId = currentUser.value.id
      const before = new Set(currentUser.value.canonicalRoles)
      const after = new Set(selectedRoles.value)

      const toGrant = [...after].filter((role) => !before.has(role))
      const toRevoke = [...before].filter((role) => !after.has(role))

      for (const role of toGrant) await grantUserRole(userId, role)
      for (const role of toRevoke) await revokeUserRole(userId, role)

      ElMessage.success('角色调整成功')
      grantDialogVisible.value = false
      loadData()
    } catch (error: any) {
      ElMessage.error(error?.message || '操作失败')
    } finally {
      grantLoading.value = false
    }
  }

  /** 查看详情 */
  const showDetail = (row: Api.DyDashboard.AdminUser) => {
    ElMessageBox.alert(
      h('div', { class: 'user-detail' }, [
        h('p', [h('b', null, '平台主体 ID：'), row.platformSubject]),
        h('p', [
          h('b', null, '关联身份：'),
          row.identities
            .map((identity) => `${identity.source}(${identity.sourceSubject})`)
            .join('、') || '无'
        ]),
        h('p', [h('b', null, '标准角色：'), row.canonicalRoles.join('、') || '无']),
        h('p', [h('b', null, '授权人：'), row.grantedBy || '—']),
        h('p', [h('b', null, '注册时间：'), row.createdAt])
      ]),
      `${row.displayName} 的账号详情`,
      { confirmButtonText: '关闭' }
    ).catch(() => {})
  }

  onMounted(loadData)
</script>

<style lang="scss" scoped>
  .user-cell {
    .user-name {
      font-weight: 500;
    }

    .user-subject {
      margin-left: 8px;
      font-family: monospace;
      font-size: 12px;
      color: var(--art-text-color-secondary);
    }
  }

  .no-role {
    font-size: 12px;
    color: var(--el-color-warning);
  }

  .grant-user {
    margin-bottom: 16px;
    font-size: 14px;

    .grant-subject {
      margin-left: 6px;
      font-family: monospace;
      font-size: 12px;
      color: var(--art-text-color-secondary);
    }
  }

  :deep(.user-detail) {
    p {
      margin: 6px 0;
      font-size: 13px;
      line-height: 1.8;
    }
  }
</style>
