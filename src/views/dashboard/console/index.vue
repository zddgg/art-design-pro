<!-- 工作台页面：动态看板管理端总览（数据均为真实接口聚合，无占位图表） -->
<template>
  <div class="console-page">
    <!-- 欢迎横幅 -->
    <div class="hero">
      <div class="hero-text">
        <div class="hero-title">{{ greeting }}，欢迎回来</div>
        <div class="hero-desc">
          这里是动态看板管理端 —— 在左侧「看板管理」中创建看板、上传并发布
          HTML，配置「看板角色」控制哪些用户可见，发布后壳端 Tab 即时生效。
        </div>
      </div>
      <div class="hero-actions">
        <ElButton
          type="primary"
          :icon="Operation"
          @click="router.push('/dynamic-board/board-manage')"
        >
          看板管理
        </ElButton>
        <ElButton :icon="Key" @click="router.push('/dynamic-board/role-manage')">看板角色</ElButton>
      </div>
    </div>

    <!-- 统计卡片 -->
    <ElRow :gutter="16">
      <ElCol v-for="stat in stats" :key="stat.label" :sm="12" :md="6">
        <ElCard shadow="never" class="stat-card">
          <div class="stat-value">{{ stat.value }}</div>
          <div class="stat-label">{{ stat.label }}</div>
        </ElCard>
      </ElCol>
    </ElRow>

    <ElRow :gutter="16">
      <!-- 看板概览 -->
      <ElCol :sm="24" :lg="15">
        <ElCard shadow="never" class="section-card">
          <template #header>
            <div class="section-header">
              <span>看板概览</span>
              <ElButton link type="primary" @click="router.push('/dynamic-board/board-manage')">
                全部管理
              </ElButton>
            </div>
          </template>
          <ElTable :data="boards" v-loading="loading" size="large">
            <ElTableColumn prop="name" label="看板名称" min-width="140" show-overflow-tooltip />
            <ElTableColumn prop="key" label="标识" min-width="120" show-overflow-tooltip />
            <ElTableColumn label="当前版本" width="100">
              <template #default="{ row }">
                <ElTag v-if="row.currentReleaseNo" type="success" effect="light"
                  >v{{ row.currentReleaseNo }}</ElTag
                >
                <ElTag v-else type="info" effect="light">未发布</ElTag>
              </template>
            </ElTableColumn>
            <ElTableColumn label="可见角色" min-width="140">
              <template #default="{ row }">
                <template v-if="row.allowedRoles.length">
                  <ElTag
                    v-for="role in row.allowedRoles"
                    :key="role"
                    size="small"
                    effect="plain"
                    class="role-tag"
                  >
                    {{ roleName(role) }}
                  </ElTag>
                </template>
                <ElTag v-else size="small" type="warning" effect="plain">公开</ElTag>
              </template>
            </ElTableColumn>
            <ElTableColumn label="状态" width="80">
              <template #default="{ row }">
                <ElTag :type="row.enabled ? 'primary' : 'info'" effect="light">
                  {{ row.enabled ? '启用' : '停用' }}
                </ElTag>
              </template>
            </ElTableColumn>
          </ElTable>
        </ElCard>
      </ElCol>

      <!-- 接入流程 -->
      <ElCol :sm="24" :lg="9">
        <ElCard shadow="never" class="section-card">
          <template #header><span>看板接入流程</span></template>
          <ElSteps direction="vertical" :active="4" class="steps">
            <ElStep title="创建看板" description="在看板管理中填写标识与名称，勾选可见角色" />
            <ElStep
              title="上传 HTML"
              description="上传单文件 HTML 版本（所有样式脚本内联，≤5MB）"
            />
            <ElStep title="发布版本" description="发布即生效；再次发布历史版本即为回滚" />
            <ElStep title="壳端可见" description="用户从外部系统跳转壳页面，按角色看到对应 Tab" />
          </ElSteps>
        </ElCard>
      </ElCol>
    </ElRow>
  </div>
</template>

<script setup lang="ts">
  import { computed, onMounted, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import { ElMessage } from 'element-plus'
  import { Key, Operation } from '@element-plus/icons-vue'
  import { fetchAdminDynamicBoards, fetchDynamicBoardRoles } from '@/api/dynamic-board'

  defineOptions({ name: 'Console' })

  const router = useRouter()

  const loading = ref(false)
  const boards = ref<Api.DynamicBoard.DynamicBoardConfig[]>([])
  const roles = ref<Api.DynamicBoard.DynamicBoardRoleItem[]>([])

  const greeting = computed(() => {
    const hour = new Date().getHours()
    if (hour < 6) return '夜深了'
    if (hour < 12) return '早上好'
    if (hour < 14) return '中午好'
    if (hour < 18) return '下午好'
    return '晚上好'
  })

  const stats = computed(() => [
    { label: '看板总数', value: boards.value.length },
    { label: '启用中', value: boards.value.filter((b) => b.enabled).length },
    { label: '已发布看板', value: boards.value.filter((b) => b.currentReleaseNo).length },
    { label: '看板角色', value: roles.value.length }
  ])

  const roleMap = computed(() => new Map(roles.value.map((r) => [r.code, r.name])))
  const roleName = (code: string) => roleMap.value.get(code) ?? code

  onMounted(async () => {
    loading.value = true
    try {
      const [boardList, roleList] = await Promise.all([
        fetchAdminDynamicBoards(),
        fetchDynamicBoardRoles()
      ])
      boards.value = boardList.filter((b) => !b.deleted)
      roles.value = roleList
    } catch {
      ElMessage.error('工作台数据加载失败')
    } finally {
      loading.value = false
    }
  })
</script>

<style lang="scss" scoped>
  .console-page {
    padding: 16px;

    .hero {
      display: flex;
      gap: 16px;
      align-items: center;
      justify-content: space-between;
      padding: 24px 28px;
      margin-bottom: 16px;
      background: linear-gradient(
        120deg,
        var(--el-color-primary-light-8),
        var(--el-color-primary-light-9)
      );
      border-radius: 8px;

      .hero-title {
        font-size: 20px;
        font-weight: 600;
        color: var(--el-text-color-primary);
      }

      .hero-desc {
        max-width: 640px;
        margin-top: 8px;
        font-size: 13px;
        line-height: 1.8;
        color: var(--el-text-color-secondary);
      }

      .hero-actions {
        flex-shrink: 0;
      }
    }

    .stat-card {
      margin-bottom: 16px;

      :deep(.el-card__body) {
        padding: 20px;
      }

      .stat-value {
        font-size: 28px;
        font-weight: 600;
        color: var(--el-text-color-primary);
      }

      .stat-label {
        margin-top: 4px;
        font-size: 13px;
        color: var(--el-text-color-secondary);
      }
    }

    .section-card {
      margin-bottom: 16px;

      .section-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
      }
    }

    .role-tag {
      margin: 0 4px 4px 0;
    }

    .steps {
      padding: 8px 0 12px;

      :deep(.el-step__title) {
        font-size: 14px;
      }

      :deep(.el-step__description) {
        padding-bottom: 8px;
        font-size: 12px;
      }
    }
  }
</style>
