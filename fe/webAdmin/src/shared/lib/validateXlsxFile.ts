export const XLSX_VALIDATION_ERROR = '업로드 양식이 아닙니다. 다시 확인해 주세요.'

/** .xlsx 파일 여부 검증. 에러면 메시지 반환, 정상이면 undefined */
export const validateXlsxFile = (file: File): string | undefined =>
  /\.xlsx$/i.test(file.name) ? undefined : XLSX_VALIDATION_ERROR
