import { PLACE_MAP_GUIDE_MAX_LENGTH } from '@/features/event/schedule/constants'
import {
  GooglePlaceInput,
  type GooglePlaceResolvedPayload,
} from '@/shared/components/GooglePlaceInput'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { Textarea } from '@/shared/ui/textarea'
export type SchedulePlaceInputBlockProps = {
  inputMode: 'map' | 'text'
  onInputModeChange: (mode: 'map' | 'text') => void
  value: string
  onValueChange: (value: string) => void
  onPlaceResolved?: (place: GooglePlaceResolvedPayload) => void
  onPlaceCleared?: () => void
  mapGuideValue?: string
  onMapGuideChange?: (value: string) => void
  /** 길 안내(`departurePlaceGuideText`·`arrivalPlaceGuideText`) 입력란 노출 여부 — 기본 true.
   * 일반 일정 폼(이동)은 출발·도착 블록 각각 독립 guide 필드를 바인딩한다.
   * 길 안내가 불필요한 화면(옵션 일정 아이템 폼 등)에서만 false 로 숨긴다. */
  showMapGuide?: boolean
  /** 수정 모드에서 value 문자열로 자동 지오코딩해 지도 프리뷰를 표시 */
  autoResolveFromValue?: boolean
  /** 서버 응답 좌표가 있으면 지오코딩 없이 즉시 지도 미리보기 표시 */
  initialCoordinates?: { lat: number; lng: number }
  mapPlaceholder?: string
  textPlaceholder?: string
}

export const SchedulePlaceInputBlock = ({
  inputMode,
  onInputModeChange,
  value,
  onValueChange,
  onPlaceResolved,
  onPlaceCleared,
  mapGuideValue,
  onMapGuideChange,
  showMapGuide = true,
  autoResolveFromValue = false,
  initialCoordinates,
  mapPlaceholder = '장소를 검색해 주세요.',
  textPlaceholder = '장소명을 입력해 주세요.',
}: SchedulePlaceInputBlockProps) => {
  const handleModeChange = (mode: 'map' | 'text') => {
    if (mode === 'text') {
      onMapGuideChange?.('')
      onPlaceCleared?.()
    }
    onInputModeChange(mode)
  }

  return (
    <div className="flex-1 space-y-2">
      <div className="flex items-center gap-2">
        {(['map', 'text'] as const).map((mode) => (
          <Button
            key={mode}
            type="button"
            variant={inputMode === mode ? 'outline' : 'muted'}
            size="default"
            onClick={() => handleModeChange(mode)}
            className={cn(inputMode === mode && 'bg-primary-10 text-primary-100')}
          >
            {mode === 'map' ? '구글 지도 검색' : '텍스트 입력'}
          </Button>
        ))}
      </div>
      {inputMode === 'map' ? (
        <>
          <GooglePlaceInput
            value={value}
            onChangeValue={onValueChange}
            onPlaceResolved={onPlaceResolved}
            onPlaceCleared={onPlaceCleared}
            autoResolveFromValue={autoResolveFromValue}
            initialCoordinates={initialCoordinates}
            placeholder={mapPlaceholder}
            mapPreviewWrapperClassName="h-[180px]"
          />
          {showMapGuide && (
            <Textarea
              placeholder="길 안내 사항 입력이 필요한 경우 입력해 주세요."
              value={mapGuideValue ?? ''}
              onChange={(e) => onMapGuideChange?.(e.target.value)}
              maxLength={PLACE_MAP_GUIDE_MAX_LENGTH}
              showCharCount
              className="mt-4 min-h-[100px]"
            />
          )}
        </>
      ) : (
        <Input
          placeholder={textPlaceholder}
          value={value}
          onChange={(e) => onValueChange(e.target.value)}
          className="flex-1"
        />
      )}
    </div>
  )
}
SchedulePlaceInputBlock.displayName = 'SchedulePlaceInputBlock'
