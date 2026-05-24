// GET /api/events/:id - 获取日程详情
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
    include: {
      organizer: {
        select: { id: true, username: true, avatarUrl: true, email: true },
      },
      invitations: {
        where: { status: 'Accepted' },
        include: {
          user: { select: { id: true, username: true, avatarUrl: true } },
          inviter: { select: { id: true, username: true, avatarUrl: true } },
        },
        orderBy: { createdAt: 'asc' },
      },
    },
  })

  if (!calEvent) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Not Found',
      message: '日程不存在',
    })
  }

  // 隐私控制：默认拒绝原则
  // 允许查看的条件：
  // 1. 组织者本人
  // 2. 已接受邀请的参与者
  const isOrganizer = calEvent.organizerId === auth.userId
  const isAttendee = calEvent.invitations.some((inv) => inv.userId === auth.userId)

  if (!isOrganizer && !isAttendee) {
    // 非参与者尝试访问私有日程
    if (calEvent.visibility === 'Private') {
      throw createError({
        statusCode: 403,
        statusMessage: 'Forbidden',
        message: '无权查看此日程详情',
      })
    }
    // 公开日程：仅返回有限信息
    return {
      id: calEvent.id,
      title: calEvent.title,
      startTime: calEvent.startTime.toISOString(),
      endTime: calEvent.endTime.toISOString(),
      timezone: calEvent.timezone,
      location: calEvent.location,
      organizer: {
        id: calEvent.organizer.id,
        username: calEvent.organizer.username,
      },
      visibility: calEvent.visibility,
      status: calEvent.status,
      isLimited: true, // 标记为有限信息
    }
  }

  // 完整信息返回给组织者和已接受邀请的参与者
  return {
    id: calEvent.id,
    organizerId: calEvent.organizerId,
    title: calEvent.title,
    description: calEvent.description,
    startTime: calEvent.startTime.toISOString(),
    endTime: calEvent.endTime.toISOString(),
    timezone: calEvent.timezone,
    location: calEvent.location,
    visibility: calEvent.visibility,
    status: calEvent.status,
    maxAttendees: calEvent.maxAttendees,
    createdAt: calEvent.createdAt.toISOString(),
    updatedAt: calEvent.updatedAt.toISOString(),
    organizer: calEvent.organizer,
    invitations: calEvent.invitations.map((inv) => ({
      id: inv.id,
      userId: inv.userId,
      role: inv.role,
      status: inv.status,
      respondedAt: inv.respondedAt?.toISOString() ?? null,
      user: inv.user,
      inviter: inv.inviter,
    })),
    isLimited: false,
  }
})
