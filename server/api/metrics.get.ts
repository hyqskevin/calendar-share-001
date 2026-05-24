import { defineEventHandler, getRequestURL } from 'h3'

// Node.js 内置指标（无需第三方库）
const startTime = Date.now()

export default defineEventHandler(async (event) => {
  const url = getRequestURL(event)
  const mem = process.memoryUsage()
  const cpu = process.cpuUsage()

  const metrics = {
    // 进程基本信息
    process_start_time_seconds: Math.floor(startTime / 1000),
    process_uptime_seconds: Math.floor((Date.now() - startTime) / 1000),
    process_cpu_seconds_total: (cpu.user + cpu.system) / 1000000,
    nodejs_version: process.version,

    // 内存指标
    process_resident_memory_bytes: mem.rss,
    process_heap_used_bytes: mem.heapUsed,
    process_heap_total_bytes: mem.heapTotal,
    process_external_memory_bytes: mem.external,

    // 事件循环延迟
    nodejs_eventloop_lag_seconds: 0, // 简化版

    // HTTP 请求计数（简化版，实际生产环境用 prom-client）
    http_requests_total: 0,
    http_request_duration_seconds: 0,
  }

  // 返回 Prometheus 格式
  const lines = [
    `# HELP process_cpu_seconds_total Total user and system CPU time spent in seconds.`,
    `# TYPE process_cpu_seconds_total counter`,
    `process_cpu_seconds_total ${metrics.process_cpu_seconds_total}`,
    ``,
    `# HELP process_resident_memory_bytes Process resident memory size in bytes.`,
    `# TYPE process_resident_memory_bytes gauge`,
    `process_resident_memory_bytes ${metrics.process_resident_memory_bytes}`,
    ``,
    `# HELP process_heap_used_bytes Process heap memory used in bytes.`,
    `# TYPE process_heap_used_bytes gauge`,
    `process_heap_used_bytes ${metrics.process_heap_used_bytes}`,
    ``,
    `# HELP process_heap_total_bytes Process heap memory total in bytes.`,
    `# TYPE process_heap_total_bytes gauge`,
    `process_heap_total_bytes ${metrics.process_heap_total_bytes}`,
    ``,
    `# HELP process_uptime_seconds Process uptime in seconds.`,
    `# TYPE process_uptime_seconds gauge`,
    `process_uptime_seconds ${metrics.process_uptime_seconds}`,
    ``,
    `# HELP nodejs_version Node.js version.`,
    `# TYPE nodejs_version gauge`,
    `nodejs_version{version="${metrics.nodejs_version}"} 1`,
  ]

  event.node.res.statusCode = 200
  event.node.res.setHeader('Content-Type', 'text/plain')
  return lines.join('\n')
})
