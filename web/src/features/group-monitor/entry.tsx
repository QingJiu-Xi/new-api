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
import { createRoot } from 'react-dom/client'

import { EmptyState } from '@/components/empty-state'
import i18n from '@/i18n/config'

import '@/styles/index.css'

import { Board } from './board'
import type { BoardState } from './types'

const rootElement = document.querySelector<HTMLElement>('#root')
if (!rootElement) throw new Error('Monitor root element is missing')
const root = createRoot(rootElement)
if (window.parent === window) {
  root.render(<EmptyState title={i18n.t('Open this page from the console')} />)
} else {
  // This entry is intentionally a presentation-only document. It has no API
  // client and renders state supplied by the authenticated parent page.
  window.addEventListener('message', (event: MessageEvent<BoardState>) => {
    if (
      event.source !== window.parent ||
      event.data?.type !== 'monitor:state'
    ) {
      return
    }
    const state = event.data
    const html = document.documentElement
    html.classList.toggle('dark', state.theme === 'dark')
    html.classList.toggle('light', state.theme !== 'dark')
    if (state.language !== i18n.language) {
      void i18n.changeLanguage(state.language)
    }
    root.render(
      <Board
        state={state}
        changePeriod={(hours) =>
          window.parent.postMessage({ type: 'monitor:period', hours }, '*')
        }
        refresh={() =>
          window.parent.postMessage({ type: 'monitor:refresh' }, '*')
        }
      />
    )
  })
  window.parent.postMessage({ type: 'monitor:ready' }, '*')
}
