<template>
  <div class="art-full-height">
    <ElCard class="art-table-card" style="margin-top: 0">
      <ArtTableHeader v-model:columns="columnChecks" :loading="loading" @refresh="refreshData">
        <template #left>
          <ElSpace wrap>
            <ElButton @click="showDialog('add')" v-ripple>新建看板</ElButton>
          </ElSpace>
        </template>
      </ArtTableHeader>

      <ArtTable :loading="loading" :data="data" :columns="columns" />

      <!-- 新建/编辑弹窗 -->
      <BoardDialog
        v-model:visible="dialogVisible"
        :type="dialogType"
        :board-data="currentBoardData"
        :role-options="roleOptions"
        @submit="handleDialogSubmit"
      />

      <!-- 版本管理抽屉（含上传/预览弹窗） -->
      <VersionDrawer
        v-model:visible="versionDrawerVisible"
        :board="currentBoard"
        @published="handlePublished"
      />
    </ElCard>
  </div>
</template>

<script setup lang="ts">
  import ArtButtonTable from '@/components/core/forms/art-button-table/index.vue'
  import {
    deleteDynamicBoard,
    fetchAdminDynamicBoards,
    fetchDynamicBoardRoles
  } from '@/api/dynamic-board'
  import { useTable } from '@/hooks/core/useTable'
  import { ElMessage, ElMessageBox, ElSwitch, ElTag } from 'element-plus'
  import type { DialogType } from '@/types'
  import BoardDialog from './modules/board-dialog.vue'
  import VersionDrawer from './modules/version-drawer.vue'

  defineOptions({ name: 'DynamicBoardBoardManage' })

  /** 看板角色选项（后端拉取，独立于系统角色） */
  const roleOptions = ref<Api.DynamicBoard.DynamicBoardRoleItem[]>([])

  const loadRoleOptions = async () => {
    roleOptions.value = await fetchDynamicBoardRoles()
  }

  // ==================== 看板列表（主表） ====================

  // 弹窗相关
  const dialogType = ref<DialogType>('add')
  const dialogVisible = ref(false)
  const currentBoardData = ref<Partial<Api.DynamicBoard.DynamicBoardConfig>>({})

  const {
    columns,
    columnChecks,
    data,
    loading,
    refreshCreate,
    refreshUpdate,
    refreshRemove,
    refreshData
  } = useTable({
    core: {
      // 数据量小，全量加载（后端已去掉分页），适配 useTable 的分页数据结构
      apiFn: (): Promise<Api.Common.PaginatedResponse<Api.DynamicBoard.DynamicBoardConfig>> =>
        fetchAdminDynamicBoards().then((list) => ({
          records: list,
          total: list.length,
          current: 1,
          size: list.length
        })),
      columnsFactory: () => [
        { type: 'index', width: 60, label: '序号' },
        { prop: 'name', label: '名称', width: 160 },
        { prop: 'key', label: '看板标识', width: 140 },
        {
          prop: 'currentReleaseNo',
          label: '当前版本',
          width: 110,
          formatter: (row: Api.DynamicBoard.DynamicBoardConfig) =>
            row.currentReleaseNo !== null
              ? h(ElTag, { size: 'small', type: 'success' }, () => `v${row.currentReleaseNo}`)
              : h(ElTag, { size: 'small', type: 'info' }, () => '未发布')
        },
        {
          prop: 'allowedRoles',
          label: '访问角色',
          formatter: (row: Api.DynamicBoard.DynamicBoardConfig) => {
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
          formatter: (row: Api.DynamicBoard.DynamicBoardConfig) =>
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
          formatter: (row: Api.DynamicBoard.DynamicBoardConfig) =>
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

  /** 显示新建/编辑弹窗 */
  const showDialog = (type: DialogType, row?: Api.DynamicBoard.DynamicBoardConfig): void => {
    dialogType.value = type
    currentBoardData.value = row || {}
    nextTick(() => {
      dialogVisible.value = true
    })
  }

  /** 弹窗提交成功后刷新主表（新建回第一页，编辑保持当前页） */
  const handleDialogSubmit = () => {
    if (dialogType.value === 'add') {
      refreshCreate()
    } else {
      refreshUpdate()
    }
  }

  /** 删除 Tab（软删） */
  const handleDelete = (row: Api.DynamicBoard.DynamicBoardConfig) => {
    ElMessageBox.confirm(`确定删除看板「${row.name}」吗？删除后用户将不可见。`, '删除看板', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
      .then(async () => {
        await deleteDynamicBoard(row.key)
        ElMessage.success('删除成功')
        await refreshRemove()
      })
      .catch(() => {})
  }

  // ==================== 版本管理（从表：抽屉） ====================

  const versionDrawerVisible = ref(false)
  /** 当前操作的看板（传给 VersionDrawer 展示，发布/回滚后通过 published 事件更新） */
  const currentBoard = ref<Api.DynamicBoard.DynamicBoardConfig | null>(null)

  /** 打开版本抽屉（版本列表由 VersionDrawer 组件在打开时加载） */
  const openVersionDrawer = (row: Api.DynamicBoard.DynamicBoardConfig) => {
    currentBoard.value = row
    versionDrawerVisible.value = true
  }

  /** 发布/回滚成功：同步主表当前版本标签 */
  const handlePublished = (releaseNo: number) => {
    if (currentBoard.value) {
      currentBoard.value.currentReleaseNo = releaseNo
    }
  }

  onMounted(() => {
    loadRoleOptions()
  })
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

  /* 只读开关：保留正常配色，仅屏蔽交互 */
  .switch-readonly {
    display: inline-flex;
    cursor: not-allowed;

    :deep(.el-switch) {
      pointer-events: none;
    }
  }
</style>
