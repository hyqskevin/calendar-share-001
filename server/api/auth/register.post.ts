// POST /api/auth/register - 用户注册
import { z } from 'zod'
import { prisma } from '../../utils/db'
import { hashPassword, generateAccessToken, generateRefreshToken, setRefreshTokenCookie } from '../../utils/jwt'

const RegisterSchema = z.object({
  email: z.string().email('请输入有效的邮箱地址'),
  username: z.string().min(2, '用户名至少2个字符').max(100, '用户名最多100个字符'),
  password: z.string().min(6, '密码至少6个字符'),
})

export default defineEventHandler(async (event) => {
  const body = await readBody(event)

  // 参数校验
  const parseResult = RegisterSchema.safeParse(body)
  if (!parseResult.success) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Bad Request',
      message: parseResult.error.errors[0]?.message ?? '参数错误',
    })
  }

  const { email, username, password } = parseResult.data

  // 检查邮箱是否已注册
  const existingUser = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  })

  if (existingUser) {
    throw createError({
      statusCode: 409,
      statusMessage: 'Conflict',
      message: '该邮箱已被注册',
    })
  }

  // 创建用户
  const hashedPassword = hashPassword(password)
  const user = await prisma.user.create({
    data: {
      email,
      username,
      passwordHash: hashedPassword,
    },
    select: {
      id: true,
      email: true,
      username: true,
      avatarUrl: true,
      createdAt: true,
    },
  })

  // 生成 Token
  const accessToken = generateAccessToken(user.id, 1)
  const refreshToken = generateRefreshToken(user.id, 1)

  // 设置 Refresh Token Cookie
  setRefreshTokenCookie(event, refreshToken)

  return {
    user: {
      id: user.id,
      email: user.email,
      username: user.username,
      avatarUrl: user.avatarUrl,
    },
    accessToken,
    refreshToken,
  }
})
