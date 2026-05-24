// PATCH /api/requests/:id/respond - 处理申请（批准/拒绝）
import { z } from 'zod'
import { requireAuth } from '../../utils/auth'
import { prisma } from '../../utils/db'

const RespondSchema = z.object({
  status: z.enum(['approved', 'rejected']),
})

export default defineEventHandler(async (event) => {
  const auth = requireAuth(event)
  const requestId = getRouterParam(event, 'id')

  if (!requestId) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Bad Request',
      message: '缺少申请 ID',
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

  // 查询申请记录
  const request = await prisma.eventRequest.findUnique({
    where: { id: requestId },
    include: {
      event: { select: { id: true, organizerId: true, title: true } },
    },
  })

  if (!request) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Not Found',
      message: '申请记录不存在',
    })
  }

  // 权限检查：只有日程组织者可以处理申请
  if (request.event.organizerId !== auth.userId) {
    throw createError({
      statusCode: 403,
      statusMessage: 'Forbidden',
      message: '只有日程组织者可以处理申请',
    })
  }

  // 检查当前状态
  if (request.status !== 'Pending') {
    throw createError({
      statusCode: 400,
      statusMessage: 'Bad Request',
      message: '该申请已处理',
    })
  }

  // 更新申请状态
  const updatedRequest = await prisma.eventRequest.update({
    where: { id: requestId },
    data: {
      status: status === 'approved' ? 'Approved' : 'Rejected',
      respondedAt: new Date(),
    },
  })

  // 如果批准的是加入申请，需要创建邀请记录
  if (status === 'approved' && request.requestType === 'Join') {
    // 检查是否已有邀请记录
    const existingInvitation = await prisma.eventInvitation.findUnique({
      where: { eventId_userId: { eventId: request.eventId, userId: request.requesterId } },
    })

    if (!existingInvitation) {
      // 创建邀请记录（已接受状态）
      await prisma.eventInvitation.create({
        data: {
          eventId: request.eventId,
          userId: request.requesterId,
          inviterId: auth.userId,
          role: 'Attendee',
          status: 'Accepted',
          respondedAt: new Date(),
        },
      })
    }
  }

  // 如果批准的是申请不来，需要取消日程
  if (status === 'approved' && request.requestType === 'Decline') {
    // 取消冲突日程
    if (request.conflictEventId) {
      await prisma.calendarEvent.update({
        where: { id: request.conflictEventId },
        data: { status: 'Cancelled' },
      })
    }
  }

  return {
    request: {
      id: updatedRequest.id,
      eventId: updatedRequest.eventId,
      requesterId: updatedRequest.requesterId,
      requestType: updatedRequest.requestType,
      status: updatedRequest.status,
      reason: updatedRequest.reason,
      conflictEventId: updatedRequest.conflictEventId,
      respondedAt: updatedRequest.respondedAt?.toISOString() ?? null,
      createdAt: updatedRequest.createdAt.toISOString(),
      updatedAt: updatedRequest.updatedAt.toISOString(),
    },
  }
})
