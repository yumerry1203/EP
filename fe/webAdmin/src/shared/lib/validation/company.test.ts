/**
 * company.ts — 사업자·회사 폼 검증 스키마 테스트
 */
import {
  businessInfoFormSchema,
  companyFormSchema,
  isBusinessInfoFormReady,
} from './company'

describe('companyFormSchema', () => {
  it('회사 상세 필수 필드가 채워지면 통과한다', () => {
    const result = companyFormSchema.safeParse({
      clientName: '테스트 회사',
      clientNameEnglish: 'testcompany',
      representativeName: '홍길동',
      repTelNo: '02-1234-5678',
      zipCode: '06234',
      addr: '서울시 강남구',
      addrDetail: '10층',
      // 자동완성 선택 신호 — 실제 폼에서는 GooglePlaceInput onPlaceSelected 가 set
      addrPlaceId: 'mock-place-id',
    })
    expect(result.success).toBe(true)
  })

  it('addr 입력했지만 addrPlaceId 없으면 실패한다 (직접 타이핑 차단)', () => {
    const result = companyFormSchema.safeParse({
      clientName: '테스트 회사',
      clientNameEnglish: 'testcompany',
      representativeName: '홍길동',
      repTelNo: '02-1234-5678',
      addr: '서울시 강남구',
      addrPlaceId: '',
    })
    expect(result.success).toBe(false)
  })
})

describe('businessInfoFormSchema', () => {
  it('유효한 사업자 정보면 통과한다', () => {
    const result = businessInfoFormSchema.safeParse({
      bizRegNo: '1234567890',
      companyName: '테스트상호',
      clientNameEnglish: 'testbiz',
      repName: '홍길동',
      startDate: new Date('2020-01-01'),
      repTelNo: '02-1234-5678',
      zipCode: '12345',
      addr: '서울시 강남구 테헤란로 123',
      addrDetail: '10층',
      addrPlaceId: 'mock-place-id',
    })
    expect(result.success).toBe(true)
  })

  it('repTelNo 숫자만(하이픈 없음)도 통과한다', () => {
    const result = businessInfoFormSchema.safeParse({
      bizRegNo: '1234567890',
      companyName: '테스트상호',
      clientNameEnglish: 'testbiz',
      repName: '홍길동',
      startDate: new Date('2020-01-01'),
      repTelNo: '01012345678',
      addr: '서울시 강남구',
      addrPlaceId: 'mock-place-id',
    })
    expect(result.success).toBe(true)
  })

  it('bizRegNo 10자리 미만이면 실패한다', () => {
    const result = businessInfoFormSchema.safeParse({
      bizRegNo: '123',
      companyName: '테스트상호',
      repName: '홍길동',
      startDate: new Date('2020-01-01'),
      repTelNo: '02-1234-5678',
      addr: '서울시 강남구',
    })
    expect(result.success).toBe(false)
  })

  it('startDate 없으면 실패한다', () => {
    const result = businessInfoFormSchema.safeParse({
      bizRegNo: '1234567890',
      companyName: '테스트상호',
      repName: '홍길동',
      startDate: undefined,
      repTelNo: '02-1234-5678',
      addr: '서울시 강남구',
    })
    expect(result.success).toBe(false)
  })
})

describe('isBusinessInfoFormReady', () => {
  const baseFields = {
    companyName: '테스트상호',
    clientNameEnglish: 'testbiz',
    repName: '테스트대표자성명',
    repTelNo: '02-1234-5678',
    addr: '서울시 강남구',
    // [다음] 활성화 조건에 addrPlaceId 포함 — 자동완성 선택을 필수로 강제
    addrPlaceId: 'mock-place-id',
    startDate: new Date(),
  }

  it('필수 필드 모두 입력 시 true', () => {
    expect(
      isBusinessInfoFormReady({
        bizRegNo: '1234567890',
        ...baseFields,
      })
    ).toBe(true)
  })

  it('bizRegNo가 10자리가 아니면 false', () => {
    expect(
      isBusinessInfoFormReady({
        bizRegNo: '123',
        ...baseFields,
      })
    ).toBe(false)
  })

  it('빈 필드가 있으면 false', () => {
    expect(
      isBusinessInfoFormReady({
        bizRegNo: '1234567890',
        companyName: '',
        repName: '테스트대표자성명',
        repTelNo: '02-1234-5678',
        addr: '서울시 강남구',
        startDate: new Date(),
      })
    ).toBe(false)
  })
})
