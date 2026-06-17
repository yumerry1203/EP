import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'

import { useInviteMemberFile } from './useInviteMemberFile'

jest.mock('@repo/api/user-file', () => ({
  downloadInviteTemplate: jest.fn(),
  uploadBulkInvite: jest.fn(),
}))

jest.mock('@/features/company/group/useIsServiceOperator', () => ({
  useIsServiceOperator: jest.fn(),
}))

jest.mock('@/features/company/group/queryKeys', () => ({
  invalidateGroupQueries: jest.fn(() => Promise.resolve()),
}))

jest.mock('@/shared/hooks/useExcelDownload', () => ({
  useExcelDownload: ({
    mutationFn,
  }: {
    mutationFn: () => Promise<unknown>
  }) => ({
    mutate: () => {
      void mutationFn()
    },
    isPending: false,
  }),
}))

const { downloadInviteTemplate: mockDownloadInviteTemplate, uploadBulkInvite: mockUploadBulkInvite } =
  jest.requireMock('@repo/api/user-file')
const { useIsServiceOperator: mockUseIsServiceOperator } = jest.requireMock(
  '@/features/company/group/useIsServiceOperator'
)

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  })
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
}

describe('useInviteMemberFile', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockDownloadInviteTemplate.mockResolvedValue(new Blob())
    mockUploadBulkInvite.mockResolvedValue({
      success: true,
      totalCount: 1,
      successCount: 1,
      failCount: 0,
      failRowList: [],
    })
  })

  it('OWNER(O)이면 양식·업로드 모두 targetClientNo를 전송한다', async () => {
    mockUseIsServiceOperator.mockReturnValue(true)
    const file = new File(['xlsx'], 'invite.xlsx', {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    })

    const { result } = renderHook(() => useInviteMemberFile(100_000), {
      wrapper: createWrapper(),
    })

    result.current.handleDownloadTemplate()
    expect(mockDownloadInviteTemplate).toHaveBeenCalledWith(100_000)

    await result.current.uploadBulkInviteFile(file)
    await waitFor(() => {
      expect(mockUploadBulkInvite).toHaveBeenCalledWith(file, 100_000)
    })
  })

  it('비-OWNER이면 orgnzClientNo가 있어도 targetClientNo를 전송하지 않는다', async () => {
    mockUseIsServiceOperator.mockReturnValue(false)
    const file = new File(['xlsx'], 'invite.xlsx', {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    })

    const { result } = renderHook(() => useInviteMemberFile(100_000), {
      wrapper: createWrapper(),
    })

    result.current.handleDownloadTemplate()
    expect(mockDownloadInviteTemplate).toHaveBeenCalledWith(undefined)

    await result.current.uploadBulkInviteFile(file)
    await waitFor(() => {
      expect(mockUploadBulkInvite).toHaveBeenCalledWith(file, undefined)
    })
  })
})
