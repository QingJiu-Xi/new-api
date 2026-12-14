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
import { useQuery } from '@tanstack/react-query'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { ErrorState } from '@/components/error-state'
import { Main } from '@/components/layout/components/main'
import { LoadingState } from '@/components/loading-state'
import { useTheme } from '@/context/theme-provider'
import { api, getUserGroups } from '@/lib/api'
import { requireServerSuccess } from '@/lib/server-error-message'

import { periods, type BoardState, type GroupReport } from './types'

async function getReport(hours: number): Promise<GroupReport> {
  // Keep authentication and data fetching in the console page. The optional
  // board URL only receives the redacted report through postMessage.
  const [response, metadata] = await Promise.all([
    api.get<{ success: boolean; data: GroupReport }>(
      '/api/user/self/group-metrics',
      { params: { hours } }
    ),
    getUserGroups(),
  ])
  const report = requireServerSuccess(response.data).data
  const groups = requireServerSuccess(metadata).data ?? {}
  return {
    ...report,
    groups: report.groups.map((item) => ({
      ...item,
      types: groups[item.group]?.types,
      ratio: groups[item.group]?.ratio,
    })),
  }
}

export function GroupMonitor() {
  const { t, i18n } = useTranslation()
  const { resolvedTheme } = useTheme()
  const frame = useRef<HTMLIFrameElement>(null)
  const [hours, setHours] = useState(24)
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const url = new URL(
    import.meta.env.VITE_GROUP_MONITOR_URL || '/group-board.html',
    window.location.origin
  )
  const origin = url.origin
  const { data, isFetching, isError, refetch } = useQuery({
    queryKey: ['group-monitor', hours],
    queryFn: () => getReport(hours),
    enabled: ready,
    refetchInterval: 30_000,
    retry: false,
    meta: { errorToast: false },
  })

  const send = useCallback(() => {
    // The sandbox gives the board an opaque origin, so '*' is required here.
    // The receiver is still restricted to this exact iframe window below.
    if (!origin) return
    frame.current?.contentWindow?.postMessage(
      {
        type: 'monitor:state',
        theme: resolvedTheme,
        language: i18n.language,
        hours,
        data,
        loading: isFetching,
        error: isError,
      } satisfies BoardState,
      '*'
    )
  }, [origin, resolvedTheme, i18n.language, hours, data, isFetching, isError])

  useEffect(() => {
    function receive(event: MessageEvent) {
      if (
        event.origin !== 'null' ||
        event.source !== frame.current?.contentWindow
      ) {
        return
      }
      if (event.data?.type === 'monitor:ready') {
        setReady(true)
        send()
      }
      if (
        event.data?.type === 'monitor:period' &&
        periods.includes(event.data.hours)
      ) {
        setHours(event.data.hours)
      }
      if (event.data?.type === 'monitor:refresh' && !isFetching) void refetch()
    }
    window.addEventListener('message', receive)
    if (ready) send()
    return () => window.removeEventListener('message', receive)
  }, [origin, ready, send, refetch, isFetching])

  useEffect(() => {
    if (ready || failed) return
    const timer = window.setTimeout(() => setFailed(true), 15000)
    return () => window.clearTimeout(timer)
  }, [ready, failed])

  if (
    failed ||
    (origin !== window.location.origin && url.protocol !== 'https:')
  ) {
    return (
      <ErrorState
        title={t('Failed to load performance metrics')}
        onRetry={() => setFailed(false)}
      />
    )
  }

  return (
    <Main className='relative'>
      {!ready && <LoadingState className='absolute inset-0' />}
      <iframe
        ref={frame}
        src={url.href}
        title={t('Group monitoring')}
        referrerPolicy='no-referrer'
        sandbox='allow-scripts'
        className='min-h-0 w-full flex-1 border-0'
        onLoad={send}
      />
    </Main>
  )
}
