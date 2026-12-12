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
import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createInstance } from 'i18next'
import { useState } from 'react'
import { I18nextProvider, initReactI18next } from 'react-i18next'
import { describe, expect, test, vi } from 'vitest'

import type { ApiKeyGroupOption } from '../api-key-group-combobox'
import { ApiKeyGroupPicker } from '../api-key-group-picker'

const i18n = createInstance()
await i18n
  .use(initReactI18next)
  .init({ lng: 'en', resources: { en: { translation: {} } } })

const options: ApiKeyGroupOption[] = [
  {
    value: 'gpt-pro',
    label: 'GPT Pro',
    desc: 'Claude also available',
    ratio: 1,
  },
  { value: 'claude', label: 'Claude', desc: 'Anthropic direct' },
  { value: 'gemini', label: 'Gemini', desc: 'Google direct' },
  { value: 'grok', label: 'Grok', desc: 'xAI direct' },
  { value: 'deepseek', label: 'DeepSeek', desc: '国产模型' },
  { value: 'media', label: '生图视频', desc: 'Sora and Flux' },
  { value: 'custom', label: 'Custom', desc: 'Mistral service' },
  { value: 'bundle', label: 'GPT + Claude' },
  { value: 'route-1', label: 'Route 1', desc: 'Qwen direct' },
  {
    value: 'auto',
    label: 'Auto',
    desc: 'Automatic routing',
    ratio: 'auto',
  },
  { value: 'hidden', label: 'GPT hidden', userSelectable: false },
]

function Harness(props: {
  options?: ApiKeyGroupOption[]
  onChange?: (value: string) => void
  includeAuto?: boolean
}) {
  const [value, setValue] = useState('gpt-pro')
  return (
    <I18nextProvider i18n={i18n}>
      <ApiKeyGroupPicker
        options={props.options ?? options}
        value={value}
        includeAuto={props.includeAuto}
        onValueChange={(next) => {
          setValue(next)
          props.onChange?.(next)
        }}
      />
    </I18nextProvider>
  )
}

describe('Specified API key group picker', () => {
  test('lays out four group cards per row on desktop', () => {
    render(<Harness />)

    expect(screen.getByRole('group', { name: 'Select a group' })).toHaveClass(
      'lg:grid-cols-4'
    )
  })

  test.each([
    [
      'All',
      [
        'GPT Pro',
        'Claude',
        'Gemini',
        'Grok',
        'DeepSeek',
        '生图视频',
        'Custom',
        'GPT + Claude',
        'Route 1',
      ],
    ],
    ['GPT', ['GPT Pro', 'GPT + Claude']],
    ['Claude', ['Claude', 'GPT + Claude']],
    ['Gemini', ['Gemini']],
    ['Grok', ['Grok']],
    ['Chinese models', ['DeepSeek', 'Route 1']],
    ['Image and video', ['生图视频']],
    ['Other models', ['Custom']],
  ])('filters %s without changing the selected group', (category, expected) => {
    const onChange = vi.fn()
    render(<Harness onChange={onChange} />)
    const filters = screen.getByRole('group', { name: 'Group category' })
    fireEvent.click(within(filters).getByRole('button', { name: category }))
    const groups = screen.getByRole('group', { name: 'Select a group' })
    expect(
      within(groups)
        .getAllByRole('button')
        .map((item) => item.getAttribute('aria-label'))
    ).toEqual(expected)
    expect(screen.getByRole('status')).toHaveTextContent(
      'Selected group: GPT Pro'
    )
    expect(onChange).not.toHaveBeenCalled()
  })

  test('combines search and category, preserves selection when empty, and selects a result using the keyboard', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    const filters = screen.getByRole('group', { name: 'Group category' })
    await user.click(within(filters).getByRole('button', { name: 'Claude' }))
    await user.type(
      screen.getByRole('textbox', { name: 'Search groups...' }),
      'missing'
    )
    expect(screen.getByText('No group found.')).toBeVisible()
    expect(screen.getByRole('status')).toHaveTextContent('GPT Pro')
    await user.clear(screen.getByRole('textbox', { name: 'Search groups...' }))
    await user.type(
      screen.getByRole('textbox', { name: 'Search groups...' }),
      'anthropic'
    )
    const group = within(
      screen.getByRole('group', { name: 'Select a group' })
    ).getByRole('button', { name: 'Claude' })
    group.focus()
    await user.keyboard('{Enter}')
    expect(group).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('status')).toHaveTextContent(
      'Selected group: Claude'
    )
  })

  test('shows an empty state when no selectable specified group exists', () => {
    render(
      <Harness
        options={options.filter(
          (item) => item.value === 'auto' || item.value === 'hidden'
        )}
      />
    )
    expect(screen.getByText('No group found.')).toBeVisible()
    expect(
      screen.queryByRole('group', { name: 'Select a group' })
    ).not.toBeInTheDocument()
  })

  test('shows Auto as a selectable card on All while keeping it out of model categories', () => {
    render(<Harness includeAuto />)

    const groupCards = screen.getByRole('group', { name: 'Select a group' })
    expect(
      within(groupCards).getByRole('button', { name: 'Auto' })
    ).toHaveTextContent('Automatic routing')

    fireEvent.click(
      within(screen.getByRole('group', { name: 'Group category' })).getByRole(
        'button',
        { name: 'Other models' }
      )
    )
    expect(
      within(screen.getByRole('group', { name: 'Select a group' })).queryByRole(
        'button',
        { name: 'Auto' }
      )
    ).not.toBeInTheDocument()
  })
})
