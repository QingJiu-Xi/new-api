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
import { createInstance } from 'i18next'
import { I18nextProvider } from 'react-i18next'
import { expect, it } from 'vitest'

import type { UserProfile } from '../../types'
import { ProfileHeader } from '../profile-header'

const i18n = createInstance()
await i18n.init({
  lng: 'en',
  resources: { en: { translation: {} } },
  initAsync: false,
})

const profile: UserProfile = {
  id: 2,
  username: 'QingJiu123',
  display_name: 'QingJiu123',
  role: 1,
  group: 'default',
  email: 'user@example.com',
  quota: 0,
  used_quota: 0,
  request_count: 0,
  status: 1,
  aff_count: 0,
  aff_quota: 0,
  aff_history_quota: 0,
  created_time: 0,
}

it('shows only the name, group and email in that order in the profile identity', () => {
  render(
    <I18nextProvider i18n={i18n}>
      <ProfileHeader profile={profile} loading={false} />
    </I18nextProvider>
  )

  const name = screen.getByRole('heading', { name: 'QingJiu123' })
  const group = screen.getByText('default')
  const email = screen.getByText('user@example.com')
  expect(
    name.compareDocumentPosition(group) & Node.DOCUMENT_POSITION_FOLLOWING
  ).toBeTruthy()
  expect(
    group.compareDocumentPosition(email) & Node.DOCUMENT_POSITION_FOLLOWING
  ).toBeTruthy()
  expect(screen.queryByText('@QingJiu123')).not.toBeInTheDocument()
  expect(screen.queryByText('User ID 2')).not.toBeInTheDocument()
  expect(screen.queryByText('User', { exact: true })).not.toBeInTheDocument()
})

it('omits missing group and email without showing separator placeholders', () => {
  render(
    <I18nextProvider i18n={i18n}>
      <ProfileHeader
        profile={{ ...profile, group: '', email: '' }}
        loading={false}
      />
    </I18nextProvider>
  )

  expect(screen.getByRole('heading', { name: 'QingJiu123' })).toBeVisible()
  expect(screen.queryByText('•')).not.toBeInTheDocument()
  expect(screen.queryByText('@QingJiu123')).not.toBeInTheDocument()
})
