import Peer from 'simple-peer'
import { io, Socket } from 'socket.io-client'

export interface FileChunk {
  id: string
  fileName: string
  chunkIndex: number
  totalChunks: number
  data: ArrayBuffer
  fileSize: number
}

export interface PeerInfo {
  id: string
  name: string
  status: 'connecting' | 'connected' | 'disconnected' | 'error'
  lastSeen?: Date
}

export interface FileTransfer {
  id: string
  fileName: string
  fileSize: number
  type: 'upload' | 'download'
  status: 'pending' | 'active' | 'paused' | 'completed' | 'error' | 'cancelled'
  progress: number
  speed: number
  peerId: string
  peerName: string
  startTime: Date
  estimatedTimeRemaining?: number
  chunks?: Map<number, ArrayBuffer>
  totalChunks?: number
}

export type P2PEventType = 
  | 'peer-connected'
  | 'peer-disconnected'
  | 'file-offer'
  | 'file-chunk'
  | 'transfer-progress'
  | 'transfer-complete'
  | 'transfer-error'
  | 'room-joined'
  | 'room-left'

export interface P2PEvent {
  type: P2PEventType
  data: any
}

export class P2PManager {
  private socket: Socket | null = null
  private peers: Map<string, Peer.Instance> = new Map()
  private peerInfos: Map<string, PeerInfo> = new Map()
  private transfers: Map<string, FileTransfer> = new Map()
  private eventListeners: Map<P2PEventType, ((data: any) => void)[]> = new Map()
  private roomId: string | null = null
  private userId: string
  private userName: string
  private chunkSize = 64 * 1024 // 64KB chunks

  constructor(userName: string = 'Anonymous') {
    this.userId = this.generateUserId()
    this.userName = userName
    this.initializeEventListeners()
  }

  private generateUserId(): string {
    return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15)
  }

  private initializeEventListeners(): void {
    // Initialize event listener arrays
    const eventTypes: P2PEventType[] = [
      'peer-connected', 'peer-disconnected', 'file-offer', 'file-chunk',
      'transfer-progress', 'transfer-complete', 'transfer-error', 'room-joined', 'room-left'
    ]
    eventTypes.forEach(type => {
      this.eventListeners.set(type, [])
    })
  }

  public on(event: P2PEventType, callback: (data: any) => void): void {
    const listeners = this.eventListeners.get(event) || []
    listeners.push(callback)
    this.eventListeners.set(event, listeners)
  }

  public off(event: P2PEventType, callback: (data: any) => void): void {
    const listeners = this.eventListeners.get(event) || []
    const index = listeners.indexOf(callback)
    if (index > -1) {
      listeners.splice(index, 1)
    }
  }

  private emit(event: P2PEventType, data: any): void {
    const listeners = this.eventListeners.get(event) || []
    listeners.forEach(callback => callback(data))
  }

  public async connectToSignalingServer(serverUrl: string = 'ws://localhost:3001'): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        this.socket = io(serverUrl, {
          transports: ['websocket']
        })

        this.socket.on('connect', () => {
          console.log('Connected to signaling server')
          resolve()
        })

        this.socket.on('connect_error', (error) => {
          console.error('Failed to connect to signaling server:', error)
          reject(error)
        })

        this.socket.on('peer-joined', (data: { peerId: string, peerName: string }) => {
          this.handlePeerJoined(data.peerId, data.peerName)
        })

        this.socket.on('peer-left', (data: { peerId: string }) => {
          this.handlePeerLeft(data.peerId)
        })

        this.socket.on('signal', (data: { from: string, signal: any }) => {
          this.handleSignal(data.from, data.signal)
        })

        this.socket.on('room-peers', (data: { peers: Array<{ id: string, name: string }> }) => {
          data.peers.forEach(peer => {
            if (peer.id !== this.userId) {
              this.handlePeerJoined(peer.id, peer.name)
            }
          })
        })

      } catch (error) {
        reject(error)
      }
    })
  }

  public async createRoom(): Promise<string> {
    const roomId = Math.random().toString(36).substring(2, 8).toUpperCase()
    return this.joinRoom(roomId)
  }

  public async joinRoom(roomId: string): Promise<string> {
    if (!this.socket) {
      throw new Error('Not connected to signaling server')
    }

    return new Promise((resolve, reject) => {
      this.socket!.emit('join-room', {
        roomId,
        userId: this.userId,
        userName: this.userName
      })

      this.socket!.once('room-joined', (data: { roomId: string, success: boolean, error?: string }) => {
        if (data.success) {
          this.roomId = roomId
          this.emit('room-joined', { roomId })
          resolve(roomId)
        } else {
          reject(new Error(data.error || 'Failed to join room'))
        }
      })
    })
  }

  public leaveRoom(): void {
    if (this.socket && this.roomId) {
      this.socket.emit('leave-room', { roomId: this.roomId, userId: this.userId })
      this.roomId = null
      
      // Close all peer connections
      this.peers.forEach(peer => peer.destroy())
      this.peers.clear()
      this.peerInfos.clear()
      
      this.emit('room-left', {})
    }
  }

  private handlePeerJoined(peerId: string, peerName: string): void {
    if (peerId === this.userId) return

    const peerInfo: PeerInfo = {
      id: peerId,
      name: peerName,
      status: 'connecting',
      lastSeen: new Date()
    }
    
    this.peerInfos.set(peerId, peerInfo)

    // Create peer connection (initiator if our ID is lexicographically smaller)
    const isInitiator = this.userId < peerId
    const peer = new Peer({
      initiator: isInitiator,
      trickle: false
    })

    this.setupPeerEventHandlers(peer, peerId, peerName)
    this.peers.set(peerId, peer)

    this.emit('peer-connected', peerInfo)
  }

  private handlePeerLeft(peerId: string): void {
    const peer = this.peers.get(peerId)
    if (peer) {
      peer.destroy()
      this.peers.delete(peerId)
    }
    
    const peerInfo = this.peerInfos.get(peerId)
    if (peerInfo) {
      peerInfo.status = 'disconnected'
      this.emit('peer-disconnected', peerInfo)
      this.peerInfos.delete(peerId)
    }
  }

  private handleSignal(fromPeerId: string, signal: any): void {
    const peer = this.peers.get(fromPeerId)
    if (peer) {
      peer.signal(signal)
    }
  }

  private setupPeerEventHandlers(peer: Peer.Instance, peerId: string, peerName: string): void {
    peer.on('signal', (signal) => {
      if (this.socket) {
        this.socket.emit('signal', {
          to: peerId,
          signal
        })
      }
    })

    peer.on('connect', () => {
      console.log(`Connected to peer: ${peerName}`)
      const peerInfo = this.peerInfos.get(peerId)
      if (peerInfo) {
        peerInfo.status = 'connected'
        peerInfo.lastSeen = new Date()
        this.emit('peer-connected', peerInfo)
      }
    })

    peer.on('data', (data) => {
      this.handlePeerData(peerId, data)
    })

    peer.on('error', (error) => {
      console.error(`Peer connection error with ${peerName}:`, error)
      const peerInfo = this.peerInfos.get(peerId)
      if (peerInfo) {
        peerInfo.status = 'error'
        this.emit('peer-disconnected', peerInfo)
      }
    })

    peer.on('close', () => {
      console.log(`Peer connection closed: ${peerName}`)
      this.handlePeerLeft(peerId)
    })
  }

  private handlePeerData(peerId: string, data: Buffer): void {
    try {
      const message = JSON.parse(data.toString())
      
      switch (message.type) {
        case 'file-offer':
          this.handleFileOffer(peerId, message.data)
          break
        case 'file-chunk':
          this.handleFileChunk(peerId, message.data)
          break
        case 'transfer-control':
          this.handleTransferControl(peerId, message.data)
          break
      }
    } catch (error) {
      console.error('Error parsing peer data:', error)
    }
  }

  private handleFileOffer(peerId: string, data: any): void {
    this.emit('file-offer', {
      peerId,
      fileName: data.fileName,
      fileSize: data.fileSize,
      transferId: data.transferId
    })
  }

  private handleFileChunk(peerId: string, data: any): void {
    const transfer = this.transfers.get(data.transferId)
    if (!transfer || transfer.type !== 'download') return

    if (!transfer.chunks) {
      transfer.chunks = new Map()
    }

    // Convert base64 back to ArrayBuffer
    const chunkData = Uint8Array.from(atob(data.chunkData), c => c.charCodeAt(0)).buffer
    transfer.chunks.set(data.chunkIndex, chunkData)

    // Update progress
    transfer.progress = (transfer.chunks.size / (transfer.totalChunks || 1)) * 100
    
    this.emit('transfer-progress', transfer)

    // Check if transfer is complete
    if (transfer.chunks.size === transfer.totalChunks) {
      this.completeFileDownload(transfer)
    }
  }

  private handleTransferControl(peerId: string, data: any): void {
    const transfer = this.transfers.get(data.transferId)
    if (!transfer) return

    switch (data.action) {
      case 'pause':
        transfer.status = 'paused'
        break
      case 'resume':
        transfer.status = 'active'
        break
      case 'cancel':
        transfer.status = 'cancelled'
        break
    }

    this.emit('transfer-progress', transfer)
  }

  public async sendFile(file: File, peerId: string): Promise<string> {
    const peer = this.peers.get(peerId)
    if (!peer) {
      throw new Error('Peer not connected')
    }

    const transferId = this.generateUserId()
    const peerInfo = this.peerInfos.get(peerId)
    
    const transfer: FileTransfer = {
      id: transferId,
      fileName: file.name,
      fileSize: file.size,
      type: 'upload',
      status: 'pending',
      progress: 0,
      speed: 0,
      peerId,
      peerName: peerInfo?.name || 'Unknown',
      startTime: new Date()
    }

    this.transfers.set(transferId, transfer)

    // Send file offer
    const offer = {
      type: 'file-offer',
      data: {
        transferId,
        fileName: file.name,
        fileSize: file.size,
        totalChunks: Math.ceil(file.size / this.chunkSize)
      }
    }

    peer.send(JSON.stringify(offer))

    // Start sending chunks
    this.sendFileChunks(file, transferId, peer)

    return transferId
  }

  private async sendFileChunks(file: File, transferId: string, peer: Peer.Instance): Promise<void> {
    const transfer = this.transfers.get(transferId)
    if (!transfer) return

    transfer.status = 'active'
    const totalChunks = Math.ceil(file.size / this.chunkSize)
    let chunkIndex = 0

    const sendNextChunk = async () => {
      if (transfer.status === 'cancelled' || chunkIndex >= totalChunks) {
        if (chunkIndex >= totalChunks) {
          transfer.status = 'completed'
          transfer.progress = 100
          this.emit('transfer-complete', transfer)
        }
        return
      }

      if (transfer.status === 'paused') {
        setTimeout(sendNextChunk, 100)
        return
      }

      const start = chunkIndex * this.chunkSize
      const end = Math.min(start + this.chunkSize, file.size)
      const chunk = file.slice(start, end)

      try {
        const arrayBuffer = await chunk.arrayBuffer()
        const chunkData = btoa(String.fromCharCode(...new Uint8Array(arrayBuffer)))

        const chunkMessage = {
          type: 'file-chunk',
          data: {
            transferId,
            chunkIndex,
            chunkData,
            totalChunks
          }
        }

        peer.send(JSON.stringify(chunkMessage))

        chunkIndex++
        transfer.progress = (chunkIndex / totalChunks) * 100
        
        // Calculate speed (simplified)
        const elapsed = (Date.now() - transfer.startTime.getTime()) / 1000
        transfer.speed = (chunkIndex * this.chunkSize) / elapsed

        this.emit('transfer-progress', transfer)

        // Continue with next chunk
        setTimeout(sendNextChunk, 10) // Small delay to prevent overwhelming
      } catch (error) {
        console.error('Error sending chunk:', error)
        transfer.status = 'error'
        this.emit('transfer-error', { transfer, error })
      }
    }

    sendNextChunk()
  }

  private completeFileDownload(transfer: FileTransfer): void {
    if (!transfer.chunks || !transfer.totalChunks) return

    // Combine all chunks
    const chunks: ArrayBuffer[] = []
    for (let i = 0; i < transfer.totalChunks; i++) {
      const chunk = transfer.chunks.get(i)
      if (chunk) {
        chunks.push(chunk)
      }
    }

    // Create blob and download
    const blob = new Blob(chunks)
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = transfer.fileName
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)

    transfer.status = 'completed'
    transfer.progress = 100
    this.emit('transfer-complete', transfer)
  }

  public pauseTransfer(transferId: string): void {
    const transfer = this.transfers.get(transferId)
    if (transfer) {
      transfer.status = 'paused'
      this.emit('transfer-progress', transfer)
    }
  }

  public resumeTransfer(transferId: string): void {
    const transfer = this.transfers.get(transferId)
    if (transfer) {
      transfer.status = 'active'
      this.emit('transfer-progress', transfer)
    }
  }

  public cancelTransfer(transferId: string): void {
    const transfer = this.transfers.get(transferId)
    if (transfer) {
      transfer.status = 'cancelled'
      this.transfers.delete(transferId)
      this.emit('transfer-progress', transfer)
    }
  }

  public getPeers(): PeerInfo[] {
    return Array.from(this.peerInfos.values())
  }

  public getTransfers(): FileTransfer[] {
    return Array.from(this.transfers.values())
  }

  public getRoomId(): string | null {
    return this.roomId
  }

  public disconnect(): void {
    this.leaveRoom()
    if (this.socket) {
      this.socket.disconnect()
      this.socket = null
    }
  }
}

