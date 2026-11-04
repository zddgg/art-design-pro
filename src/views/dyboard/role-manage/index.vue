<template>
  <div>
    <ElCard class="art-card">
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
              placeholder="大写字母/下划线，如 AREA_MANAGER"
              maxlength="64"
            />
          </ElFormItem>
          <ElFormItem label="角色名称" prop="name">
            <ElInput v-model="formData.name" placeholder="显示名称，如 区经" maxlength="64" />
          </ElFormItem>
          <ElFormItem label="角色描述" prop="description">
            <ElInput
              v-model="formData.description"
              type="textarea"
              :rows="2"
              placeholder="角色职责说明（可选）"
              maxlength="255"
            />
          </ElFormItem>
          <ElFormItem label="排序值" prop="sortOrder">
            <ElInputNumber v-model="formData.sortOrder" :min="0" :max="999" />
            <span class="form-tip">数值越小越靠前</span>
          </ElFormItem>
          <ElFormItem label="启用状态">
            <ElSwitch v-model="formData.enabled" />
            <span class="form-tip">禁用后该角色不再参与看板可见性判定</span>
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
    createDyboardRole,
    deleteDyboardRole,
    fetchAdminDyboards,
    fetchDyboardRoles,
    updateDyboardRole
  } from '@/api/dyboard'
  import { ElMessage, ElMessageBox, ElSwitch, ElTag } from 'element-plus'
  import type { FormInstance, FormRules } from 'element-plus'
  import type { ColumnOption, DialogType } from '@/types'

  defineOptions({ name: 'DyRoleManage' })

  const list = ref<Api.DyBoard.DyboardRoleItem[]>([])
  /** 看板列表：用于计算每个角色可访问的看板 */
  const boards = ref<Api.DyBoard.DyboardConfig[]>([])
  const loading = ref(false)

  // 弹窗相关
  const dialogType = ref<DialogType>('add')
  const dialogVisible = ref(false)
  const submitLoading = ref(false)
  const formRef = ref<FormInstance>()
  const currentId = ref(0)

  const formData = reactive({
    code: '',
    name: '',
    description: '',
    sortOrder: 0,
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
      (board) => !board.deleted && board.allowedRoles.includes(code)
    )
    return matched.map((board) => board.name)
  }

  const columns: ColumnOption[] = [
    { type: 'index', width: 60, label: '序号' },
    {
      prop: 'code',
      label: '角色码',
      width: 200,
      formatter: (row: Api.DyBoard.DyboardRoleItem) =>
        h('div', { class: 'code-cell' }, [h('span', { class: 'code-text' }, row.code)])
    },
    { prop: 'name', label: '角色名称', width: 140 },
    { prop: 'description', label: '描述', minWidth: 160, showOverflowTooltip: true },
    {
      prop: 'boards',
      label: '可访问看板',
      minWidth: 240,
      formatter: (row: Api.DyBoard.DyboardRoleItem) => {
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
    { prop: 'sortOrder', label: '排序', width: 80, sortable: true },
    {
      prop: 'enabled',
      label: '启用',
      width: 90,
      formatter: (row: Api.DyBoard.DyboardRoleItem) =>
        h(
          'div',
          {
            class: 'switch-readonly', // 仅展示，保持正常配色；编辑在弹窗中操作
            title: '在编辑中修改状态'
          },
          [
            h(ElSwitch, {
              modelValue: row.enabled
            })
          ]
        )
    },
    {
      prop: 'operation',
      label: '操作',
      width: 120,
      fixed: 'right',
      formatter: (row: Api.DyBoard.DyboardRoleItem) =>
        h('div', { class: 'table-actions' }, [
          h(ArtButtonTable, { type: 'edit', onClick: () => showDialog('edit', row) }),
          h(ArtButtonTable, { type: 'delete', onClick: () => handleDelete(row) })
        ])
    }
  ]

  const loadData = async () => {
    loading.value = true
    try {
      const [roleList, boardList] = await Promise.all([fetchDyboardRoles(), fetchAdminDyboards()])
      list.value = roleList
      boards.value = boardList
    } finally {
      loading.value = false
    }
  }

  /** 打开新建/编辑弹窗 */
  const showDialog = (type: DialogType, row?: Api.DyBoard.DyboardRoleItem) => {
    dialogType.value = type
    if (type === 'edit' && row) {
      currentId.value = row.id
      Object.assign(formData, {
        code: row.code,
        name: row.name,
        description: row.description,
        sortOrder: row.sortOrder,
        enabled: row.enabled
      })
    } else {
      currentId.value = 0
      Object.assign(formData, { code: '', name: '', description: '', sortOrder: 0, enabled: true })
    }
    nextTick(() => {
      dialogVisible.value = true
    })
  }

  /** 提交新建/编辑 */
  const handleSubmit = async () => {
    if (!formRef.value) return
    await formRef.value.validate()
    submitLoading.value = true
    try {
      if (dialogType.value === 'add') {
        await createDyboardRole({ ...formData })
        ElMessage.success('新增成功')
      } else {
        await updateDyboardRole(currentId.value, { ...formData })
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

  /** 删除角色 */
  const handleDelete = (row: Api.DyBoard.DyboardRoleItem) => {
    ElMessageBox.confirm(
      `确定删除角色「${row.name}」吗？关联该角色的看板将失去此角色的可见性授权。`,
      '删除角色',
      { confirmButtonText: '确定', cancelButtonText: '取消', type: 'warning' }
    )
      .then(async () => {
        await deleteDyboardRole(row.id)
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

  /* 只读开关：保留正常配色，仅屏蔽交互 */
  .switch-readonly {
    display: inline-flex;
    cursor: not-allowed;

    :deep(.el-switch) {
      pointer-events: none;
    }
  }

  .table-actions {
    display: flex;
    gap: 4px;
    align-items: center;
  }
</style>
