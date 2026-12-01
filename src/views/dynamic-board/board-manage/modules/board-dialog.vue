<!-- 新建/编辑看板弹窗 -->
<template>
  <ElDialog
    v-model="dialogVisible"
    :title="dialogType === 'add' ? '新建看板' : '编辑看板'"
    width="520px"
    :close-on-click-modal="false"
  >
    <ElForm ref="formRef" :model="formData" :rules="rules" label-width="90px">
      <ElFormItem label="看板标识" prop="key">
        <ElInput
          v-model="formData.key"
          :disabled="dialogType === 'edit'"
          placeholder="英文标识，如 sales"
          maxlength="64"
        />
      </ElFormItem>
      <ElFormItem label="看板名称" prop="name">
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
            v-for="role in roleOptions"
            :key="role.code"
            :label="`${role.name}（${role.code}）`"
            :value="role.code"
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
</template>

<script setup lang="ts">
  import { createDynamicBoard, updateDynamicBoard } from '@/api/dynamic-board'
  import { ElMessage } from 'element-plus'
  import type { FormInstance, FormRules } from 'element-plus'
  import type { DialogType } from '@/types'

  interface Props {
    visible: boolean
    type: DialogType
    /** 编辑行数据（新建时为空对象） */
    boardData?: Partial<Api.DynamicBoard.DynamicBoardConfig>
    /** 看板角色选项 */
    roleOptions: Api.DynamicBoard.DynamicBoardRoleItem[]
  }

  interface Emits {
    (e: 'update:visible', value: boolean): void
    (e: 'submit'): void
  }

  const props = defineProps<Props>()
  const emit = defineEmits<Emits>()

  /** 弹窗显示状态双向绑定 */
  const dialogVisible = computed({
    get: () => props.visible,
    set: (value) => emit('update:visible', value)
  })

  const dialogType = computed(() => props.type)

  // 表单实例
  const formRef = ref<FormInstance>()
  const submitLoading = ref(false)

  // 表单数据
  const formData = reactive({
    key: '',
    name: '',
    sortOrder: 0,
    allowedRoles: [] as string[],
    enabled: true
  })

  const rules = computed<FormRules>(() => ({
    key: [
      { required: true, message: '请输入看板标识', trigger: 'blur' },
      { pattern: /^[a-z][a-z0-9-]*$/, message: '仅支持小写字母、数字和连字符', trigger: 'blur' }
    ],
    name: [{ required: true, message: '请输入看板名称', trigger: 'blur' }]
  }))

  /**
   * 初始化表单数据
   * 根据对话框类型（新建/编辑）填充表单，避免残留上一次的输入
   */
  const initFormData = () => {
    const isEdit = props.type === 'edit' && props.boardData
    const row = props.boardData

    Object.assign(formData, {
      key: isEdit && row ? row.key || '' : '',
      name: isEdit && row ? row.name || '' : '',
      sortOrder: isEdit && row ? (row.sortOrder ?? 0) : 0,
      allowedRoles: isEdit && row && Array.isArray(row.allowedRoles) ? [...row.allowedRoles] : [],
      enabled: isEdit && row ? (row.enabled ?? true) : true
    })
  }

  /**
   * 监听对话框状态变化
   * 当对话框打开时初始化表单数据并清除验证状态
   */
  watch(
    () => [props.visible, props.type, props.boardData],
    ([visible]) => {
      if (visible) {
        initFormData()
        nextTick(() => {
          formRef.value?.clearValidate()
        })
      }
    },
    { immediate: true }
  )

  /**
   * 提交表单
   * 验证通过后调用接口保存数据，成功后关闭弹窗并通知父页面刷新
   */
  const handleSubmit = async () => {
    if (!formRef.value) return

    await formRef.value.validate()
    submitLoading.value = true
    try {
      if (props.type === 'add') {
        await createDynamicBoard({ ...formData })
        ElMessage.success('新建成功')
      } else {
        await updateDynamicBoard(props.boardData?.key ?? '', { ...formData })
        ElMessage.success('保存成功')
      }
      dialogVisible.value = false
      emit('submit')
    } finally {
      submitLoading.value = false
    }
  }
</script>

<style lang="scss" scoped>
  .form-tip {
    margin-left: 10px;
    font-size: 12px;
    color: var(--art-text-color-secondary);
  }
</style>
