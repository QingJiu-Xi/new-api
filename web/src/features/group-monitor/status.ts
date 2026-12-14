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
import { getSuccessRateLevel } from '@/features/performance-metrics/lib/format'

import type { GroupHealth } from './types'

// Probe status is authoritative when available. Traffic-derived status is a
// fallback for installations that have not enabled scheduled channel checks.
export function groupStatus(group: GroupHealth, end: number) {
  if (group.probe_status) return group.probe_status
  const last = group.recent?.at(-1)
  if (!last || last.ts !== end - (end % 3600)) return 'neutral'
  if (last.success_rate === 0) return 'danger'
  const level = getSuccessRateLevel(last.success_rate)
  if (level === 'critical' || level === 'warning') return 'warning'
  return 'success'
}
