<!-- 版本管理抽屉：版本列表 + 上传弹窗 + 预览弹窗（主从式，看板上下文不丢失） -->
<template>
  <ElDrawer
    v-model="drawerVisible"
    :title="`版本管理 · ${board?.name || ''}`"
    size="72%"
    :destroy-on-close="true"
  >
    <div v-if="board" class="version-drawer">
      <!-- 抽屉工具栏 -->
      <div class="drawer-toolbar">
        <div class="toolbar-left">
          <span class="board-key">{{ board.key }}</span>
          <ElTag type="success" size="small">
            当前版本：{{
              board.currentReleaseNo !== null ? `v${board.currentReleaseNo}` : '未发布'
            }}
          </ElTag>
        </div>
        <ElButton type="primary" @click="openUploadDialog" v-ripple>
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
    <ElAlert v-if="uploadError" :title="uploadError" type="error" :closable="false" class="mb-2" />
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
    :title="`预览：${board?.name || ''} v${previewReleaseNo}`"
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
</template>

<script setup lang="ts">
  import { Upload, UploadFilled } from '@element-plus/icons-vue'
  import {
    fetchReleasePreview,
    fetchReleases,
    publishRelease,
    uploadRelease
  } from '@/api/dynamic-board'
  import { useTable } from '@/hooks/core/useTable'
  import { ElMessage, ElMessageBox, ElTag } from 'element-plus'
  import type { UploadFile } from 'element-plus'
  import type { ColumnOption } from '@/types'

  interface Props {
    visible: boolean
    /** 当前操作的看板（数据归父组件所有，组件内只读） */
    board: Api.DynamicBoard.DynamicBoardConfig | null
  }

  interface Emits {
    (e: 'update:visible', value: boolean): void
    /** 发布/回滚成功：通知父组件更新看板的当前版本号 */
    (e: 'published', releaseNo: number): void
  }

  const props = defineProps<Props>()
  const emit = defineEmits<Emits>()

  /** 抽屉显示状态双向绑定 */
  const drawerVisible = computed({
    get: () => props.visible,
    set: (value) => emit('update:visible', value)
  })

  /** 版本状态标签配色 */
  const STATUS_CONFIG: Record<
    Api.DynamicBoard.ReleaseStatus,
    { type: 'success' | 'info' | 'warning' | 'danger'; text: string }
  > = {
    PUBLISHED: { type: 'success', text: 'PUBLISHED' },
    READY: { type: 'warning', text: 'READY' },
    ARCHIVED: { type: 'info', text: 'ARCHIVED' },
    FAILED: { type: 'danger', text: 'FAILED' },
    UPLOADING: { type: 'info', text: 'UPLOADING' }
  }

  // ==================== 版本列表 ====================

  // 版本列表：随抽屉打开加载，apiFn 闭包读取当前看板 key
  const {
    data: releases,
    loading: releaseLoading,
    getData: loadReleases,
    fetchData: loadReleasesKeepPage
  } = useTable({
    core: {
      // 数据量小，全量加载（后端已去掉分页），适配 useTable 的分页数据结构
      apiFn: (): Promise<Api.Common.PaginatedResponse<Api.DynamicBoard.DynamicBoardRelease>> =>
        fetchReleases(props.board?.key ?? '').then((list) => ({
          records: list,
          total: list.length,
          current: 1,
          size: list.length
        })),
      // 打开抽屉时才加载数据
      immediate: false
    }
  })

  const releaseColumns: ColumnOption[] = [
    { prop: 'releaseNo', label: '版本号', width: 90, formatter: (row: any) => `v${row.releaseNo}` },
    {
      prop: 'status',
      label: '状态',
      width: 120,
      formatter: (row: Api.DynamicBoard.DynamicBoardRelease) => {
        const config = STATUS_CONFIG[row.status]
        return h(ElTag, { type: config.type, size: 'small' }, () => config.text)
      }
    },
    {
      prop: 'fileSize',
      label: '大小',
      width: 100,
      formatter: (row: Api.DynamicBoard.DynamicBoardRelease) =>
        `${(row.fileSize / 1024).toFixed(1)} KB`
    },
    {
      prop: 'contentHash',
      label: '内容哈希 (SHA-256)',
      width: 160,
      formatter: (row: Api.DynamicBoard.DynamicBoardRelease) =>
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
      formatter: (row: Api.DynamicBoard.DynamicBoardRelease) =>
        h('span', { class: 'hash-text', title: row.ossKey }, row.ossKey)
    },
    { prop: 'uploadedAt', label: '上传时间', width: 170 },
    {
      prop: 'publishedAt',
      label: '发布时间',
      width: 170,
      formatter: (row: Api.DynamicBoard.DynamicBoardRelease) => row.publishedAt || '—'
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

  /** 监听抽屉打开：回到第一页加载版本列表 */
  watch(
    () => props.visible,
    (visible) => {
      if (visible && props.board) {
        loadReleases()
      }
    }
  )

  // ==================== 上传 ====================

  const uploadDialogVisible = ref(false)
  const uploadFile = ref<File | null>(null)
  const uploadNote = ref('')
  const uploadError = ref('')
  const uploadWarnings = ref<string[]>([])
  const uploading = ref(false)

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
    if (!uploadFile.value || !props.board) return
    uploading.value = true
    try {
      const result = await uploadRelease(props.board.key, uploadFile.value, uploadNote.value)
      uploadWarnings.value = result.warnings || []
      ElMessage.success(`上传成功，版本 v${result.releaseNo} 已就绪（READY）`)
      uploadDialogVisible.value = false
      // 新版本 releaseNo 最大（降序），回到第一页即可看到
      await loadReleases()
    } catch (error: any) {
      uploadError.value = error?.message || '上传失败'
    } finally {
      uploading.value = false
    }
  }

  /** 打开上传弹窗：先清掉上一次残留的文件与发布说明 */
  const openUploadDialog = () => {
    resetUpload()
    uploadDialogVisible.value = true
  }

  const resetUpload = () => {
    uploadFile.value = null
    uploadNote.value = ''
    uploadError.value = ''
    uploadWarnings.value = []
  }

  // ==================== 预览 / 发布 ====================

  const previewVisible = ref(false)
  const previewReleaseNo = ref(0)
  const previewHtml = ref('')

  /** 预览：走 srcdoc 注入链路，不影响线上指针 */
  const handlePreview = async (row: Api.DynamicBoard.DynamicBoardRelease) => {
    try {
      previewReleaseNo.value = row.releaseNo
      previewHtml.value = await fetchReleasePreview(row.dynamicBoardKey, row.releaseNo)
      previewVisible.value = true
    } catch (error: any) {
      ElMessage.error(error?.message || '预览内容加载失败')
    }
  }

  /** 发布 / 回滚（同一动作：移动单指针） */
  const handlePublish = (row: Api.DynamicBoard.DynamicBoardRelease) => {
    const action = row.status === 'ARCHIVED' ? '回滚' : '发布'
    ElMessageBox.confirm(
      `确定将「${props.board?.name}」${action}到 v${row.releaseNo} 吗？当前线上版本将被归档。`,
      `${action}版本`,
      { confirmButtonText: '确定', cancelButtonText: '取消', type: 'warning' }
    )
      .then(async () => {
        await publishRelease(row.dynamicBoardKey, row.id)
        ElMessage.success(`${action}成功，当前版本 v${row.releaseNo}`)
        // 通知父组件同步主表当前版本标签
        emit('published', row.releaseNo)
        // 保持当前页，便于确认刚发布版本的最新状态
        await loadReleasesKeepPage()
      })
      .catch(() => {})
  }
</script>

<style lang="scss" scoped>
  .table-actions {
    display: flex;
    gap: 4px;
    align-items: center;

    /* 抵消 EP 全局 .el-button+.el-button { margin-left: 12px }，间距统一由 flex gap 控制 */
    :deep(.el-button) {
      margin-left: 0;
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
