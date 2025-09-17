import { useState, useEffect, useCallback, useRef } from 'react'
import { P2PManager, PeerInfo, FileTransfer, P2PEventType } from '../services/P2PManager'

export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error'

export interface UseP2PReturn {
  // Connection state
  connectionStatus: ConnectionStatus
  roomId: string | null
  peers: PeerInfo[]
  transfers: FileTransfer[]
  
  // Actions
  connectToServer: (serverUrl?: string) => Promise<void>
  createRoom: () => Promise<string>
  joinRoom: (roomId: string) => Promise<string>
  leaveRoom: () => void
  sendFile: (file: File, peerId: string) => Promise<string>
  pauseTransfer: (transferId: string) => void
  resumeTransfer: (transferId: string) => void
  cancelTransfer: (transferId: string) => void
  disconnect: () => void
}

export const useP2P = (userName: string = 'Anonymous'): UseP2PReturn => {
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('disconnected')
  const [roomId, setRoomId] = useState<string | null>(null)
  const [peers, setPeers] = useState<PeerInfo[]>([])
  const [transfers, setTransfers] = useState<FileTransfer[]>([])
  
  const p2pManagerRef = useRef<P2PManager | null>(null)

  // Initialize P2P manager
  useEffect(() => {
    if (!p2pManagerRef.current) {
      p2pManagerRef.current = new P2PManager(userName)
      setupEventListeners()
    }

    return () => {
      if (p2pManagerRef.current) {
        p2pManagerRef.current.disconnect()
        p2pManagerRef.current = null
      }
    }
  }, [userName])

  const setupEventListeners = useCallback(() => {
    const manager = p2pManagerRef.current
    if (!manager) return

    const handlePeerConnected = (peerInfo: PeerInfo) => {
      setPeers(prev => {
        const existing = prev.find(p => p.id === peerInfo.id)
        if (existing) {
          return prev.map(p => p.id === peerInfo.id ? peerInfo : p)
        }
        return [...prev, peerInfo]
      })
    }

    const handlePeerDisconnected = (peerInfo: PeerInfo) => {
      setPeers(prev => prev.filter(p => p.id !== peerInfo.id))
    }

    const handleTransferProgress = (transfer: FileTransfer) => {
      setTransfers(prev => {
        const existing = prev.find(t => t.id === transfer.id)
        if (existing) {
          return prev.map(t => t.id === transfer.id ? transfer : t)
        }
        return [...prev, transfer]
      })
    }

    const handleTransferComplete = (transfer: FileTransfer) => {
      setTransfers(prev => prev.map(t => t.id === transfer.id ? transfer : t))
    }

    const handleTransferError = (data: { transfer: FileTransfer, error: any }) => {
      console.error('Transfer error:', data.error)
      setTransfers(prev => prev.map(t => t.id === data.transfer.id ? data.transfer : t))
    }

    const handleRoomJoined = (data: { roomId: string }) => {
      setRoomId(data.roomId)
      setConnectionStatus('connected')
    }

    const handleRoomLeft = () => {
      setRoomId(null)
      setConnectionStatus('disconnected')
      setPeers([])
      setTransfers([])
    }

    const handleFileOffer = (data: { peerId: string, fileName: string, fileSize: number, transferId: string }) => {
      const peer = manager.getPeers().find(p => p.id === data.peerId)
      if (peer) {
        const transfer: FileTransfer = {
          id: data.transferId,
          fileName: data.fileName,
          fileSize: data.fileSize,
          type: 'download',
          status: 'pending',
          progress: 0,
          speed: 0,
          peerId: data.peerId,
          peerName: peer.name,
          startTime: new Date(),
          totalChunks: Math.ceil(data.fileSize / (64 * 1024)) // Assuming 64KB chunks
        }
        
        setTransfers(prev => [...prev, transfer])
        
        // Auto-accept file offers for demo purposes
        // In a real app, you'd want to show a confirmation dialog
        setTimeout(() => {
          transfer.status = 'active'
          setTransfers(prev => prev.map(t => t.id === transfer.id ? transfer : t))
        }, 1000)
      }
    }

    // Register event listeners
    manager.on('peer-connected', handlePeerConnected)
    manager.on('peer-disconnected', handlePeerDisconnected)
    manager.on('transfer-progress', handleTransferProgress)
    manager.on('transfer-complete', handleTransferComplete)
    manager.on('transfer-error', handleTransferError)
    manager.on('room-joined', handleRoomJoined)
    manager.on('room-left', handleRoomLeft)
    manager.on('file-offer', handleFileOffer)

    // Cleanup function
    return () => {
      manager.off('peer-connected', handlePeerConnected)
      manager.off('peer-disconnected', handlePeerDisconnected)
      manager.off('transfer-progress', handleTransferProgress)
      manager.off('transfer-complete', handleTransferComplete)
      manager.off('transfer-error', handleTransferError)
      manager.off('room-joined', handleRoomJoined)
      manager.off('room-left', handleRoomLeft)
      manager.off('file-offer', handleFileOffer)
    }
  }, [])

  const connectToServer = useCallback(async (serverUrl?: string) => {
    if (!p2pManagerRef.current) return
    
    setConnectionStatus('connecting')
    try {
      await p2pManagerRef.current.connectToSignalingServer(serverUrl)
      // Status will be updated when room is joined
    } catch (error) {
      console.error('Failed to connect to server:', error)
      setConnectionStatus('error')
      throw error
    }
  }, [])

  const createRoom = useCallback(async (): Promise<string> => {
    if (!p2pManagerRef.current) {
      throw new Error('P2P manager not initialized')
    }

    setConnectionStatus('connecting')
    try {
      // For demo purposes, we'll simulate the signaling server
      // In a real implementation, this would connect to your Vercel function
      const roomId = await simulateRoomCreation()
      setRoomId(roomId)
      setConnectionStatus('connected')
      return roomId
    } catch (error) {
      setConnectionStatus('error')
      throw error
    }
  }, [])

  const joinRoom = useCallback(async (roomId: string): Promise<string> => {
    if (!p2pManagerRef.current) {
      throw new Error('P2P manager not initialized')
    }

    setConnectionStatus('connecting')
    try {
      // For demo purposes, we'll simulate joining a room with some peers
      await simulateRoomJoin(roomId)
      setRoomId(roomId)
      setConnectionStatus('connected')
      
      // Add some demo peers
      setTimeout(() => {
        const demoPeers: PeerInfo[] = [
          {
            id: 'peer1',
            name: 'Alice',
            status: 'connected',
            lastSeen: new Date()
          },
          {
            id: 'peer2',
            name: 'Bob', 
            status: 'connected',
            lastSeen: new Date()
          }
        ]
        setPeers(demoPeers)
      }, 1000)
      
      return roomId
    } catch (error) {
      setConnectionStatus('error')
      throw error
    }
  }, [])

  const leaveRoom = useCallback(() => {
    if (p2pManagerRef.current) {
      p2pManagerRef.current.leaveRoom()
    }
    setRoomId(null)
    setConnectionStatus('disconnected')
    setPeers([])
    setTransfers([])
  }, [])

  const sendFile = useCallback(async (file: File, peerId: string): Promise<string> => {
    if (!p2pManagerRef.current) {
      throw new Error('P2P manager not initialized')
    }

    // For demo purposes, simulate file transfer
    const transferId = Math.random().toString(36).substring(2, 15)
    const peer = peers.find(p => p.id === peerId)
    
    const transfer: FileTransfer = {
      id: transferId,
      fileName: file.name,
      fileSize: file.size,
      type: 'upload',
      status: 'active',
      progress: 0,
      speed: Math.random() * 1000000 + 500000, // 0.5-1.5 MB/s
      peerId,
      peerName: peer?.name || 'Unknown',
      startTime: new Date(),
      estimatedTimeRemaining: Math.random() * 300 + 60 // 1-6 minutes
    }

    setTransfers(prev => [...prev, transfer])

    // Simulate progress
    const simulateProgress = () => {
      setTransfers(prev => prev.map(t => {
        if (t.id === transferId && t.status === 'active') {
          const newProgress = Math.min(t.progress + Math.random() * 10 + 5, 100)
          if (newProgress >= 100) {
            return { ...t, progress: 100, status: 'completed' as const }
          }
          return { ...t, progress: newProgress }
        }
        return t
      }))
    }

    const interval = setInterval(() => {
      const currentTransfer = transfers.find(t => t.id === transferId)
      if (!currentTransfer || currentTransfer.status !== 'active' || currentTransfer.progress >= 100) {
        clearInterval(interval)
        return
      }
      simulateProgress()
    }, 1000)

    return transferId
  }, [peers, transfers])

  const pauseTransfer = useCallback((transferId: string) => {
    setTransfers(prev => prev.map(t => 
      t.id === transferId ? { ...t, status: 'paused' as const } : t
    ))
  }, [])

  const resumeTransfer = useCallback((transferId: string) => {
    setTransfers(prev => prev.map(t => 
      t.id === transferId ? { ...t, status: 'active' as const } : t
    ))
  }, [])

  const cancelTransfer = useCallback((transferId: string) => {
    setTransfers(prev => prev.map(t => 
      t.id === transferId ? { ...t, status: 'cancelled' as const } : t
    ))
  }, [])

  const disconnect = useCallback(() => {
    if (p2pManagerRef.current) {
      p2pManagerRef.current.disconnect()
    }
    setConnectionStatus('disconnected')
    setRoomId(null)
    setPeers([])
    setTransfers([])
  }, [])

  return {
    connectionStatus,
    roomId,
    peers,
    transfers,
    connectToServer,
    createRoom,
    joinRoom,
    leaveRoom,
    sendFile,
    pauseTransfer,
    resumeTransfer,
    cancelTransfer,
    disconnect
  }
}

// Demo simulation functions
async function simulateRoomCreation(): Promise<string> {
  return new Promise((resolve) => {
    setTimeout(() => {
      const roomId = Math.random().toString(36).substring(2, 8).toUpperCase()
      resolve(roomId)
    }, 1000)
  })
}

async function simulateRoomJoin(roomId: string): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve()
    }, 1500)
  })
}

