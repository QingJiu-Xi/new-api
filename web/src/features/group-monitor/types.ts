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
import type {
  PerformanceSummary,
  SuccessRatePoint,
} from '@/features/performance-metrics/types'

export type GroupHealth = Partial<PerformanceSummary> & {
  group: string
  models: string[] | null
  recent: SuccessRatePoint[] | null
  avg_ttft_ms: number
  probe_status?: 'success' | 'warning' | 'danger' | 'neutral' | 'pending'
  probe_channels?: number
  healthy_probe_channels?: number
  last_probe_at?: number
  probe_response_ms?: number
  ratio?: number | string
  types?: string[]
}

export type GroupReport = {
  window_end: number
  summary: PerformanceSummary | null
  groups: GroupHealth[]
}

export type BoardState = {
  // This shape crosses the sandboxed iframe boundary and must stay serializable.
  type: 'monitor:state'
  theme: string
  language: string
  hours: number
  data?: GroupReport
  loading: boolean
  error: boolean
}

export const periods = [24, 168, 360, 720]
