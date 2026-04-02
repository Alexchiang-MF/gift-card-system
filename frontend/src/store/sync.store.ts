import { create } from 'zustand'
import { io, Socket } from 'socket.io-client'

interface SyncStore {
  enabled: boolean
  socket: Socket | null
  unsyncedCount: number
  toggleSync: () => void
  connect: () => void
  disconnect: () => void
  incrementUnsynced: () => void
  resetUnsynced: () => void
}

export const useSyncStore = create<SyncStore>((set, get) => ({
  enabled: true,
  socket: null,
  unsyncedCount: 0,

  toggleSync: () => {
    const { enabled } = get()
    if (enabled) {
      get().disconnect()
      set({ enabled: false })
    } else {
      set({ enabled: true, unsyncedCount: 0 })
      get().connect()
    }
  },

  connect: () => {
    const existing = get().socket
    if (existing?.connected) return

    const socket = io({ path: '/socket.io', transports: ['websocket'] })

    socket.on('connect', () => {
      // Join all rooms
      const rooms = ['room:receipt', 'room:allocation', 'room:inventory', 'room:documents']
      rooms.forEach((room) => socket.emit('join_room', { room }))
    })

    set({ socket })
  },

  disconnect: () => {
    get().socket?.disconnect()
    set({ socket: null })
  },

  incrementUnsynced: () => set((s) => ({ unsyncedCount: s.unsyncedCount + 1 })),
  resetUnsynced: () => set({ unsyncedCount: 0 }),
}))
