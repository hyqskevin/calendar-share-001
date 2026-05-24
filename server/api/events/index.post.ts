// POST /api/events - 创建日程
import { z } from 'zod'
import { requireAuth } from '../../utils/auth'
import { prisma } from '../../utils/db'

const CreateEventSchema = z.object({
  title: z.string().min(1, '标题不能为空').max(255),
  description: z.string().optional(),
  startTime: z.string().datetime({ message: '请提供有效的开始时间（ISO 8601 格式）' }),
  endTime: z.string().datetime({ message: '请提供有效的结束时间（ISO 8601 格式）' }),
  timezone: z.string().default('Asia/Shanghai'),
  location: z.string().max(255).optional(),
  visibility: z.enum(['private', 'public']).default('private'),
  maxAttendees: z.number().int().min(0).default(0),
})

export default defineEventHandler(async (event) => {
  const auth = requireAuth(event)
  const body = await readBody(event)

  // 参数校验
  const parseResult = CreateEventSchema.safeParse(body)
  if (!parseResult.success) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Bad Request',
      message: parseResult.error.errors[0]?.message ?? '参数错误',
    })
  }

  const data = parseResult.data

  // 校验时间范围
  const startTime = new Date(data.startTime)
  const endTime = new Date(data.endTime)
  if (endTime <= startTime) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Bad Request',
      message: '结束时间必须晚于开始时间',
    })
  }

  // 创建日程（事务中同时创建组织者邀请记录）
  const result = await prisma.$transaction(async (tx) => {
    // 创建日程
    const newEvent = await tx.calendarEvent.create({
      data: {
        organizerId: auth.userId,
        title: data.title,
        description: data.description,
        startTime,
        endTime,
        timezone: data.timezone,
        location: data.location,
        visibility: data.visibility === 'public' ? 'Public' : 'Private',
        maxAttendees: data.maxAttendees,
      },
    })

    // 自动为组织者创建邀请记录
    await tx.eventInvitation.create({
      data: {
        eventId: newEvent.id,
        userId: auth.userId,
        inviterId: auth.userId,
        role: 'Organizer',
        status: 'Accepted',
        respondedAt: new Date(),
      },
    })

    return newEvent
  })

  return {
    event: {
      id: result.id,
      organizerId: result.organizerId,
      title: result.title,
      description: result.description,
      startTime: result.startTime.toISOString(),
      endTime: result.endTime.toISOString(),
      timezone: result.timezone,
      location: result.location,
      visibility: result.visibility,
      status: result.status,
      maxAttendees: result.maxAttendees,
      createdAt: result.createdAt.toISOString(),
      updatedAt: result.updatedAt.toISOString(),
    },
  }
})
