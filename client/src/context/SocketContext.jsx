import { createContext, useContext, useEffect, useState } from 'react'
import { io } from 'socket.io-client'

const SocketContext = createContext(null)

// When deployed separately, point to the backend URL
const BACKEND_URL = import.meta.env.VITE_API_URL || window.location.origin

export function SocketProvider({ children }) {
  const [socket, setSocket] = useState(null)

  useEffect(() => {
    // In development prefer connecting via the Vite proxy (same-origin)
    // This avoids cross-origin websocket issues when backend runs on :5000
    const useProxy = import.meta.env.DEV === true
    const connectUrl = useProxy ? undefined : BACKEND_URL

    const s = connectUrl
      ? io(connectUrl, {
          path: '/socket.io',
          transports: ['websocket', 'polling'],
          reconnection: true,
          reconnectionAttempts: Infinity,
          reconnectionDelayMax: 5000
        })
      : io('/', {
          path: '/socket.io',
          transports: ['websocket', 'polling'],
          reconnection: true,
          reconnectionAttempts: Infinity,
          reconnectionDelayMax: 5000
        })

    setSocket(s)
    s.on('connect', () => console.log('Socket connected', s.id))
    s.on('connect_error', (err) => console.warn('Socket connect_error', err && err.message))
    s.on('reconnect_attempt', (n) => console.log('Socket reconnect attempt', n))

    return () => s.disconnect()
  }, [])

  return <SocketContext.Provider value={socket}>{children}</SocketContext.Provider>
}

export const useSocket = () => useContext(SocketContext)
