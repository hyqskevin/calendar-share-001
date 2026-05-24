// PATCH /api/events/:id - 更新日程
import { z } from 'zod'
import { requireAuth } from '../../utils/auth'
import { prisma } from '../../utils/db'

const UpdateEventSchema = z.object({
  title: z.string().min(1).max(255).optional(),
  description: z.string().optional(),
  startTime: z.string().datetime().optional(),
  endTime: z.string().datetime().optional(),
  timezone: z.string().optional(),
  location: z.string().max(255).optional().nullable(),
  visibility: z.enum(['private', 'public']).optional(),
  status: z.enum(['confirmed', 'cancelled']).optional(),
  maxAttendees: z.number().int().min(0).optional(),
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
  const parseResult = UpdateEventSchema.safeParse(body)
  if (!parseResult.success) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Bad Request',
      message: parseResult.error.errors[0]?.message ?? '参数错误',
    })
  }

  const data = parseResult.data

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

  // 权限检查：只有组织者可以更新
  if (calEvent.organizerId !== auth.userId) {
    throw createError({
      statusCode: 403,
      statusMessage: 'Forbidden',
      message: '只有日程组织者可以更新日程',
    })
  }

  // 校验时间范围
  const startTime = data.startTime ? new Date(data.startTime) : undefined
  const endTime = data.endTime ? new Date(data.endTime) : undefined
  if (startTime && endTime && endTime <= startTime) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Bad Request',
      message: '结束时间必须晚于开始时间',
    })
  }

  // 构建更新数据
  const updateData: any = { ...data }
  if (startTime) updateData.startTime = startTime
  if (endTime) updateData.endTime = endTime
  delete updateData.startTime
  delete updateData.endTime

  // 更新日程
  const updatedEvent = await prisma.calendarEvent.update({
    where: { id: eventId },
    data: updateData,
  })

  return {
    event: {
      id: updatedEvent.id,
      organizerId: updatedEvent.organizerId,
      title: updatedEvent.title,
      description: updatedEvent.description,
      startTime: updatedEvent.startTime.toISOString(),
      endTime: updatedEvent.endTime.toISOString(),
      timezone: updatedEvent.timezone,
      location: updatedEvent.location,
      visibility: updatedEvent.visibility,
      status: updatedEvent.status,
      maxAttendees: updatedEvent.maxAttendees,
      createdAt: updatedEvent.createdAt.toISOString(),
      updatedAt: updatedEvent.updatedAt.toISOString(),
    },
  }
})
