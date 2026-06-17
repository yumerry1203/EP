/**
 * PlacePreviewCard 테스트
 * - AdvancedMarkerElement 사용 시 mapId 가 Map 생성자에 전달되는지 검증
 * - mapId 없으면 Google Maps 자체 에러 오버레이가 뜨므로 'DEMO_MAP_ID' 필수
 */
import { render } from '@testing-library/react'

import { PlacePreviewCard } from './PlacePreviewCard'

const mockSetCenter = jest.fn()
const mockMapConstructor = jest.fn()
const mockMarkerSetPosition = jest.fn()
const mockMarkerConstructor = jest.fn()

beforeEach(() => {
  jest.clearAllMocks()
  const win = window as unknown as { google: unknown }
  win.google = {
    maps: {
      Map: function MockMap(
        _el: HTMLElement,
        opts: { center: unknown; zoom: number; mapId?: string }
      ) {
        mockMapConstructor(opts)
        return { setCenter: mockSetCenter }
      },
      marker: {
        AdvancedMarkerElement: function MockAdvancedMarker(opts: {
          position: unknown
          map: unknown
        }) {
          mockMarkerConstructor(opts)
          return { position: opts.position, map: opts.map, setPosition: mockMarkerSetPosition }
        },
      },
    },
  }
})

describe('PlacePreviewCard', () => {
  it('Map 생성 시 mapId: DEMO_MAP_ID 가 전달된다', () => {
    render(
      <PlacePreviewCard
        lat={37.5665}
        lng={126.978}
        onReset={jest.fn()}
        mapWrapperClassName="h-[180px]"
      />
    )
    expect(mockMapConstructor).toHaveBeenCalledWith(
      expect.objectContaining({ mapId: 'DEMO_MAP_ID' })
    )
  })

  it('AdvancedMarkerElement 가 생성된다', () => {
    render(
      <PlacePreviewCard
        lat={37.5665}
        lng={126.978}
        onReset={jest.fn()}
        mapWrapperClassName="h-[180px]"
      />
    )
    expect(mockMarkerConstructor).toHaveBeenCalled()
  })
})
