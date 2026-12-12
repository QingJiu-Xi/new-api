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
import { Check, Layers, Search } from 'lucide-react'
import { useMemo, useState, type ComponentProps } from 'react'
import { useTranslation } from 'react-i18next'

import { EmptyState } from '@/components/empty-state'
import { Button } from '@/components/ui/button'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from '@/components/ui/input-group'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { cn } from '@/lib/utils'

import type { ApiKeyGroupOption } from './api-key-group-combobox'
import { GroupRatioBadge } from './auto-group-visuals'

// Match group names first; descriptions are a fallback for opaque group IDs.
// A group can appear in multiple categories when it serves several families.
const categoryPatterns = {
  gpt: /gpt|openai|codex|(?:^|[^a-z0-9])o[134](?:[^a-z0-9]|$)/i,
  claude: /claude|anthropic|克劳德/i,
  gemini: /gemini|google|谷歌/i,
  grok: /grok|geok|xai|x\.ai/i,
  domestic:
    /国产|國產|国模|國模|deepseek|深度求索|glm|智谱|智譜|qwen|通义|通義|千问|千問|kimi|moonshot|minimax|豆包|doubao|百度|文心|ernie|腾讯|騰訊|hunyuan|混元|讯飞|訊飛|spark|yi-|零一万物|零一萬物/i,
  media:
    /生图|生圖|绘图|繪圖|图像|圖像|视频|視頻|image|video|midjourney|dall-e|sora|veo|flux|stable.?diffusion|可灵|可靈|kling|即梦|即夢|jimeng|wan[\d.-]|万相|萬相|seedance|seedream|runway|海螺/i,
} as const

type Category = 'all' | keyof typeof categoryPatterns | 'other'

type ApiKeyGroupPickerProps = Omit<ComponentProps<'div'>, 'onChange'> & {
  options: ApiKeyGroupOption[]
  value?: string
  onValueChange: (value: string) => void
  includeAuto?: boolean
  ariaLabel?: string
}

export function ApiKeyGroupPicker(props: ApiKeyGroupPickerProps) {
  const {
    options,
    value,
    onValueChange,
    includeAuto = false,
    ariaLabel,
    ...rootProps
  } = props
  const { t } = useTranslation()
  const [category, setCategory] = useState<Category>('all')
  const [search, setSearch] = useState('')
  const categories: { value: Category; label: string }[] = [
    { value: 'all', label: t('All') },
    { value: 'gpt', label: 'GPT' },
    { value: 'claude', label: 'Claude' },
    { value: 'gemini', label: 'Gemini' },
    { value: 'grok', label: 'Grok' },
    { value: 'domestic', label: t('Chinese models') },
    { value: 'media', label: t('Image and video') },
    { value: 'other', label: t('Other models') },
  ]
  const categorizedOptions = useMemo(
    () =>
      options
        .filter(
          (option) =>
            option.userSelectable !== false &&
            (includeAuto || option.value !== 'auto')
        )
        .map((option) => {
          if (option.value === 'auto') {
            return { option, categories: [], isAuto: true }
          }
          const patterns = Object.entries(categoryPatterns)
          let matches = patterns.filter(([, pattern]) =>
            pattern.test(`${option.value} ${option.label}`)
          )
          if (matches.length === 0) {
            matches = patterns.filter(([, pattern]) =>
              pattern.test(option.desc || '')
            )
          }
          return {
            option,
            categories: matches.map(([key]) => key),
            isAuto: false,
          }
        }),
    [options, includeAuto]
  )
  const query = search.trim().toLowerCase()
  const filteredOptions = categorizedOptions.filter((item) => {
    const matchesCategory =
      category === 'all' ||
      item.categories.includes(category) ||
      (category === 'other' && !item.isAuto && item.categories.length === 0)
    return (
      matchesCategory &&
      `${item.option.value} ${item.option.label} ${item.option.desc || ''}`
        .toLowerCase()
        .includes(query)
    )
  })
  const selectedOption = options.find((option) => option.value === value)

  return (
    <div
      role='group'
      aria-label={ariaLabel ?? t('Specified group')}
      {...rootProps}
      className={cn('min-w-0 space-y-3', rootProps.className)}
    >
      <ToggleGroup
        value={[category]}
        onValueChange={(values) => {
          if (values[0]) setCategory(values[0] as Category)
        }}
        aria-label={t('Group category')}
        spacing={2}
        size='sm'
        variant='outline'
        className='flex w-full flex-wrap gap-2'
      >
        {categories.map((item) => (
          <ToggleGroupItem
            key={item.value}
            value={item.value}
            className='aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground rounded-full px-3'
          >
            {item.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <InputGroup>
        <InputGroupAddon>
          <Search aria-hidden='true' className='size-4' />
        </InputGroupAddon>
        <InputGroupInput
          aria-label={t('Search groups...')}
          placeholder={t('Search groups...')}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </InputGroup>
      {filteredOptions.length === 0 ? (
        <EmptyState title={t('No group found.')} className='min-h-32 py-6' />
      ) : (
        <div
          role='group'
          aria-label={t('Select a group')}
          className='grid max-h-96 grid-cols-1 gap-3 overflow-y-auto p-1 sm:grid-cols-2 lg:grid-cols-4'
        >
          {filteredOptions.map(({ option }) => (
            <Button
              key={option.value}
              type='button'
              variant='outline'
              aria-label={option.label}
              aria-pressed={value === option.value}
              onClick={() => onValueChange(option.value)}
              className={cn(
                'h-auto min-h-28 min-w-0 flex-col items-stretch justify-start gap-3 rounded-xl p-4 text-start whitespace-normal',
                value === option.value &&
                  'border-primary bg-primary/5 ring-primary/20 ring-2'
              )}
            >
              <span className='flex min-w-0 items-center gap-2'>
                <Layers
                  aria-hidden='true'
                  className='text-muted-foreground size-4 shrink-0'
                />
                <span className='min-w-0 flex-1 font-medium wrap-anywhere'>
                  {option.label}
                </span>
                {value === option.value && (
                  <Check
                    aria-hidden='true'
                    className='text-primary size-4 shrink-0'
                  />
                )}
              </span>
              <span className='text-muted-foreground flex-1 text-xs leading-5 wrap-anywhere'>
                {option.desc || t('No description available.')}
              </span>
              <span className='flex justify-end'>
                <GroupRatioBadge ratio={option.ratio} />
              </span>
            </Button>
          ))}
        </div>
      )}
      {selectedOption && (
        <p
          role='status'
          className='text-muted-foreground text-xs wrap-anywhere'
        >
          {t('Selected group: {{group}}', { group: selectedOption.label })}
        </p>
      )}
    </div>
  )
}
