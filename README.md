# P2P File Share

A serverless peer-to-peer file sharing application built with React, TypeScript, TailwindCSS, and Vercel Functions.

## Features

- 🔒 **Secure P2P Transfer**: Files are transferred directly between peers with no server storage
- 🌐 **Serverless Architecture**: Uses Vercel Functions for signaling server coordination
- 📱 **Responsive Design**: Works seamlessly on desktop and mobile devices
- 🎨 **Modern UI**: Beautiful interface built with TailwindCSS and shadcn/ui components
- ⚡ **Real-time Progress**: Live transfer progress with pause/resume/cancel controls
- 🏠 **Room-based Sharing**: Create or join rooms to share files with specific groups
- 🔄 **WebRTC Technology**: Direct peer connections for maximum privacy and speed

## Architecture

### Frontend
- **React 19** with TypeScript for type safety
- **TailwindCSS** for styling and responsive design
- **shadcn/ui** components for consistent UI elements
- **Lucide React** for icons
- **simple-peer** for WebRTC peer connections
- **socket.io-client** for signaling communication

### Backend
- **Vercel Functions** for serverless signaling server
- **HTTP-based signaling** with WebSocket fallback documentation
- **In-memory room management** (can be extended with Redis/DynamoDB)
- **CORS-enabled APIs** for cross-origin requests

## Getting Started

### Prerequisites
- Node.js 18+ 
- pnpm (recommended) or npm

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd p2p-file-share
```

2. Install dependencies:
```bash
pnpm install
```

3. Start the development server:
```bash
pnpm run dev
```

4. Open [http://localhost:5173](http://localhost:5173) in your browser

### Building for Production

```bash
pnpm run build
```

The built files will be in the `dist` directory.

## Deployment

### Vercel (Recommended)

1. Install Vercel CLI:
```bash
npm i -g vercel
```

2. Deploy to Vercel:
```bash
vercel
```

The application will be deployed with:
- Static frontend served from CDN
- Serverless functions for signaling server
- Automatic HTTPS and global distribution

### Other Platforms

The application can be deployed to any static hosting service:
- Netlify
- Cloudflare Pages
- GitHub Pages
- AWS S3 + CloudFront

For the signaling server, you'll need to:
- Deploy the API functions to a serverless platform
- Update the API endpoints in the frontend code

## API Endpoints

### POST /api/signaling

Room and peer management endpoint.

#### Create Room
```json
{
  "action": "create-room"
}
```

#### Join Room
```json
{
  "action": "join-room",
  "roomId": "ABC123",
  "peerId": "user-123",
  "peerName": "Alice"
}
```

#### Leave Room
```json
{
  "action": "leave-room",
  "roomId": "ABC123",
  "peerId": "user-123"
}
```

#### Signal Forwarding
```json
{
  "action": "signal",
  "roomId": "ABC123",
  "peerId": "user-123",
  "targetPeerId": "user-456",
  "signal": { /* WebRTC signal data */ }
}
```

### GET /api/signaling?roomId=ABC123

Get room information and peer list.

### DELETE /api/signaling?roomId=ABC123

Delete a room (admin function).

## How It Works

1. **Room Creation**: Users create or join rooms using a 6-character room ID
2. **Peer Discovery**: The signaling server coordinates peer discovery within rooms
3. **WebRTC Connection**: Peers establish direct WebRTC connections for file transfer
4. **File Chunking**: Large files are split into chunks for efficient transfer
5. **Progress Tracking**: Real-time progress updates with transfer controls

## File Transfer Process

1. User selects files using drag & drop or file picker
2. Files are automatically offered to all connected peers in the room
3. Receiving peers can accept/decline file transfers
4. Files are chunked (64KB chunks) and transferred via WebRTC data channels
5. Progress is tracked and displayed in real-time
6. Completed files are automatically downloaded to the recipient's device

## Security Features

- **No Server Storage**: Files never touch the server - direct peer transfer only
- **End-to-End Transfer**: WebRTC provides encrypted peer-to-peer connections
- **Temporary Rooms**: Rooms are automatically cleaned up after 24 hours
- **No File Persistence**: Files exist only during active transfers

## Browser Compatibility

- Chrome 60+
- Firefox 55+
- Safari 11+
- Edge 79+

WebRTC support is required for peer-to-peer functionality.

## Development

### Project Structure

```
p2p-file-share/
├── src/
│   ├── components/          # React components
│   │   ├── FileDropZone.tsx # File upload interface
│   │   ├── PeerStatus.tsx   # Peer connection status
│   │   └── TransferProgress.tsx # Transfer progress tracking
│   ├── hooks/
│   │   └── useP2P.ts        # P2P functionality hook
│   ├── services/
│   │   └── P2PManager.ts    # WebRTC and file transfer logic
│   ├── App.tsx              # Main application component
│   └── main.tsx             # Application entry point
├── api/
│   ├── signaling.ts         # Signaling server function
│   └── websocket.ts         # WebSocket documentation
├── public/                  # Static assets
├── vercel.json             # Vercel deployment configuration
└── package.json            # Dependencies and scripts
```

### Key Components

- **FileDropZone**: Handles file selection with drag & drop support
- **PeerStatus**: Manages room creation/joining and displays connected peers
- **TransferProgress**: Shows active and completed file transfers
- **P2PManager**: Core service for WebRTC connections and file transfers
- **useP2P**: React hook that integrates P2P functionality with UI

### Adding Features

To extend the application:

1. **File Filtering**: Add file type restrictions in `FileDropZone`
2. **Chat Functionality**: Extend WebRTC data channels for messaging
3. **User Authentication**: Add user accounts and persistent rooms
4. **File Encryption**: Add client-side encryption before transfer
5. **Mobile App**: Use React Native with the same core logic

## Limitations

- **Signaling Server**: Current HTTP-based signaling has limitations vs. WebSocket
- **NAT Traversal**: May require STUN/TURN servers for some network configurations
- **File Size**: Browser memory limits affect maximum file sizes
- **Concurrent Transfers**: Limited by browser connection limits

## Production Considerations

For production deployment:

1. **WebSocket Signaling**: Implement proper WebSocket signaling server
2. **STUN/TURN Servers**: Add ICE servers for NAT traversal
3. **Database**: Replace in-memory storage with Redis/DynamoDB
4. **Monitoring**: Add error tracking and analytics
5. **Rate Limiting**: Implement API rate limiting
6. **File Validation**: Add file type and size validation

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

MIT License - see LICENSE file for details.

## Support

For issues and questions:
- Create an issue on GitHub
- Check the documentation in `/api/websocket` for WebSocket alternatives
- Review the browser console for debugging information

---

Built with ❤️ using React, TypeScript, and WebRTC

