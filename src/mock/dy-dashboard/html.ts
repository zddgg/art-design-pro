/**
 * 动态看板 - 假 HTML 单文件内容
 *
 * 模拟运营上传的 Tab HTML 单文件（完全内联 CSS/JS、无外链），
 * 与后端 GET /api/tabs/{key}/content 返回的 HTML 文本对齐。
 */

/** 销售报表 Tab */
const SALES_HTML = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<title>销售报表</title>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: "PingFang SC", "Microsoft YaHei", sans-serif; background: #f5f7fa; padding: 24px; color: #303133; }
  h1 { font-size: 20px; margin-bottom: 4px; }
  .sub { color: #909399; font-size: 12px; margin-bottom: 20px; }
  .cards { display: flex; gap: 16px; margin-bottom: 24px; }
  .card { flex: 1; background: #fff; border-radius: 8px; padding: 18px 20px; box-shadow: 0 1px 4px rgba(0,0,0,.08); }
  .card .label { font-size: 13px; color: #909399; }
  .card .value { font-size: 26px; font-weight: 600; margin-top: 8px; }
  .card .trend { font-size: 12px; margin-top: 6px; }
  .up { color: #67c23a; } .down { color: #f56c6c; }
  .chart { background: #fff; border-radius: 8px; padding: 20px; box-shadow: 0 1px 4px rgba(0,0,0,.08); }
  .chart h2 { font-size: 15px; margin-bottom: 16px; }
  .bar-row { display: flex; align-items: center; margin: 10px 0; font-size: 13px; }
  .bar-row .name { width: 90px; }
  .bar-track { flex: 1; height: 18px; background: #f0f2f5; border-radius: 9px; overflow: hidden; }
  .bar-fill { height: 100%; border-radius: 9px; background: linear-gradient(90deg, #409eff, #79bbff); transition: width .6s; }
  .bar-row .num { width: 90px; text-align: right; color: #606266; }
  table { width: 100%; border-collapse: collapse; background: #fff; border-radius: 8px; overflow: hidden; box-shadow: 0 1px 4px rgba(0,0,0,.08); margin-top: 24px; }
  th, td { padding: 12px 16px; text-align: left; font-size: 13px; border-bottom: 1px solid #ebeef5; }
  th { background: #fafafa; color: #909399; font-weight: 500; }
</style>
</head>
<body>
  <h1>销售报表</h1>
  <div class="sub">数据周期：2026-10-01 ~ 2026-10-31 · <span id="tokenInfo"></span></div>
  <div class="cards">
    <div class="card"><div class="label">本月销售额</div><div class="value" id="kpi1">--</div><div class="trend up">↑ 12.4% 环比</div></div>
    <div class="card"><div class="label">订单数</div><div class="value" id="kpi2">--</div><div class="trend up">↑ 8.1% 环比</div></div>
    <div class="card"><div class="label">客单价</div><div class="value" id="kpi3">--</div><div class="trend down">↓ 2.3% 环比</div></div>
    <div class="card"><div class="label">退款率</div><div class="value" id="kpi4">--</div><div class="trend down">↓ 0.4pct 环比</div></div>
  </div>
  <div class="chart">
    <h2>区域销售分布（万元）</h2>
    <div id="bars"></div>
  </div>
  <table>
    <thead><tr><th>排名</th><th>销售员</th><th>大区</th><th>销售额（万元）</th><th>完成率</th></tr></thead>
    <tbody id="rows"></tbody>
  </table>
<script>
  var token = window.__SHELL_TOKEN__ || '';
  document.getElementById('tokenInfo').textContent = token ? ('token: ' + token.slice(0, 8) + '...') : '未获取到 token';
  var kpis = [1286.5, 8423, 1527, '1.8%'];
  ['kpi1','kpi2','kpi3','kpi4'].forEach(function(id, i){ document.getElementById(id).textContent = kpis[i]; });
  var regions = [['华东', 428.6], ['华南', 356.2], ['华北', 289.4], ['西南', 132.8], ['东北', 79.5]];
  var max = regions[0][1];
  var barsHtml = regions.map(function(r) {
    return '<div class="bar-row"><div class="name">' + r[0] + '</div><div class="bar-track"><div class="bar-fill" style="width:' +
      Math.round((r[1] / max) * 100) + '%"></div></div><div class="num">' + r[1] + '</div></div>';
  }).join('');
  document.getElementById('bars').innerHTML = barsHtml;
  var sellers = [
    ['1', '王小明', '华东', 96.2, '112%'], ['2', '李小红', '华南', 88.7, '104%'],
    ['3', '张小强', '华北', 76.1, '97%'], ['4', '赵小敏', '西南', 65.9, '92%'], ['5', '陈小刚', '东北', 54.3, '88%']
  ];
  document.getElementById('rows').innerHTML = sellers.map(function(s) {
    return '<tr><td>' + s[0] + '</td><td>' + s[1] + '</td><td>' + s[2] + '</td><td>' + s[3] + '</td><td>' + s[4] + '</td></tr>';
  }).join('');
</script>
</body>
</html>`

/** 运营监控 Tab */
const OPS_HTML = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<title>运营监控</title>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: "PingFang SC", "Microsoft YaHei", sans-serif; background: #0f172a; color: #e2e8f0; padding: 24px; }
  h1 { font-size: 20px; margin-bottom: 4px; }
  .sub { color: #64748b; font-size: 12px; margin-bottom: 20px; }
  .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; }
  .svc { background: #1e293b; border-radius: 10px; padding: 16px; border: 1px solid #334155; }
  .svc .head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
  .svc .name { font-size: 14px; font-weight: 600; }
  .dot { width: 9px; height: 9px; border-radius: 50%; }
  .dot.ok { background: #22c55e; box-shadow: 0 0 6px #22c55e; }
  .dot.warn { background: #eab308; box-shadow: 0 0 6px #eab308; }
  .dot.err { background: #ef4444; box-shadow: 0 0 6px #ef4444; }
  .svc .metric { font-size: 12px; color: #94a3b8; line-height: 1.9; }
  .svc .metric b { color: #e2e8f0; font-weight: 600; float: right; }
  .foot { margin-top: 18px; font-size: 12px; color: #64748b; }
</style>
</head>
<body>
  <h1>运营监控</h1>
  <div class="sub">核心服务实时状态 · 自动刷新中</div>
  <div class="grid" id="grid"></div>
  <div class="foot">最近更新：<span id="ts">--</span></div>
<script>
  var services = [
    { name: '网关 Gateway', qps: 3240, p99: '86ms', err: '0.02%', st: 'ok' },
    { name: '订单服务', qps: 1120, p99: '124ms', err: '0.05%', st: 'ok' },
    { name: '支付服务', qps: 486, p99: '210ms', err: '0.31%', st: 'warn' },
    { name: '消息队列', qps: 8900, p99: '12ms', err: '0.00%', st: 'ok' },
    { name: '搜索服务', qps: 640, p99: '98ms', err: '0.11%', st: 'ok' },
    { name: '文件服务', qps: 210, p99: '340ms', err: '1.20%', st: 'err' },
    { name: '用户中心', qps: 780, p99: '65ms', err: '0.01%', st: 'ok' },
    { name: '报表服务', qps: 95, p99: '890ms', err: '0.08%', st: 'warn' }
  ];
  function render() {
    document.getElementById('grid').innerHTML = services.map(function(s) {
      return '<div class="svc"><div class="head"><span class="name">' + s.name + '</span><span class="dot ' + s.st + '"></span></div>' +
        '<div class="metric">QPS <b>' + s.qps + '</b></div>' +
        '<div class="metric">P99 <b>' + s.p99 + '</b></div>' +
        '<div class="metric">错误率 <b>' + s.err + '</b></div></div>';
    }).join('');
    document.getElementById('ts').textContent = new Date().toLocaleTimeString('zh-CN');
  }
  render();
  setInterval(function() {
    services.forEach(function(s) { s.qps = Math.max(10, Math.round(s.qps * (0.92 + Math.random() * 0.16))); });
    render();
  }, 3000);
</script>
</body>
</html>`

/** 系统管理 Tab */
const ADMIN_HTML = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<title>系统管理</title>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: "PingFang SC", "Microsoft YaHei", sans-serif; background: #f5f7fa; padding: 24px; color: #303133; }
  h1 { font-size: 20px; margin-bottom: 20px; }
  .panel { background: #fff; border-radius: 8px; padding: 20px 24px; box-shadow: 0 1px 4px rgba(0,0,0,.08); margin-bottom: 20px; }
  .panel h2 { font-size: 15px; margin-bottom: 14px; padding-bottom: 10px; border-bottom: 1px solid #ebeef5; }
  .row { display: flex; align-items: center; justify-content: space-between; padding: 10px 0; font-size: 14px; }
  .row .desc { color: #909399; font-size: 12px; margin-top: 2px; }
  .switch { width: 40px; height: 22px; border-radius: 11px; background: #dcdfe6; position: relative; cursor: pointer; transition: background .2s; }
  .switch.on { background: #409eff; }
  .switch::after { content: ''; position: absolute; top: 2px; left: 2px; width: 18px; height: 18px; border-radius: 50%; background: #fff; transition: left .2s; }
  .switch.on::after { left: 20px; }
  select { padding: 6px 10px; border: 1px solid #dcdfe6; border-radius: 6px; font-size: 13px; color: #606266; }
</style>
</head>
<body>
  <h1>系统管理</h1>
  <div class="panel">
    <h2>功能开关</h2>
    <div class="row"><div><div>新报表引擎</div><div class="desc">启用后报表渲染速度提升 3 倍</div></div><div class="switch on" onclick="this.classList.toggle('on')"></div></div>
    <div class="row"><div><div>灰度发布</div><div class="desc">Tab 内容按比例灰度</div></div><div class="switch" onclick="this.classList.toggle('on')"></div></div>
    <div class="row"><div><div>操作审计</div><div class="desc">记录管理端全部操作</div></div><div class="switch on" onclick="this.classList.toggle('on')"></div></div>
  </div>
  <div class="panel">
    <h2>默认配置</h2>
    <div class="row"><div>内容缓存策略</div><select><option>no-cache（推荐）</option><option>max-age=60</option><option>max-age=300</option></select></div>
    <div class="row"><div>HTML 大小上限</div><select><option>5 MB</option><option>10 MB</option></select></div>
    <div class="row"><div>Token 有效期</div><select><option>2 小时</option><option>30 分钟</option><option>8 小时</option></select></div>
  </div>
<script>
  var token = window.__SHELL_TOKEN__ || '';
  console.log('[admin-tab] shell token length:', token.length);
</script>
</body>
</html>`

/** Tab key → HTML 内容 */
export const TAB_HTML_CONTENT: Record<string, string> = {
  sales: SALES_HTML,
  ops: OPS_HTML,
  admin: ADMIN_HTML
}
