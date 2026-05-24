// POST /api/auth/refresh - 刷新 Access Token
import { z } from 'zod'
import { prisma } from '../../utils/db'
import { verifyRefreshToken, generateAccessToken, generateRefreshToken, setRefreshTokenCookie } from '../../utils/jwt'

export default defineEventHandler(async (event) => {
  // 从 Cookie 获取 Refresh Token
  const refreshToken = getCookie(event, 'refresh_token')

  if (!refreshToken) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Unauthorized',
      message: '缺少 refresh token',
    })
  }

  // 验证 Refresh Token
  const payload = verifyRefreshToken(refreshToken)
  if (!payload || payload.type !== 'refresh') {
    throw createError({
      statusCode: 401,
      statusMessage: 'Unauthorized',
      message: '无效的 refresh token',
    })
  }

  // 校验 token version
  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    select: { id: true, tokenVersion: true },
  })

  if (!user || user.tokenVersion !== payload.tokenVersion) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Unauthorized',
      message: 'Token 已失效，请重新登录',
    })
  }

  // 生成新的 Token 对
  const newAccessToken = generateAccessToken(user.id, user.tokenVersion)
  const newRefreshToken = generateRefreshToken(user.id, user.tokenVersion)

  // 更新 Refresh Token Cookie
  setRefreshTokenCookie(event, newRefreshToken)

  return {
    accessToken: newAccessToken,
    refreshToken: newRefreshToken,
  }
})
