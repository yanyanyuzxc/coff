import { useCallback, useEffect, useMemo, useRef } from 'react'
import * as echarts from 'echarts/core'
import { GeoComponent, TooltipComponent } from 'echarts/components'
import { EffectScatterChart, ScatterChart } from 'echarts/charts'
import { CanvasRenderer } from 'echarts/renderers'
import { FeatureCollection } from '@/hooks/use-city-geo'
import {
  MappedStore,
  LoadLevel,
  normalizeLevel,
  getLoadMeta,
  OFFLINE_COLOR,
} from './store-load'

echarts.use([
  GeoComponent,
  TooltipComponent,
  EffectScatterChart,
  ScatterChart,
  CanvasRenderer,
])

// ─── 类型 ────────────────────────────────────────────────────────────────────

interface StoreMapCanvasProps {
  geo: FeatureCollection
  mapKey: string
  stores: MappedStore[]
  /** 全部城市模式：渲染后按门店像素范围二次取景（避免南海诸岛撑大包围盒导致取景失真） */
  autoFit?: boolean
}

// 中国大陆大致几何中心，作为全部城市模式取景成功前的兜底中心（避免南海诸岛包围盒把地图甩到右上角）
const CHINA_CENTER: [number, number] = [104, 35.8]

// 仅保留落在中国经纬度范围内的有效坐标，排除 (0,0) 等脏数据（否则会把包围盒撑到海上、取景失真）
function hasValidCoord(s: { longitude: number; latitude: number }): boolean {
  const { longitude: lng, latitude: lat } = s
  return (
    Number.isFinite(lng) && Number.isFinite(lat) &&
    lng >= 73 && lng <= 136 && lat >= 3 && lat <= 54
  )
}

interface Bounds {
  minLng: number; maxLng: number; minLat: number; maxLat: number
}

function storeBounds(stores: MappedStore[]): Bounds | null {
  if (stores.length === 0) return null
  let minLng = Infinity, maxLng = -Infinity, minLat = Infinity, maxLat = -Infinity
  for (const s of stores) {
    if (s.longitude < minLng) minLng = s.longitude
    if (s.longitude > maxLng) maxLng = s.longitude
    if (s.latitude < minLat) minLat = s.latitude
    if (s.latitude > maxLat) maxLat = s.latitude
  }
  return { minLng, maxLng, minLat, maxLat }
}

function storeCenter(stores: MappedStore[]): [number, number] | undefined {
  const b = storeBounds(stores)
  if (!b) return undefined
  return [(b.minLng + b.maxLng) / 2, (b.minLat + b.maxLat) / 2]
}

// ─── 地图注册（同一 key 只注册一次） ─────────────────────────────────────────

const registeredMaps = new Set<string>()
function ensureMap(key: string, geo: FeatureCollection) {
  if (!registeredMaps.has(key)) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    echarts.registerMap(key, geo as any)
    registeredMaps.add(key)
  }
}

// ─── Tooltip ─────────────────────────────────────────────────────────────────

function tooltipHtml(store: MappedStore): string {
  const offline = store.status !== 'active'
  const meta = getLoadMeta(normalizeLevel(store.loadLevel))
  const color = offline ? OFFLINE_COLOR : meta.color
  const label = offline ? '离线' : meta.label
  const cityLine = store.cityName
    ? `<div style="font-size:10px;color:#666;margin-top:1px;">${store.cityName}</div>`
    : ''

  const detail = offline
    ? ''
    : `<div style="display:grid;grid-template-columns:auto auto;gap:2px 12px;font-size:10px;color:#9a9a9a;margin-top:6px;">
         <span style="color:#6a6a6a;">当前排队</span><span style="text-align:right;font-family:'JetBrains Mono',monospace;">${store.currentOrderCount} 单</span>
         <span style="color:#6a6a6a;">今日出单</span><span style="text-align:right;font-family:'JetBrains Mono',monospace;">${store.todayOrderCount != null ? store.todayOrderCount + ' 单' : '—'}</span>
       </div>`

  return `
    <div style="background:rgba(15,15,20,0.9);backdrop-filter:blur(10px);border:1px solid rgba(127,0,255,0.25);border-radius:8px;padding:9px 11px;min-width:150px;font-family:'Noto Sans SC',sans-serif;">
      <div style="color:#fff;font-size:12px;font-weight:500;max-width:180px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${store.name}</div>
      ${cityLine}
      <div style="display:flex;align-items:center;gap:6px;font-size:10px;margin-top:5px;">
        <span style="width:6px;height:6px;border-radius:50%;background:${color};display:inline-block;box-shadow:0 0 5px ${color};"></span>
        <span style="color:#999;">${label}</span>
      </div>
      ${detail}
    </div>`
}

// ─── series 构建 ─────────────────────────────────────────────────────────────

interface ScatterDatum {
  name: string
  value: [number, number]
  store: MappedStore
}

function buildSeries(stores: MappedStore[]) {
  const groups: Record<LoadLevel | 'offline', ScatterDatum[]> = {
    high: [], normal: [], low: [], offline: [],
  }
  for (const s of stores) {
    const datum: ScatterDatum = { name: s.name, value: [s.longitude, s.latitude], store: s }
    if (s.status !== 'active') groups.offline.push(datum)
    else groups[normalizeLevel(s.loadLevel)].push(datum)
  }

  const effect = (level: LoadLevel) => {
    const meta = getLoadMeta(level)
    return {
      name: level,
      type: 'effectScatter' as const,
      coordinateSystem: 'geo' as const,
      data: groups[level],
      symbolSize: meta.size,
      rippleEffect: { brushType: 'stroke' as const, scale: 2.8, period: meta.period },
      itemStyle: { color: meta.color, shadowBlur: 8, shadowColor: meta.color },
      zlevel: 2,
    }
  }

  return [
    effect('high'),
    effect('normal'),
    effect('low'),
    {
      name: 'offline',
      type: 'scatter' as const,
      coordinateSystem: 'geo' as const,
      data: groups.offline,
      symbol: 'rect' as const,
      symbolSize: 5,
      itemStyle: { color: OFFLINE_COLOR, opacity: 0.5 },
      zlevel: 1,
    },
  ]
}

function geoOption(mapKey: string, center?: [number, number]) {
  return {
    map: mapKey,
    roam: true,
    scaleLimit: { min: 0.7, max: 24 },
    zoom: 1,
    ...(center ? { center } : {}),
    itemStyle: {
      areaColor: 'rgba(127,0,255,0.03)',
      borderColor: 'rgba(127,0,255,0.28)',
      borderWidth: 1,
      shadowColor: 'rgba(127,0,255,0.45)',
      shadowBlur: 12,
    },
    emphasis: {
      label: { show: false },
      itemStyle: {
        areaColor: 'rgba(127,0,255,0.12)',
        borderColor: 'rgba(127,0,255,0.6)',
      },
    },
    select: { disabled: true },
    label: { show: false },
  }
}

// 渲染后用真实像素范围二次取景：把门店包围盒缩放到视口 ~78%，与投影/包围盒无关。
// 返回是否成功取景（坐标系未就绪或无门店时返回 false，留待下次渲染重试）。
function fitGeoToStores(chart: echarts.ECharts, stores: MappedStore[]): boolean {
  const b = storeBounds(stores)
  if (!b) return false
  const corners: [number, number][] = [
    [b.minLng, b.minLat], [b.maxLng, b.maxLat],
    [b.minLng, b.maxLat], [b.maxLng, b.minLat],
  ]
  const pts = corners
    .map((c) => chart.convertToPixel({ geoIndex: 0 }, c) as [number, number] | undefined)
    .filter((p): p is [number, number] => Array.isArray(p))
  if (pts.length < 2) return false

  let pxMinX = Infinity, pxMaxX = -Infinity, pxMinY = Infinity, pxMaxY = -Infinity
  for (const [x, y] of pts) {
    if (x < pxMinX) pxMinX = x
    if (x > pxMaxX) pxMaxX = x
    if (y < pxMinY) pxMinY = y
    if (y > pxMaxY) pxMaxY = y
  }
  const spanX = Math.max(pxMaxX - pxMinX, 1)
  const spanY = Math.max(pxMaxY - pxMinY, 1)
  const w = chart.getWidth() || 1
  const h = chart.getHeight() || 1
  // convertToPixel 在当前 zoom 下测得，新 zoom = 当前 zoom × 填充系数
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const curZoom = ((chart.getOption() as any).geo?.[0]?.zoom as number) || 1
  const scale = Math.min((w * 0.74) / spanX, (h * 0.74) / spanY)
  const zoom = Math.max(0.8, Math.min(curZoom * scale, 22))

  chart.setOption({
    geo: { center: [(b.minLng + b.maxLng) / 2, (b.minLat + b.maxLat) / 2], zoom },
  })
  return true
}

// ─── 组件 ────────────────────────────────────────────────────────────────────

export function StoreMapCanvas({ geo, mapKey, stores, autoFit }: StoreMapCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<echarts.ECharts | null>(null)
  const prevKeyRef = useRef<string>('')
  const fittedKeyRef = useRef<string>('') // 已成功取景的 mapKey（含非空门店）
  const mapKeyRef = useRef<string>('')
  const autoFitRef = useRef(false)
  const storesRef = useRef<MappedStore[]>([])
  // 过滤无效坐标，避免脏数据污染取景与渲染
  const validStores = useMemo(() => stores.filter(hasValidCoord), [stores])
  storesRef.current = validStores
  mapKeyRef.current = mapKey
  autoFitRef.current = !!autoFit

  // 逐帧重试取景：geo 坐标系就绪（convertToPixel 有效）后才能算准像素范围，
  // 故失败时下一帧重试，直至成功或达上限。成功后记录 fittedKey 不再重复，保留 roam。
  const scheduleFit = useCallback((key: string) => {
    let attempts = 0
    const tick = () => {
      const c = chartRef.current
      if (!c) return
      if (mapKeyRef.current !== key) return // 期间已切换底图
      if (fittedKeyRef.current === key) return // 已取景
      if (storesRef.current.length === 0) return // 暂无门店，待数据到达后由数据 effect 重新调度
      attempts += 1
      if (fitGeoToStores(c, storesRef.current)) {
        fittedKeyRef.current = key
        return
      }
      if (attempts < 40) requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  }, [])

  // init / dispose
  useEffect(() => {
    if (!containerRef.current) return
    const chart = echarts.init(containerRef.current, undefined, { renderer: 'canvas' })
    chartRef.current = chart
    const ro = new ResizeObserver(() => {
      chart.resize()
      // 容器尺寸变化后按新尺寸重新取景（全部城市模式）
      if (autoFitRef.current) {
        fittedKeyRef.current = ''
        scheduleFit(mapKeyRef.current)
      }
    })
    ro.observe(containerRef.current)
    return () => {
      ro.disconnect()
      chart.dispose()
      chartRef.current = null
    }
  }, [scheduleFit])

  // 数据 / 底图更新
  useEffect(() => {
    const chart = chartRef.current
    if (!chart) return
    ensureMap(mapKey, geo)
    const series = buildSeries(validStores)
    const keyChanged = prevKeyRef.current !== mapKey

    if (keyChanged) {
      // 切换底图：整图重建（重置 roam）
      fittedKeyRef.current = ''
      const center = autoFit ? storeCenter(validStores) ?? CHINA_CENTER : undefined
      chart.setOption(
        {
          backgroundColor: 'transparent',
          tooltip: {
            trigger: 'item',
            backgroundColor: 'transparent',
            borderWidth: 0,
            padding: 0,
            extraCssText: 'box-shadow:none;',
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            formatter: (p: any) => (p.data?.store ? tooltipHtml(p.data.store) : ''),
          },
          geo: geoOption(mapKey, center),
          series,
        },
        true
      )
      prevKeyRef.current = mapKey
    } else {
      // 同底图轮询：只更新门店点，保留用户的缩放/平移
      chart.setOption({ series })
    }

    // 全部城市模式：底图可能先于门店数据加载，待有门店且未取景时调度取景
    if (autoFit && validStores.length > 0 && fittedKeyRef.current !== mapKey) {
      scheduleFit(mapKey)
    }
  }, [geo, mapKey, validStores, autoFit, scheduleFit])

  return <div ref={containerRef} className="absolute inset-0" />
}
