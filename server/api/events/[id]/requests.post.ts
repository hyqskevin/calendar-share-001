// POST /api/events/:id/requests - 申请加入或申请不来
import { z } from 'zod'
import { requireAuth } from '../../../utils/auth'
import { prisma } from '../../../utils/db'

const RequestSchema = z.object({
  requestType: z.enum(['join', 'decline']),
  reason: z.string().max(1000).optional(),
  conflictEventId: z.string().uuid().optional(), // 申请不来时需要提供冲突日程 ID
})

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

  const body = await readBody(event)

  // 参数校验
  const parseResult = RequestSchema.safeParse(body)
  if (!parseResult.success) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Bad Request',
      message: parseResult.error.errors[0]?.message ?? '参数错误',
    })
  }

  const { requestType, reason, conflictEventId } = parseResult.data

  // 查询目标日程
  const targetEvent = await prisma.calendarEvent.findUnique({
    where: { id: eventId },
    select: { id: true, organizerId: true, status: true, startTime: true, endTime: true },
  })

  if (!targetEvent) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Not Found',
      message: '日程不存在',
    })
  }

  // 不能申请自己的日程
  if (targetEvent.organizerId === auth.userId) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Bad Request',
      message: '不能申请自己的日程',
    })
  }

  // 检查是否已有待处理的申请
  const existingRequest = await prisma.eventRequest.findFirst({
    where: {
      eventId,
      requesterId: auth.userId,
      requestType,
      status: 'Pending',
    },
  })

  if (existingRequest) {
    throw createError({
      statusCode: 409,
      statusMessage: 'Conflict',
      message: '您已有待处理的相同申请',
    })
  }

  // 申请不来时需要提供冲突日程 ID
  if (requestType === 'decline' && !conflictEventId) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Bad Request',
      message: '申请不来时需要提供冲突日程 ID',
    })
  }

  // 申请不来时检查时间冲突
  if (requestType === 'decline' && conflictEventId) {
    const conflictEvent = await prisma.calendarEvent.findUnique({
      where: { id: conflictEventId },
      select: { id: true, organizerId: true, startTime: true, endTime: true },
    })

    if (!conflictEvent) {
      throw createError({
        statusCode: 404,
        statusMessage: 'Not Found',
        message: '冲突日程不存在',
      })
    }

    // 必须是自己的日程
    if (conflictEvent.organizerId !== auth.userId) {
      throw createError({
        statusCode: 403,
        statusMessage: 'Forbidden',
        message: '冲突日程必须是您自己的日程',
      })
    }

    // 检查时间是否真的重叠
    const overlap =
      conflictEvent.startTime < targetEvent.endTime &&
      targetEvent.startTime < conflictEvent.endTime

    if (!overlap) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Bad Request',
        message: '时间不冲突，无法申请不来',
      })
    }
  }

  // 创建申请记录
  const request = await prisma.eventRequest.create({
    data: {
      eventId,
      requesterId: auth.userId,
      requestType,
      reason,
      conflictEventId: requestType === 'decline' ? conflictEventId : undefined,
    },
  })

  return {
    request: {
      id: request.id,
      eventId: request.eventId,
      requesterId: request.requesterId,
      requestType: request.requestType,
      status: request.status,
      reason: request.reason,
      conflictEventId: request.conflictEventId,
      respondedAt: request.respondedAt?.toISOString() ?? null,
      createdAt: request.createdAt.toISOString(),
      updatedAt: request.updatedAt.toISOString(),
    },
  }
})
