import { createContext, useContext, useEffect, useState } from 'react'
import { io } from 'socket.io-client'

const SocketContext = createContext(null)

// When deployed separately, point to the backend URL
const BACKEND_URL = import.meta.env.VITE_API_URL || window.location.origin

export function SocketProvider({ children }) {
  const [socket, setSocket] = useState(null)

  useEffect(() => {
    const s = io(BACKEND_URL, { transports: ['websocket', 'polling'] })
    setSocket(s)
    return () => s.disconnect()
  }, [])

  return <SocketContext.Provider value={socket}>{children}</SocketContext.Provider>
}

export const useSocket = () => useContext(SocketContext)
