// GET /api/events - 获取日程列表
import { z } from 'zod'
import { requireAuth } from '../../utils/auth'
import { prisma } from '../../utils/db'

const QuerySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(20),
  status: z.enum(['confirmed', 'cancelled']).optional(),
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
})

export default defineEventHandler(async (event) => {
  const auth = requireAuth(event)
  const query = getQuery(event)

  // 参数校验
  const parseResult = QuerySchema.safeParse(query)
  if (!parseResult.success) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Bad Request',
      message: parseResult.error.errors[0]?.message ?? '参数错误',
    })
  }

  const { page, limit, status, from, to } = parseResult.data
  const skip = (page - 1) * limit

  // 构建查询条件
  const whereClause: any = {
    OR: [
      // 自己组织的日程
      { organizerId: auth.userId },
      // 被邀请且已接受的日程
      {
        invitations: {
          some: {
            userId: auth.userId,
            status: 'Accepted',
          },
        },
      },
    ],
  }

  // 状态过滤
  if (status) {
    whereClause.AND = [{ status }]
  }

  // 时间范围过滤
  if (from) {
    whereClause.AND = whereClause.AND || []
    whereClause.AND.push({ startTime: { gte: new Date(from) } })
  }
  if (to) {
    whereClause.AND = whereClause.AND || []
    whereClause.AND.push({ endTime: { lte: new Date(to) } })
  }

  // 查询总数
  const total = await prisma.calendarEvent.count({ where: whereClause })

  // 查询日程列表
  const events = await prisma.calendarEvent.findMany({
    where: whereClause,
    orderBy: { startTime: 'asc' },
    skip,
    take: limit,
    include: {
      organizer: {
        select: { id: true, username: true, avatarUrl: true },
      },
      invitations: {
        where: { userId: auth.userId },
        select: { role: true, status: true },
        take: 1,
      },
    },
  })

  // 格式化返回数据
  const formattedEvents = events.map((e) => {
    const myInvitation = e.invitations[0]
    return {
      id: e.id,
      organizerId: e.organizerId,
      title: e.title,
      description: e.description,
      startTime: e.startTime.toISOString(),
      endTime: e.endTime.toISOString(),
      timezone: e.timezone,
      location: e.location,
      visibility: e.visibility,
      status: e.status,
      maxAttendees: e.maxAttendees,
      createdAt: e.createdAt.toISOString(),
      updatedAt: e.updatedAt.toISOString(),
      organizer: e.organizer,
      role: myInvitation?.role ?? (e.organizerId === auth.userId ? 'organizer' : null),
      invitationStatus: myInvitation?.status ?? null,
    }
  })

  return {
    events: formattedEvents,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  }
})
