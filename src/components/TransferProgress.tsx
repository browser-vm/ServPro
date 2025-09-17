import * as React from 'react'
import { Download, Upload, Pause, Play, X, CheckCircle, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'

export type TransferStatus = 'pending' | 'active' | 'paused' | 'completed' | 'error' | 'cancelled'
export type TransferType = 'upload' | 'download'

interface Transfer {
  id: string
  fileName: string
  fileSize: number
  type: TransferType
  status: TransferStatus
  progress: number
  speed: number // bytes per second
  peerId: string
  peerName: string
  startTime: Date
  estimatedTimeRemaining?: number
}

interface TransferProgressProps {
  transfers: Transfer[]
  onPauseTransfer: (id: string) => void
  onResumeTransfer: (id: string) => void
  onCancelTransfer: (id: string) => void
}

export const TransferProgress: React.FC<TransferProgressProps> = ({
  transfers,
  onPauseTransfer,
  onResumeTransfer,
  onCancelTransfer
}) => {
  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  const formatSpeed = (bytesPerSecond: number): string => {
    return formatFileSize(bytesPerSecond) + '/s'
  }

  const formatTime = (seconds: number): string => {
    if (seconds < 60) return `${Math.round(seconds)}s`
    if (seconds < 3600) return `${Math.round(seconds / 60)}m`
    return `${Math.round(seconds / 3600)}h`
  }

  const getStatusIcon = (status: TransferStatus, type: TransferType) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="w-5 h-5 text-green-500" />
      case 'error':
      case 'cancelled':
        return <AlertCircle className="w-5 h-5 text-red-500" />
      case 'paused':
        return <Pause className="w-5 h-5 text-yellow-500" />
      default:
        return type === 'upload' 
          ? <Upload className="w-5 h-5 text-blue-500" />
          : <Download className="w-5 h-5 text-green-500" />
    }
  }

  const getStatusColor = (status: TransferStatus): string => {
    switch (status) {
      case 'completed': return 'text-green-600'
      case 'error':
      case 'cancelled': return 'text-red-600'
      case 'paused': return 'text-yellow-600'
      case 'active': return 'text-blue-600'
      default: return 'text-gray-600'
    }
  }

  const activeTransfers = transfers.filter(t => ['pending', 'active', 'paused'].includes(t.status))
  const completedTransfers = transfers.filter(t => ['completed', 'error', 'cancelled'].includes(t.status))

  if (transfers.length === 0) {
    return null
  }

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <h2 className="text-xl font-semibold text-gray-800 mb-6">
        File Transfers
      </h2>

      {/* Active Transfers */}
      {activeTransfers.length > 0 && (
        <div className="mb-6">
          <h3 className="text-lg font-medium text-gray-700 mb-3">
            Active ({activeTransfers.length})
          </h3>
          <div className="space-y-4">
            {activeTransfers.map((transfer) => (
              <div
                key={transfer.id}
                className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow duration-200"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center space-x-3">
                    {getStatusIcon(transfer.status, transfer.type)}
                    <div>
                      <p className="font-medium text-gray-900">{transfer.fileName}</p>
                      <p className="text-sm text-gray-500">
                        {transfer.type === 'upload' ? 'To' : 'From'} {transfer.peerName}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    {transfer.status === 'active' && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onPauseTransfer(transfer.id)}
                      >
                        <Pause className="w-4 h-4" />
                      </Button>
                    )}
                    
                    {transfer.status === 'paused' && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onResumeTransfer(transfer.id)}
                      >
                        <Play className="w-4 h-4" />
                      </Button>
                    )}
                    
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onCancelTransfer(transfer.id)}
                      className="text-red-500 hover:text-red-700"
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="mb-2">
                  <div className="flex justify-between text-sm text-gray-600 mb-1">
                    <span>{Math.round(transfer.progress)}%</span>
                    <span>{formatFileSize(transfer.fileSize * transfer.progress / 100)} / {formatFileSize(transfer.fileSize)}</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className={`h-2 rounded-full transition-all duration-300 ${
                        transfer.status === 'active' ? 'bg-blue-500' : 'bg-gray-400'
                      }`}
                      style={{ width: `${transfer.progress}%` }}
                    />
                  </div>
                </div>

                {/* Transfer Stats */}
                <div className="flex justify-between text-sm text-gray-500">
                  <span className={getStatusColor(transfer.status)}>
                    {transfer.status.charAt(0).toUpperCase() + transfer.status.slice(1)}
                  </span>
                  <div className="flex space-x-4">
                    {transfer.status === 'active' && (
                      <>
                        <span>{formatSpeed(transfer.speed)}</span>
                        {transfer.estimatedTimeRemaining && (
                          <span>ETA: {formatTime(transfer.estimatedTimeRemaining)}</span>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Completed Transfers */}
      {completedTransfers.length > 0 && (
        <div>
          <h3 className="text-lg font-medium text-gray-700 mb-3">
            Recent ({completedTransfers.slice(-5).length})
          </h3>
          <div className="space-y-2">
            {completedTransfers.slice(-5).map((transfer) => (
              <div
                key={transfer.id}
                className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
              >
                <div className="flex items-center space-x-3">
                  {getStatusIcon(transfer.status, transfer.type)}
                  <div>
                    <p className="font-medium text-gray-900">{transfer.fileName}</p>
                    <p className="text-xs text-gray-500">
                      {transfer.type === 'upload' ? 'Sent to' : 'Received from'} {transfer.peerName}
                    </p>
                  </div>
                </div>
                
                <div className="text-right">
                  <p className={`text-sm font-medium ${getStatusColor(transfer.status)}`}>
                    {transfer.status.charAt(0).toUpperCase() + transfer.status.slice(1)}
                  </p>
                  <p className="text-xs text-gray-500">
                    {formatFileSize(transfer.fileSize)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

