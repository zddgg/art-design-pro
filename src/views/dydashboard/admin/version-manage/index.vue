<!-- 版本管理：上传 HTML / 版本列表 / 预览 / 发布 / 回滚 -->
<template>
  <div class="version-manage-page art-full-height">
    <ElCard class="art-table-card">
      <!-- 顶部：Tab 选择 + 上传 -->
      <div class="toolbar">
        <div class="toolbar-left">
          <span class="toolbar-label">目标 Tab：</span>
          <ElSelect
            v-model="selectedTabKey"
            placeholder="请选择 Tab"
            style="width: 240px"
            @change="handleTabChange"
          >
            <ElOption v-for="tab in tabOptions" :key="tab.key" :label="tab.name" :value="tab.key" />
          </ElSelect>
          <ElTag v-if="currentTab" type="success" size="small" class="ml-3">
            当前版本：{{
              currentTab.currentReleaseNo !== null ? `v${currentTab.currentReleaseNo}` : '未发布'
            }}
          </ElTag>
        </div>
        <ElButton
          type="primary"
          :disabled="!selectedTabKey"
          @click="uploadDialogVisible = true"
          v-ripple
        >
          <ElIcon class="mr-1"><Upload /></ElIcon>
          上传新版本
        </ElButton>
      </div>

      <!-- 版本列表 -->
      <ArtTable :loading="loading" :data="releases" :columns="columns">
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
          <ElButton
            type="primary"
            :loading="uploading"
            :disabled="!uploadFile"
            @click="handleUpload"
          >
            上传
          </ElButton>
        </template>
      </ElDialog>

      <!-- 预览弹窗：走与线上一致的 srcdoc 注入链路 -->
      <ElDialog
        v-model="previewVisible"
        :title="`预览：${previewTabName} v${previewReleaseNo}`"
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
    </ElCard>
  </div>
</template>

<script setup lang="ts">
  import { Upload, UploadFilled } from '@element-plus/icons-vue'
  import {
    fetchAdminTabs,
    fetchReleasePreview,
    fetchReleases,
    publishRelease,
    uploadRelease
  } from '@/api/dy-dashboard'
  import { ElMessage, ElMessageBox, ElTag } from 'element-plus'
  import type { UploadFile } from 'element-plus'
  import type { ColumnOption } from '@/types'

  defineOptions({ name: 'DyVersionManage' })

  /** 版本状态标签配色 */
  const STATUS_CONFIG: Record<
    Api.DyDashboard.ReleaseStatus,
    { type: 'success' | 'info' | 'warning' | 'danger'; text: string }
  > = {
    PUBLISHED: { type: 'success', text: 'PUBLISHED' },
    READY: { type: 'warning', text: 'READY' },
    ARCHIVED: { type: 'info', text: 'ARCHIVED' },
    FAILED: { type: 'danger', text: 'FAILED' },
    UPLOADING: { type: 'info', text: 'UPLOADING' }
  }

  const tabOptions = ref<Api.DyDashboard.TabConfig[]>([])
  const selectedTabKey = ref('')
  const currentTab = computed(() => tabOptions.value.find((t) => t.key === selectedTabKey.value))

  const releases = ref<Api.DyDashboard.TabRelease[]>([])
  const loading = ref(false)

  /** 上传相关 */
  const uploadDialogVisible = ref(false)
  const uploadFile = ref<{ name: string; type: string; size: number; content: string } | null>(null)
  const uploadNote = ref('')
  const uploadError = ref('')
  const uploadWarnings = ref<string[]>([])
  const uploading = ref(false)

  /** 预览相关 */
  const previewVisible = ref(false)
  const previewTabName = ref('')
  const previewReleaseNo = ref(0)
  const previewHtml = ref('')

  const columns: ColumnOption[] = [
    { prop: 'releaseNo', label: '版本号', width: 90, formatter: (row: any) => `v${row.releaseNo}` },
    {
      prop: 'status',
      label: '状态',
      width: 120,
      formatter: (row: Api.DyDashboard.TabRelease) => {
        const config = STATUS_CONFIG[row.status]
        return h(ElTag, { type: config.type, size: 'small' }, () => config.text)
      }
    },
    {
      prop: 'fileSize',
      label: '大小',
      width: 100,
      formatter: (row: Api.DyDashboard.TabRelease) => `${(row.fileSize / 1024).toFixed(1)} KB`
    },
    {
      prop: 'contentHash',
      label: '内容哈希 (SHA-256)',
      formatter: (row: Api.DyDashboard.TabRelease) =>
        h(
          'span',
          { class: 'hash-text', title: row.contentHash },
          row.contentHash.slice(0, 16) + '...'
        )
    },
    { prop: 'uploadedBy', label: '上传人', width: 100 },
    { prop: 'uploadedAt', label: '上传时间', width: 170 },
    {
      prop: 'publishedAt',
      label: '发布时间',
      width: 170,
      formatter: (row: Api.DyDashboard.TabRelease) => row.publishedAt || '—'
    },
    { prop: 'note', label: '发布说明', minWidth: 160, showOverflowTooltip: true },
    {
      prop: 'operation',
      label: '操作',
      width: 220,
      fixed: 'right',
      useSlot: true,
      slotName: 'operation'
    }
  ]

  /** 加载 Tab 选项 */
  const loadTabOptions = async () => {
    tabOptions.value = await fetchAdminTabs()
    if (!selectedTabKey.value && tabOptions.value.length) {
      selectedTabKey.value = tabOptions.value[0].key
      await loadReleases()
    }
  }

  /** 加载版本列表 */
  const loadReleases = async () => {
    if (!selectedTabKey.value) return
    loading.value = true
    try {
      releases.value = await fetchReleases(selectedTabKey.value)
    } finally {
      loading.value = false
    }
  }

  const handleTabChange = () => loadReleases()

  /** 选择上传文件：读取文本内容，前端预校验 */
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

    const reader = new FileReader()
    reader.onload = () => {
      uploadFile.value = {
        name: raw.name,
        type: raw.type || 'text/html',
        size: raw.size,
        content: String(reader.result || '')
      }
    }
    reader.readAsText(raw)
  }

  /** 执行上传 */
  const handleUpload = async () => {
    if (!uploadFile.value || !selectedTabKey.value) return
    uploading.value = true
    try {
      const result = await uploadRelease(selectedTabKey.value, uploadFile.value)
      uploadWarnings.value = result.warnings
      ElMessage.success(`上传成功，版本 v${result.releaseNo} 已就绪（READY）`)
      uploadFile.value = null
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
  const handlePreview = async (row: Api.DyDashboard.TabRelease) => {
    try {
      previewTabName.value = currentTab.value?.name || row.tabKey
      previewReleaseNo.value = row.releaseNo
      previewHtml.value = await fetchReleasePreview(row.tabKey, row.releaseNo)
      previewVisible.value = true
    } catch (error: any) {
      ElMessage.error(error?.message || '预览内容加载失败')
    }
  }

  /** 发布 / 回滚（同一动作：移动单指针） */
  const handlePublish = (row: Api.DyDashboard.TabRelease) => {
    const action = row.status === 'ARCHIVED' ? '回滚' : '发布'
    ElMessageBox.confirm(
      `确定将「${currentTab.value?.name}」${action}到 v${row.releaseNo} 吗？当前线上版本将被归档。`,
      `${action}版本`,
      { confirmButtonText: '确定', cancelButtonText: '取消', type: 'warning' }
    )
      .then(async () => {
        await publishRelease(row.tabKey, row.id)
        ElMessage.success(`${action}成功，当前版本 v${row.releaseNo}`)
        await loadReleases()
      })
      .catch(() => {})
  }

  onMounted(loadTabOptions)
</script>

<style lang="scss" scoped>
  .toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 16px;
  }

  .toolbar-left {
    display: flex;
    align-items: center;
  }

  .toolbar-label {
    font-size: 14px;
    color: var(--art-text-color-primary);
  }

  .table-actions {
    display: flex;
    gap: 4px;
    align-items: center;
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
