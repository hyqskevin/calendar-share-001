// JWT 认证中间件
import { H3Event } from 'h3'
import { extractTokenFromHeader, extractRefreshTokenFromCookie, verifyAccessToken, verifyRefreshToken } from '../utils/jwt'
import { prisma } from '../utils/db'

export interface AuthUser {
  userId: string
  tokenVersion: number
}

// 从请求中获取当前用户（不验证 token version，仅提取 userId）
export function getAuthUser(event: H3Event): AuthUser | null {
  // 优先从 Header 读取 Access Token
  const accessToken = extractTokenFromHeader(event)
  if (accessToken) {
    const payload = verifyAccessToken(accessToken)
    if (payload && payload.type === 'access') {
      return { userId: payload.userId, tokenVersion: payload.tokenVersion }
    }
  }

  // 其次从 Cookie 读取 Refresh Token
  const refreshToken = extractRefreshTokenFromCookie(event)
  if (refreshToken) {
    const payload = verifyRefreshToken(refreshToken)
    if (payload && payload.type === 'refresh') {
      return { userId: payload.userId, tokenVersion: payload.tokenVersion }
    }
  }

  return null
}

// 验证并获取完整用户信息（带 token version 校验）
export async function validateAuthUser(event: H3Event): Promise<AuthUser | null> {
  const auth = getAuthUser(event)
  if (!auth) return null

  // 校验 token version，防止已注销的 token 被使用
  const user = await prisma.user.findUnique({
    where: { id: auth.userId },
    select: { id: true, tokenVersion: true },
  })

  if (!user || user.tokenVersion !== auth.tokenVersion) {
    return null
  }

  return { userId: user.id, tokenVersion: user.tokenVersion }
}

// 认证保护中间件（需要登录）
export function requireAuth(event: H3Event): AuthUser {
  const auth = getAuthUser(event)
  if (!auth) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Unauthorized',
      message: '请先登录',
    })
  }
  return auth
}

// 可选认证中间件（不强制登录）
export function optionalAuth(event: H3Event): AuthUser | null {
  return getAuthUser(event)
}
