// POST /api/events/:id/keys - 生成邀请密钥
import { z } from 'zod'
import { requireAuth } from '../../../utils/auth'
import { prisma } from '../../../utils/db'
import { randomBytes } from 'crypto'

const KeySchema = z.object({
  maxUses: z.number().int().min(1).max(1000).default(10),
  expiresAt: z.string().datetime().optional().nullable(),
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
  const parseResult = KeySchema.safeParse(body ?? {})
  if (!parseResult.success) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Bad Request',
      message: parseResult.error.errors[0]?.message ?? '参数错误',
    })
  }

  const { maxUses, expiresAt } = parseResult.data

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

  // 权限检查：只有组织者可以生成密钥
  if (calEvent.organizerId !== auth.userId) {
    throw createError({
      statusCode: 403,
      statusMessage: 'Forbidden',
      message: '只有日程组织者可以生成邀请密钥',
    })
  }

  // 生成 24+ 字符的随机密钥（24 bytes = 48 hex chars）
  const keyCode = randomBytes(24).toString('hex')

  // 创建密钥记录
  const invitationKey = await prisma.invitationKey.create({
    data: {
      eventId,
      keyCode,
      maxUses,
      expiresAt: expiresAt ? new Date(expiresAt) : null,
    },
  })

  return {
    id: invitationKey.id,
    keyCode: invitationKey.keyCode,
    maxUses: invitationKey.maxUses,
    usedCount: invitationKey.usedCount,
    expiresAt: invitationKey.expiresAt?.toISOString() ?? null,
    url: `/join/${invitationKey.keyCode}`,
    createdAt: invitationKey.createdAt.toISOString(),
  }
})
