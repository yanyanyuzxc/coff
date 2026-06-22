import { useState } from 'react'
import { Settings, Coins, MapPin, AlertTriangle, Truck } from 'lucide-react'
import { cn } from '@/lib/utils'
import { FundConfigPanel } from '@/components/settings/FundConfigPanel'
import { ServiceRadiusPanel } from '@/components/settings/ServiceRadiusPanel'
import { DosThresholdPanel } from '@/components/settings/DosThresholdPanel'
import { UuEscalationPanel } from '@/components/settings/UuEscalationPanel'

const NAV_ITEMS = [
  { id: 'fund-config', label: '资金分账配置', icon: Coins },
  { id: 'service-radius', label: '服务距离设置', icon: MapPin },
  { id: 'dos-threshold', label: 'DoS 阈值设置', icon: AlertTriangle },
  { id: 'uu-escalation', label: 'UU 配送异常阈值', icon: Truck },
] as const

type NavId = (typeof NAV_ITEMS)[number]['id']

export default function SettingsPage() {
  const [activeNav, setActiveNav] = useState<NavId>('fund-config')

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* 页头 */}
      <div className="flex items-center gap-3 mb-4 flex-shrink-0">
        <Settings className="w-5 h-5 text-primary" />
        <h1 className="text-lg font-semibold text-foreground">设置</h1>
      </div>

      {/* 主体：左侧分类导航 + 右侧面板 */}
      <div className="flex flex-1 gap-4 overflow-hidden">
        {/* 左侧分类导航 */}
        <nav className="w-44 flex-shrink-0 rounded-lg border border-border bg-card p-2 space-y-1 self-start">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveNav(id)}
              className={cn(
                'w-full min-w-0 flex items-center gap-2.5 px-3 py-2 rounded-md text-sm transition-all duration-150',
                activeNav === id
                  ? 'bg-primary/15 text-primary font-medium'
                  : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
              )}
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              <span className="truncate">{label}</span>
            </button>
          ))}
        </nav>

        {/* 右侧内容面板 */}
        <div className="flex-1 overflow-hidden">
          {activeNav === 'fund-config' && <FundConfigPanel />}
          {activeNav === 'service-radius' && <ServiceRadiusPanel />}
          {activeNav === 'dos-threshold' && <DosThresholdPanel />}
          {activeNav === 'uu-escalation' && <UuEscalationPanel />}
        </div>
      </div>
    </div>
  )
}
