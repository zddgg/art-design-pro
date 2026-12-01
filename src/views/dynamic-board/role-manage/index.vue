<template>
  <div class="art-full-height">
    <ElCard class="art-table-card" style="margin-top: 0">
      <ArtTableHeader :columns="[]" :loading="loading" @refresh="refreshData">
        <template #left>
          <ElSpace wrap>
            <ElButton @click="showDialog('add')" v-ripple>新增角色</ElButton>
          </ElSpace>
        </template>
      </ArtTableHeader>

      <ArtTable :loading="loading" :data="data" :columns="columns" />

      <!-- 新增/编辑弹窗 -->
      <RoleDialog
        v-model:visible="dialogVisible"
        :type="dialogType"
        :role-data="currentRoleData"
        @submit="handleDialogSubmit"
      />
    </ElCard>
  </div>
</template>

<script setup lang="ts">
  import ArtButtonTable from '@/components/core/forms/art-button-table/index.vue'
  import { deleteDynamicBoardRole, fetchDynamicBoardRoles } from '@/api/dynamic-board'
  import { useTable } from '@/hooks/core/useTable'
  import { ElMessage, ElMessageBox, ElSwitch } from 'element-plus'
  import type { DialogType } from '@/types'
  import RoleDialog from './modules/role-dialog.vue'

  defineOptions({ name: 'DynamicBoardRoleManage' })

  // 弹窗相关
  const dialogType = ref<DialogType>('add')
  const dialogVisible = ref(false)
  const currentRoleData = ref<Partial<Api.DynamicBoard.DynamicBoardRoleItem>>({})

  const { columns, data, loading, refreshCreate, refreshUpdate, refreshRemove, refreshData } =
    useTable({
      core: {
        // 数据量小，全量加载（后端已去掉分页），适配 useTable 的分页数据结构
        apiFn: (): Promise<Api.Common.PaginatedResponse<Api.DynamicBoard.DynamicBoardRoleItem>> =>
          fetchDynamicBoardRoles().then((list) => ({
            records: list,
            total: list.length,
            current: 1,
            size: list.length
          })),
        columnsFactory: () => [
          { type: 'index', width: 60, label: '序号' },
          {
            prop: 'code',
            label: '角色码',
            width: 200,
            formatter: (row: Api.DynamicBoard.DynamicBoardRoleItem) =>
              h('div', { class: 'code-cell' }, [h('span', { class: 'code-text' }, row.code)])
          },
          { prop: 'name', label: '角色名称', width: 140 },
          { prop: 'description', label: '描述', minWidth: 160, showOverflowTooltip: true },
          { prop: 'sortOrder', label: '排序', width: 80, sortable: true },
          {
            prop: 'enabled',
            label: '启用',
            width: 90,
            formatter: (row: Api.DynamicBoard.DynamicBoardRoleItem) =>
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
            formatter: (row: Api.DynamicBoard.DynamicBoardRoleItem) =>
              h('div', { class: 'table-actions' }, [
                h(ArtButtonTable, { type: 'edit', onClick: () => showDialog('edit', row) }),
                h(ArtButtonTable, { type: 'delete', onClick: () => handleDelete(row) })
              ])
          }
        ]
      }
    })

  /** 显示新增/编辑弹窗 */
  const showDialog = (type: DialogType, row?: Api.DynamicBoard.DynamicBoardRoleItem): void => {
    dialogType.value = type
    currentRoleData.value = row || {}
    nextTick(() => {
      dialogVisible.value = true
    })
  }

  /** 弹窗提交成功后刷新列表（新增回第一页，编辑保持当前页） */
  const handleDialogSubmit = () => {
    if (dialogType.value === 'add') {
      refreshCreate()
    } else {
      refreshUpdate()
    }
  }

  /** 删除角色 */
  const handleDelete = (row: Api.DynamicBoard.DynamicBoardRoleItem) => {
    ElMessageBox.confirm(
      `确定删除角色「${row.name}」吗？关联该角色的看板将失去此角色的可见性授权。`,
      '删除角色',
      { confirmButtonText: '确定', cancelButtonText: '取消', type: 'warning' }
    )
      .then(async () => {
        await deleteDynamicBoardRole(row.id)
        ElMessage.success('删除成功')
        await refreshRemove()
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

  .code-cell {
    display: flex;
    align-items: center;

    .code-text {
      font-family: monospace;
      font-weight: 500;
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

  .table-actions {
    display: flex;
    gap: 4px;
    align-items: center;
  }
</style>
