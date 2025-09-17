import { VercelRequest, VercelResponse } from '@vercel/node'

interface Room {
  id: string
  peers: Map<string, PeerInfo>
  createdAt: Date
}

interface PeerInfo {
  id: string
  name: string
  socketId?: string
  lastSeen: Date
}

interface SignalMessage {
  type: 'join-room' | 'leave-room' | 'signal' | 'peer-list'
  roomId?: string
  peerId?: string
  peerName?: string
  targetPeerId?: string
  signal?: any
  data?: any
}

// In-memory storage for demo purposes
// In production, you'd use a database like Redis or DynamoDB
const rooms = new Map<string, Room>()
const peerConnections = new Map<string, string>() // socketId -> peerId

// Clean up old rooms (older than 24 hours)
const cleanupOldRooms = () => {
  const now = new Date()
  const maxAge = 24 * 60 * 60 * 1000 // 24 hours
  
  for (const [roomId, room] of rooms.entries()) {
    if (now.getTime() - room.createdAt.getTime() > maxAge) {
      rooms.delete(roomId)
    }
  }
}

// HTTP endpoint for room management
export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')
  
  if (req.method === 'OPTIONS') {
    return res.status(200).end()
  }

  cleanupOldRooms()

  const { method, body, query } = req

  try {
    switch (method) {
      case 'POST':
        return handlePostRequest(req, res)
      case 'GET':
        return handleGetRequest(req, res)
      case 'DELETE':
        return handleDeleteRequest(req, res)
      default:
        return res.status(405).json({ error: 'Method not allowed' })
    }
  } catch (error) {
    console.error('Signaling server error:', error)
    return res.status(500).json({ error: 'Internal server error' })
  }
}

async function handlePostRequest(req: VercelRequest, res: VercelResponse) {
  const { action, roomId, peerId, peerName, targetPeerId, signal } = req.body

  switch (action) {
    case 'create-room':
      return createRoom(res)
    
    case 'join-room':
      return joinRoom(res, roomId, peerId, peerName)
    
    case 'leave-room':
      return leaveRoom(res, roomId, peerId)
    
    case 'signal':
      return forwardSignal(res, roomId, peerId, targetPeerId, signal)
    
    default:
      return res.status(400).json({ error: 'Invalid action' })
  }
}

async function handleGetRequest(req: VercelRequest, res: VercelResponse) {
  const { roomId } = req.query

  if (roomId && typeof roomId === 'string') {
    return getRoomInfo(res, roomId)
  }

  return res.status(400).json({ error: 'Room ID required' })
}

async function handleDeleteRequest(req: VercelRequest, res: VercelResponse) {
  const { roomId } = req.query

  if (roomId && typeof roomId === 'string') {
    return deleteRoom(res, roomId)
  }

  return res.status(400).json({ error: 'Room ID required' })
}

function createRoom(res: VercelResponse) {
  const roomId = generateRoomId()
  const room: Room = {
    id: roomId,
    peers: new Map(),
    createdAt: new Date()
  }
  
  rooms.set(roomId, room)
  
  return res.status(201).json({
    success: true,
    roomId,
    message: 'Room created successfully'
  })
}

function joinRoom(res: VercelResponse, roomId: string, peerId: string, peerName: string) {
  if (!roomId || !peerId || !peerName) {
    return res.status(400).json({ error: 'Missing required fields' })
  }

  let room = rooms.get(roomId)
  if (!room) {
    // Auto-create room if it doesn't exist
    room = {
      id: roomId,
      peers: new Map(),
      createdAt: new Date()
    }
    rooms.set(roomId, room)
  }

  const peerInfo: PeerInfo = {
    id: peerId,
    name: peerName,
    lastSeen: new Date()
  }

  room.peers.set(peerId, peerInfo)

  // Get list of other peers in the room
  const otherPeers = Array.from(room.peers.values()).filter(p => p.id !== peerId)

  return res.status(200).json({
    success: true,
    roomId,
    peerId,
    peers: otherPeers.map(p => ({ id: p.id, name: p.name })),
    message: 'Joined room successfully'
  })
}

function leaveRoom(res: VercelResponse, roomId: string, peerId: string) {
  if (!roomId || !peerId) {
    return res.status(400).json({ error: 'Missing required fields' })
  }

  const room = rooms.get(roomId)
  if (!room) {
    return res.status(404).json({ error: 'Room not found' })
  }

  room.peers.delete(peerId)

  // Delete room if empty
  if (room.peers.size === 0) {
    rooms.delete(roomId)
  }

  return res.status(200).json({
    success: true,
    message: 'Left room successfully'
  })
}

function forwardSignal(res: VercelResponse, roomId: string, fromPeerId: string, toPeerId: string, signal: any) {
  if (!roomId || !fromPeerId || !toPeerId || !signal) {
    return res.status(400).json({ error: 'Missing required fields' })
  }

  const room = rooms.get(roomId)
  if (!room) {
    return res.status(404).json({ error: 'Room not found' })
  }

  const fromPeer = room.peers.get(fromPeerId)
  const toPeer = room.peers.get(toPeerId)

  if (!fromPeer || !toPeer) {
    return res.status(404).json({ error: 'Peer not found' })
  }

  // In a real WebSocket implementation, you would forward the signal to the target peer
  // For this HTTP-based demo, we'll just acknowledge the signal
  return res.status(200).json({
    success: true,
    message: 'Signal forwarded',
    from: fromPeerId,
    to: toPeerId
  })
}

function getRoomInfo(res: VercelResponse, roomId: string) {
  const room = rooms.get(roomId)
  if (!room) {
    return res.status(404).json({ error: 'Room not found' })
  }

  const peers = Array.from(room.peers.values()).map(p => ({
    id: p.id,
    name: p.name,
    lastSeen: p.lastSeen
  }))

  return res.status(200).json({
    success: true,
    roomId,
    peers,
    peerCount: peers.length,
    createdAt: room.createdAt
  })
}

function deleteRoom(res: VercelResponse, roomId: string) {
  const room = rooms.get(roomId)
  if (!room) {
    return res.status(404).json({ error: 'Room not found' })
  }

  rooms.delete(roomId)

  return res.status(200).json({
    success: true,
    message: 'Room deleted successfully'
  })
}

function generateRoomId(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
  let result = ''
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return result
}

