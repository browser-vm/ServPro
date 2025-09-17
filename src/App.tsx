import React, { useState, useCallback } from 'react'
import { v4 as uuidv4 } from 'uuid'
import { FileDropZone } from './components/FileDropZone'
import { PeerStatus } from './components/PeerStatus'
import { TransferProgress } from './components/TransferProgress'
import { useP2P } from './hooks/useP2P'
import './App.css'

interface FileItem {
  id: string
  file: File
  progress: number
  status: 'pending' | 'uploading' | 'completed' | 'error'
}

function App(): React.ReactElement {
  console.log('App component: Starting render')
  
  const [selectedFiles, setSelectedFiles] = useState<FileItem[]>([])
  const [userName] = useState(() => {
    // Generate a random user name for demo
    const names = ['Alice', 'Bob', 'Charlie', 'Diana', 'Eve', 'Frank', 'Grace', 'Henry']
    return names[Math.floor(Math.random() * names.length)]
  })

  const {
    connectionStatus,
    roomId,
    peers,
    transfers,
    createRoom,
    joinRoom,
    leaveRoom,
    sendFile,
    pauseTransfer,
    resumeTransfer,
    cancelTransfer
  } = useP2P(userName)

  console.log('App component: Render completed successfully')

  console.log('App component: Render completed successfully')

  const handleFilesSelected = useCallback((files: File[]) => {
    const newFiles: FileItem[] = files.map(file => ({
      id: uuidv4(),
      file,
      progress: 0,
      status: 'pending' as const
    }))
    
    setSelectedFiles(prev => [...prev, ...newFiles])

    // Auto-send files to connected peers for demo
    if (peers.length > 0 && newFiles.length > 0) {
      newFiles.forEach(fileItem => {
        peers.forEach((peer: any) => {
          sendFile(fileItem.file, peer.id).catch(console.error)
        })
      })
    }
  }, [peers, sendFile])

  const handleRemoveFile = useCallback((id: string) => {
    setSelectedFiles(prev => prev.filter(file => file.id !== id))
  }, [])

  const handleCreateRoom = useCallback(async () => {
    try {
      await createRoom()
    } catch (error) {
      console.error('Failed to create room:', error)
    }
  }, [createRoom])

  const handleJoinRoom = useCallback(async (roomId: string) => {
    try {
      await joinRoom(roomId)
    } catch (error) {
      console.error('Failed to join room:', error)
    }
  }, [joinRoom])

  const handleLeaveRoom = useCallback(() => {
    leaveRoom()
    setSelectedFiles([]) // Clear selected files when leaving room
  }, [leaveRoom])

  // Convert P2P transfers to the format expected by TransferProgress component
  const formattedTransfers = transfers.map((transfer: any) => ({
    ...transfer,
    status: transfer.status,
    type: transfer.type
  }))

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <header className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            P2P File Share
          </h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Secure peer-to-peer file sharing without servers. Your files are transferred directly between devices with end-to-end encryption.
          </p>
          {userName && (
            <p className="text-sm text-gray-500 mt-2">
              Connected as: <span className="font-medium text-blue-600">{userName}</span>
            </p>
          )}
        </header>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - File Upload */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow-lg p-6 mb-8">
              <h2 className="text-xl font-semibold text-gray-800 mb-6">
                Select Files to Share
              </h2>
              <FileDropZone
                onFilesSelected={handleFilesSelected}
                selectedFiles={selectedFiles}
                onRemoveFile={handleRemoveFile}
              />
              
              {selectedFiles.length > 0 && peers.length === 0 && (
                <div className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <p className="text-sm text-yellow-800">
                    <strong>Tip:</strong> Create or join a room to start sharing files with other users.
                  </p>
                </div>
              )}
            </div>

            {/* Transfer Progress */}
            {formattedTransfers.length > 0 && (
              <TransferProgress
                transfers={formattedTransfers}
                onPauseTransfer={pauseTransfer}
                onResumeTransfer={resumeTransfer}
                onCancelTransfer={cancelTransfer}
              />
            )}
          </div>

          {/* Right Column - Peer Status */}
          <div className="lg:col-span-1">
            <PeerStatus
              connectionStatus={connectionStatus}
              peers={peers.map((peer: any) => ({
                ...peer,
                status: peer.status
              }))}
              roomId={roomId ?? undefined}
              onCreateRoom={handleCreateRoom}
              onJoinRoom={handleJoinRoom}
              onLeaveRoom={handleLeaveRoom}
            />

            {/* Instructions */}
            {connectionStatus === 'disconnected' && (
              <div className="mt-6 bg-white rounded-lg shadow-lg p-6">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">
                  How it works
                </h3>
                <div className="space-y-3 text-sm text-gray-600">
                  <div className="flex items-start space-x-2">
                    <span className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-xs font-medium">1</span>
                    <p>Create a new room or join an existing one using a room ID</p>
                  </div>
                  <div className="flex items-start space-x-2">
                    <span className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-xs font-medium">2</span>
                    <p>Share the room ID with others to invite them to join</p>
                  </div>
                  <div className="flex items-start space-x-2">
                    <span className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-xs font-medium">3</span>
                    <p>Select files to share - they'll be sent directly to connected peers</p>
                  </div>
                  <div className="flex items-start space-x-2">
                    <span className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-xs font-medium">4</span>
                    <p>Files are transferred peer-to-peer with no server storage</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <footer className="text-center mt-16 text-gray-500">
          <p className="text-sm">
            Built with React, TypeScript, and WebRTC for secure peer-to-peer file sharing
          </p>
          <p className="text-xs mt-2">
            Note: This is a demo version with simulated P2P connections. 
            Full WebRTC implementation requires a signaling server.
          </p>
        </footer>
      </div>
    </div>
  )
}

export default App
