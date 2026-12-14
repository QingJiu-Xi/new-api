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
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { GroupCard } from '../group-card'
import { groupStatus } from '../status'
import type { GroupHealth } from '../types'

const end = 1_800_000_000
const currentHour = end - (end % 3600)

describe('group monitor status', () => {
  it.each([
    ['failed requests', 0, 'danger'],
    ['low success rate', 82.5, 'warning'],
  ] as const)(
    'marks a group with %s from the current hour correctly',
    (_, rate, expected) => {
      expect(
        groupStatus(
          {
            group: 'Test group',
            models: [],
            avg_ttft_ms: 0,
            recent: [{ ts: currentHour, success_rate: rate }],
          },
          end
        )
      ).toBe(expected)
    }
  )

  it('shows successful requests from the current hour as healthy', () => {
    const group: GroupHealth = {
      group: 'Priority group',
      models: ['test-model'],
      recent: [{ ts: currentHour, success_rate: 99.5 }],
      avg_ttft_ms: 210,
      success_rate: 99.5,
      avg_latency_ms: 720,
      avg_tps: 12,
    }

    expect(groupStatus(group, end)).toBe('success')
    render(<GroupCard group={group} end={end} list={false} />)

    expect(screen.getByText('Priority group')).toBeVisible()
    expect(screen.getByText('Healthy')).toBeVisible()
    expect(screen.getByRole('img', { name: /Last 48 hours/ })).toBeVisible()
  })

  it('keeps a group with no sample in the current hour in the no-traffic state', () => {
    const group: GroupHealth = {
      group: 'Quiet group',
      models: [],
      recent: [{ ts: currentHour - 3600, success_rate: 100 }],
      avg_ttft_ms: 0,
    }

    expect(groupStatus(group, end)).toBe('neutral')
    render(<GroupCard group={group} end={end} list />)

    expect(screen.getByText('No traffic this hour')).toBeVisible()
    expect(
      screen.getByRole('img', { name: /No traffic this hour/ })
    ).toBeVisible()
  })
})
