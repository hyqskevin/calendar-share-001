// DELETE /api/events/:id - 删除日程
import { requireAuth } from '../../utils/auth'
import { prisma } from '../../utils/db'

export default defineEventHandler(async (event) => {
  const auth = requireAuth(event)
  const eventId = getRouterParam(event, 'id')

  if (!eventId) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Bad Request',
      message: '缺少日程 ID',
    })
  }

  // 查询日程
  const calEvent = await prisma.calendarEvent.findUnique({
    where: { id: eventId },
    select: { id: true, organizerId: true },
  })

  if (!calEvent) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Not Found',
      message: '日程不存在',
    })
  }

  // 权限检查：只有组织者可以删除
  if (calEvent.organizerId !== auth.userId) {
    throw createError({
      statusCode: 403,
      statusMessage: 'Forbidden',
      message: '只有日程组织者可以删除日程',
    })
  }

  // 删除日程（级联删除关联的邀请、密钥、申请记录）
  await prisma.calendarEvent.delete({
    where: { id: eventId },
  })

  return { success: true }
})
