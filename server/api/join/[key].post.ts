// POST /api/join/:key - 使用密钥加入日程
import { z } from 'zod'
import { requireAuth } from '../../utils/auth'
import { prisma } from '../../utils/db'

export default defineEventHandler(async (event) => {
  const auth = requireAuth(event)
  const keyCode = getRouterParam(event, 'key')

  if (!keyCode) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Bad Request',
      message: '缺少邀请密钥',
    })
  }

  // 查找密钥
  const key = await prisma.invitationKey.findUnique({
    where: { keyCode },
    include: {
      event: {
        select: {
          id: true,
          title: true,
          description: true,
          startTime: true,
          endTime: true,
          timezone: true,
          location: true,
          visibility: true,
          status: true,
          organizerId: true,
          organizer: {
            select: { id: true, username: true, avatarUrl: true },
          },
        },
      },
    },
  })

  if (!key) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Not Found',
      message: '邀请密钥无效',
    })
  }

  // 检查是否过期
  if (key.expiresAt && key.expiresAt < new Date()) {
    throw createError({
      statusCode: 410,
      statusMessage: 'Gone',
      message: '邀请密钥已过期',
    })
  }

  // 检查使用次数
  if (key.usedCount >= key.maxUses) {
    throw createError({
      statusCode: 410,
      statusMessage: 'Gone',
      message: '邀请密钥已用完',
    })
  }

  // 不能加入自己组织的日程
  if (key.event.organizerId === auth.userId) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Bad Request',
      message: '不能加入自己组织的日程',
    })
  }

  // 幂等检查：是否已有有效邀请
  const existingInvitation = await prisma.eventInvitation.findUnique({
    where: { eventId_userId: { eventId: key.eventId, userId: auth.userId } },
  })

  if (existingInvitation) {
    // 已有邀请记录，返回日程基本信息
    return {
      event: {
        id: key.event.id,
        title: key.event.title,
        startTime: key.event.startTime.toISOString(),
        endTime: key.event.endTime.toISOString(),
        timezone: key.event.timezone,
        location: key.event.location,
        organizer: key.event.organizer,
      },
      invitation: {
        id: existingInvitation.id,
        status: existingInvitation.status,
        role: existingInvitation.role,
      },
      alreadyJoined: true,
    }
  }

  // 事务：创建邀请记录 + 增加使用计数
  await prisma.$transaction(async (tx) => {
    // 创建邀请记录（已接受状态）
    await tx.eventInvitation.create({
      data: {
        eventId: key.eventId,
        userId: auth.userId,
        inviterId: key.event.organizerId,
        role: 'Attendee',
        status: 'Accepted',
        respondedAt: new Date(),
      },
    })

    // 增加使用计数
    await tx.invitationKey.update({
      where: { id: key.id },
      data: { usedCount: { increment: 1 } },
    })
  })

  return {
    event: {
      id: key.event.id,
      title: key.event.title,
      description: key.event.description,
      startTime: key.event.startTime.toISOString(),
      endTime: key.event.endTime.toISOString(),
      timezone: key.event.timezone,
      location: key.event.location,
      visibility: key.event.visibility,
      status: key.event.status,
      organizer: key.event.organizer,
    },
    alreadyJoined: false,
  }
})
