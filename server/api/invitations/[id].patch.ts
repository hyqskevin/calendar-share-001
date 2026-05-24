// PATCH /api/invitations/:id/respond - 响应邀请（接受/拒绝）
import { z } from 'zod'
import { requireAuth } from '../../utils/auth'
import { prisma } from '../../utils/db'

const RespondSchema = z.object({
  status: z.enum(['accepted', 'declined']),
})

export default defineEventHandler(async (event) => {
  const auth = requireAuth(event)
  const invitationId = getRouterParam(event, 'id')

  if (!invitationId) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Bad Request',
      message: '缺少邀请 ID',
    })
  }

  const body = await readBody(event)

  // 参数校验
  const parseResult = RespondSchema.safeParse(body)
  if (!parseResult.success) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Bad Request',
      message: parseResult.error.errors[0]?.message ?? '参数错误',
    })
  }

  const { status } = parseResult.data

  // 查询邀请记录
  const invitation = await prisma.eventInvitation.findUnique({
    where: { id: invitationId },
    include: {
      event: { select: { id: true, title: true, startTime: true, endTime: true } },
    },
  })

  if (!invitation) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Not Found',
      message: '邀请记录不存在',
    })
  }

  // 权限检查：只有被邀请人可以响应
  if (invitation.userId !== auth.userId) {
    throw createError({
      statusCode: 403,
      statusMessage: 'Forbidden',
      message: '只有被邀请人可以响应此邀请',
    })
  }

  // 检查当前状态
  if (invitation.status !== 'Pending') {
    throw createError({
      statusCode: 400,
      statusMessage: 'Bad Request',
      message: '该邀请已处理',
    })
  }

  // 更新邀请状态
  const updatedInvitation = await prisma.eventInvitation.update({
    where: { id: invitationId },
    data: {
      status: status === 'accepted' ? 'Accepted' : 'Declined',
      respondedAt: new Date(),
    },
    include: {
      user: { select: { id: true, username: true, avatarUrl: true } },
      inviter: { select: { id: true, username: true, avatarUrl: true } },
      event: {
        select: {
          id: true,
          title: true,
          startTime: true,
          endTime: true,
          timezone: true,
          location: true,
        },
      },
    },
  })

  return {
    invitation: {
      id: updatedInvitation.id,
      eventId: updatedInvitation.eventId,
      userId: updatedInvitation.userId,
      inviterId: updatedInvitation.inviterId,
      role: updatedInvitation.role,
      status: updatedInvitation.status,
      respondedAt: updatedInvitation.respondedAt?.toISOString() ?? null,
      createdAt: updatedInvitation.createdAt.toISOString(),
      updatedAt: updatedInvitation.updatedAt.toISOString(),
      user: updatedInvitation.user,
      inviter: updatedInvitation.inviter,
      event: {
        ...updatedInvitation.event,
        startTime: updatedInvitation.event.startTime.toISOString(),
        endTime: updatedInvitation.event.endTime.toISOString(),
      },
    },
  }
})
