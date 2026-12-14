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
import {
  Activity01Icon,
  Clock01Icon,
  FlashIcon,
  GridViewIcon,
  Layers01Icon,
  ListViewIcon,
  RefreshIcon,
} from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { EmptyState } from '@/components/empty-state'
import { ErrorState } from '@/components/error-state'
import { LoadingState } from '@/components/loading-state'
import { Alert, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import {
  formatLatency,
  formatThroughput,
  formatUptimePct,
} from '@/features/performance-metrics/lib/format'
import { toIntlLocale } from '@/i18n/languages'
import { formatNumber } from '@/lib/format'
import { cn } from '@/lib/utils'

import { GroupCard } from './group-card'
import { groupStatus } from './status'
import { periods, type BoardState } from './types'

const pill =
  'rounded-full aria-pressed:bg-emerald-700 aria-pressed:text-white dark:aria-pressed:bg-emerald-600'
const panel =
  'rounded-2xl border bg-card shadow-sm dark:border-white/10 dark:bg-slate-900/85'

export function Board(props: {
  state: BoardState
  changePeriod: (hours: number) => void
  refresh: () => void
}) {
  const { t, i18n } = useTranslation()
  const locale = toIntlLocale(i18n.resolvedLanguage || i18n.language)
  const [category, setCategory] = useState('')
  const [list, setList] = useState(false)
  const { data, hours, loading, error } = props.state
  const labels = [t('24 Hours'), t('7 Days'), t('15 Days'), t('30 Days')]
  if (!data) {
    if (error) {
      return (
        <ErrorState
          title={t('Failed to load performance metrics')}
          onRetry={props.refresh}
        />
      )
    }
    return <LoadingState className='min-h-svh' />
  }
  const { groups, summary, window_end: end } = data
  // The backend returns sparse hourly samples. The card fills the fixed
  // 48-hour display with explicit no-data slots so gaps remain visible.
  const categories = [...new Set(groups.flatMap((g) => g.types ?? []))]
  const selected = categories.includes(category) ? category : ''
  const visible = selected
    ? groups.filter((g) => g.types?.includes(selected))
    : groups
  const healthy = groups.filter((g) => groupStatus(g, end) === 'success').length
  const states = [
    { status: 'success', label: t('Healthy'), color: 'bg-emerald-500' },
    { status: 'warning', label: t('Degraded'), color: 'bg-amber-500' },
    { status: 'danger', label: t('Unavailable groups'), color: 'bg-rose-500' },
    { status: 'pending', label: t('Waiting for channel check'), color: 'bg-sky-500' },
    { status: 'neutral', label: t('No traffic'), color: 'bg-slate-500' },
  ] as const
  const statusCounts = Object.fromEntries(
    states.map((state) => [
      state.status,
      groups.filter((group) => groupStatus(group, end) === state.status).length,
    ])
  )
  const metrics = [
    {
      title: t('Success rate'),
      value: formatUptimePct(summary?.success_rate ?? Number.NaN),
      icon: Activity01Icon,
      color: 'text-emerald-700 dark:text-emerald-400',
    },
    {
      title: t('Average latency'),
      value: formatLatency(summary?.avg_latency_ms ?? 0),
      icon: Clock01Icon,
      color: 'text-foreground',
    },
    {
      title: t('Throughput'),
      value: formatThroughput(summary?.avg_tps ?? 0),
      icon: FlashIcon,
      color: 'text-sky-700 dark:text-sky-400',
    },
    {
      title: t('Healthy groups this hour'),
      value: `${formatNumber(healthy, locale)} / ${formatNumber(groups.length, locale)}`,
      icon: Layers01Icon,
      color: 'text-foreground',
    },
  ]
  return (
    <main className='via-background min-h-svh space-y-5 bg-linear-to-br from-emerald-500/10 to-sky-500/5 p-3 sm:p-6 xl:p-8 dark:via-[#070d16] dark:to-[#091323]'>
      <header className='flex flex-wrap items-center justify-between gap-3'>
        <div>
          <div className='text-muted-foreground mb-1 flex items-center gap-2 text-xs'>
            <span className='size-2 rounded-full bg-emerald-500' aria-hidden />
            {t('Auto refresh every 30 seconds')} ·{' '}
            {new Date(end * 1000).toLocaleTimeString(locale)}
          </div>
          <h1 className='text-2xl font-bold tracking-tight sm:text-3xl'>
            {t('Group monitoring')}
          </h1>
        </div>
        <div className='flex gap-2'>
          <ToggleGroup
            value={[list ? 'list' : 'grid']}
            spacing={1}
            className={cn(panel, 'p-1')}
            onValueChange={(v) => {
              if (v.length) setList(v[0] === 'list')
            }}
          >
            <ToggleGroupItem
              className={pill}
              value='grid'
              aria-label={t('Card view')}
            >
              <HugeiconsIcon icon={GridViewIcon} aria-hidden />
            </ToggleGroupItem>
            <ToggleGroupItem
              className={pill}
              value='list'
              aria-label={t('List view')}
            >
              <HugeiconsIcon icon={ListViewIcon} aria-hidden />
            </ToggleGroupItem>
          </ToggleGroup>
          <Button
            size='icon-lg'
            className={cn(panel, 'size-10')}
            variant='outline'
            disabled={loading}
            onClick={props.refresh}
            aria-label={t('Refresh')}
          >
            <HugeiconsIcon
              icon={RefreshIcon}
              className={cn(loading && 'motion-safe:animate-spin')}
              aria-hidden
            />
          </Button>
        </div>
      </header>
      {error && (
        <Alert variant='destructive'>
          <AlertTitle>{t('Refresh failed')}</AlertTitle>
        </Alert>
      )}
      <div className='grid grid-cols-2 gap-3 lg:grid-cols-4'>
        {metrics.map((item) => (
          <Card
            key={item.title}
            className={cn(panel, 'min-w-0 justify-between gap-3 px-3 sm:p-5')}
          >
            <div className='text-muted-foreground flex items-center justify-between gap-1 text-sm font-medium'>
              {item.title}
              <HugeiconsIcon
                icon={item.icon}
                className='size-4 shrink-0'
                aria-hidden
              />
            </div>
            <strong
              className={cn(
                'text-xl font-bold tabular-nums sm:text-2xl',
                item.color
              )}
            >
              {item.value}
            </strong>
          </Card>
        ))}
      </div>
      <section className={cn(panel, 'space-y-3 p-3 sm:p-4')}>
        <div
          className='text-muted-foreground flex flex-wrap items-center gap-x-4 gap-y-2 border-b pb-3 text-xs'
          role='group'
          aria-label={t('Group status')}
        >
          <span className='text-foreground font-medium'>
            {formatNumber(groups.length, locale)} {t('Monitoring groups')}
          </span>
          {states.map((state) => (
            <span
              key={state.status}
              className='inline-flex items-center gap-1.5'
            >
              <span
                className={cn('size-2 rounded-full', state.color)}
                aria-hidden
              />
              {formatNumber(statusCounts[state.status], locale)} {state.label}
            </span>
          ))}
        </div>
        <div className='grid min-w-0 items-start gap-3 xl:grid-cols-[minmax(0,1fr)_auto]'>
          <ToggleGroup
            aria-label={t('Group category')}
            spacing={2}
            variant='outline'
            value={[selected || '*']}
            onValueChange={(v) => {
              if (v.length) setCategory(v[0] === '*' ? '' : v[0])
            }}
            className='flex w-fit max-w-full flex-wrap gap-2'
          >
            {['', ...categories].map((type) => (
              <ToggleGroupItem
                key={type}
                className={cn(pill, 'max-w-full gap-2')}
                value={type || '*'}
              >
                <span className='truncate'>{type ? t(type) : t('All')}</span>
                <span className='rounded-full bg-current/10 px-1.5 text-xs'>
                  {formatNumber(
                    type
                      ? groups.filter((g) => g.types?.includes(type)).length
                      : groups.length,
                    locale
                  )}
                </span>
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          <ToggleGroup
            aria-label={t('Time range')}
            spacing={1}
            className='bg-muted/50 ml-0 flex w-fit max-w-full flex-wrap gap-1 rounded-2xl p-1 xl:ml-auto'
            size='sm'
            value={[String(hours)]}
            onValueChange={(v) => {
              if (v.length) props.changePeriod(Number(v[0]))
            }}
          >
            {periods.map((p, i) => (
              <Tooltip key={p}>
                <TooltipTrigger
                  render={
                    <ToggleGroupItem
                      value={String(p)}
                      className={pill}
                      aria-label={labels[i]}
                    >
                      {labels[i]}
                    </ToggleGroupItem>
                  }
                />
                <TooltipContent side='top' className='font-mono text-xs'>
                  {formatNumber(p / 24, locale)} {t('days')}
                </TooltipContent>
              </Tooltip>
            ))}
          </ToggleGroup>
        </div>
      </section>
      {!visible.length && <EmptyState title={t('No group found.')} />}
      <div
        className={cn(
          'grid gap-4',
          !list && 'grid-cols-[repeat(auto-fit,minmax(min(100%,320px),1fr))]'
        )}
      >
        {visible.map((group) => (
          <GroupCard key={group.group} group={group} end={end} list={list} />
        ))}
      </div>
    </main>
  )
}
