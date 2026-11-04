<template>
  <div>
    <ElCard class="art-card">
      <ArtTableHeader v-model:columns="columnChecks" :loading="loading" @refresh="refreshData">
        <template #left>
          <ElSpace wrap>
            <ElButton @click="showDialog('add')" v-ripple>新建看板</ElButton>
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
    </ElCard>

    <!-- 版本管理抽屉：主从式，看板上下文不丢失 -->
    <ElDrawer
      v-model="versionDrawerVisible"
      :title="`版本管理 · ${currentBoard?.name || ''}`"
      size="72%"
      :destroy-on-close="true"
    >
      <div v-if="currentBoard" class="version-drawer">
        <!-- 抽屉工具栏 -->
        <div class="drawer-toolbar">
          <div class="toolbar-left">
            <span class="board-key">{{ currentBoard.key }}</span>
            <ElTag type="success" size="small">
              当前版本：{{
                currentBoard.currentReleaseNo !== null
                  ? `v${currentBoard.currentReleaseNo}`
                  : '未发布'
              }}
            </ElTag>
          </div>
          <ElButton type="primary" @click="uploadDialogVisible = true" v-ripple>
            <ElIcon class="mr-1"><Upload /></ElIcon>
            上传新版本
          </ElButton>
        </div>

        <!-- 版本列表 -->
        <ArtTable :loading="releaseLoading" :data="releases" :columns="releaseColumns">
          <template #operation="{ row }">
            <div class="table-actions">
              <ElButton text type="primary" size="small" @click="handlePreview(row)">预览</ElButton>
              <ElButton
                v-if="row.status === 'READY' || row.status === 'ARCHIVED'"
                text
                type="success"
                size="small"
                @click="handlePublish(row)"
              >
                {{ row.status === 'ARCHIVED' ? '回滚到此版本' : '发布' }}
              </ElButton>
              <ElTag v-else-if="row.status === 'PUBLISHED'" size="small" type="success"
                >当前线上版本</ElTag
              >
            </div>
          </template>
        </ArtTable>
      </div>
    </ElDrawer>

    <!-- 上传弹窗 -->
    <ElDialog
      v-model="uploadDialogVisible"
      title="上传新版本"
      width="560px"
      :close-on-click-modal="false"
      @closed="resetUpload"
    >
      <ElUpload
        drag
        :auto-upload="false"
        :limit="1"
        accept=".html,text/html"
        :on-change="handleFileChange"
        :on-remove="() => (uploadFile = null)"
        :file-list="uploadFile ? [{ name: uploadFile.name }] : []"
      >
        <ElIcon :size="40" class="upload-icon"><UploadFilled /></ElIcon>
        <div class="el-upload__text">拖拽 HTML 文件到此处，或 <em>点击选择</em></div>
        <template #tip>
          <div class="el-upload__tip">仅支持 text/html 单文件，大小 ≤ 5MB</div>
        </template>
      </ElUpload>

      <ElFormItem label="发布说明" label-width="70px" class="mt-4">
        <ElInput
          v-model="uploadNote"
          type="textarea"
          :rows="2"
          placeholder="本次版本变更说明（可选）"
          maxlength="512"
        />
      </ElFormItem>

      <!-- 校验/扫描结果 -->
      <ElAlert
        v-if="uploadError"
        :title="uploadError"
        type="error"
        :closable="false"
        class="mb-2"
      />
      <ElAlert v-if="uploadWarnings.length" type="warning" :closable="false">
        <template #title>扫描告警（不阻断上传，请人工确认）</template>
        <ul class="warning-list">
          <li v-for="(warning, index) in uploadWarnings" :key="index">{{ warning }}</li>
        </ul>
      </ElAlert>

      <template #footer>
        <ElButton @click="uploadDialogVisible = false">取消</ElButton>
        <ElButton type="primary" :loading="uploading" :disabled="!uploadFile" @click="handleUpload">
          上传
        </ElButton>
      </template>
    </ElDialog>

    <!-- 预览弹窗：走与线上一致的 srcdoc 注入链路 -->
    <ElDialog
      v-model="previewVisible"
      :title="`预览：${currentBoard?.name || ''} v${previewReleaseNo}`"
      width="80%"
      top="4vh"
      destroy-on-close
    >
      <iframe
        v-if="previewHtml"
        class="preview-iframe"
        :srcdoc="previewHtml"
        frameborder="0"
      ></iframe>
    </ElDialog>
  </div>
</template>

<script setup lang="ts">
  import ArtButtonTable from '@/components/core/forms/art-button-table/index.vue'
  import { Upload, UploadFilled } from '@element-plus/icons-vue'
  import {
    createDyboard,
    deleteDyboard,
    fetchAdminDyboards,
    fetchDyboardRoles,
    fetchReleasePreview,
    fetchReleases,
    publishRelease,
    updateDyboard,
    uploadRelease
  } from '@/api/dyboard'
  import { useTable } from '@/hooks/core/useTable'
  import { ElMessage, ElMessageBox, ElSwitch, ElTag } from 'element-plus'
  import type { UploadFile, FormInstance, FormRules } from 'element-plus'
  import type { ColumnOption, DialogType } from '@/types'

  defineOptions({ name: 'DyBoardManage' })

  /** 看板角色选项（后端拉取，独立于系统角色） */
  const roleOptions = ref<Api.DyBoard.DyboardRoleItem[]>([])

  const loadRoleOptions = async () => {
    try {
      roleOptions.value = await fetchDyboardRoles()
    } catch (error: any) {
      ElMessage.error(error?.message || '看板角色加载失败')
    }
  }
  loadRoleOptions()

  /** 版本状态标签配色 */
  const STATUS_CONFIG: Record<
    Api.DyBoard.ReleaseStatus,
    { type: 'success' | 'info' | 'warning' | 'danger'; text: string }
  > = {
    PUBLISHED: { type: 'success', text: 'PUBLISHED' },
    READY: { type: 'warning', text: 'READY' },
    ARCHIVED: { type: 'info', text: 'ARCHIVED' },
    FAILED: { type: 'danger', text: 'FAILED' },
    UPLOADING: { type: 'info', text: 'UPLOADING' }
  }

  // ==================== 看板列表（主表） ====================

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
      // 后端返回全量数组，适配为分页结构
      apiFn: async () => {
        const list = await fetchAdminDyboards()
        return { records: list, total: list.length, current: 1, size: list.length }
      },
      apiParams: { current: 1, size: 20 },
      columnsFactory: () => [
        { type: 'index', width: 60, label: '序号' },
        { prop: 'name', label: '名称', width: 160 },
        { prop: 'key', label: '看板标识', width: 140 },
        {
          prop: 'currentReleaseNo',
          label: '当前版本',
          width: 110,
          formatter: (row: Api.DyBoard.DyboardConfig) =>
            row.currentReleaseNo !== null
              ? h(ElTag, { size: 'small', type: 'success' }, () => `v${row.currentReleaseNo}`)
              : h(ElTag, { size: 'small', type: 'info' }, () => '未发布')
        },
        {
          prop: 'allowedRoles',
          label: '访问角色',
          formatter: (row: Api.DyBoard.DyboardConfig) => {
            if (!row.allowedRoles.length) {
              return h(ElTag, { size: 'small', type: 'info' }, () => '公开')
            }
            return h(
              'div',
              row.allowedRoles.map((code) => {
                const role = roleOptions.value.find((item) => item.code === code)
                const label = role ? `${role.name}（${code}）` : code
                return h(ElTag, { size: 'small', class: 'mr-1' }, () => label)
              })
            )
          }
        },
        { prop: 'sortOrder', label: '排序', width: 80, sortable: true },
        {
          prop: 'enabled',
          label: '启用',
          width: 90,
          formatter: (row: Api.DyBoard.DyboardConfig) =>
            h(
              'div',
              {
                class: 'switch-readonly', // 仅展示，保持正常配色；编辑在弹窗中操作
                title: '在编辑中修改状态'
              },
              [h(ElSwitch, { modelValue: row.enabled })]
            )
        },
        { prop: 'updatedAt', label: '更新时间', width: 170 },
        {
          prop: 'operation',
          label: '操作',
          width: 160,
          fixed: 'right',
          formatter: (row: Api.DyBoard.DyboardConfig) =>
            h('div', { class: 'table-actions' }, [
              h(ArtButtonTable, {
                icon: 'ri:git-branch-line',
                iconClass: 'bg-theme/12 text-theme',
                onClick: () => openVersionDrawer(row)
              }),
              h(ArtButtonTable, { type: 'edit', onClick: () => showDialog('edit', row) }),
              h(ArtButtonTable, { type: 'delete', onClick: () => handleDelete(row) })
            ])
        }
      ]
    }
  })

  /** 打开新建/编辑弹窗 */
  const showDialog = (type: DialogType, row?: Api.DyBoard.DyboardConfig) => {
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
        await createDyboard({ ...formData })
        ElMessage.success('新建成功')
      } else {
        await updateDyboard(currentKey.value, { ...formData })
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
  const handleDelete = (row: Api.DyBoard.DyboardConfig) => {
    ElMessageBox.confirm(`确定删除看板「${row.name}」吗？删除后用户将不可见。`, '删除看板', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
      .then(async () => {
        await deleteDyboard(row.key)
        ElMessage.success('删除成功')
        getData()
      })
      .catch(() => {})
  }

  // ==================== 版本管理（从表：抽屉） ====================

  const versionDrawerVisible = ref(false)
  /** 当前操作的看板（保持行对象引用，发布/回滚后同步当前版本标签） */
  const currentBoard = ref<Api.DyBoard.DyboardConfig | null>(null)

  const releases = ref<Api.DyBoard.DyboardRelease[]>([])
  const releaseLoading = ref(false)

  const releaseColumns: ColumnOption[] = [
    { prop: 'releaseNo', label: '版本号', width: 90, formatter: (row: any) => `v${row.releaseNo}` },
    {
      prop: 'status',
      label: '状态',
      width: 120,
      formatter: (row: Api.DyBoard.DyboardRelease) => {
        const config = STATUS_CONFIG[row.status]
        return h(ElTag, { type: config.type, size: 'small' }, () => config.text)
      }
    },
    {
      prop: 'fileSize',
      label: '大小',
      width: 100,
      formatter: (row: Api.DyBoard.DyboardRelease) => `${(row.fileSize / 1024).toFixed(1)} KB`
    },
    {
      prop: 'contentHash',
      label: '内容哈希 (SHA-256)',
      width: 160,
      formatter: (row: Api.DyBoard.DyboardRelease) =>
        h(
          'span',
          { class: 'hash-text', title: row.contentHash },
          row.contentHash.slice(0, 16) + '...'
        )
    },
    { prop: 'uploadedBy', label: '上传人', width: 100 },
    {
      prop: 'ossKey',
      label: '存储路径',
      width: 260,
      showOverflowTooltip: true,
      formatter: (row: Api.DyBoard.DyboardRelease) =>
        h('span', { class: 'hash-text', title: row.ossKey }, row.ossKey)
    },
    { prop: 'uploadedAt', label: '上传时间', width: 170 },
    {
      prop: 'publishedAt',
      label: '发布时间',
      width: 170,
      formatter: (row: Api.DyBoard.DyboardRelease) => row.publishedAt || '—'
    },
    { prop: 'note', label: '发布说明', width: 200, showOverflowTooltip: true },
    {
      prop: 'operation',
      label: '操作',
      width: 150,
      fixed: 'right',
      useSlot: true,
      slotName: 'operation'
    }
  ]

  /** 打开版本抽屉并加载版本列表 */
  const openVersionDrawer = async (row: Api.DyBoard.DyboardConfig) => {
    currentBoard.value = row
    versionDrawerVisible.value = true
    await loadReleases()
  }

  /** 加载版本列表 */
  const loadReleases = async () => {
    if (!currentBoard.value) return
    releaseLoading.value = true
    try {
      releases.value = await fetchReleases(currentBoard.value.key)
    } finally {
      releaseLoading.value = false
    }
  }

  /** 上传相关 */
  const uploadDialogVisible = ref(false)
  const uploadFile = ref<File | null>(null)
  const uploadNote = ref('')
  const uploadError = ref('')
  const uploadWarnings = ref<string[]>([])
  const uploading = ref(false)

  /** 预览相关 */
  const previewVisible = ref(false)
  const previewReleaseNo = ref(0)
  const previewHtml = ref('')

  /** 选择上传文件：前端预校验（§13.2），实际文件以 multipart 交由后端校验 */
  const handleFileChange = (file: UploadFile) => {
    uploadError.value = ''
    uploadWarnings.value = []

    const raw = file.raw
    if (!raw) return

    // MIME 校验（§13.2）
    if (raw.type !== 'text/html' && !raw.name.endsWith('.html')) {
      uploadError.value = '仅支持 .html 文件（text/html）'
      uploadFile.value = null
      return
    }
    // 大小校验
    if (raw.size > 5 * 1024 * 1024) {
      uploadError.value = `文件大小 ${(raw.size / 1024 / 1024).toFixed(1)}MB 超过 5MB 上限`
      uploadFile.value = null
      return
    }

    uploadFile.value = raw
  }

  /** 执行上传 */
  const handleUpload = async () => {
    if (!uploadFile.value || !currentBoard.value) return
    uploading.value = true
    try {
      const result = await uploadRelease(currentBoard.value.key, uploadFile.value, uploadNote.value)
      uploadWarnings.value = result.warnings || []
      ElMessage.success(`上传成功，版本 v${result.releaseNo} 已就绪（READY）`)
      uploadDialogVisible.value = false
      await loadReleases()
    } catch (error: any) {
      uploadError.value = error?.message || '上传失败'
    } finally {
      uploading.value = false
    }
  }

  const resetUpload = () => {
    uploadFile.value = null
    uploadNote.value = ''
    uploadError.value = ''
    uploadWarnings.value = []
  }

  /** 预览：走 srcdoc 注入链路，不影响线上指针 */
  const handlePreview = async (row: Api.DyBoard.DyboardRelease) => {
    try {
      previewReleaseNo.value = row.releaseNo
      previewHtml.value = await fetchReleasePreview(row.dyboardKey, row.releaseNo)
      previewVisible.value = true
    } catch (error: any) {
      ElMessage.error(error?.message || '预览内容加载失败')
    }
  }

  /** 发布 / 回滚（同一动作：移动单指针） */
  const handlePublish = (row: Api.DyBoard.DyboardRelease) => {
    const action = row.status === 'ARCHIVED' ? '回滚' : '发布'
    ElMessageBox.confirm(
      `确定将「${currentBoard.value?.name}」${action}到 v${row.releaseNo} 吗？当前线上版本将被归档。`,
      `${action}版本`,
      { confirmButtonText: '确定', cancelButtonText: '取消', type: 'warning' }
    )
      .then(async () => {
        await publishRelease(row.dyboardKey, row.id)
        ElMessage.success(`${action}成功，当前版本 v${row.releaseNo}`)
        // 同步主表当前版本标记
        if (currentBoard.value) {
          currentBoard.value.currentReleaseNo = row.releaseNo
        }
        await loadReleases()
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

  .table-actions {
    display: flex;
    gap: 4px;
    align-items: center;

    /* 抵消 EP 全局 .el-button+.el-button { margin-left: 12px }，间距统一由 flex gap 控制 */
    :deep(.el-button) {
      margin-left: 0;
    }
  }

  /* 只读开关：保留正常配色，仅屏蔽交互 */
  .switch-readonly {
    display: inline-flex;
    cursor: not-allowed;

    :deep(.el-switch) {
      pointer-events: none;
    }
  }

  .version-drawer {
    display: flex;
    flex-direction: column;
    height: 100%;
  }

  .drawer-toolbar {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 16px;
  }

  .toolbar-left {
    display: flex;
    gap: 12px;
    align-items: center;
  }

  .board-key {
    font-family: monospace;
    font-size: 13px;
    color: var(--art-text-color-secondary);
  }

  .hash-text {
    font-family: monospace;
    font-size: 12px;
    color: var(--art-text-color-secondary);
  }

  .upload-icon {
    margin-bottom: 8px;
    color: var(--el-color-primary);
  }

  .warning-list {
    padding-left: 18px;
    margin: 6px 0 0;
    font-size: 12px;
    line-height: 1.8;
  }

  .preview-iframe {
    width: 100%;
    height: calc(80vh - 120px);
    background: #fff;
    border: 1px solid var(--art-border-color);
    border-radius: 6px;
  }
</style>
