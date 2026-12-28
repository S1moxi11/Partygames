import { MotionConfig } from 'framer-motion'
import { useState } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import { CreateRoom } from './pages/CreateRoom'
import { Game } from './pages/Game'
import { Home } from './pages/Home'
import { Join } from './pages/Join'
import { Local } from './pages/Local'
import { LocalMatch } from './pages/LocalMatch'
import { LocalSetup } from './pages/LocalSetup'
import { Players } from './pages/Players'
import { RoomPage } from './pages/room'
import { FrameContext } from './ui/Cover'
import { Toaster } from './ui/Toaster'
import { UpdateBanner } from './ui/UpdateBanner'

export function App() {
  const [frame, setFrame] = useState<HTMLElement | null>(null)
  return (
    <MotionConfig reducedMotion="user">
      <div
        ref={setFrame}
        className="backdrop relative top-(--app-y) isolate h-(--app-h) overflow-hidden"
      >
        <FrameContext value={frame}>
          <div className="relative mx-auto h-full max-w-[32.5rem] has-data-wide:max-w-[64rem] flat:max-w-none vast:has-data-board:max-w-[64rem]">
            <Routes>
              <Route index element={<Home />} />
              <Route path="jeu/:id" element={<Game />} />
              <Route path="telephone" element={<Local />} />
              <Route path="telephone/:id" element={<LocalSetup />} />
              <Route path="partie" element={<LocalMatch />} />
              <Route path="salon" element={<RoomPage />} />
              <Route path="salon/nouveau" element={<CreateRoom />} />
              <Route path="rejoindre/:code?" element={<Join />} />
              <Route path="joueurs" element={<Players />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            <UpdateBanner />
          </div>
          <Toaster />
        </FrameContext>
      </div>
    </MotionConfig>
  )
}
