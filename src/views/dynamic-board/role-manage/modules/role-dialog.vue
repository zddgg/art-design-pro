<!-- 新增/编辑看板角色弹窗 -->
<template>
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
</template>

<script setup lang="ts">
  import { createDynamicBoardRole, updateDynamicBoardRole } from '@/api/dynamic-board'
  import { ElMessage } from 'element-plus'
  import type { FormInstance, FormRules } from 'element-plus'
  import type { DialogType } from '@/types'

  interface Props {
    visible: boolean
    type: DialogType
    /** 编辑行数据（新增时为空对象） */
    roleData?: Partial<Api.DynamicBoard.DynamicBoardRoleItem>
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

  /**
   * 初始化表单数据
   * 根据对话框类型（新增/编辑）填充表单，避免残留上一次的输入
   */
  const initFormData = () => {
    const isEdit = props.type === 'edit' && props.roleData
    const row = props.roleData

    Object.assign(formData, {
      code: isEdit && row ? row.code || '' : '',
      name: isEdit && row ? row.name || '' : '',
      description: isEdit && row ? row.description || '' : '',
      sortOrder: isEdit && row ? (row.sortOrder ?? 0) : 0,
      enabled: isEdit && row ? (row.enabled ?? true) : true
    })
  }

  /**
   * 监听对话框状态变化
   * 当对话框打开时初始化表单数据并清除验证状态
   */
  watch(
    () => [props.visible, props.type, props.roleData],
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
        await createDynamicBoardRole({ ...formData })
        ElMessage.success('新增成功')
      } else {
        await updateDynamicBoardRole(props.roleData?.id ?? 0, { ...formData })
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
