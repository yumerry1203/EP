/**
 * GooglePlaceInput 테스트 — cmdk 기반 키보드 네비게이션·ARIA
 * - Places API 자체는 mock. cmdk가 적절한 listbox/option role을 노출하는지 검증.
 * - 검증 범위: predictions 로드 후 ARIA 구조, Escape close, 항목 클릭 선택.
 */
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { useState } from 'react'

import { GooglePlaceInput } from './GooglePlaceInput'

jest.mock('@/shared/lib/googleMapsLoader', () => ({
  ...jest.requireActual('@/shared/lib/googleMapsLoader'),
  ensureGooglePlacesLoaded: jest.fn().mockResolvedValue(undefined),
}))

const PREDICTIONS = [
  {
    place_id: 'p1',
    description: '서울특별시 강남구',
    structured_formatting: { main_text: '강남구', secondary_text: '서울특별시' },
  },
  {
    place_id: 'p2',
    description: '서울특별시 송파구',
    structured_formatting: { main_text: '송파구', secondary_text: '서울특별시' },
  },
] as unknown as google.maps.places.AutocompletePrediction[]

type PredictionCallback = (
  result: google.maps.places.AutocompletePrediction[],
  status: string,
) => void

const setupGoogleMock = () => {
  const win = window as unknown as { google: unknown }
  win.google = {
    maps: {
      places: {
        AutocompleteService: function MockAutocompleteService() {
          return {
            getPlacePredictions: (_req: unknown, cb: PredictionCallback) => {
              cb(PREDICTIONS, 'OK')
            },
          }
        },
        PlacesService: function MockPlacesService() {
          return {
            getDetails: jest.fn(),
          }
        },
        PlacesServiceStatus: { OK: 'OK' },
      },
      // getGooglePlacesServices 싱글톤이 Geocoder 도 생성하므로 mock 필요
      Geocoder: function MockGeocoder() {
        return {
          geocode: (_req: unknown, cb: (results: unknown, status: string) => void) => {
            cb([], 'ZERO_RESULTS')
          },
        }
      },
      GeocoderStatus: { OK: 'OK' },
    },
  }
}

const Wrapper = ({ onChange }: { onChange?: (v: string) => void }) => {
  const [v, setV] = useState('')
  return (
    <GooglePlaceInput
      value={v}
      onChangeValue={(next) => {
        setV(next)
        onChange?.(next)
      }}
      enableMapPreview={false}
    />
  )
}

describe('GooglePlaceInput - 키보드 접근성', () => {
  beforeEach(() => {
    process.env.VITE_GOOGLE_MAPS_API_KEY = 'test-key'
    setupGoogleMock()
    jest.useFakeTimers()
  })

  afterEach(() => {
    jest.useRealTimers()
    delete process.env.VITE_GOOGLE_MAPS_API_KEY
  })

  const typeAndWaitForPredictions = async (input: HTMLElement) => {
    fireEvent.focus(input)
    fireEvent.change(input, { target: { value: '서울' } })
    await act(async () => {
      jest.advanceTimersByTime(250) // debounce 220ms 통과
    })
    await waitFor(() => {
      expect(screen.getByRole('listbox')).toBeInTheDocument()
    })
  }

  it('predictions 로드 시 listbox + option ARIA 노출', async () => {
    render(<Wrapper />)
    const input = screen.getByPlaceholderText(/행사 위치/)
    await typeAndWaitForPredictions(input)

    expect(screen.getByRole('listbox')).toBeInTheDocument()
    expect(screen.getAllByRole('option')).toHaveLength(2)
  })

  it('Escape 누르면 listbox 닫힘', async () => {
    render(<Wrapper />)
    const input = screen.getByPlaceholderText(/행사 위치/)
    await typeAndWaitForPredictions(input)

    fireEvent.keyDown(input, { key: 'Escape' })
    await waitFor(() => {
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    })
  })

  it('blur 후에도 값이 있으면 clear 버튼 DOM이 유지됨', async () => {
    render(<Wrapper />)
    const input = screen.getByPlaceholderText(/행사 위치/)

    fireEvent.focus(input)
    fireEvent.change(input, { target: { value: '서울특별시' } })
    fireEvent.blur(input)

    expect(screen.getByLabelText('입력 지우기')).toBeInTheDocument()
  })

  it('항목 클릭 시 onChangeValue가 prediction.description으로 호출', async () => {
    const onChange = jest.fn()
    render(<Wrapper onChange={onChange} />)
    const input = screen.getByPlaceholderText(/행사 위치/)
    await typeAndWaitForPredictions(input)

    const options = screen.getAllByRole('option')
    fireEvent.click(options[1] as HTMLElement)

    await waitFor(() => {
      expect(onChange).toHaveBeenCalledWith('서울특별시 송파구')
    })
  })
})
