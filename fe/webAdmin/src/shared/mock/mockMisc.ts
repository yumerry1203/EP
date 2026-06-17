export const mockMaskUnlockResponse = {
  grantedAt: '20260617000000',
  expiresAt: '20260617060000',
  ttlSeconds: 600,
}

export const mockSessionRefreshResponse = {
  type: 'LOGIN_COMPLETE' as const,
  accessToken: 'mock-access-token-dev',
  refreshToken: 'mock-refresh-token-dev',
  expiresInSeconds: 7200,
  issuedAt: new Date().toISOString(),
}
