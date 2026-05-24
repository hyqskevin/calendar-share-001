// POST /api/auth/login - 用户登录
import { z } from 'zod'
import { prisma } from '../../utils/db'
import { comparePassword, generateAccessToken, generateRefreshToken, setRefreshTokenCookie } from '../../utils/jwt'

const LoginSchema = z.object({
  email: z.string().email('请输入有效的邮箱地址'),
  password: z.string().min(1, '请输入密码'),
})

export default defineEventHandler(async (event) => {
  const body = await readBody(event)

  // 参数校验
  const parseResult = LoginSchema.safeParse(body)
  if (!parseResult.success) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Bad Request',
      message: parseResult.error.errors[0]?.message ?? '参数错误',
    })
  }

  const { email, password } = parseResult.data

  // 查询用户
  const user = await prisma.user.findUnique({
    where: { email },
    select: {
      id: true,
      email: true,
      username: true,
      avatarUrl: true,
      passwordHash: true,
      tokenVersion: true,
    },
  })

  if (!user) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Unauthorized',
      message: '邮箱或密码错误',
    })
  }

  // 验证密码
  const isValid = comparePassword(password, user.passwordHash)
  if (!isValid) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Unauthorized',
      message: '邮箱或密码错误',
    })
  }

  // 生成 Token
  const accessToken = generateAccessToken(user.id, user.tokenVersion)
  const refreshToken = generateRefreshToken(user.id, user.tokenVersion)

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
    // 注意：refreshToken 已通过 HttpOnly Cookie 设置，不再返回到响应体
  }
})
