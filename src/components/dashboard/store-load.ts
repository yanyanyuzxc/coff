import { ReverseGeo } from '@/hooks/use-reverse-geocode'
import { StoreMapItem } from '@/hooks/use-dashboard'

// 反查城市后的门店
export type MappedStore = StoreMapItem & ReverseGeo

// ─── 负载等级 ────────────────────────────────────────────────────────────────

export type LoadLevel = 'low' | 'normal' | 'high'

export function normalizeLevel(raw: string): LoadLevel {
  const l = (raw ?? '').toLowerCase()
  if (l === 'high') return 'high'
  if (l === 'normal') return 'normal'
  return 'low'
}

export interface LoadMeta {
  color: string
  label: string
  period: number // effectScatter 涟漪周期（秒）
  size: number // 符号尺寸
}

export function getLoadMeta(level: LoadLevel): LoadMeta {
  switch (level) {
    case 'high':   return { color: '#FF2D2D', label: '高负载', period: 2,   size: 12 }
    case 'normal': return { color: '#7F00FF', label: '正常',   period: 3.2, size: 10 }
    case 'low':    return { color: '#0D7377', label: '低负载', period: 4.5, size: 9  }
  }
}

export const OFFLINE_COLOR = '#555'
