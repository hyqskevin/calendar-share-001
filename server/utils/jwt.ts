// JWT 工具函数
import { H3Event } from 'h3'
import jwt from 'jsonwebtoken'
import bcrypt from 'bcryptjs'

const { hashSync, compareSync } = bcrypt

const config = useRuntimeConfig()

// JWT Payload 类型
export interface JwtPayload {
  userId: string
  tokenVersion: number
  type: 'access' | 'refresh'
}

// ============================================================
// Token 生成
// ============================================================

export function generateAccessToken(userId: string, tokenVersion: number): string {
  return jwt.sign(
    { userId, tokenVersion, type: 'access' } as JwtPayload,
    config.jwtAccessSecret,
    { expiresIn: '15m' }
  )
}

export function generateRefreshToken(userId: string, tokenVersion: number): string {
  return jwt.sign(
    { userId, tokenVersion, type: 'refresh' } as JwtPayload,
    config.jwtRefreshSecret,
    { expiresIn: '7d' }
  )
}

// ============================================================
// Token 验证
// ============================================================

export function verifyAccessToken(token: string): JwtPayload | null {
  try {
    return jwt.verify(token, config.jwtAccessSecret) as JwtPayload
  } catch {
    return null
  }
}

export function verifyRefreshToken(token: string): JwtPayload | null {
  try {
    return jwt.verify(token, config.jwtRefreshSecret) as JwtPayload
  } catch {
    return null
  }
}

// ============================================================
// 密码哈希
// ============================================================

export function hashPassword(password: string): string {
  return hashSync(password, 12)
}

export function comparePassword(password: string, hash: string): boolean {
  return compareSync(password, hash)
}

// ============================================================
// 从请求中提取 Token
// ============================================================

export function extractTokenFromHeader(event: H3Event): string | null {
  const authHeader = getHeader(event, 'authorization')
  if (!authHeader?.startsWith('Bearer ')) return null
  return authHeader.slice(7)
}

export function extractRefreshTokenFromCookie(event: H3Event): string | null {
  return getCookie(event, 'refresh_token') ?? null
}

// ============================================================
// 设置 Refresh Token Cookie
// ============================================================

export function setRefreshTokenCookie(event: H3Event, token: string): void {
  setCookie(event, 'refresh_token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 7, // 7 days
    path: '/',
  })
}

export function clearRefreshTokenCookie(event: H3Event): void {
  deleteCookie(event, 'refresh_token', {
    path: '/',
  })
}
