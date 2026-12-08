import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles.css'
import AvatarApp from './avatar/AvatarApp'
import CaptureApp from './capture/CaptureApp'
import ChatApp from './chat/ChatApp'

const view = location.hash.replace('#', '')
document.documentElement.dataset.view = view
createRoot(document.getElementById('root')!).render(
  <StrictMode>{view === 'chat' ? <ChatApp /> : view === 'capture' ? <CaptureApp /> : <AvatarApp />}</StrictMode>
)
