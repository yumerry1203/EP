/**
 * ExcelUploadField — 엑셀 업로드 공통 필드.
 * 여러 모달의 인라인 업로드 블록을 이 컴포넌트로 통합할 때(중복 #3) 회귀 가드.
 */
import { fireEvent, render, screen } from '@testing-library/react'

import { ExcelUploadField } from './excel-upload-field'

describe('ExcelUploadField', () => {
  it('양식 다운로드 버튼 클릭 시 onDownloadTemplate 호출', () => {
    const onDownloadTemplate = jest.fn()
    render(
      <ExcelUploadField onDownloadTemplate={onDownloadTemplate} onFilesChange={jest.fn()} />,
    )
    fireEvent.click(screen.getByRole('button', { name: '양식 다운로드' }))
    expect(onDownloadTemplate).toHaveBeenCalledTimes(1)
  })

  it('isDownloadingTemplate 이면 버튼 비활성 + "다운로드 중..." 표시', () => {
    render(
      <ExcelUploadField
        onDownloadTemplate={jest.fn()}
        onFilesChange={jest.fn()}
        isDownloadingTemplate
      />,
    )
    const btn = screen.getByRole('button', { name: '다운로드 중...' })
    expect(btn).toBeDisabled()
  })

  it('errorMessage 가 있으면 에러 문구를 표시한다', () => {
    render(
      <ExcelUploadField
        onDownloadTemplate={jest.fn()}
        onFilesChange={jest.fn()}
        error
        errorMessage="업로드 양식이 아닙니다. 다시 확인해 주세요."
      />,
    )
    expect(screen.getByText('업로드 양식이 아닙니다. 다시 확인해 주세요.')).toBeInTheDocument()
  })

  it('errorMessage 가 없으면 에러 문구를 렌더하지 않는다', () => {
    render(<ExcelUploadField onDownloadTemplate={jest.fn()} onFilesChange={jest.fn()} />)
    expect(screen.queryByText(/양식이 아닙니다/)).not.toBeInTheDocument()
  })

  it('children(안내문) 슬롯을 렌더한다', () => {
    render(
      <ExcelUploadField onDownloadTemplate={jest.fn()} onFilesChange={jest.fn()}>
        <p>• 최대 5,000명까지 한 번에 업로드 가능합니다.</p>
      </ExcelUploadField>,
    )
    expect(screen.getByText('• 최대 5,000명까지 한 번에 업로드 가능합니다.')).toBeInTheDocument()
  })

  it('기본 라벨 "엑셀 파일 업로드"를 렌더한다', () => {
    render(<ExcelUploadField onDownloadTemplate={jest.fn()} onFilesChange={jest.fn()} />)
    expect(screen.getByText('엑셀 파일 업로드')).toBeInTheDocument()
  })
})
