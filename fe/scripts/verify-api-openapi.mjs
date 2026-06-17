/**
 * @repo/api 모듈 ↔ Gateway OpenAPI 3.1 스펙 자동 대조
 *
 * 실행 (fe 루트):
 *   pnpm openapi  (fetch+검사 후 package.json 체인이 openapi-typescript 타입 생성까지 수행)
 *
 * 스펙은 항상 네트워크에서 fresh fetch — 캐시(output/.cache-openapi.json)는 spec source 로 읽지 않고,
 * openapi-typescript 체인 핸드오프용으로만 덮어쓴다 (스테일 오탐 방지).
 *
 * 환경 변수:
 *   OPENAPI_URL        — 스펙 URL (기본: https://eventflow-gw-dev.fingate.kr/v3/api-docs)
 *   OPENAPI_SPEC       — 오프라인 폴백: 로컬 JSON 경로 (URL fetch 대신 사용 — 캐시에도 복사해 체인 일치)
 *   OPENAPI_TLS_STRICT=1 — TLS 인증서 엄격 검증 (기본: 끄기, dev GW용)
 *   OPENAPI_FIELD_DIFF_STRICT=1 — 요청 필드 비교 시 OpenAPI 선택 필드도 누락 불허 (기본은 필수만 맞으면 OK, 선택만 더 있으면 openApiOptionalExtrasIgnored)
 *   OPENAPI_SKIP_TYPE_DIFF=1 — 스칼라 종류(string/number/…) 비교 생략 (이름·필수만)
 *
 * 결과:
 *   scripts/output/api-openapi-verify.md
 *   scripts/output/api-openapi-verify.json
 *
 * server-docs 교차검증:
 *   fe/../server-docs/docs-api/biz/ 아래 .html 에서 div|span class="url" 로 Gateway BIZ 접미사
 *   (`/{clientType}/{version}/…` 또는 `/{clientType}/v1/…` 제거)를 추출해 OpenAPI BIZ 접미사 집합과 비교.
 *   문서 폴더가 없으면 스킵 (`report.serverDocsVsOpenApi.skipped`).
 */
import fs from 'node:fs'
import https from 'node:https'
import http from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const REPO_ROOT = path.resolve(__dirname, '..')
const require = createRequire(import.meta.url)
/** pnpm은 종종 typescript를 워크스페이스 루트로 호이스팅한다. */
const resolveTsLib = () => {
  const candidates = [
    path.join(REPO_ROOT, 'packages/api/node_modules/typescript/lib/typescript.js'),
    path.join(REPO_ROOT, 'node_modules/typescript/lib/typescript.js'),
  ]
  for (const p of candidates) {
    if (fs.existsSync(p)) return p
  }
  return null
}
const MODULES_DIR = path.join(REPO_ROOT, 'packages/api/src/modules')
const SERVER_DOCS_BIZ = path.join(REPO_ROOT, '..', 'server-docs', 'docs-api', 'biz')
const OUT_DIR = path.join(__dirname, 'output')
const CACHE_PATH = path.join(OUT_DIR, '.cache-openapi.json')
const DEFAULT_OPENAPI_URL = 'https://eventflow-gw-dev.fingate.kr/v3/api-docs'

/** server-docs HTML — 일부 페이지는 `<span class="url">` */
const SERVER_DOCS_URL_RE = /<(?:div|span) class="url">([^<]+)<\/(?:div|span)>/g

const walkHtmlFiles = (dir) => {
  if (!fs.existsSync(dir)) return []
  const out = []
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name)
    if (ent.isDirectory()) out.push(...walkHtmlFiles(p))
    else if (ent.name.endsWith('.html')) out.push(p)
  }
  return out
}

/** `/{clientType}/{version}/a/b` → `/a/b` */
const serverDocUrlToBizSuffix = (raw) => {
  let s = raw.trim()
  s = s.replace(/^\/{clientType}\/{version}/, '')
  s = s.replace(/^\/{clientType}\/v1/, '')
  if (!s.startsWith('/')) s = `/${s}`
  return s
}

/**
 * @param {Set<string>} openapiBizSet — `/account/getFindId` 형태
 */
const compareServerDocsToOpenApi = (openapiBizSet) => {
  if (process.env.OPENAPI_SKIP_SERVER_DOCS === '1') {
    return { skipped: true, reason: 'OPENAPI_SKIP_SERVER_DOCS=1' }
  }
  if (!fs.existsSync(SERVER_DOCS_BIZ)) {
    return {
      skipped: true,
      reason: `missing: ${path.relative(REPO_ROOT, SERVER_DOCS_BIZ).replace(/\\/g, '/')}`,
    }
  }
  const bySuffix = new Map()
  for (const fp of walkHtmlFiles(SERVER_DOCS_BIZ)) {
    const txt = fs.readFileSync(fp, 'utf8')
    const rel = path.relative(SERVER_DOCS_BIZ, fp).replace(/\\/g, '/')
    let m
    const re = new RegExp(SERVER_DOCS_URL_RE.source, 'g')
    while ((m = re.exec(txt)) !== null) {
      const suf = serverDocUrlToBizSuffix(m[1])
      if (!bySuffix.has(suf)) bySuffix.set(suf, [])
      bySuffix.get(suf).push(rel)
    }
  }
  const docSet = new Set(bySuffix.keys())
  const onlyOpenApi = [...openapiBizSet].filter((x) => !docSet.has(x)).sort()
  const onlyDocs = [...docSet].filter((x) => !openapiBizSet.has(x)).sort()
  return {
    skipped: false,
    docRoot: path.relative(REPO_ROOT, SERVER_DOCS_BIZ).replace(/\\/g, '/'),
    docUrlUniqueCount: docSet.size,
    onlyInOpenApiBiz: onlyOpenApi,
    onlyInServerDocs: onlyDocs.map((suf) => ({
      suffix: suf,
      files: bySuffix.get(suf) ?? [],
    })),
  }
}

const API_CALL_RE =
  /(apiPostSys|apiPostBlob|apiPostFormData|apiPost)(?:<[^>]+>)?\s*\(\s*['"]([^'"]+)['"]/g

const ensureDir = (p) => {
  if (!fs.existsSync(p)) fs.mkdirSync(p, { recursive: true })
}

const downloadSpec = (url, dest) => {
  return new Promise((resolve, reject) => {
    const lib = url.startsWith('https:') ? https : http
    const strict = process.env.OPENAPI_TLS_STRICT === '1'
    const req = lib.get(
      url,
      { rejectUnauthorized: strict },
      (res) => {
        if (res.statusCode && res.statusCode >= 400) {
          reject(new Error(`HTTP ${res.statusCode} ${res.statusMessage || ''}`))
          res.resume()
          return
        }
        const chunks = []
        res.on('data', (c) => chunks.push(c))
        res.on('end', () => {
          try {
            const txt = Buffer.concat(chunks).toString('utf8')
            fs.writeFileSync(dest, txt, 'utf8')
            resolve(JSON.parse(txt))
          } catch (e) {
            reject(e)
          }
        })
      }
    )
    req.on('error', reject)
  })
}

const loadOpenApi = async () => {
  ensureDir(OUT_DIR) // 캐시도 output/ 안에 쓰므로 디렉터리 먼저 보장
  // 오프라인 폴백: 로컬 스펙 JSON 을 명시한 경우만 (네트워크 불가 시). 캐시에도 복사해
  // 체인 2단계(openapi-typescript)가 같은 스펙을 읽도록 일치시킨다.
  if (process.env.OPENAPI_SPEC) {
    const p = path.resolve(process.env.OPENAPI_SPEC)
    const txt = fs.readFileSync(p, 'utf8')
    fs.writeFileSync(CACHE_PATH, txt, 'utf8')
    return JSON.parse(txt)
  }
  // 스펙은 항상 네트워크에서 fresh fetch — 캐시는 spec source 로 읽지 않는다(스테일 오탐 방지).
  // CACHE_PATH 는 openapi-typescript 체인용 write-only 핸드오프일 뿐.
  const url = process.env.OPENAPI_URL || DEFAULT_OPENAPI_URL
  console.error(`[verify-api-openapi] fetching: ${url}`)
  return downloadSpec(url, CACHE_PATH)
}

const normEndpoint = (ep) => {
  const e = ep.trim()
  return e.startsWith('/') ? e : `/${e}`
}

const scanFeCalls = () => {
  /** @type {{ module: string, line: number, helper: string, endpoint: string, kind: 'biz'|'sys' }[]} */
  const calls = []
  const files = fs.readdirSync(MODULES_DIR).filter((f) => f.endsWith('.ts'))
  for (const file of files) {
    const fp = path.join(MODULES_DIR, file)
    const text = fs.readFileSync(fp, 'utf8')
    const re = new RegExp(API_CALL_RE.source, 'g')
    let m
    while ((m = re.exec(text)) !== null) {
      const helper = m[1]
      const kind = helper === 'apiPostSys' ? 'sys' : 'biz'
      const line = text.slice(0, m.index).split(/\r?\n/).length
      calls.push({
        module: file,
        line,
        helper,
        endpoint: normEndpoint(m[2]),
        kind,
      })
    }
  }
  return calls
}

const buildBizPathIndex = (spec) => {
  /** @type {Map<string, { pathTemplate: string, operation: object }>} */
  const map = new Map()
  for (const [pathTemplate, methods] of Object.entries(spec.paths || {})) {
    if (!methods?.post) continue
    const m1 = pathTemplate.match(/^\/\{clientType\}\/\{version\}(\/.*)$/)
    const m2 = pathTemplate.match(/^\/\{clientType\}\/v1(\/.*)$/)
    const suffix = (m1 ?? m2)?.[1] ?? null
    if (suffix) map.set(suffix, { pathTemplate, operation: methods.post })
  }
  return map
}

const listInternalPaths = (spec) => {
  return Object.keys(spec.paths || {}).filter((p) => p.startsWith('/internal/'))
}

const resolveSchemaRef = (spec, schema, seen = new Set()) => {
  if (!schema) return null
  if (schema.$ref) {
    const name = schema.$ref.replace('#/components/schemas/', '')
    if (seen.has(name)) return { $refCircular: name }
    seen.add(name)
    const resolved = spec.components?.schemas?.[name]
    if (!resolved) return { $refMissing: name }
    return resolveSchemaRef(spec, resolved, seen)
  }
  if (schema.allOf?.length) {
    return {
      allOf: schema.allOf.map((s) => resolveSchemaRef(spec, s, new Set(seen))),
    }
  }
  return schema
}

const summarizeType = (spec, sch, depth = 0) => {
  if (depth > 8) return '…'
  if (!sch) return 'unknown'
  if (sch.$refCircular) return `(circular ${sch.$refCircular})`
  if (sch.$refMissing) return `(missing ${sch.$refMissing})`
  if (sch.allOf) {
    return sch.allOf.map((p) => summarizeType(spec, p, depth + 1)).join(' & ')
  }
  if (sch.type === 'array') {
    const it = sch.items ? summarizeType(spec, resolveSchemaRef(spec, sch.items), depth + 1) : 'any'
    return `${it}[]`
  }
  if (sch.type === 'object' && sch.properties) {
    const req = new Set(sch.required || [])
    const keys = Object.keys(sch.properties)
    if (keys.length > 24) {
      return `object{${keys.length} keys}`
    }
    return `object{${keys.map((k) => `${k}${req.has(k) ? '!' : '?'}`).join(', ')}}`
  }
  let t = sch.type || 'any'
  if (sch.format) t += `(${sch.format})`
  if (sch.enum) t += `=${sch.enum.slice(0, 5).join('|')}${sch.enum.length > 5 ? '…' : ''}`
  return String(t)
}

/** OpenAPI resolved schema → coarse kind for TS 비교 */
const openapiScalarKindFromResolved = (r) => {
  if (!r || r.$refMissing || r.$refCircular) return 'unknown'
  if (r.allOf) return 'object'
  if (r.type === 'array') return 'array'
  if (r.type === 'integer' || r.type === 'number') return 'number'
  if (r.type === 'boolean') return 'boolean'
  if (r.type === 'string') return 'string'
  if (r.type === 'object') return 'object'
  return 'unknown'
}

const mergeScalarKindStrings = (a, b) => {
  const x = a || 'unknown'
  const y = b || 'unknown'
  if (x === y) return x
  return [...new Set(`${x}|${y}`.split('|'))].sort().join('|')
}

const kindsCompatible = (openApiKind, tsKind) => {
  const oa = openApiKind || 'unknown'
  const ts = tsKind || 'unknown'
  if (oa === 'unknown' || ts === 'unknown') return true
  const tsParts = new Set(ts.split('|'))
  if (oa === 'number') return tsParts.has('number')
  if (oa === 'string') return tsParts.has('string')
  if (oa === 'boolean') return tsParts.has('boolean')
  if (oa === 'array') return tsParts.has('array')
  if (oa === 'object') return tsParts.has('object')
  return true
}

const requestSummary = (spec, operation) => {
  const rb = operation.requestBody
  if (!rb?.content) return { note: 'no requestBody' }
  const json = rb.content['application/json']
  if (!json?.schema) {
    const keys = Object.keys(rb.content)
    return { note: `content: ${keys.join(', ') || 'empty'}` }
  }
  const resolved = resolveSchemaRef(spec, json.schema)
  const req = []
  if (resolved?.type === 'object' && resolved.properties) {
    const required = new Set(resolved.required || [])
    for (const k of Object.keys(resolved.properties)) {
      const prop = resolved.properties[k]
      if (prop.readOnly === true) continue
      const r = resolveSchemaRef(spec, prop)
      req.push({
        name: k,
        required: required.has(k),
        type: summarizeType(spec, r),
        scalarKind: openapiScalarKindFromResolved(r),
      })
    }
  }
  const schemaName = json.schema.$ref?.split('/').pop()
  return { schemaName, fields: req }
}

const responseSummary = (spec, operation) => {
  const ok = operation.responses?.['200'] || operation.responses?.['201']
  if (!ok?.content) return { note: ok?.description || 'no 200 content' }
  const types = Object.keys(ok.content)
  const json =
    ok.content['application/json'] ||
    ok.content['*/*'] ||
    Object.values(ok.content).find((c) => c?.schema)
  if (json?.schema) {
    const resolved = resolveSchemaRef(spec, json.schema)
    const name = json.schema.$ref?.split('/').pop()
    return { contentTypes: types, schemaName: name, summary: summarizeType(spec, resolved) }
  }
  return { contentTypes: types, note: 'empty response schema' }
}

const HTTP_HELPERS = new Set(['apiPost', 'apiPostSys', 'apiPostBlob', 'apiPostFormData'])

const loadTypeScript = () => {
  const tsLib = resolveTsLib()
  if (!tsLib) {
    console.error('[verify-api-openapi] typescript not found under packages/api or repo root node_modules')
    return null
  }
  try {
    return require(tsLib)
  } catch (e) {
    console.error('[verify-api-openapi] failed to load typescript:', e.message)
    return null
  }
}

const diagHost = (ts, configDir) => {
  return {
    getCanonicalFileName: (f) => f,
    getCurrentDirectory: () => configDir,
    getNewLine: () => '\n',
  }
}

const createApiProgram = (ts) => {
  const configPath = path.join(REPO_ROOT, 'packages/api/tsconfig.json')
  const configDir = path.dirname(configPath)
  const read = ts.readConfigFile(configPath, ts.sys.readFile)
  if (read.error) throw new Error(ts.formatDiagnostic(read.error, diagHost(ts, configDir)))
  const parsed = ts.parseJsonConfigFileContent(read.config, ts.sys, configDir)
  const hardErrors = parsed.errors?.filter((d) => d.category === ts.DiagnosticCategory.Error) ?? []
  if (hardErrors.length) {
    const msg = hardErrors.map((d) => ts.formatDiagnostic(d, diagHost(ts, configDir))).join('\n')
    throw new Error(msg)
  }
  return ts.createProgram({ rootNames: parsed.fileNames, options: parsed.options })
}

const getCalleeName = (node, ts) => {
  if (ts.isIdentifier(node)) return node.text
  if (ts.isPropertyAccessExpression(node) && ts.isIdentifier(node.name)) return node.name.text
  return null
}

const collectHttpCalls = (program, ts) => {
  const out = []
  for (const sf of program.getSourceFiles()) {
    if (sf.isDeclarationFile) continue
    const fn = sf.fileName.replace(/\\/g, '/')
    if (!fn.includes('/packages/api/src/modules/')) continue
    const visit = (node) => {
      if (ts.isCallExpression(node)) {
        const callee = getCalleeName(node.expression, ts)
        if (callee && HTTP_HELPERS.has(callee)) {
          const pathArg = node.arguments[0]
          if (pathArg && ts.isStringLiteralLike(pathArg)) {
            const endpoint = normEndpoint(pathArg.text)
            let bodyIdx = 1
            if (callee === 'apiPostFormData') bodyIdx = 2
            const bodyArg = node.arguments[bodyIdx]
            const pos = node.getStart(sf, false)
            const { line } = ts.getLineAndCharacterOfPosition(sf, pos)
            out.push({
              endpoint,
              module: path.basename(fn),
              line: line + 1,
              helper: callee,
              bodyArg: bodyArg ?? null,
              sourceFile: sf,
            })
          }
        }
      }
      ts.forEachChild(node, visit)
    }
    visit(sf)
  }
  return out
}

const unwrapExpr = (node, ts) => {
  if (ts.isAsExpression(node) || ts.isSatisfiesExpression(node)) return unwrapExpr(node.expression, ts)
  if (ts.isParenthesizedExpression(node)) return unwrapExpr(node.expression, ts)
  return node
}

const normalizeTsScalarKind = (checker, ts, ty) => {
  if (!ty) return 'unknown'
  if (ty.isUnion()) {
    const filtered = ty.types.filter(
      (t) => !(t.flags & (ts.TypeFlags.Undefined | ts.TypeFlags.Null))
    )
    if (filtered.length === 0) return 'unknown'
    if (filtered.length === 1) return normalizeTsScalarKind(checker, ts, filtered[0])
    const parts = [...new Set(filtered.map((t) => normalizeTsScalarKind(checker, ts, t)))].sort()
    return parts.join('|')
  }
  const StringLike =
    ts.TypeFlags.StringLike ?? (ts.TypeFlags.String | ts.TypeFlags.StringLiteral)
  const NumberLike =
    ts.TypeFlags.NumberLike ??
    (ts.TypeFlags.Number | ts.TypeFlags.NumberLiteral | ts.TypeFlags.Enum)
  const BooleanLike =
    ts.TypeFlags.BooleanLike ?? (ts.TypeFlags.Boolean | ts.TypeFlags.BooleanLiteral)
  if (ty.flags & StringLike) return 'string'
  if (ty.flags & NumberLike) return 'number'
  if (ty.flags & BooleanLike) return 'boolean'
  if (typeof checker.isArrayType === 'function' && checker.isArrayType(ty)) return 'array'
  if (ty.getFlags() & ts.TypeFlags.Object) {
    const en = ty.symbol?.escapedName
    if (en === 'Array') return 'array'
    return 'object'
  }
  if (ty.flags & (ts.TypeFlags.Any | ts.TypeFlags.Unknown)) return 'unknown'
  return 'unknown'
}

const propertiesFromObjectType = (checker, ts, objType) => {
  const fields = []
  for (const sym of objType.getProperties()) {
    const name = sym.getName()
    if (name.startsWith('__')) continue
    let optional = !!(sym.getFlags() & ts.SymbolFlags.Optional)
    const decl = sym.getDeclarations()?.[0]
    if (decl) {
      if (ts.isPropertySignature(decl) || ts.isPropertyDeclaration(decl)) {
        optional = !!decl.questionToken || optional
      }
      if (ts.isParameter(decl)) optional = !!decl.questionToken || optional
    }
    const pty = checker.getTypeOfPropertyOfType(objType, name)
    const scalarKind = pty ? normalizeTsScalarKind(checker, ts, pty) : 'unknown'
    fields.push({ name, optional, scalarKind })
  }
  return fields
}

const typeToFields = (checker, ts, ty) => {
  const typeString = checker.typeToString(ty, undefined, ts.TypeFormatFlags.NoTruncation)
  if (ty.isUnion()) {
    const map = new Map()
    for (const ut of ty.types) {
      const a = checker.getApparentType(ut)
      if (!(a.getFlags() & ts.TypeFlags.Object)) continue
      for (const f of propertiesFromObjectType(checker, ts, a)) {
        if (!map.has(f.name)) {
          map.set(f.name, { optional: f.optional, scalarKind: f.scalarKind })
        } else {
          const cur = map.get(f.name)
          cur.optional = cur.optional && f.optional
          cur.scalarKind = mergeScalarKindStrings(cur.scalarKind, f.scalarKind)
        }
      }
    }
    if (map.size === 0) return { kind: 'non-object', fields: [], typeString }
    return {
      kind: 'object',
      fields: [...map.entries()]
        .map(([name, v]) => ({ name, optional: v.optional, scalarKind: v.scalarKind }))
        .sort((a, b) => a.name.localeCompare(b.name)),
      typeString,
    }
  }
  if (ty.isIntersection()) {
    // 인터섹션(`A & B`, `Omit<…> & {…}`): TypeFlags.Intersection 은 Object 플래그가 없어
    // 아래 getApparentType 분기에서 'non-object' 로 조용히 탈락한다(검증 사각지대).
    // 체커가 병합한 프로퍼티 집합을 직접 추출 — 교차 멤버 필드·optionality 병합 규칙은 TS가 계산.
    const merged = propertiesFromObjectType(checker, ts, ty)
    if (merged.length > 0) {
      return {
        kind: 'object',
        fields: merged.sort((a, b) => a.name.localeCompare(b.name)),
        typeString,
      }
    }
  }
  const app = checker.getApparentType(ty)
  if (!(app.getFlags() & ts.TypeFlags.Object)) {
    return { kind: 'non-object', fields: [], typeString }
  }
  return { kind: 'object', fields: propertiesFromObjectType(checker, ts, app), typeString }
}

const analyzeBodyType = (checker, ts, bodyArg) => {
  if (!bodyArg) return { kind: 'no-arg', fields: [], typeString: null }
  const expr = unwrapExpr(bodyArg, ts)
  if (ts.isObjectLiteralExpression(expr) && expr.properties.length === 0) {
    return { kind: 'empty-literal', fields: [], typeString: '{}' }
  }
  return typeToFields(checker, ts, checker.getTypeAtLocation(expr))
}

const mergeTsFields = (fieldLists) => {
  const map = new Map()
  for (const fields of fieldLists) {
    for (const f of fields) {
      const sk = f.scalarKind || 'unknown'
      if (!map.has(f.name)) {
        map.set(f.name, { optional: f.optional, scalarKind: sk })
      } else {
        const cur = map.get(f.name)
        cur.optional = cur.optional && f.optional
        cur.scalarKind = mergeScalarKindStrings(cur.scalarKind, sk)
      }
    }
  }
  return [...map.entries()]
    .map(([name, v]) => ({ name, optional: v.optional, scalarKind: v.scalarKind }))
    .sort((a, b) => a.name.localeCompare(b.name))
}

const buildEndpointTsMap = (program, ts) => {
  const checker = program.getTypeChecker()
  const calls = collectHttpCalls(program, ts)
  const byEp = new Map()
  for (const c of calls) {
    if (!byEp.has(c.endpoint)) byEp.set(c.endpoint, [])
    byEp.get(c.endpoint).push(c)
  }
  const out = new Map()
  for (const [endpoint, list] of byEp) {
    const withBody = list.filter((x) => x.bodyArg != null)
    const analyses = withBody.map((x) => analyzeBodyType(checker, ts, x.bodyArg))
    const mergedFields = analyses.length ? mergeTsFields(analyses.map((a) => a.fields)) : []
    const primary = analyses.find((a) => a.fields.length > 0) || analyses[0] || {
      kind: 'no-arg',
      fields: [],
      typeString: null,
    }
    out.set(endpoint, {
      feRefs: [...new Set(list.map((l) => `${l.module}:${l.line}:${l.helper}`))],
      tsKind: primary.kind,
      tsTypeString: primary.typeString,
      tsFields: mergedFields,
    })
  }
  return out
}

/**
 * FE 의도 요청 필드 화이트리스트 — 서버는 수용하지만 Gateway 자동생성 OpenAPI VO(및 일부 server-docs
 * 페이지)가 노출하지 않는 필드. 근거가 확인된 항목만 OpenAPI 쪽 필드에 보강해 교차검증 false-positive 를 제거한다.
 * (근거 없는 임의 보강 금지 — 신규 추가 시 server-docs/소비처 근거를 주석에 남길 것)
 *
 * - `/event/transport/updateEventTransport` → `eventTransportNo`(갱신 PK):
 *     OpenAPI 가 PK 를 readOnly 로 빼는 스키마 대비(현재 스펙은 required 로 노출 → 보강이 no-op).
 * - `/client/manage/updateClient` → `serviceStatus`(선택, OWNER 전용):
 *     server-docs `client/clientManageController.html` §updateClient 요청 필드표에 명시.
 *     구 `updateServiceStatus` 책임을 흡수. OpenAPI `ClientManageUpdateRequestV1` VO 만 미노출.
 */
const FE_INTENTIONAL_REQUEST_FIELDS = {
  '/event/transport/updateEventTransport': [
    { name: 'eventTransportNo', required: true, type: 'integer(int64)', scalarKind: 'number' },
  ],
  '/client/manage/updateClient': [
    { name: 'serviceStatus', required: false, type: 'string', scalarKind: 'string' },
  ],
}

const augmentOpenApiRequestFieldsForDiff = (endpoint, fields) => {
  const list = fields || []
  const extras = FE_INTENTIONAL_REQUEST_FIELDS[endpoint]
  if (!extras) return list
  const present = new Set(list.map((f) => f.name))
  const additions = extras.filter((e) => !present.has(e.name))
  return additions.length ? [...list, ...additions] : list
}

const diffOpenApiAndTs = (openapiFields, tsFields) => {
  const oList = openapiFields || []
  const tList = tsFields || []
  const baseOk = {
    status: 'ok',
    onlyInOpenApi: [],
    onlyInTs: [],
    requiredInOpenApiButOptionalInTs: [],
    typeMismatches: [],
  }
  if (oList.length === 0 && tList.length === 0) return baseOk

  const skipType = process.env.OPENAPI_SKIP_TYPE_DIFF === '1'

  const oNames = new Set(oList.map((f) => f.name))
  const tNames = new Set(tList.map((f) => f.name))
  let onlyInOpenApi = [...oNames].filter((x) => !tNames.has(x)).sort()
  const onlyInTs = [...tNames].filter((x) => !oNames.has(x)).sort()
  const requiredOpenApi = new Set(oList.filter((f) => f.required).map((f) => f.name))
  const optionalTs = new Set(tList.filter((f) => f.optional).map((f) => f.name))
  let requiredInOpenApiButOptionalInTs = [...requiredOpenApi].filter((n) => optionalTs.has(n)).sort()

  /** @type {{ name: string, openApiKind: string, tsKind: string }[]} */
  let typeMismatches = []
  if (!skipType) {
    for (const n of oNames) {
      if (!tNames.has(n)) continue
      const oa = oList.find((f) => f.name === n)
      const tf = tList.find((f) => f.name === n)
      const oaK = oa?.scalarKind ?? 'unknown'
      const tsK = tf?.scalarKind ?? 'unknown'
      if (!kindsCompatible(oaK, tsK)) {
        typeMismatches.push({ name: n, openApiKind: oaK, tsKind: tsK })
      }
    }
    typeMismatches.sort((a, b) => a.name.localeCompare(b.name))
  }

  let status =
    onlyInOpenApi.length ||
    onlyInTs.length ||
    requiredInOpenApiButOptionalInTs.length ||
    typeMismatches.length
      ? 'mismatch'
      : 'ok'

  if (
    process.env.OPENAPI_FIELD_DIFF_STRICT !== '1' &&
    status === 'mismatch' &&
    typeMismatches.length === 0 &&
    onlyInTs.length === 0 &&
    requiredInOpenApiButOptionalInTs.length === 0 &&
    onlyInOpenApi.length > 0
  ) {
    const requiredNames = new Set(oList.filter((f) => f.required).map((f) => f.name))
    const onlyOptionalExtras = onlyInOpenApi.every((n) => !requiredNames.has(n))
    if (onlyOptionalExtras) {
      status = 'ok'
      requiredInOpenApiButOptionalInTs = []
      return {
        status: 'ok',
        onlyInOpenApi: [],
        onlyInTs: [],
        requiredInOpenApiButOptionalInTs: [],
        typeMismatches: [],
        openApiOptionalExtrasIgnored: onlyInOpenApi,
      }
    }
  }

  /**
   * 게이트웨이가 VO 전체를 요청 스키마로 노출해 `required`·속성이 과하게 잡히는 경우가 있다.
   * TS가 보내는 필드명이 모두 OpenAPI properties에 있고, TS 전용 필드가 없으며,
   * 교차 필드 스칼라 종류가 맞으면 정합 OK로 본다(OpenAPI-only 속성·교차 optional 불일치 무시).
   */
  if (
    process.env.OPENAPI_FIELD_DIFF_STRICT !== '1' &&
    status === 'mismatch' &&
    typeMismatches.length === 0 &&
    onlyInTs.length === 0 &&
    tList.length > 0 &&
    tList.every((f) => oNames.has(f.name))
  ) {
    return {
      status: 'ok',
      onlyInOpenApi: [],
      onlyInTs: [],
      requiredInOpenApiButOptionalInTs: [],
      typeMismatches: [],
      openApiSubsetWireIgnored: onlyInOpenApi,
      openApiSubsetWireOptionalMismatchIgnored: requiredInOpenApiButOptionalInTs,
    }
  }

  return { status, onlyInOpenApi, onlyInTs, requiredInOpenApiButOptionalInTs, typeMismatches }
}

const main = async () => {
  const spec = await loadOpenApi()
  const bizIndex = buildBizPathIndex(spec)
  const internalPaths = listInternalPaths(spec)
  const feCalls = scanFeCalls()

  const feBiz = feCalls.filter((c) => c.kind === 'biz')
  const feSys = feCalls.filter((c) => c.kind === 'sys')

  const feBizSet = new Set(feBiz.map((c) => c.endpoint))
  const openapiBizSet = new Set(bizIndex.keys())

  const onlyFe = [...feBizSet].filter((e) => !openapiBizSet.has(e))
  const onlyOpenapi = [...openapiBizSet].filter((e) => !feBizSet.has(e))

  const matched = [...feBizSet].filter((e) => openapiBizSet.has(e)).sort()

  const byEndpoint = {}
  for (const c of feCalls) {
    if (!byEndpoint[c.endpoint]) byEndpoint[c.endpoint] = []
    byEndpoint[c.endpoint].push(`${c.module}:${c.line}:${c.helper}`)
  }

  const details = []
  for (const suffix of matched) {
    const { pathTemplate, operation } = bizIndex.get(suffix)
    details.push({
      endpoint: suffix,
      openApiPath: pathTemplate,
      operationId: operation.operationId || null,
      summary: operation.summary || null,
      feRefs: byEndpoint[suffix] || [],
      request: requestSummary(spec, operation),
      response: responseSummary(spec, operation),
    })
  }

  const serverDocsVsOpenApi = compareServerDocsToOpenApi(openapiBizSet)

  const report = {
    generatedAt: new Date().toISOString(),
    serverDocsVsOpenApi,
    openApi: {
      title: spec.info?.title,
      version: spec.info?.version,
      bizPathCount: openapiBizSet.size,
      internalPathCount: internalPaths.length,
    },
    fe: {
      moduleDir: path.relative(REPO_ROOT, MODULES_DIR).replace(/\\/g, '/'),
      bizCallCount: feBiz.length,
      sysCallCount: feSys.length,
      uniqueBizEndpoints: feBizSet.size,
    },
    diff: {
      matchedCount: matched.length,
      onlyFeBizCount: onlyFe.length,
      onlyOpenApiBizCount: onlyOpenapi.length,
      onlyFeBiz: onlyFe.sort(),
      onlyOpenApiBiz: onlyOpenapi.sort(),
    },
    sysCalls: feSys.map((c) => ({ ...c })),
    internalOpenApiPaths: internalPaths,
    matchedDetails: details,
    tsFieldAnalysis: null,
  }

  const tsAnalysis = {
    enabled: false,
    errors: [],
    mismatchCount: 0,
    okCount: 0,
    skippedCount: 0,
    typeMismatchEndpoints: 0,
    typeMismatchFields: 0,
  }
  const tsMod = loadTypeScript()
  if (tsMod) {
    try {
      const program = createApiProgram(tsMod)
      const endpointTs = buildEndpointTsMap(program, tsMod)
      tsAnalysis.enabled = true
      for (const d of details) {
        const ti = endpointTs.get(d.endpoint)
        d.tsRequest = ti
          ? {
              tsKind: ti.tsKind,
              tsTypeString: ti.tsTypeString,
              tsFieldCount: ti.tsFields.length,
              tsFields: ti.tsFields,
              feRefsTs: ti.feRefs,
            }
          : null

        const hasOpenApiFields = (d.request.fields?.length ?? 0) > 0
        if (!hasOpenApiFields) {
          d.fieldDiff = { status: 'skipped', reason: d.request.note || 'no OpenAPI JSON fields' }
          tsAnalysis.skippedCount++
          continue
        }
        if (!ti) {
          d.fieldDiff = { status: 'skipped', reason: 'TS: no matching call in modules' }
          tsAnalysis.skippedCount++
          continue
        }
        if (ti.tsKind === 'non-object' && ti.tsFields.length === 0) {
          d.fieldDiff = {
            status: 'skipped',
            reason: `TS non-object: ${ti.tsTypeString || 'unknown'}`,
          }
          tsAnalysis.skippedCount++
          continue
        }
        d.fieldDiff = diffOpenApiAndTs(
          augmentOpenApiRequestFieldsForDiff(d.endpoint, d.request.fields),
          ti.tsFields,
        )
        if (d.fieldDiff.status === 'mismatch') tsAnalysis.mismatchCount++
        else if (d.fieldDiff.status === 'ok') tsAnalysis.okCount++
        const tm = d.fieldDiff.typeMismatches?.length ?? 0
        if (tm > 0) {
          tsAnalysis.typeMismatchEndpoints++
          tsAnalysis.typeMismatchFields += tm
        }
      }
      report.tsFieldAnalysis = tsAnalysis
    } catch (e) {
      const msg = String(e.message || e)
      tsAnalysis.errors.push(msg)
      report.tsFieldAnalysis = tsAnalysis
      console.error('[verify-api-openapi] TS field analysis failed:', msg)
    }
  } else {
    report.tsFieldAnalysis = { ...tsAnalysis, enabled: false, errors: ['typescript not loaded'] }
  }

  ensureDir(OUT_DIR)
  const jsonPath = path.join(OUT_DIR, 'api-openapi-verify.json')
  fs.writeFileSync(jsonPath, JSON.stringify(report, null, 2), 'utf8')

  const md = []
  md.push(`# @repo/api ↔ OpenAPI 자동 대조`)
  md.push(``)
  const sdc = report.serverDocsVsOpenApi
  if (sdc?.skipped) {
    md.push(`- **server-docs ↔ OpenAPI**: 스킵 — ${sdc.reason}`)
  } else {
    md.push(
      `- **server-docs ↔ OpenAPI** (\`${sdc.docRoot}\`): HTML 고유 URL **${sdc.docUrlUniqueCount}** · OpenAPI BIZ **${report.openApi.bizPathCount}** · OpenAPI에만 있음 **${sdc.onlyInOpenApiBiz.length}** · server-docs에만 있음 **${sdc.onlyInServerDocs.length}**`
    )
  }
  md.push(`- 생성: ${report.generatedAt}`)
  md.push(`- OpenAPI: **${report.openApi.title || '?'}** (${report.openApi.version || '?'})`)
  md.push(`- Gateway BIZ 경로 수: **${report.openApi.bizPathCount}** / Internal: ${report.openApi.internalPathCount}`)
  md.push(`- FE 모듈(고유 BIZ 엔드포인트): **${report.fe.uniqueBizEndpoints}** / 호출 수: ${report.fe.bizCallCount}`)
  md.push(`- **교집합(경로 일치)**: ${report.diff.matchedCount}`)
  md.push(`- **FE에만 있음(OpenAPI BIZ에 없음)**: ${report.diff.onlyFeBizCount}`)
  md.push(`- **OpenAPI BIZ에만 있음(FE 미호출)**: ${report.diff.onlyOpenApiBizCount}`)
  md.push(`- **apiPostSys 호출**: ${report.fe.sysCallCount} (본 스펙 v3/api-docs에 \`/sys/...\` 경로 없음 → 별도 게이트웨이/문서일 수 있음)`)
  const ta = report.tsFieldAnalysis
  if (ta?.enabled) {
    md.push(
      `- **TS 요청 타입 vs OpenAPI 필드**: ok **${ta.okCount}** / mismatch **${ta.mismatchCount}** / skipped **${ta.skippedCount}**`
    )
    if (process.env.OPENAPI_SKIP_TYPE_DIFF !== '1') {
      md.push(
        `- **스칼라 종류 불일치**(공통 이름인데 string↔number 등): 엔드포인트 **${ta.typeMismatchEndpoints}**건 / 필드 **${ta.typeMismatchFields}**건`
      )
    }
  } else if (ta?.errors?.length) {
    md.push(`- **TS 필드 분석**: 비활성 — ${ta.errors.join('; ')}`)
  }
  md.push(``)
  if (sdc && !sdc.skipped) {
    md.push(`## 1. server-docs ↔ OpenAPI (경로 접미사)`)
    md.push(``)
    md.push(`> HTML \`class="url"\` 블록에서 BIZ 접미사를 추출한 집합과 OpenAPI \`POST /{clientType}/{version}/…\` 접미사를 비교.`)
    md.push(``)
    md.push(`### OpenAPI에만 있음 (HTML 미기재)`)
    md.push(``)
    if (sdc.onlyInOpenApiBiz.length === 0) md.push(`- (없음)`)
    else sdc.onlyInOpenApiBiz.forEach((p) => md.push(`- \`${p}\``))
    md.push(``)
    md.push(`### server-docs에만 있음 (OpenAPI BIZ POST에 없음)`)
    md.push(``)
    if (sdc.onlyInServerDocs.length === 0) md.push(`- (없음)`)
    else {
      for (const row of sdc.onlyInServerDocs) {
        md.push(`- \`${row.suffix}\` — ${row.files.join(', ')}`)
      }
    }
    md.push(``)
  }
  md.push(`## ${sdc && !sdc.skipped ? '2' : '1'}. FE 전용 BIZ 경로 (스펙에 없음)`)
  md.push(``)
  if (report.diff.onlyFeBiz.length === 0) md.push(`- (없음)`)
  else report.diff.onlyFeBiz.forEach((p) => md.push(`- \`${p}\``))
  md.push(``)
  md.push(`## ${sdc && !sdc.skipped ? '3' : '2'}. OpenAPI BIZ 전용 경로 (FE @repo/api 미사용)`)
  md.push(``)
  md.push(`> CI/리뷰 시 전체 목록은 \`api-openapi-verify.json\` 의 \`diff.onlyOpenApiBiz\` 참고.`)
  md.push(``)
  const show = report.diff.onlyOpenApiBiz.slice(0, 80)
  if (show.length === 0) md.push(`- (없음)`)
  else show.forEach((p) => md.push(`- \`${p}\``))
  if (report.diff.onlyOpenApiBiz.length > show.length) {
    md.push(`- … 외 **${report.diff.onlyOpenApiBiz.length - show.length}**건`)
  }
  md.push(``)
  md.push(`## ${sdc && !sdc.skipped ? '4' : '3'}. apiPostSys (시스템 공통)`)
  md.push(``)
  if (report.sysCalls.length === 0) md.push(`- (없음)`)
  else
    report.sysCalls.forEach((c) =>
      md.push(`- \`${c.endpoint}\` — ${c.module}:${c.line} (\`${c.helper}\`)`)
    )
  md.push(``)
  md.push(`## ${sdc && !sdc.skipped ? '5' : '4'}. 매칭된 엔드포인트 요약`)
  md.push(``)
  md.push(
    `> OpenAPI 요청 필드는 **readOnly** 제외. **§${sdc && !sdc.skipped ? '6' : '5'}** 에 TS \`export interface\` 기반 프로퍼티와 이름 불일치 목록. 전체는 \`api-openapi-verify.json\` 의 \`matchedDetails[].fieldDiff\`.`
  )
  md.push(``)
  md.push(`| POST | operationId | Request schema | writable fields | Response | FE |`)
  md.push(`|------|-------------|----------------|-----------------|----------|-----|`)
  for (const d of details) {
    const nReq = d.request.fields?.length ?? '—'
    const res = d.response.schemaName
      ? `${d.response.schemaName}`
      : d.response.note || (d.response.contentTypes || []).join(', ') || '—'
    const op = d.operationId || '—'
    const rs = d.request.schemaName || '—'
    const fe = d.feRefs.map((x) => x.replace(/`/g, '')).join('<br>')
    md.push(
      `| \`${d.endpoint}\` | ${op} | ${rs} | ${nReq} | ${String(res).replace(/\|/g, '\\|')} | ${fe} |`
    )
  }
  md.push(``)

  md.push(`## ${sdc && !sdc.skipped ? '6' : '5'}. OpenAPI ↔ TS 요청 프로퍼티 불일치 (이름 기준)`)
  md.push(``)
  md.push(
    `> \`packages/api\` 모듈에서 \`apiPost*\` 요청 본문 타입을 읽어 **필드명·필수·스칼라 종류**(string/number/boolean/array/object)를 OpenAPI와 비교. (\`OPENAPI_SKIP_TYPE_DIFF=1\` 이면 종류 비교 생략)`
  )
  md.push(``)
  const bad = details.filter((d) => d.fieldDiff?.status === 'mismatch')
  if (!ta?.enabled) {
    md.push(`- (TS 분석 비활성)`)
  } else if (bad.length === 0) {
    md.push(`- **불일치 없음** (비교 대상에서 제외한 건은 skipped).`)
  } else {
    md.push(`- 총 **${bad.length}**건 — 아래만 발췌, 나머지는 JSON.`)
    md.push(``)
    for (const d of bad.slice(0, 40)) {
      const fd = d.fieldDiff
      md.push(`### \`${d.endpoint}\``)
      if (d.tsRequest?.tsTypeString) md.push(`- TS 타입: \`${d.tsRequest.tsTypeString.replace(/`/g, "'")}\``)
      if (fd.onlyInOpenApi?.length) md.push(`- OpenAPI에만 있음: ${fd.onlyInOpenApi.map((x) => `\`${x}\``).join(', ')}`)
      if (fd.onlyInTs?.length) md.push(`- TS에만 있음: ${fd.onlyInTs.map((x) => `\`${x}\``).join(', ')}`)
      if (fd.requiredInOpenApiButOptionalInTs?.length) {
        md.push(
          `- 스펙 **필수**인데 TS에서 **optional**: ${fd.requiredInOpenApiButOptionalInTs.map((x) => `\`${x}\``).join(', ')}`
        )
      }
      if (fd.typeMismatches?.length) {
        md.push(
          `- **스칼라 종류 불일치**: ${fd.typeMismatches.map((x) => `\`${x.name}\` (OpenAPI \`${x.openApiKind}\` vs TS \`${x.tsKind}\`)`).join(', ')}`
        )
      }
      md.push(``)
    }
    if (bad.length > 40) md.push(`… 외 **${bad.length - 40}**건 — \`matchedDetails\` 검색.\``)
  }
  md.push(``)

  const mdPath = path.join(OUT_DIR, 'api-openapi-verify.md')
  fs.writeFileSync(mdPath, md.join('\n'), 'utf8')

  console.log(`[verify-api-openapi] wrote:`)
  console.log(`  ${path.relative(REPO_ROOT, jsonPath)}`)
  console.log(`  ${path.relative(REPO_ROOT, mdPath)}`)
  const t = report.tsFieldAnalysis
  const tsLine =
    t?.enabled === true
      ? ` tsFields: ok=${t.okCount} mismatch=${t.mismatchCount} skipped=${t.skippedCount}` +
        (process.env.OPENAPI_SKIP_TYPE_DIFF === '1'
          ? ''
          : ` typeMismatch=${t.typeMismatchFields}@${t.typeMismatchEndpoints}eps`)
      : ''
  const sd = report.serverDocsVsOpenApi
  const sdLine =
    sd?.skipped === true
      ? ` serverDocs=skipped`
      : ` serverDocsΔ=oa+${sd.onlyInOpenApiBiz.length}/doc+${sd.onlyInServerDocs.length}`
  console.log(
    `[verify-api-openapi] summary: matched=${matched.length} onlyFe=${onlyFe.length} onlyOpenApi=${onlyOpenapi.length} sysCalls=${feSys.length}${tsLine}${sdLine}`
  )
}

await main()
