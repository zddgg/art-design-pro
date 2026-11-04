<!-- 动态 Tab 微前端壳页面：Tab 栏由后台配置动态生成，每个 Tab 对应一个 iframe（srcdoc 注入） -->
<template>
  <div class="dy-shell art-full-height">
    <!-- 认证交换遮罩 -->
    <div v-if="exchanging" class="exchange-mask">
      <ElIcon class="is-loading exchange-icon" :size="32"><Loading /></ElIcon>
      <p>正在交换登录凭证...</p>
    </div>

    <!-- Tab 栏 -->
    <div class="shell-tabbar">
      <div class="tab-list">
        <div
          v-for="tab in tabs"
          :key="tab.key"
          class="tab-item"
          :class="{ active: tab.key === activeKey }"
          @click="activateTab(tab.key)"
        >
          <span class="tab-name">{{ tab.name }}</span>
          <span class="tab-version">v{{ tab.version }}</span>
          <span v-if="getLoadedItem(tab.key)?.status === 'loading'" class="tab-loading">
            <ElIcon class="is-loading"><Loading /></ElIcon>
          </span>
        </div>
      </div>

      <div class="tabbar-actions">
        <ElTooltip content="重新加载当前 Tab" placement="bottom">
          <ElButton circle text @click="reloadActiveTab">
            <ElIcon :size="16"><RefreshRight /></ElIcon>
          </ElButton>
        </ElTooltip>
      </div>
    </div>

    <!-- 内容区：已加载的 Tab 保持挂载（v-show 切换），避免重复请求与状态丢失 -->
    <div class="shell-content">
      <template v-for="item in loadedItems" :key="item.key">
        <div v-show="item.key === activeKey" class="iframe-wrap">
          <!-- 加载中 -->
          <div v-if="item.status === 'loading'" class="state-block">
            <ElIcon class="is-loading state-icon" :size="36"><Loading /></ElIcon>
            <p>正在加载「{{ item.name }}」...</p>
          </div>

          <!-- 加载失败 -->
          <div v-else-if="item.status === 'error'" class="state-block">
            <ElIcon class="state-icon error" :size="36"><CircleCloseFilled /></ElIcon>
            <p class="error-title">{{ item.errorTitle }}</p>
            <p class="error-desc">{{ item.errorDesc }}</p>
            <ElButton type="primary" @click="loadTabContent(item.key, true)">重试</ElButton>
          </div>

          <!-- 内容 iframe：srcdoc 注入，同源继承，不加 sandbox（同源信任模型） -->
          <iframe
            v-else
            class="tab-iframe"
            :srcdoc="item.html"
            frameborder="0"
            :title="item.name"
          ></iframe>
        </div>
      </template>

      <!-- 空状态 -->
      <ElEmpty v-if="!tabs.length && !listLoading" description="暂无可用 Tab，请联系管理员配置" />
    </div>
  </div>
</template>

<script setup lang="ts">
  import { CircleCloseFilled, Loading, RefreshRight } from '@element-plus/icons-vue'
  import { fetchAuthCallback, fetchTabContent, fetchTabs } from '@/api/dy-dashboard'
  import { useUserStore } from '@/store/modules/user'

  defineOptions({ name: 'DyDashboardShell' })

  const route = useRoute()
  const router = useRouter()
  const userStore = useUserStore()

  /** 可见 Tab 列表（后台配置 + 角色过滤后的结果） */
  const tabs = ref<Api.DyDashboard.TabListItem[]>([])
  const listLoading = ref(false)

  /** 当前激活 Tab */
  const activeKey = ref('')

  /** 已加载 Tab 的内存缓存（含 HTML 内容），切换不重复请求 */
  interface LoadedTab {
    key: string
    name: string
    version: number
    status: 'loading' | 'ready' | 'error'
    html: string
    errorTitle: string
    errorDesc: string
  }
  const loadedItems = ref<LoadedTab[]>([])

  /** 认证交换中 */
  const exchanging = ref(false)

  const getLoadedItem = (key: string) => loadedItems.value.find((item) => item.key === key)

  /**
   * 在 HTML 头部注入引导脚本，将壳 token 预置给子页面（§8.3 推荐方式）
   */
  const injectBootstrapScript = (html: string, token: string): string => {
    const script = `<script>window.__SHELL_TOKEN__=${JSON.stringify(token)};` + '</' + 'script>'
    if (/<head[^>]*>/i.test(html)) {
      return html.replace(/<head[^>]*>/i, (match) => `${match}${script}`)
    }
    return script + html
  }

  /**
   * 加载指定 Tab 内容：版本未变且已缓存时直接复用
   */
  const loadTabContent = async (key: string, force = false) => {
    const tab = tabs.value.find((t) => t.key === key)
    if (!tab) return

    let item = getLoadedItem(key)
    if (item && !force && item.version === tab.version && item.status === 'ready') {
      return
    }

    if (!item) {
      const created: LoadedTab = reactive({
        key,
        name: tab.name,
        version: tab.version,
        status: 'loading' as const,
        html: '',
        errorTitle: '',
        errorDesc: ''
      })
      item = created
      loadedItems.value.push(created)
    } else {
      item.status = 'loading'
    }

    try {
      const html = await fetchTabContent(key)
      item.version = tab.version
      item.html = injectBootstrapScript(html, localStorage.getItem('token') || '')
      item.status = 'ready'
    } catch (error: any) {
      const status = error?.status ?? error?.code
      if (status === 401) {
        item.errorTitle = '登录已过期'
        item.errorDesc = '请重新登录后再试'
      } else if (status === 403) {
        item.errorTitle = '无权访问'
        item.errorDesc = '当前角色没有访问该 Tab 的权限'
      } else {
        item.errorTitle = '加载失败'
        item.errorDesc = error?.message || '网络异常，请稍后重试'
      }
      item.status = 'error'
    }
  }

  /** 激活 Tab：检查版本变化后切换 */
  const activateTab = async (key: string) => {
    activeKey.value = key
    // 切换时顺带校验版本（模拟轮询：版本变化则重新拉取）
    await refreshTabList(false)
    await loadTabContent(key)
  }

  /** 强制重新加载当前 Tab */
  const reloadActiveTab = () => {
    if (activeKey.value) {
      loadTabContent(activeKey.value, true)
    }
  }

  /**
   * 获取 Tab 列表
   * @param activateFirst 是否在列表变化后兜底激活第一个 Tab
   */
  const refreshTabList = async (activateFirst: boolean) => {
    listLoading.value = true
    try {
      const { tabs: list } = await fetchTabs()
      tabs.value = list

      // 移除已不可见的 Tab 缓存
      const visibleKeys = new Set(list.map((t) => t.key))
      loadedItems.value = loadedItems.value.filter((item) => visibleKeys.has(item.key))

      if (activateFirst && !activeKey.value && list.length) {
        activeKey.value = list[0].key
      }
      if (activeKey.value) {
        await loadTabContent(activeKey.value)
      }
    } finally {
      listLoading.value = false
    }
  }

  /**
   * 启动流程（§8.1）：
   * 1. 解析 URL ?code=&source= → 交换 token → replaceState 清理 URL
   * 2. 拉取 Tab 列表 → 激活第一个
   */
  const bootstrap = async () => {
    const { code, source } = route.query

    if (code && source) {
      exchanging.value = true
      try {
        const res = await fetchAuthCallback(String(code), String(source))
        // token 存 localStorage，iframe 同源可读（§5.5）
        localStorage.setItem('token', res.token)
        userStore.info = { ...userStore.info, userName: res.user.displayName }
      } catch {
        ElMessage.error('登录凭证交换失败，请重新从来源系统进入')
      } finally {
        exchanging.value = false
        // 清理 URL 中的敏感参数
        window.history.replaceState(null, '', window.location.pathname)
      }
    } else if (userStore.accessToken) {
      // 无 code 时同步壳内 token 到 localStorage，供 iframe 内容读取
      localStorage.setItem('token', userStore.accessToken)
    }

    await refreshTabList(true)
  }

  onMounted(bootstrap)

  // 离开页面时清理 URL 残留的交换参数
  onBeforeUnmount(() => {
    if (route.query.code) {
      router.replace({ path: route.path })
    }
  })
</script>

<style lang="scss" scoped>
  .dy-shell {
    display: flex;
    flex-direction: column;
    overflow: hidden;
    background: var(--art-bg-color);
  }

  .exchange-mask {
    position: absolute;
    inset: 0;
    z-index: 10;
    display: flex;
    flex-direction: column;
    gap: 12px;
    align-items: center;
    justify-content: center;
    background: var(--art-bg-color);

    .exchange-icon {
      color: var(--el-color-primary);
    }

    p {
      font-size: 14px;
      color: var(--art-text-color-secondary);
    }
  }

  .shell-tabbar {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: space-between;
    padding: 0 12px;
    background: var(--art-main-bg-color);
    border-bottom: 1px solid var(--art-border-color);
  }

  .tab-list {
    display: flex;
    flex: 1;
    gap: 4px;
    padding: 8px 0;
    overflow-x: auto;

    &::-webkit-scrollbar {
      height: 0;
    }
  }

  .tab-item {
    position: relative;
    display: flex;
    flex-shrink: 0;
    gap: 6px;
    align-items: center;
    padding: 7px 16px;
    font-size: 13px;
    color: var(--art-text-color-secondary);
    cursor: pointer;
    border-radius: 6px;
    transition: all 0.2s;

    &:hover {
      color: var(--art-text-color-primary);
      background: var(--art-hover-color);
    }

    &.active {
      font-weight: 500;
      color: var(--el-color-primary);
      background: var(--el-color-primary-light-9);
    }

    .tab-version {
      padding: 1px 6px;
      font-size: 11px;
      color: var(--art-text-color-secondary);
      background: var(--art-hover-color);
      border-radius: 8px;
    }

    .tab-loading {
      display: flex;
      color: var(--el-color-primary);
    }
  }

  .tabbar-actions {
    display: flex;
    flex-shrink: 0;
    align-items: center;
  }

  .shell-content {
    position: relative;
    flex: 1;
    min-height: 0;
  }

  .iframe-wrap {
    position: absolute;
    inset: 0;
  }

  .tab-iframe {
    width: 100%;
    height: 100%;
    background: #fff;
    border: 0;
  }

  .state-block {
    display: flex;
    flex-direction: column;
    gap: 12px;
    align-items: center;
    justify-content: center;
    height: 100%;

    .state-icon {
      color: var(--el-color-primary);

      &.error {
        color: var(--el-color-danger);
      }
    }

    p {
      font-size: 14px;
      color: var(--art-text-color-secondary);
    }

    .error-title {
      font-size: 16px;
      font-weight: 600;
      color: var(--art-text-color-primary);
    }

    .error-desc {
      font-size: 13px;
    }
  }
</style>
