import { ExternalLink } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'

type PlacePreviewCardProps = {
  lat: number
  lng: number
  onReset: () => void
  /** 지도 래퍼 높이·레이아웃 — 사용처에서 지정 (예: h-[180px]). 지도는 이 영역을 100%로 채움 */
  mapWrapperClassName: string
  className?: string
}

/** 장소 선택 후 표시되는 지도 미리보기 카드 (Google Maps JavaScript API) */
export const PlacePreviewCard = ({
  lat,
  lng,
  onReset,
  mapWrapperClassName,
  className,
}: PlacePreviewCardProps) => {
  const mapDivRef = useRef<HTMLDivElement>(null)
  const mapInstanceRef = useRef<google.maps.Map | null>(null)
  const markerRef = useRef<google.maps.marker.AdvancedMarkerElement | null>(null)
  // 생성 effect가 mapsReady에만 의존하도록 최신 좌표를 ref로 보관 (좌표 변경 시 재생성 방지)
  const latRef = useRef(lat)
  const lngRef = useRef(lng)
  latRef.current = lat
  lngRef.current = lng
  // initialCoordinates로 즉시 마운트될 때 Maps API 가 아직 미로드일 수 있음 — marker 라이브러리 포함 준비되면 true
  const [mapsReady, setMapsReady] = useState(
    () => !!window.google?.maps?.marker?.AdvancedMarkerElement
  )

  useEffect(() => {
    if (mapsReady) return
    const id = setInterval(() => {
      if (window.google?.maps?.marker?.AdvancedMarkerElement) setMapsReady(true)
    }, 50)
    return () => clearInterval(id)
  }, [mapsReady])

  // 지도·마커 생성 (mapsReady 시 1회) + 언마운트 시 해제 (Map/Marker 누수 방지)
  useEffect(() => {
    if (!mapDivRef.current || !mapsReady) return

    const position = { lat: latRef.current, lng: lngRef.current }
    mapInstanceRef.current = new window.google.maps.Map(mapDivRef.current, {
      center: position,
      zoom: 15,
      mapTypeControl: false,
      streetViewControl: false,
      fullscreenControl: false,
      mapId: 'DEMO_MAP_ID',
    })
    markerRef.current = new window.google.maps.marker.AdvancedMarkerElement({
      position,
      map: mapInstanceRef.current,
    })

    return () => {
      if (markerRef.current) {
        markerRef.current.map = null
        markerRef.current = null
      }
      mapInstanceRef.current = null
    }
  }, [mapsReady])

  // 좌표 변경 시 재생성 없이 위치만 갱신
  useEffect(() => {
    if (!mapInstanceRef.current) return
    const position = { lat, lng }
    mapInstanceRef.current.setCenter(position)
    if (markerRef.current) {
      markerRef.current.position = position
    }
  }, [lat, lng])

  return (
    <div className={cn('mt-3 flex flex-col gap-2', className)}>
      <div
        className={cn(
          'relative min-h-0 w-full overflow-hidden rounded-md',
          mapWrapperClassName,
        )}
      >
        <div ref={mapDivRef} className="absolute inset-0 h-full w-full" />
        <button
          type="button"
          title="구글 지도에서 보기"
          className="absolute right-2 top-2 z-10 flex h-8 w-8 items-center justify-center rounded-sm bg-white shadow hover:bg-gray-50"
          onClick={() =>
            window.open(
              `https://maps.google.com/?q=${lat},${lng}`,
              '_blank',
              'noopener,noreferrer',
            )
          }
        >
          <ExternalLink className="h-4 w-4 text-gray-2" />
        </button>
      </div>
      <div className="flex items-center justify-between gap-2">
        <span className="min-w-0">
          <span className="text-body-4 text-gray-4">위도.</span>{' '}
          <span className="text-body-5 text-gray-4">{lat.toFixed(7)}</span>{' '}
          <span className="text-body-4 text-gray-4">경도.</span>{' '}
          <span className="text-body-5 text-gray-4">{lng.toFixed(7)}</span>
        </span>
        <Button type="button" variant="border" size="sm" className="shrink-0" onClick={onReset}>
          주소 초기화
        </Button>
      </div>
    </div>
  )
}

PlacePreviewCard.displayName = 'PlacePreviewCard'
