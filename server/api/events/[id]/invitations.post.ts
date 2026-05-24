// POST /api/events/:id/invitations - 邀请用户参加日程
import { z } from 'zod'
import { requireAuth } from '../../../utils/auth'
import { prisma } from '../../../utils/db'

const InvitationSchema = z.object({
  userId: z.string().uuid('无效的用户 ID'),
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
  const parseResult = InvitationSchema.safeParse(body)
  if (!parseResult.success) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Bad Request',
      message: parseResult.error.errors[0]?.message ?? '参数错误',
    })
  }

  const { userId } = parseResult.data

  // 查询日程
  const calEvent = await prisma.calendarEvent.findUnique({
    where: { id: eventId },
    select: { id: true, organizerId: true, status: true },
  })

  if (!calEvent) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Not Found',
      message: '日程不存在',
    })
  }

  // 权限检查：只有组织者可以邀请
  if (calEvent.organizerId !== auth.userId) {
    throw createError({
      statusCode: 403,
      statusMessage: 'Forbidden',
      message: '只有日程组织者可以邀请用户',
    })
  }

  // 不能邀请自己
  if (userId === auth.userId) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Bad Request',
      message: '不能邀请自己',
    })
  }

  // 检查目标用户是否存在
  const targetUser = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, username: true },
  })

  if (!targetUser) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Not Found',
      message: '被邀请的用户不存在',
    })
  }

  // 检查是否已存在邀请记录
  const existingInvitation = await prisma.eventInvitation.findUnique({
    where: { eventId_userId: { eventId, userId } },
  })

  if (existingInvitation) {
    throw createError({
      statusCode: 409,
      statusMessage: 'Conflict',
      message: '该用户已在邀请列表中',
    })
  }

  // 创建邀请记录
  const invitation = await prisma.eventInvitation.create({
    data: {
      eventId,
      userId,
      inviterId: auth.userId,
      role: 'Attendee',
      status: 'Pending',
    },
    include: {
      user: { select: { id: true, username: true, avatarUrl: true } },
      inviter: { select: { id: true, username: true, avatarUrl: true } },
    },
  })

  return {
    invitation: {
      id: invitation.id,
      eventId: invitation.eventId,
      userId: invitation.userId,
      inviterId: invitation.inviterId,
      role: invitation.role,
      status: invitation.status,
      respondedAt: invitation.respondedAt?.toISOString() ?? null,
      createdAt: invitation.createdAt.toISOString(),
      updatedAt: invitation.updatedAt.toISOString(),
      user: invitation.user,
      inviter: invitation.inviter,
    },
  }
})
