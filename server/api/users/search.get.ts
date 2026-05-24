// GET /api/users/search - 搜索用户
import { z } from 'zod'
import { requireAuth } from '../../utils/auth'
import { prisma } from '../../utils/db'

const QuerySchema = z.object({
  query: z.string().min(1, '请输入搜索关键词'),
  limit: z.coerce.number().min(1).max(50).default(20),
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

  const { query: searchQuery, limit } = parseResult.data

  // 搜索用户（排除自己）
  const users = await prisma.user.findMany({
    where: {
      AND: [
        { id: { not: auth.userId } },
        {
          OR: [
            { username: { contains: searchQuery, mode: 'insensitive' } },
            { email: { contains: searchQuery, mode: 'insensitive' } },
          ],
        },
      ],
    },
    select: {
      id: true,
      username: true,
      email: true,
      avatarUrl: true,
    },
    take: limit,
    orderBy: { username: 'asc' },
  })

  return {
    users: users.map((u) => ({
      id: u.id,
      username: u.username,
      email: u.email,
      avatarUrl: u.avatarUrl,
    })),
    total: users.length,
  }
})
