<!-- 角色映射：维护 来源系统 + 来源角色 → 标准角色 的映射关系 -->
<template>
  <div class="role-mapping-page art-full-height">
    <ElCard class="art-table-card">
      <ArtTableHeader :columns="[]" :loading="loading" @refresh="loadData">
        <template #left>
          <ElSpace wrap>
            <ElButton @click="showDialog('add')" v-ripple>新增映射</ElButton>
          </ElSpace>
        </template>
      </ArtTableHeader>

      <ArtTable :loading="loading" :data="list" :columns="columns" />

      <!-- 新增/编辑弹窗 -->
      <ElDialog
        v-model="dialogVisible"
        :title="dialogType === 'add' ? '新增角色映射' : '编辑角色映射'"
        width="480px"
        :close-on-click-modal="false"
      >
        <ElForm ref="formRef" :model="formData" :rules="rules" label-width="90px">
          <ElFormItem label="来源系统" prop="source">
            <ElSelect v-model="formData.source" placeholder="请选择来源系统" style="width: 100%">
              <ElOption v-for="source in sources" :key="source" :label="source" :value="source" />
            </ElSelect>
          </ElFormItem>
          <ElFormItem label="来源角色" prop="sourceRole">
            <ElInput
              v-model="formData.sourceRole"
              placeholder="来源系统中的角色标识"
              maxlength="64"
            />
          </ElFormItem>
          <ElFormItem label="标准角色" prop="canonicalRole">
            <ElSelect v-model="formData.canonicalRole" style="width: 100%">
              <ElOption
                v-for="role in CANONICAL_ROLES"
                :key="role.value"
                :label="role.label"
                :value="role.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElForm>
        <ElAlert
          type="info"
          :closable="false"
          title="未映射的来源角色不会授予任何标准角色（安全默认）"
        />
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
    createRoleMapping,
    deleteRoleMapping,
    fetchAuthSources,
    fetchRoleMappings,
    updateRoleMapping
  } from '@/api/dy-dashboard'
  import { ElMessage, ElMessageBox, ElTag } from 'element-plus'
  import type { FormInstance, FormRules } from 'element-plus'
  import type { ColumnOption } from '@/types'
  import { DialogType } from '@/types'

  defineOptions({ name: 'DyRoleMapping' })

  const CANONICAL_ROLES = [
    { value: 'TAB_ADMIN', label: 'TAB_ADMIN（管理员）' },
    { value: 'TAB_VIEWER', label: 'TAB_VIEWER（查看者）' },
    { value: 'PLATFORM_ADMIN', label: 'PLATFORM_ADMIN（平台管理员）' }
  ] as const

  const sources = ref<string[]>([])
  const list = ref<Api.DyDashboard.RoleMapping[]>([])
  const loading = ref(false)

  const dialogType = ref<DialogType>('add')
  const dialogVisible = ref(false)
  const submitLoading = ref(false)
  const formRef = ref<FormInstance>()
  const currentId = ref(0)

  const formData = reactive({
    source: '',
    sourceRole: '',
    canonicalRole: '' as Api.DyDashboard.CanonicalRole | ''
  })

  const rules: FormRules = {
    source: [{ required: true, message: '请选择来源系统', trigger: 'change' }],
    sourceRole: [{ required: true, message: '请输入来源角色', trigger: 'blur' }],
    canonicalRole: [{ required: true, message: '请选择标准角色', trigger: 'change' }]
  }

  const columns: ColumnOption[] = [
    { type: 'index', width: 60, label: '序号' },
    { prop: 'source', label: '来源系统', width: 140 },
    { prop: 'sourceRole', label: '来源角色' },
    {
      prop: 'canonicalRole',
      label: '标准角色',
      width: 200,
      formatter: (row: Api.DyDashboard.RoleMapping) =>
        h(ElTag, { size: 'small' }, () => row.canonicalRole)
    },
    { prop: 'createdAt', label: '创建时间', width: 180 },
    {
      prop: 'operation',
      label: '操作',
      width: 120,
      fixed: 'right',
      formatter: (row: Api.DyDashboard.RoleMapping) =>
        h('div', [
          h(ArtButtonTable, { type: 'edit', onClick: () => showDialog('edit', row) }),
          h(ArtButtonTable, { type: 'delete', onClick: () => handleDelete(row) })
        ])
    }
  ]

  const loadData = async () => {
    loading.value = true
    try {
      const [mappings, sourceList] = await Promise.all([fetchRoleMappings(), fetchAuthSources()])
      list.value = mappings
      sources.value = sourceList
    } finally {
      loading.value = false
    }
  }

  const showDialog = (type: DialogType, row?: Api.DyDashboard.RoleMapping) => {
    dialogType.value = type
    if (type === 'edit' && row) {
      currentId.value = row.id
      Object.assign(formData, {
        source: row.source,
        sourceRole: row.sourceRole,
        canonicalRole: row.canonicalRole
      })
    } else {
      currentId.value = 0
      Object.assign(formData, { source: '', sourceRole: '', canonicalRole: '' })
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
      const params = {
        source: formData.source,
        sourceRole: formData.sourceRole,
        canonicalRole: formData.canonicalRole as Api.DyDashboard.CanonicalRole
      }
      if (dialogType.value === 'add') {
        await createRoleMapping(params)
        ElMessage.success('新增成功')
      } else {
        await updateRoleMapping(currentId.value, params)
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

  const handleDelete = (row: Api.DyDashboard.RoleMapping) => {
    ElMessageBox.confirm(
      `确定删除映射「${row.source} / ${row.sourceRole} → ${row.canonicalRole}」吗？`,
      '删除映射',
      { confirmButtonText: '确定', cancelButtonText: '取消', type: 'warning' }
    )
      .then(async () => {
        await deleteRoleMapping(row.id)
        ElMessage.success('删除成功')
        loadData()
      })
      .catch(() => {})
  }

  onMounted(loadData)
</script>
