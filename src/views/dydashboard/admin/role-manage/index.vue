<!-- 角色管理：标准角色的维护（角色码/名称/描述/启用），并展示每个角色可访问的看板 -->
<template>
  <div class="role-manage-page art-full-height">
    <ElCard class="art-table-card">
      <ArtTableHeader :columns="[]" :loading="loading" @refresh="loadData">
        <template #left>
          <ElSpace wrap>
            <ElButton @click="showDialog('add')" v-ripple>新增角色</ElButton>
          </ElSpace>
        </template>
      </ArtTableHeader>

      <ArtTable :loading="loading" :data="list" :columns="columns" />

      <!-- 新增/编辑弹窗 -->
      <ElDialog
        v-model="dialogVisible"
        :title="dialogType === 'add' ? '新增角色' : '编辑角色'"
        width="480px"
        :close-on-click-modal="false"
      >
        <ElForm ref="formRef" :model="formData" :rules="rules" label-width="90px">
          <ElFormItem label="角色码" prop="code">
            <ElInput
              v-model="formData.code"
              :disabled="dialogType === 'edit'"
              placeholder="大写字母/下划线，如 TAB_ANALYST"
              maxlength="64"
            />
          </ElFormItem>
          <ElFormItem label="角色名称" prop="name">
            <ElInput
              v-model="formData.name"
              placeholder="显示名称，如 数据分析师"
              maxlength="128"
            />
          </ElFormItem>
          <ElFormItem label="角色描述" prop="description">
            <ElInput
              v-model="formData.description"
              type="textarea"
              :rows="2"
              placeholder="角色职责说明（可选）"
              maxlength="512"
            />
          </ElFormItem>
          <ElFormItem label="启用状态">
            <ElSwitch v-model="formData.enabled" />
            <span class="form-tip">禁用后该角色不再参与看板权限判定</span>
          </ElFormItem>
        </ElForm>
        <template #footer>
          <ElButton @click="dialogVisible = false">取消</ElButton>
          <ElButton type="primary" :loading="submitLoading" @click="handleSubmit">确定</ElButton>
        </template>
      </ElDialog>
    </ElCard>
  </div>
</template>

<script setup lang="ts">
  import ArtButtonTable from '@/components/core/forms/art-button-table/index.vue'
  import {
    createRole,
    deleteRole,
    fetchAdminTabs,
    fetchRoles,
    updateRole
  } from '@/api/dy-dashboard'
  import { ElMessage, ElMessageBox, ElSwitch, ElTag } from 'element-plus'
  import type { FormInstance, FormRules } from 'element-plus'
  import type { ColumnOption } from '@/types'
  import { DialogType } from '@/types'

  defineOptions({ name: 'DyRoleManage' })

  const list = ref<Api.DyDashboard.RoleItem[]>([])
  /** 看板列表：用于计算每个角色可访问的看板 */
  const boards = ref<Api.DyDashboard.TabConfig[]>([])
  const loading = ref(false)

  const dialogType = ref<DialogType>('add')
  const dialogVisible = ref(false)
  const submitLoading = ref(false)
  const formRef = ref<FormInstance>()
  const currentId = ref(0)

  const formData = reactive({
    code: '',
    name: '',
    description: '',
    enabled: true
  })

  const rules: FormRules = {
    code: [
      { required: true, message: '请输入角色码', trigger: 'blur' },
      { pattern: /^[A-Z][A-Z0-9_]*$/, message: '仅支持大写字母、数字和下划线', trigger: 'blur' }
    ],
    name: [{ required: true, message: '请输入角色名称', trigger: 'blur' }]
  }

  /** 计算角色可访问的看板名称列表 */
  const getRoleBoards = (code: string): string[] => {
    const matched = boards.value.filter(
      (board) =>
        !board.deleted && board.allowedRoles.includes(code as Api.DyDashboard.CanonicalRole)
    )
    return matched.map((board) => board.name)
  }

  const columns: ColumnOption[] = [
    { type: 'index', width: 60, label: '序号' },
    {
      prop: 'code',
      label: '角色码',
      width: 180,
      formatter: (row: Api.DyDashboard.RoleItem) =>
        h('div', { class: 'code-cell' }, [
          h('span', { class: 'code-text' }, row.code),
          row.builtIn
            ? h(ElTag, { size: 'small', type: 'info', class: 'ml-2' }, () => '内置')
            : null
        ])
    },
    { prop: 'name', label: '角色名称', width: 160 },
    { prop: 'description', label: '描述', minWidth: 200, showOverflowTooltip: true },
    {
      prop: 'boards',
      label: '可访问看板',
      minWidth: 200,
      formatter: (row: Api.DyDashboard.RoleItem) => {
        const boardNames = getRoleBoards(row.code)
        if (!boardNames.length) {
          return h('span', { class: 'no-board' }, '暂无')
        }
        return h(
          'div',
          boardNames.map((name) => h(ElTag, { size: 'small', class: 'mr-1' }, () => name))
        )
      }
    },
    {
      prop: 'enabled',
      label: '状态',
      width: 90,
      formatter: (row: Api.DyDashboard.RoleItem) =>
        h(ElSwitch, {
          modelValue: row.enabled,
          onChange: (value: string | number | boolean) => handleToggleEnabled(row, Boolean(value))
        })
    },
    { prop: 'createdAt', label: '创建时间', width: 180 },
    {
      prop: 'operation',
      label: '操作',
      width: 120,
      fixed: 'right',
      formatter: (row: Api.DyDashboard.RoleItem) =>
        h('div', [
          h(ArtButtonTable, { type: 'edit', onClick: () => showDialog('edit', row) }),
          h(ArtButtonTable, {
            type: 'delete',
            disabled: row.builtIn,
            onClick: () => handleDelete(row)
          })
        ])
    }
  ]

  const loadData = async () => {
    loading.value = true
    try {
      const [roleList, boardList] = await Promise.all([fetchRoles(), fetchAdminTabs()])
      list.value = roleList
      boards.value = boardList
    } finally {
      loading.value = false
    }
  }

  /** 启用/禁用开关 */
  const handleToggleEnabled = async (row: Api.DyDashboard.RoleItem, enabled: boolean) => {
    try {
      await updateRole(row.id, {
        code: row.code,
        name: row.name,
        description: row.description,
        enabled
      })
      row.enabled = enabled
      ElMessage.success(enabled ? '已启用' : '已禁用')
    } catch (error: any) {
      row.enabled = !enabled
      ElMessage.error(error?.message || '操作失败')
    }
  }

  const showDialog = (type: DialogType, row?: Api.DyDashboard.RoleItem) => {
    dialogType.value = type
    if (type === 'edit' && row) {
      currentId.value = row.id
      Object.assign(formData, {
        code: row.code,
        name: row.name,
        description: row.description,
        enabled: row.enabled
      })
    } else {
      currentId.value = 0
      Object.assign(formData, { code: '', name: '', description: '', enabled: true })
    }
    nextTick(() => {
      dialogVisible.value = true
    })
  }

  const handleSubmit = async () => {
    if (!formRef.value) return
    await formRef.value.validate()
    submitLoading.value = true
    try {
      if (dialogType.value === 'add') {
        await createRole({ ...formData })
        ElMessage.success('新增成功')
      } else {
        await updateRole(currentId.value, { ...formData })
        ElMessage.success('保存成功')
      }
      dialogVisible.value = false
      loadData()
    } catch (error: any) {
      ElMessage.error(error?.message || '操作失败')
    } finally {
      submitLoading.value = false
    }
  }

  const handleDelete = (row: Api.DyDashboard.RoleItem) => {
    ElMessageBox.confirm(`确定删除角色「${row.name}」吗？`, '删除角色', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
      .then(async () => {
        await deleteRole(row.id)
        ElMessage.success('删除成功')
        loadData()
      })
      .catch(() => {})
  }

  onMounted(loadData)
</script>

<style lang="scss" scoped>
  .form-tip {
    margin-left: 10px;
    font-size: 12px;
    color: var(--art-text-color-secondary);
  }

  .code-cell {
    display: flex;
    align-items: center;

    .code-text {
      font-family: monospace;
      font-weight: 500;
    }
  }

  .no-board {
    font-size: 12px;
    color: var(--art-text-color-secondary);
  }
</style>
