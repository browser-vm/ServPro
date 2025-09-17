import * as React from 'react'
import { Users, Wifi, WifiOff, Clock, CheckCircle, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'

export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error'

interface Peer {
  id: string
  name: string
  status: ConnectionStatus
  lastSeen?: Date
}

interface PeerStatusProps {
  connectionStatus: ConnectionStatus
  peers: Peer[]
  roomId?: string
  onCreateRoom: () => void
  onJoinRoom: (roomId: string) => void
  onLeaveRoom: () => void
}

export const PeerStatus: React.FC<PeerStatusProps> = ({
  connectionStatus,
  peers,
  roomId,
  onCreateRoom,
  onJoinRoom,
  onLeaveRoom
}) => {
  const getStatusIcon = (status: ConnectionStatus) => {
    switch (status) {
      case 'connected':
        return <Wifi className="w-5 h-5 text-green-500" />
      case 'connecting':
        return <Clock className="w-5 h-5 text-yellow-500 animate-spin" />
      case 'error':
        return <AlertCircle className="w-5 h-5 text-red-500" />
      default:
        return <WifiOff className="w-5 h-5 text-gray-400" />
    }
  }

  const getStatusText = (status: ConnectionStatus) => {
    switch (status) {
      case 'connected': return 'Connected'
      case 'connecting': return 'Connecting...'
      case 'error': return 'Connection Error'
      default: return 'Disconnected'
    }
  }

  const getStatusColor = (status: ConnectionStatus) => {
    switch (status) {
      case 'connected': return 'text-green-600'
      case 'connecting': return 'text-yellow-600'
      case 'error': return 'text-red-600'
      default: return 'text-gray-600'
    }
  }

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold text-gray-800 flex items-center">
          <Users className="w-6 h-6 mr-2" />
          Peer Connections
        </h2>
        
        <div className="flex items-center space-x-2">
          {getStatusIcon(connectionStatus)}
          <span className={`font-medium ${getStatusColor(connectionStatus)}`}>
            {getStatusText(connectionStatus)}
          </span>
        </div>
      </div>

      {/* Room Controls */}
      <div className="mb-6">
        {!roomId ? (
          <div className="space-y-4">
            <div className="text-center">
              <p className="text-gray-600 mb-4">
                Create a room to start sharing files or join an existing room
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Button onClick={onCreateRoom} className="flex-1 sm:flex-none">
                  Create New Room
                </Button>
                <div className="flex gap-2 flex-1 sm:flex-none">
                  <input
                    type="text"
                    placeholder="Enter Room ID"
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') {
                        const target = e.target as HTMLInputElement
                        if (target.value.trim()) {
                          onJoinRoom(target.value.trim())
                        }
                      }
                    }}
                  />
                  <Button 
                    variant="outline"
                    onClick={() => {
                      const input = document.querySelector('input[placeholder="Enter Room ID"]') as HTMLInputElement
                      if (input?.value.trim()) {
                        onJoinRoom(input.value.trim())
                      }
                    }}
                  >
                    Join
                  </Button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-blue-800">Room ID</p>
                <p className="text-lg font-mono text-blue-900">{roomId}</p>
                <p className="text-xs text-blue-600 mt-1">
                  Share this ID with others to let them join your room
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={onLeaveRoom}>
                Leave Room
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Peers List */}
      <div>
        <h3 className="text-lg font-medium text-gray-700 mb-3">
          Connected Peers ({peers.length})
        </h3>
        
        {peers.length === 0 ? (
          <div className="text-center py-8">
            <Users className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500">No peers connected</p>
            <p className="text-sm text-gray-400 mt-1">
              Share your room ID to invite others
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {peers.map((peer) => (
              <div
                key={peer.id}
                className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
              >
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-gradient-to-br from-blue-400 to-purple-500 rounded-full flex items-center justify-center">
                    <span className="text-white text-sm font-medium">
                      {peer.name.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">{peer.name}</p>
                    <p className="text-xs text-gray-500">
                      {peer.lastSeen ? `Last seen ${peer.lastSeen.toLocaleTimeString()}` : 'Online'}
                    </p>
                  </div>
                </div>
                
                <div className="flex items-center space-x-2">
                  {peer.status === 'connected' ? (
                    <CheckCircle className="w-4 h-4 text-green-500" />
                  ) : (
                    <Clock className="w-4 h-4 text-yellow-500" />
                  )}
                  <span className={`text-xs font-medium ${getStatusColor(peer.status)}`}>
                    {getStatusText(peer.status)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

