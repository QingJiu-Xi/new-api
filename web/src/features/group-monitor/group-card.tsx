/*
Copyright (C) 2023-2026 QuantumNous

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU Affero General Public License as
published by the Free Software Foundation, either version 3 of the
License, or (at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
GNU Affero General Public License for more details.

You should have received a copy of the GNU Affero General Public License
along with this program. If not, see <https://www.gnu.org/licenses/>.

For commercial licensing, please contact support@quantumnous.com
*/
import { ServerStack01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useTranslation } from 'react-i18next'

import { StatusBadge } from '@/components/status-badge'
import { Card } from '@/components/ui/card'
import { IconBadge } from '@/components/ui/icon-badge'
import { GroupRatioBadge } from '@/features/keys/components/auto-group-visuals'
import {
  formatLatency,
  formatThroughput,
  formatUptimePct,
  getSuccessRateDotClass,
} from '@/features/performance-metrics/lib/format'
import { toIntlLocale } from '@/i18n/languages'
import { cn } from '@/lib/utils'

import { groupStatus } from './status'
import type { GroupHealth } from './types'

export function GroupCard(props: {
  group: GroupHealth
  end: number
  list: boolean
}) {
  const { t, i18n } = useTranslation()
  const locale = toIntlLocale(i18n.resolvedLanguage || i18n.language)
  const { group, end, list } = props
  const status = groupStatus(group, end)
  const labels = {
    neutral: t('No traffic this hour'),
    pending: t('Waiting for channel check'),
    danger: t('All requests failed this hour'),
    warning: t('Degraded'),
    success: t('Healthy'),
  }
  const modelNames = group.models?.join(' · ')
  const rates = new Map(
    group.recent?.map((point) => [point.ts, point.success_rate])
  )
  const date = new Intl.DateTimeFormat(locale, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
  const history = t('Last 48 hours')
  const metrics = [
    [t('Success rate'), formatUptimePct(group.success_rate ?? Number.NaN)],
    [t('First token'), formatLatency(group.avg_ttft_ms)],
    [t('Throughput'), formatThroughput(group.avg_tps ?? 0)],
  ]
  return (
    <Card
      className={cn(
        'min-w-0 gap-4 rounded-2xl border p-4 shadow-sm dark:border-white/10 dark:bg-linear-to-br dark:from-[#102431] dark:to-[#0e1626] dark:to-60%',
        list && 'lg:grid lg:grid-cols-3 lg:items-center'
      )}
    >
      <div className='flex min-w-0 items-center gap-2.5'>
        <IconBadge
          tone='success'
          size='lg'
          className='bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
        >
          <HugeiconsIcon icon={ServerStack01Icon} />
        </IconBadge>
        <div className='min-w-0 flex-1'>
          <h2 className='truncate text-base font-bold' title={group.group}>
            {group.group}
          </h2>
          <p
            className='text-muted-foreground truncate font-mono text-xs'
            title={modelNames}
          >
            {modelNames || t('No data')}
          </p>
        </div>
        <GroupRatioBadge ratio={group.ratio} />
      </div>
      <div className='min-w-0 space-y-3'>
        <StatusBadge
          label={labels[status]}
          variant={status === 'pending' ? 'neutral' : status}
          copyable={false}
          className='max-w-full rounded-full px-2 text-xs'
        />
        {group.probe_channels ? (
          <p className='text-muted-foreground text-xs'>
            {t('Channels')} {group.healthy_probe_channels ?? 0}/
            {group.probe_channels}
            {group.probe_response_ms
              ? ` · ${t('Response time: {{duration}}', {
                  duration: formatLatency(group.probe_response_ms),
                })}`
              : ''}
          </p>
        ) : null}
        <dl className='bg-muted/30 grid grid-cols-3 divide-x rounded-xl border py-3 dark:bg-slate-950/40'>
          {metrics.map(([key, value]) => (
            <div key={key} className='min-w-0 px-2.5'>
              <dt className='text-muted-foreground text-xs wrap-anywhere'>
                {key}
              </dt>
              <dd className='mt-1 text-sm font-semibold wrap-anywhere tabular-nums'>
                {value}
              </dd>
            </div>
          ))}
        </dl>
      </div>
      <div className='min-w-0'>
        <div className='text-muted-foreground mb-2 flex justify-between gap-1 text-xs'>
          <span>{history}</span>
          <span>
            {t('Average latency')} {formatLatency(group.avg_latency_ms ?? 0)}
          </span>
        </div>
        <div
          className='flex h-6 gap-0.5'
          role='img'
          aria-label={`${history} · ${labels[status]}`}
        >
          {Array.from({ length: 48 }, (_, i) => {
            const ts = end - (end % 3600) - (47 - i) * 3600
            const rate = rates.get(ts)
            const label =
              rate === undefined ? t('No data') : formatUptimePct(rate)
            return (
              <span
                key={ts}
                title={`${date.format(ts * 1000)} · ${label}`}
                className={cn(
                  'min-w-0 flex-1 rounded-sm hover:opacity-70',
                  rate === undefined
                    ? 'bg-slate-300 dark:bg-slate-700'
                    : getSuccessRateDotClass(rate)
                )}
              />
            )
          })}
        </div>
      </div>
    </Card>
  )
}
