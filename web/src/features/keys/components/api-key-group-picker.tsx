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

type Category = string

const otherModelsType = 'Other models'
const defaultTypeOrder = [
  'GPT',
  'Claude',
  'Gemini',
  'Grok',
  'Chinese models',
  'Image and video',
  otherModelsType,
]

type ApiKeyGroupPickerProps = Omit<ComponentProps<'div'>, 'onChange'> & {
  options: ApiKeyGroupOption[]
  groupTypes?: string[]
  value?: string
  onValueChange: (value: string) => void
  includeAuto?: boolean
  ariaLabel?: string
}

export function ApiKeyGroupPicker(props: ApiKeyGroupPickerProps) {
  const {
    options,
    groupTypes = [],
    value,
    onValueChange,
    includeAuto = false,
    ariaLabel,
    ...rootProps
  } = props
  const { t } = useTranslation()
  const [category, setCategory] = useState<Category>('all')
  const [search, setSearch] = useState('')
  const configuredTypes = useMemo(() => {
    const types = new Set(groupTypes)
    for (const option of options) {
      for (const type of option.types ?? []) types.add(type)
    }
    return [...types].sort((left, right) => {
      const leftOrder = defaultTypeOrder.indexOf(left)
      const rightOrder = defaultTypeOrder.indexOf(right)
      if (leftOrder >= 0 || rightOrder >= 0) {
        if (leftOrder < 0) return 1
        if (rightOrder < 0) return -1
        return leftOrder - rightOrder
      }
      return left.localeCompare(right)
    })
  }, [groupTypes, options])
  const categories: { value: Category; label: string }[] = [
    { value: 'all', label: t('All') },
    ...configuredTypes.map((type) => ({ value: type, label: t(type) })),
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
          let optionTypes: string[] = []
          if (option.value !== 'auto') {
            if (option.types?.length) {
              optionTypes = option.types
            } else if (groupTypes.includes(otherModelsType)) {
              optionTypes = [otherModelsType]
            }
          }
          return {
            option,
            categories: optionTypes,
          }
        }),
    [options, includeAuto, groupTypes]
  )
  const query = search.trim().toLowerCase()
  const filteredOptions = categorizedOptions.filter((item) => {
    const matchesCategory =
      category === 'all' || item.categories.includes(category)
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
          if (values[0]) setCategory(values[0])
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
