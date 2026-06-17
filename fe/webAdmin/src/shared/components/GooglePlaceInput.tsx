
import { X } from 'lucide-react'
import { type FocusEvent, type KeyboardEvent, useCallback, useEffect, useRef, useState } from 'react'

import { env } from '@/shared/config/env'
import { getGooglePlacesServices } from '@/shared/lib/googleMapsLoader'
import { parseGooglePlaceRegion } from '@/shared/lib/parseGooglePlaceRegion'
import { cn } from '@/shared/lib/utils'
import { Command, CommandItem, CommandList, CommandPrimitive } from '@/shared/primitives/command'
import { inputFieldVariants, inputWrapperVariants } from '@/shared/ui/styles/input.variants'

import { PlacePreviewCard } from './PlacePreviewCard'

/** Google Places 상세 조회 후 좌표·placeId — 행사 등록 API 연동용 */
export type GooglePlaceResolvedPayload = {
  placeId: string
  latitude: number
  longitude: number
  /** insertEvent 등 — address_components 파싱 결과 (없을 수 있음) */
  country?: string
  areaLevel1?: string
}

type GooglePlaceInputProps = {
  value: string
  onChangeValue: (value: string) => void
  placeholder?: string
  /** 검증 오류 시 빨간 테두리 */
  error?: boolean
  /**
   * 지도 미리보기 영역 클래스. `enableMapPreview === false` 면 무시되므로 옵션.
   * 행사 위치(좌표 필요)는 지정, 사업자/회사 주소는 생략.
   */
  mapPreviewWrapperClassName?: string
  /**
   * 마운트 시 즉시 지도 미리보기를 표시할 초기 좌표.
   * 수정 화면에서 서버 응답 좌표가 있을 때 지오코딩 없이 바로 지도를 띄운다.
   */
  initialCoordinates?: { lat: number; lng: number }
  /** 장소 선택 후 지도(미리보기)가 열리거나 닫힐 때 — 라벨 정렬 등에 사용 */
  onMapPreviewChange?: (open: boolean) => void
  /** 자동완성에서 항목을 선택해 상세 좌표를 받았을 때 */
  onPlaceResolved?: (place: GooglePlaceResolvedPayload) => void
  /** 검색어 변경 등으로 선택이 해제되었을 때 */
  onPlaceCleared?: () => void
  /** true면 `value`가 API 등으로 처음 채워질 때만 1회 지오코딩(수정 화면 초기 지도) */
  autoResolveFromValue?: boolean
  onBlur?: (e: FocusEvent<HTMLInputElement>) => void
  /**
   * 자동완성 결과를 특정 국가로 제한 (`'kr'` 등 ISO 3166-1 alpha-2).
   * 미지정 시 글로벌 — 행사 위치(해외 포함)는 미지정, 사업자/회사 주소는 `'kr'` 권장.
   */
  country?: string
  /**
   * 자동완성 선택 시 좌표를 가져와 지도 iframe(`PlacePreviewCard`)을 띄울지 여부. 기본 `true`.
   * `false` 면 좌표 fetch·지도 렌더를 건너뛰어 텍스트 자동완성 전용으로 동작 — 사업자/회사 주소용.
   */
  enableMapPreview?: boolean
  /**
   * 자동완성 드롭다운에서 사용자가 항목을 **선택**했을 때 호출. 직접 타이핑(`onChangeValue`)에서는 호출되지 않는다.
   * 좌표가 필요 없는 케이스(사업자/회사 주소)에서 "사용자가 진짜 선택했는가"를 추적하기 위한 용도.
   */
  onPlaceSelected?: (placeId: string) => void
  /**
   * 자동완성 선택 후 Google PlaceDetail 응답에서 `address_components.postal_code` 를 추출해 알림.
   * 좌표·지도는 필요 없지만 우편번호는 필요한 케이스(사업자/회사 주소)에서 사용.
   * 응답에 `postal_code` 가 없으면 `postalCode: ''`.
   */
  onAddressResolved?: (info: { postalCode: string }) => void
}

type SelectedPlacePreview = {
  lat: number
  lng: number
  name: string
  address: string
}

export const GooglePlaceInput = ({
  value,
  onChangeValue,
  placeholder = '행사 위치를 검색해 주세요.',
  error = false,
  mapPreviewWrapperClassName,
  onMapPreviewChange,
  onPlaceResolved,
  onPlaceCleared,
  autoResolveFromValue = false,
  onBlur,
  country,
  enableMapPreview = true,
  onPlaceSelected,
  onAddressResolved,
  initialCoordinates,
}: GooglePlaceInputProps) => {
  const containerRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const debounceTimerRef = useRef<number | null>(null)
  const autoResolveConsumedRef = useRef(false)
  const autoResolvedValueRef = useRef<string>('')
  const [predictions, setPredictions] = useState<google.maps.places.AutocompletePrediction[]>([])
  const [open, setOpen] = useState(false)
  const [isFocused, setIsFocused] = useState(false)
  const [selectedPlacePreview, setSelectedPlacePreview] = useState<SelectedPlacePreview | null>(
    () =>
      initialCoordinates?.lat && initialCoordinates?.lng
        ? { lat: initialCoordinates.lat, lng: initialCoordinates.lng, name: '', address: '' }
        : null,
  )

  const fetchPlaceDetail = useCallback(async (placeId: string, fallbackDescription: string) => {
    const apiKey = env.VITE_GOOGLE_MAPS_API_KEY
    const services = await getGooglePlacesServices(apiKey)
    const places = window.google?.maps?.places
    if (!services || !places) return

    // fields 는 호출자가 필요로 하는 것만 — 미리보기는 `geometry/name/formatted_address`, 우편번호는 `address_components`.
    // Google Places billing 은 요청한 fields 그룹별로 가산되므로 불필요한 그룹은 제외.
    const fields: string[] = []
    if (enableMapPreview) {
      fields.push('name', 'formatted_address', 'geometry', 'address_components')
    }
    if (onAddressResolved) fields.push('address_components')
    if (fields.length === 0) return

    const detail = await new Promise<google.maps.places.PlaceResult | null>((resolve) => {
      services.placeDetail.getDetails(
        { placeId, fields },
        (result, status) => {
          if (status === places.PlacesServiceStatus.OK && result) {
            resolve(result)
            return
          }
          resolve(null)
        }
      )
    })

    if (!detail) return

    if (enableMapPreview && detail.geometry?.location) {
      const lat = detail.geometry.location.lat()
      const lng = detail.geometry.location.lng()
      const region = parseGooglePlaceRegion(detail.address_components)
      setSelectedPlacePreview({
        lat,
        lng,
        name: detail.name ?? fallbackDescription,
        address: detail.formatted_address ?? fallbackDescription,
      })
      onPlaceResolved?.({
        placeId,
        latitude: lat,
        longitude: lng,
        country: region.country,
        areaLevel1: region.areaLevel1,
      })
    }

    if (onAddressResolved) {
      const postal = detail.address_components?.find((c) => c.types.includes('postal_code'))
      onAddressResolved({ postalCode: postal?.short_name ?? '' })
    }
  }, [enableMapPreview, onPlaceResolved, onAddressResolved])

  const resolveFromAddress = useCallback(async (address: string) => {
    const trimmed = address.trim()
    if (!trimmed) return
    const apiKey = env.VITE_GOOGLE_MAPS_API_KEY
    if (!apiKey) return

    const loaded = await getGooglePlacesServices(apiKey)
    if (!loaded) return

    const maps = window.google?.maps
    if (!maps) return

    // Geocoder 는 googleMapsLoader 싱글톤(services) 재사용 — 호출마다 새 인스턴스 생성 방지
    const geocoder = loaded.geocoder
    const result = await new Promise<google.maps.GeocoderResult | null>((resolve) => {
      geocoder.geocode({ address: trimmed }, (results, status) => {
        if (status === maps.GeocoderStatus.OK && results && results.length > 0) {
          resolve(results[0] ?? null)
          return
        }
        resolve(null)
      })
    })

    if (!result?.geometry?.location) return

    const lat = result.geometry.location.lat()
    const lng = result.geometry.location.lng()
    const region = parseGooglePlaceRegion(result.address_components)

    setSelectedPlacePreview({
      lat,
      lng,
      name: result.formatted_address ?? trimmed,
      address: result.formatted_address ?? trimmed,
    })
    onPlaceResolved?.({
      placeId: result.place_id ?? '',
      latitude: lat,
      longitude: lng,
      country: region.country,
      areaLevel1: region.areaLevel1,
    })
  }, [onPlaceResolved])

  const fetchPredictions = useCallback(
    async (query: string) => {
      const trimmed = query.trim()
      if (!trimmed) {
        setPredictions([])
        setOpen(false)
        return
      }

      const services = await getGooglePlacesServices(env.VITE_GOOGLE_MAPS_API_KEY)
      const places = window.google?.maps?.places
      if (!services || !places) {
        setPredictions([])
        setOpen(false)
        return
      }

      const run = (
        request: google.maps.places.AutocompletionRequest
      ): Promise<google.maps.places.AutocompletePrediction[]> =>
        new Promise((resolve) => {
          services.autocomplete.getPlacePredictions(request, (result, status) => {
            if (status === places.PlacesServiceStatus.OK && result?.length) {
              resolve(result)
              return
            }
            resolve([])
          })
        })

      // country 미지정 시 글로벌 — 해외 장소(예: 나트랑)도 자동완성. 지정 시 해당 국가로 제한.
      const request: google.maps.places.AutocompletionRequest = country
        ? { input: trimmed, componentRestrictions: { country } }
        : { input: trimmed }
      const result = await run(request)
      setPredictions(result)
      setOpen(result.length > 0)
    },
    [country]
  )

  /** 엔터·돋보기: 자동완성 + (지도 미리보기 활성 시) 지오코딩 */
  const runPlaceSearch = useCallback(() => {
    const trimmed = value.trim()
    if (!trimmed) {
      setPredictions([])
      setOpen(false)
      return
    }
    void fetchPredictions(trimmed)
    if (enableMapPreview) void resolveFromAddress(trimmed)
  }, [value, fetchPredictions, resolveFromAddress, enableMapPreview])

  const handleChange = useCallback(
    (nextValue: string) => {
      onChangeValue(nextValue)
      if (debounceTimerRef.current) {
        window.clearTimeout(debounceTimerRef.current)
      }
      if (!nextValue.trim()) {
        setSelectedPlacePreview(null)
        autoResolvedValueRef.current = ''
        setPredictions([])
        setOpen(false)
        onPlaceCleared?.()
        return
      }
      // 상위 폼의 좌표는 타이핑 시 초기화, 지도 미리보기는 엔터/돋보기/목록선택/초기 1회 지오코딩 때만 갱신
      onPlaceCleared?.()
      debounceTimerRef.current = window.setTimeout(() => {
        void fetchPredictions(nextValue)
      }, 150)
    },
    [onChangeValue, onPlaceCleared, fetchPredictions]
  )

  const handleSelect = useCallback((prediction: google.maps.places.AutocompletePrediction) => {
    onChangeValue(prediction.description)
    autoResolvedValueRef.current = prediction.description.trim()
    setPredictions([])
    setOpen(false)
    // 자동완성 항목을 실제로 클릭한 시점에만 호출 — 직접 타이핑(handleChange)에서는 호출되지 않는다.
    onPlaceSelected?.(prediction.place_id)
    // 지도 미리보기(좌표) 또는 우편번호(address_components) 추출이 필요하면 PlaceDetail 호출
    if (enableMapPreview || onAddressResolved) {
      void fetchPlaceDetail(prediction.place_id, prediction.description)
    }
    inputRef.current?.focus()
  }, [fetchPlaceDetail, onChangeValue, enableMapPreview, onAddressResolved, onPlaceSelected])

  // cmdk가 ↑/↓ 이동·아이템 onSelect(Enter/click)를 처리. 여기서는 Esc(닫기)와
  // 후보가 없거나 빈 입력일 때의 Enter(검색 재실행) 폴백만 담당.
  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLInputElement>) => {
      if (e.nativeEvent.isComposing) return
      if (e.key === 'Escape') {
        if (open) {
          e.preventDefault()
          setOpen(false)
        }
        return
      }
      if (e.key === 'Enter') {
        const hasItems = predictions.length > 0
        if (!value.trim() || !hasItems) {
          e.preventDefault()
          runPlaceSearch()
        }
        // hasItems면 cmdk가 highlighted item을 onSelect로 처리
      }
    },
    [open, predictions.length, value, runPlaceSearch]
  )

  const handleFocus = useCallback(() => {
    setIsFocused(true)
    if (predictions.length > 0) setOpen(true)
  }, [predictions.length])

  const handleBlur = useCallback(
    (e: FocusEvent<HTMLInputElement>) => {
      setIsFocused(false)
      onBlur?.(e)
    },
    [onBlur],
  )

  const handleReset = useCallback(() => {
    setSelectedPlacePreview(null)
    autoResolvedValueRef.current = ''
    onChangeValue('')
    setPredictions([])
    setOpen(false)
    onPlaceCleared?.()
    inputRef.current?.focus()
  }, [onChangeValue, onPlaceCleared])

  // 외부 클릭 시 드롭다운 닫기 (blur+setTimeout 대체 — race 제거)
  useEffect(() => {
    if (!open) return
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node
      if (containerRef.current?.contains(target)) return
      setOpen(false)
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [open])

  useEffect(() => {
    onMapPreviewChange?.(selectedPlacePreview != null)
  }, [onMapPreviewChange, selectedPlacePreview])

  useEffect(() => {
    if (!autoResolveFromValue || !enableMapPreview) {
      autoResolveConsumedRef.current = false
      return
    }
    if (autoResolveConsumedRef.current) return
    if (selectedPlacePreview) return
    const trimmed = value.trim()
    if (!trimmed) {
      return
    }
    autoResolveConsumedRef.current = true
    autoResolvedValueRef.current = trimmed
    void resolveFromAddress(trimmed)
  }, [autoResolveFromValue, enableMapPreview, value, selectedPlacePreview, resolveFromAddress])

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) window.clearTimeout(debounceTimerRef.current)
    }
  }, [])

  /** 값이 있을 때 clear 슬롯 유지 — blur 시 DOM 제거로 Tab 포커스가 끊기는 것 방지 (Input과 동일) */
  const reserveClearSlot = value.trim().length > 0
  const clearButtonVisible = reserveClearSlot && isFocused

  return (
    <div
      ref={containerRef}
      className={cn(
        'flex w-full flex-col',
        // 아래 행(예: 도착지)과 동일 z일 때 DOM 순으로 위에 그려져 드롭다운을 가림 — 열린 입력만 상위 레이어로
        open && 'relative z-dropdown',
      )}
    >
      {/* 드롭다운은 인풋만 감싼 `relative` 기준 `top-full` + z로 지도 위에 겹침 */}
      <div className="relative z-10">
        <Command shouldFilter={false} loop className="flex w-full flex-col overflow-visible bg-transparent text-current">
          <div className={cn(inputWrapperVariants({ error }))}>
            <CommandPrimitive.Input
              ref={inputRef}
              value={value}
              onValueChange={handleChange}
              onFocus={handleFocus}
              onBlur={handleBlur}
              onKeyDown={handleKeyDown}
              placeholder={placeholder}
              className={cn(
                inputFieldVariants({ size: 'default' }),
                'pr-[92px]',
                !error && 'group-focus-within/input-wrap:!pr-[91px]',
              )}
            />
            <div className={cn(
              'absolute top-1/2 -translate-y-1/2 right-6 flex items-center gap-2',
              !error && 'group-focus-within/input-wrap:!right-[23px]',
            )}>
              {reserveClearSlot && (
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={handleReset}
                  className={cn(
                    'flex items-center justify-center w-[24px] h-[24px] rounded-full bg-point-gray hover:bg-point-gray/80 transition-colors',
                    !clearButtonVisible && 'invisible pointer-events-none',
                  )}
                  aria-label="입력 지우기"
                  aria-hidden={!clearButtonVisible ? true : undefined}
                  tabIndex={-1}
                >
                  <X className="w-[16px] h-[16px] text-white" />
                </button>
              )}
              <button
                type="button"
                className="flex h-8 w-8 items-center justify-center rounded-md text-gray-4 hover:bg-muted"
                aria-label="장소 검색"
                tabIndex={-1}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => runPlaceSearch()}
              >
                <img src="/images/icons/icon_search_black.svg" alt="search"/>
              </button>
            </div>
          </div>
          {open && predictions.length > 0 && (
            <CommandList className="absolute left-0 right-0 top-full z-dropdown-modal mt-1 max-h-56 overflow-y-auto rounded-md border border-input bg-white p-2 shadow-default">
              {predictions.map((prediction) => (
                <CommandItem
                  key={prediction.place_id}
                  value={prediction.place_id}
                  onSelect={() => handleSelect(prediction)}
                  className="flex w-full items-start gap-3 rounded-md px-3 py-2 text-left cursor-pointer hover:bg-disabled data-[selected=true]:bg-disabled aria-selected:bg-disabled"
                >
                  <img src="/images/common/icon_location.svg" alt="" className="mt-1 h-4 w-4 opacity-60" />
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate text-body-3 text-gray-3">
                      {prediction.structured_formatting.main_text}
                    </span>
                    <span className="truncate text-body-5 text-gray-2">
                      {prediction.structured_formatting.secondary_text ?? prediction.description}
                    </span>
                  </span>
                </CommandItem>
              ))}
            </CommandList>
          )}
        </Command>
      </div>
      {enableMapPreview && selectedPlacePreview && (
        <PlacePreviewCard
          mapWrapperClassName={mapPreviewWrapperClassName ?? ''}
          lat={selectedPlacePreview.lat}
          lng={selectedPlacePreview.lng}
          onReset={handleReset}
        />
      )}
    </div>
  )
}

GooglePlaceInput.displayName = 'GooglePlaceInput'
