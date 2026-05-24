// POST /api/auth/logout - 用户登出
import { z } from 'zod'
import { prisma } from '../../utils/db'
import { verifyRefreshToken, clearRefreshTokenCookie } from '../../utils/jwt'

export default defineEventHandler(async (event) => {
  // 获取 Refresh Token（可选，用于确认身份）
  const refreshToken = getCookie(event, 'refresh_token')

  if (refreshToken) {
    // 验证 token 并增加 tokenVersion
    const payload = verifyRefreshToken(refreshToken)
    if (payload && payload.type === 'refresh') {
      // 增加 tokenVersion，使旧 token 失效
      await prisma.user.update({
        where: { id: payload.userId },
        data: { tokenVersion: { increment: 1 } },
        select: { id: true },
      })
    }
  }

  // 清除 Refresh Token Cookie
  clearRefreshTokenCookie(event)

  return { success: true }
})
