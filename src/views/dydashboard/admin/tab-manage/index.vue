<!-- Tab 管理：CRUD / 排序 / 角色配置 / 启用开关 -->
<template>
  <div class="tab-manage-page art-full-height">
    <ElCard class="art-table-card">
      <ArtTableHeader v-model:columns="columnChecks" :loading="loading" @refresh="refreshData">
        <template #left>
          <ElSpace wrap>
            <ElButton @click="showDialog('add')" v-ripple>新建 Tab</ElButton>
          </ElSpace>
        </template>
      </ArtTableHeader>

      <ArtTable
        :loading="loading"
        :data="data"
        :columns="columns"
        :pagination="pagination"
        @pagination:size-change="handleSizeChange"
        @pagination:current-change="handleCurrentChange"
      />

      <!-- 新建/编辑弹窗 -->
      <ElDialog
        v-model="dialogVisible"
        :title="dialogType === 'add' ? '新建 Tab' : '编辑 Tab'"
        width="520px"
        :close-on-click-modal="false"
      >
        <ElForm ref="formRef" :model="formData" :rules="rules" label-width="90px">
          <ElFormItem label="Tab 标识" prop="key">
            <ElInput
              v-model="formData.key"
              :disabled="dialogType === 'edit'"
              placeholder="英文标识，如 sales"
              maxlength="64"
            />
          </ElFormItem>
          <ElFormItem label="Tab 名称" prop="name">
            <ElInput v-model="formData.name" placeholder="显示名称，如 销售报表" maxlength="128" />
          </ElFormItem>
          <ElFormItem label="排序值" prop="sortOrder">
            <ElInputNumber v-model="formData.sortOrder" :min="0" :max="999" />
            <span class="form-tip">数值越小越靠前</span>
          </ElFormItem>
          <ElFormItem label="访问角色" prop="allowedRoles">
            <ElSelect
              v-model="formData.allowedRoles"
              multiple
              placeholder="留空表示公开访问"
              style="width: 100%"
            >
              <ElOption
                v-for="role in CANONICAL_ROLES"
                :key="role.value"
                :label="role.label"
                :value="role.value"
              />
            </ElSelect>
          </ElFormItem>
          <ElFormItem label="启用状态">
            <ElSwitch v-model="formData.enabled" />
            <span class="form-tip">禁用后所有用户不可见</span>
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
  import { createTab, deleteTab, fetchAdminTabs, updateTab } from '@/api/dy-dashboard'
  import { useTable } from '@/hooks/core/useTable'
  import { ElMessage, ElMessageBox, ElSwitch, ElTag } from 'element-plus'
  import type { FormInstance, FormRules } from 'element-plus'
  import { DialogType } from '@/types'

  defineOptions({ name: 'DyTabManage' })

  /** 标准角色选项 */
  const CANONICAL_ROLES: Array<{ value: Api.DyDashboard.CanonicalRole; label: string }> = [
    { value: 'TAB_ADMIN', label: 'TAB_ADMIN（管理员）' },
    { value: 'TAB_VIEWER', label: 'TAB_VIEWER（查看者）' }
  ]

  /** 版本状态标签配色 */
  const RELEASE_STATUS_CONFIG: Record<
    string,
    { type: 'success' | 'info' | 'warning' | 'danger'; text: string }
  > = {
    PUBLISHED: { type: 'success', text: '已发布' },
    READY: { type: 'warning', text: '待发布' },
    ARCHIVED: { type: 'info', text: '已归档' },
    FAILED: { type: 'danger', text: '失败' },
    UPLOADING: { type: 'info', text: '上传中' }
  }

  // 弹窗相关
  const dialogType = ref<DialogType>('add')
  const dialogVisible = ref(false)
  const submitLoading = ref(false)
  const formRef = ref<FormInstance>()
  const currentKey = ref('')

  const formData = reactive({
    key: '',
    name: '',
    sortOrder: 0,
    allowedRoles: [] as Api.DyDashboard.CanonicalRole[],
    enabled: true
  })

  const rules = computed<FormRules>(() => ({
    key: [
      { required: true, message: '请输入 Tab 标识', trigger: 'blur' },
      { pattern: /^[a-z][a-z0-9-]*$/, message: '仅支持小写字母、数字和连字符', trigger: 'blur' }
    ],
    name: [{ required: true, message: '请输入 Tab 名称', trigger: 'blur' }]
  }))

  const {
    columns,
    columnChecks,
    data,
    loading,
    pagination,
    getData,
    handleSizeChange,
    handleCurrentChange,
    refreshData
  } = useTable({
    core: {
      // 假数据接口返回全量数组，适配为分页结构；后端就绪后替换为分页接口即可
      apiFn: async () => {
        const list = await fetchAdminTabs()
        return { records: list, total: list.length, current: 1, size: list.length }
      },
      apiParams: { current: 1, size: 20 },
      columnsFactory: () => [
        { type: 'index', width: 60, label: '序号' },
        { prop: 'key', label: 'Tab 标识', width: 140 },
        { prop: 'name', label: '名称', width: 160 },
        { prop: 'sortOrder', label: '排序', width: 80, sortable: true },
        {
          prop: 'allowedRoles',
          label: '访问角色',
          formatter: (row: Api.DyDashboard.TabConfig) =>
            row.allowedRoles.length
              ? h(
                  'div',
                  row.allowedRoles.map((r) => h(ElTag, { size: 'small', class: 'mr-1' }, () => r))
                )
              : h(ElTag, { size: 'small', type: 'info' }, () => '公开')
        },
        {
          prop: 'enabled',
          label: '启用',
          width: 90,
          formatter: (row: Api.DyDashboard.TabConfig) =>
            h(ElSwitch, {
              modelValue: row.enabled,
              onChange: (value: string | number | boolean) =>
                handleToggleEnabled(row, Boolean(value))
            })
        },
        {
          prop: 'currentReleaseNo',
          label: '当前版本',
          width: 110,
          formatter: (row: Api.DyDashboard.TabConfig) =>
            row.currentReleaseNo !== null
              ? h(
                  ElTag,
                  { size: 'small', type: RELEASE_STATUS_CONFIG.PUBLISHED.type },
                  () => `v${row.currentReleaseNo}`
                )
              : h(ElTag, { size: 'small', type: 'info' }, () => '未发布')
        },
        { prop: 'updatedAt', label: '更新时间', width: 170 },
        {
          prop: 'operation',
          label: '操作',
          width: 120,
          fixed: 'right',
          formatter: (row: Api.DyDashboard.TabConfig) =>
            h('div', [
              h(ArtButtonTable, { type: 'edit', onClick: () => showDialog('edit', row) }),
              h(ArtButtonTable, { type: 'delete', onClick: () => handleDelete(row) })
            ])
        }
      ]
    }
  })

  /** 启用/禁用开关 */
  const handleToggleEnabled = async (row: Api.DyDashboard.TabConfig, enabled: boolean) => {
    try {
      await updateTab(row.key, { enabled })
      row.enabled = enabled
      ElMessage.success(enabled ? '已启用' : '已禁用')
    } catch (error: any) {
      row.enabled = !enabled
      ElMessage.error(error?.message || '操作失败')
    }
  }

  /** 打开新建/编辑弹窗 */
  const showDialog = (type: DialogType, row?: Api.DyDashboard.TabConfig) => {
    dialogType.value = type
    if (type === 'edit' && row) {
      currentKey.value = row.key
      Object.assign(formData, {
        key: row.key,
        name: row.name,
        sortOrder: row.sortOrder,
        allowedRoles: [...row.allowedRoles],
        enabled: row.enabled
      })
    } else {
      currentKey.value = ''
      Object.assign(formData, { key: '', name: '', sortOrder: 0, allowedRoles: [], enabled: true })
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
        await createTab({ ...formData })
        ElMessage.success('新建成功')
      } else {
        await updateTab(currentKey.value, { ...formData })
        ElMessage.success('保存成功')
      }
      dialogVisible.value = false
      getData()
    } catch (error: any) {
      ElMessage.error(error?.message || '操作失败')
    } finally {
      submitLoading.value = false
    }
  }

  /** 删除 Tab（软删） */
  const handleDelete = (row: Api.DyDashboard.TabConfig) => {
    ElMessageBox.confirm(`确定删除 Tab「${row.name}」吗？删除后用户将不可见。`, '删除 Tab', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
      .then(async () => {
        await deleteTab(row.key)
        ElMessage.success('删除成功')
        getData()
      })
      .catch(() => {})
  }
</script>

<style lang="scss" scoped>
  .form-tip {
    margin-left: 10px;
    font-size: 12px;
    color: var(--art-text-color-secondary);
  }
</style>
