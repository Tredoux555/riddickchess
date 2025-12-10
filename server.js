const { createServer } = require('http');
const { parse } = require('url');
const next = require('next');
const { Server } = require('socket.io');
const mongoose = require('mongoose');
const { Chess } = require('chess.js');
// Load environment variables - try .env.local first, then fallback to regular .env
if (require('fs').existsSync('.env.local')) {
  require('dotenv').config({ path: '.env.local' });
} else {
  require('dotenv').config();
}

const dev = process.env.NODE_ENV !== 'production';
// In production, use 0.0.0.0 to listen on all interfaces
const hostname = process.env.HOSTNAME || (dev ? '127.0.0.1' : '0.0.0.0');
const port = parseInt(process.env.PORT || '3000', 10);

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

// Connect to MongoDB
const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI || MONGODB_URI.includes('xxxxx') || MONGODB_URI.includes('username:password')) {
  console.warn('⚠️  WARNING: MONGODB_URI is not set or is using placeholder values.');
  console.warn('⚠️  The server will start, but database features will not work.');
  console.warn('⚠️  Please update .env.local with your MongoDB Atlas connection string.');
} else {
  mongoose.connect(MONGODB_URI, {
    bufferCommands: false,
  }).then(() => {
    console.log('✅ MongoDB connected');
  }).catch((error) => {
    console.error('❌ MongoDB connection error:', error.message);
    console.warn('⚠️  Server will continue without database connection.');
  });
}

// Define Game model schema (matches src/models/Game.ts)
const GameSchema = new mongoose.Schema({
  whitePlayer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  blackPlayer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  fen: { type: String, default: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1' },
  pgn: { type: String, default: '' },
  status: { type: String, enum: ['active', 'finished', 'abandoned'], default: 'active' },
  winner: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

const GameModel = mongoose.models.Game || mongoose.model('Game', GameSchema);

app.prepare().then(() => {
  const httpServer = createServer(async (req, res) => {
    try {
      const parsedUrl = parse(req.url, true);
      await handle(req, res, parsedUrl);
    } catch (err) {
      console.error('Error occurred handling', req.url, err);
      res.statusCode = 500;
      res.end('internal server error');
    }
  });

  const io = new Server(httpServer, {
    cors: {
      origin: process.env.NEXTAUTH_URL || 'http://localhost:3000',
      methods: ['GET', 'POST'],
      credentials: true,
    },
    transports: ['websocket', 'polling'],
    allowEIO3: true,
    pingTimeout: 60000,
    pingInterval: 25000,
  });

  // Store game states in memory for quick access
  const games = new Map(); // Changed from gameStates to match firstproject structure
  const userSockets = new Map(); // Track user ID to socket ID mapping
  const pendingChallenges = new Map(); // Track pending challenges: challengeId -> { challengerId, opponentId, challengerName }

  io.on('connection', (socket) => {
    console.log('=== Client connected ===');
    console.log('Socket ID:', socket.id);
    console.log('Total connections:', io.engine.clientsCount);

    // Register user socket
    socket.on('registerUser', ({ userId }) => {
      // Normalize user ID to string (trim whitespace, ensure consistent format)
      const userIdStr = userId?.toString().trim() || String(userId).trim();
      
      console.log('🔵🔵🔵 === User registration received ===');
      console.log('🔵🔵🔵 User ID (raw):', userId, 'Type:', typeof userId);
      console.log('🔵🔵🔵 User ID (normalized):', userIdStr);
      console.log('🔵🔵🔵 Socket ID:', socket.id);
      console.log('🔵🔵🔵 Socket connected:', socket.connected);
      
      // Remove old socket for this user if exists (in case of reconnection)
      for (const [uid, sid] of userSockets.entries()) {
        if (uid === userIdStr && sid !== socket.id) {
          console.log('⚠️ Removing old socket for user:', userIdStr, 'Old socket:', sid);
          userSockets.delete(uid);
        }
      }
      
      userSockets.set(userIdStr, socket.id);
      socket.userId = userIdStr;
      
      console.log('🔵🔵🔵 Total online users:', Array.from(userSockets.keys()));
      console.log('🔵🔵🔵 All online user IDs:', Array.from(userSockets.keys()));
      console.log('🔵🔵🔵 Total sockets in map:', userSockets.size);
      
      // Broadcast that user came online to all clients
      io.emit('userOnline', userIdStr);
      console.log('✅✅✅ Broadcasted userOnline event for:', userIdStr);
      
      // CRITICAL: Send the updated list to ALL clients (including the newly connected one)
      const onlineUserIds = Array.from(userSockets.keys()).map(id => {
        const idStr = (id?.toString() || String(id)).trim();
        return idStr;
      });
      console.log('🔵🔵🔵 === Broadcasting onlineUsers to ALL clients ===');
      console.log('🔵🔵🔵 Online user IDs array:', onlineUserIds);
      console.log('🔵🔵🔵 Total clients connected:', io.engine.clientsCount);
      console.log('🔵🔵🔵 All socket IDs:', Array.from(io.sockets.sockets.keys()));
      
      // Send to the newly registered user
      socket.emit('onlineUsers', onlineUserIds);
      console.log('✅✅✅ Sent onlineUsers to newly registered socket:', socket.id);
      console.log('✅✅✅ Data sent:', onlineUserIds);
      
      // Broadcast to ALL other clients to update their lists
      io.emit('onlineUsers', onlineUserIds);
      console.log('✅✅✅ Broadcasted onlineUsers to ALL clients (total:', io.engine.clientsCount, ')');
      console.log('✅✅✅ Broadcasting to all socket IDs:', Array.from(io.sockets.sockets.keys()));
    });

    // Handle getOnlineUsers request
    socket.on('getOnlineUsers', () => {
      const onlineUserIds = Array.from(userSockets.keys()).map(id => {
        const idStr = (id?.toString() || String(id)).trim();
        return idStr;
      });
      console.log('=== getOnlineUsers called ===');
      console.log('Socket requesting:', socket.id);
      console.log('Socket connected:', socket.connected);
      console.log('Socket userId:', socket.userId);
      console.log('Online user IDs (raw):', Array.from(userSockets.keys()));
      console.log('Online user IDs (normalized):', onlineUserIds);
      console.log('Total online:', onlineUserIds.length);
      console.log('Total sockets connected:', io.engine.clientsCount);
      console.log('Sending to socket:', socket.id);
      
      if (socket.connected) {
        socket.emit('onlineUsers', onlineUserIds);
        console.log('✅ Sent onlineUsers event to socket:', socket.id);
        console.log('   Data sent:', onlineUserIds);
      } else {
        console.error('❌ Socket not connected, cannot send onlineUsers');
      }
    });

    // Handle challenge request
    socket.on('sendChallenge', ({ opponentId, challengerId, challengerName, challengeId }) => {
      try {
        console.log('=== Challenge request received ===');
        console.log('Opponent ID (raw):', opponentId, typeof opponentId);
        console.log('Challenger ID:', challengerId);
        console.log('Challenge ID:', challengeId);
        
        const opponentIdStr = opponentId?.toString();
        console.log('Opponent ID (stringified):', opponentIdStr);
        console.log('Online users map:', Array.from(userSockets.entries()).map(([id, sockId]) => ({ userId: id, socketId: sockId })));
        console.log('Online user IDs:', Array.from(userSockets.keys()));
        
        const opponentSocketId = userSockets.get(opponentIdStr);
        console.log('Opponent socket ID lookup result:', opponentSocketId);
        
        if (opponentSocketId) {
          // Store the challenge
          pendingChallenges.set(challengeId, {
            challengerId,
            opponentId: opponentIdStr,
            challengerName: challengerName || 'Someone',
          });
          
          console.log('📤 Sending challengeRequest event to socket:', opponentSocketId);
          console.log('Event data:', {
            challengerId,
            challengerName: challengerName || 'Someone',
            challengeId,
          });
          
          // Send challenge request to opponent
          io.to(opponentSocketId).emit('challengeRequest', {
            challengerId,
            challengerName: challengerName || 'Someone',
            challengeId,
          });
          
          console.log('✅ Challenge sent to opponent socket:', opponentSocketId);
          console.log('Challenge details:', challengeId, 'from', challengerId, 'to', opponentIdStr);
          
          // Also send confirmation to challenger
          socket.emit('challengeSent', { opponentId: opponentIdStr });
        } else {
          console.log('❌ Opponent', opponentIdStr, 'not found in userSockets');
          console.log('Available online users:', Array.from(userSockets.keys()));
          console.log('Trying alternative lookup methods...');
          
          // Try alternative ID formats
          let found = false;
          for (const [userId, sockId] of userSockets.entries()) {
            if (userId === opponentIdStr || 
                userId.toString() === opponentIdStr ||
                String(userId) === String(opponentIdStr)) {
              console.log('✅ Found opponent with alternative lookup:', userId, '->', sockId);
              io.to(sockId).emit('challengeRequest', {
                challengerId,
                challengerName: challengerName || 'Someone',
                challengeId,
              });
              found = true;
              break;
            }
          }
          
          if (!found) {
            socket.emit('error', `User is not online. They need to be logged in to receive challenges.`);
          }
        }
      } catch (error) {
        console.error('Error sending challenge:', error);
        socket.emit('error', 'Failed to send challenge: ' + error.message);
      }
    });

    // Handle challenge acceptance
    socket.on('acceptChallenge', async ({ challengeId, challengerId }) => {
      try {
        const challenge = pendingChallenges.get(challengeId);
        if (!challenge) {
          socket.emit('error', 'Challenge not found');
          return;
        }

        // Verify the socket belongs to the opponent (the one being challenged)
        const currentUserId = socket.userId?.toString();
        if (currentUserId !== challenge.opponentId?.toString()) {
          socket.emit('error', 'You are not the challenged player');
          return;
        }

        // Create the game
        const game = await GameModel.create({
          whitePlayer: challenge.challengerId,
          blackPlayer: challenge.opponentId,
          status: 'active',
        });

        // Remove challenge from pending
        pendingChallenges.delete(challengeId);

        // Notify both players
        const challengerSocketId = userSockets.get(challenge.challengerId?.toString());
        const opponentSocketId = userSockets.get(challenge.opponentId?.toString());

        if (challengerSocketId) {
          io.to(challengerSocketId).emit('challengeAccepted', {
            gameId: game._id.toString(),
          });
        }

        if (opponentSocketId) {
          io.to(opponentSocketId).emit('challengeAccepted', {
            gameId: game._id.toString(),
          });
        }

        console.log('Challenge accepted, game created:', game._id);
      } catch (error) {
        console.error('Error accepting challenge:', error);
        socket.emit('error', 'Failed to accept challenge');
      }
    });

    // Handle challenge decline
    socket.on('declineChallenge', ({ challengeId, challengerId }) => {
      try {
        const challenge = pendingChallenges.get(challengeId);
        if (!challenge) {
          return;
        }

        // Verify the socket belongs to the opponent (the one being challenged)
        const currentUserId = socket.userId?.toString();
        if (currentUserId !== challenge.opponentId?.toString()) {
          return;
        }

        // Remove challenge from pending
        pendingChallenges.delete(challengeId);

        // Notify challenger
        const challengerSocketId = userSockets.get(challenge.challengerId?.toString());
        if (challengerSocketId) {
          io.to(challengerSocketId).emit('challengeDeclined', {
            opponentId: challenge.opponentId,
          });
        }

        console.log('Challenge declined:', challengeId);
      } catch (error) {
        console.error('Error declining challenge:', error);
      }
    });

    socket.on('joinGame', async (data) => {
      try {
        // Handle both old format (just gameId string) and new format ({ gameId, userId })
        const gameId = typeof data === 'string' ? data : data?.gameId;
        const userId = typeof data === 'object' ? data?.userId : null;
        
        // Register user in userSockets if not already registered
        const userIdStr = userId?.toString();
        if (userIdStr && !userSockets.has(userIdStr)) {
          userSockets.set(userIdStr, socket.id);
          socket.userId = userIdStr;
          console.log('Registered user in joinGame:', userIdStr, 'Socket:', socket.id);
        } else if (userIdStr) {
          // Update socket ID if user already registered (in case of reconnection)
          userSockets.set(userIdStr, socket.id);
          socket.userId = userIdStr;
          console.log('Updated socket for user in joinGame:', userIdStr, 'Socket:', socket.id);
        }
        
        socket.join(gameId);

        // Load game from database to get correct player assignments
        let dbGame = null;
        try {
          dbGame = await GameModel.findById(gameId);
        } catch (dbError) {
          console.error('Error loading game from database:', dbError);
        }

        if (!games.has(gameId)) {
          let chess = new Chess();
          let whitePlayerId = null;
          let blackPlayerId = null;
          
          // Use database assignments if available
          if (dbGame) {
            whitePlayerId = dbGame.whitePlayer?.toString();
            blackPlayerId = dbGame.blackPlayer?.toString();
            
            // Load game state from database if available
            if (dbGame.fen) {
              try {
                chess.load(dbGame.fen);
              } catch (e) {
                chess = new Chess();
              }
            }
          }
          
          games.set(gameId, {
            chess,
            whitePlayer: whitePlayerId,
            blackPlayer: blackPlayerId,
            players: new Set(),
          });
        }

        const game = games.get(gameId);
        game.players.add(userId);

        // Always use database assignments if available - force update
        if (dbGame) {
          const whiteId = dbGame.whitePlayer?.toString();
          const blackId = dbGame.blackPlayer?.toString();
          
          // Force update from database - these are the source of truth
          game.whitePlayer = whiteId;
          game.blackPlayer = blackId;
          
          console.log('DB Game loaded - whitePlayer:', whiteId, 'blackPlayer:', blackId, 'current userId:', userId);
          
          // Start game when both players join
          if (game.whitePlayer && game.blackPlayer && game.players.size >= 2 && !game.chess.history().length) {
            game.chess = new Chess();
            io.to(gameId).emit('gameState', {
              fen: game.chess.fen(),
              pgn: game.chess.pgn(),
            });
          }
        } else {
          console.log('WARNING: No database game found for gameId:', gameId);
          // Fallback: assign by join order if no database game
          if (!game.whitePlayer) {
            game.whitePlayer = userId;
          } else if (!game.blackPlayer && game.whitePlayer !== userId) {
            game.blackPlayer = userId;
            game.chess = new Chess();
            io.to(gameId).emit('gameState', {
              fen: game.chess.fen(),
              pgn: game.chess.pgn(),
            });
          }
        }

        // Send game data with proper structure
        socket.emit('gameJoined', {
          gameId,
          whitePlayer: game.whitePlayer,
          blackPlayer: game.blackPlayer,
          fen: game.chess.fen(),
          pgn: game.chess.pgn(),
        });
        
        console.log('Sent gameJoined event - whitePlayer:', game.whitePlayer, 'blackPlayer:', game.blackPlayer, 'to userId:', userId);

        io.to(gameId).emit('playerJoined', { userId });
      } catch (error) {
        socket.emit('error', error.message);
      }
    });

    socket.on('makeMove', ({ gameId, from, to, promotion, userId }) => {
      try {
        const game = games.get(gameId);
        if (!game) {
          socket.emit('error', 'Game not found');
          return;
        }

        // Validate it's the player's turn
        const isWhiteTurn = game.chess.turn() === 'w';
        const isWhitePlayer = game.whitePlayer === userId;
        const isBlackPlayer = game.blackPlayer === userId;

        if (isWhiteTurn && !isWhitePlayer) {
          socket.emit('error', 'Not your turn');
          return;
        }

        if (!isWhiteTurn && !isBlackPlayer) {
          socket.emit('error', 'Not your turn');
          return;
        }

        // Validate the piece belongs to the player
        const piece = game.chess.get(from);
        if (!piece) {
          socket.emit('error', 'No piece at that square');
          return;
        }

        const pieceColor = piece.color === 'w' ? 'white' : 'black';
        if ((pieceColor === 'white' && !isWhitePlayer) || (pieceColor === 'black' && !isBlackPlayer)) {
          socket.emit('error', 'You can only move your own pieces');
          return;
        }

        // First check if the move is in the list of legal moves
        const legalMoves = game.chess.moves({
          square: from,
          verbose: true,
        });
        
        const isLegalMove = legalMoves.some(legalMove => 
          legalMove.from === from && 
          legalMove.to === to
        );
        
        if (!isLegalMove) {
          socket.emit('error', 'Illegal move - violates chess rules');
          return;
        }

        // Validate the move using chess.js (enforces all chess rules)
        const move = game.chess.move({
          from,
          to,
          promotion: promotion || 'q',
        });

        if (move) {
          io.to(gameId).emit('move', { from, to, promotion });
          io.to(gameId).emit('gameState', {
            fen: game.chess.fen(),
            pgn: game.chess.pgn(),
          });

          // Update database
          if (MONGODB_URI && !MONGODB_URI.includes('xxxxx')) {
            GameModel.findByIdAndUpdate(gameId, {
              fen: game.chess.fen(),
              pgn: game.chess.pgn(),
            }).catch(err => console.error('Error updating game in database:', err));
          }

          if (game.chess.isGameOver()) {
            let winner = null;
            if (game.chess.isCheckmate()) {
              winner = game.chess.turn() === 'w' ? 'black' : 'white';
            } else if (game.chess.isDraw()) {
              winner = 'draw';
            }

            io.to(gameId).emit('gameOver', { winner });
            
            // Update database
            if (MONGODB_URI && !MONGODB_URI.includes('xxxxx')) {
              GameModel.findByIdAndUpdate(gameId, {
                status: 'finished',
                fen: game.chess.fen(),
                pgn: game.chess.pgn(),
              }).catch(err => console.error('Error updating game in database:', err));
            }
            
            games.delete(gameId);
          }
        } else {
          socket.emit('error', 'Invalid move - violates chess rules');
        }
      } catch (error) {
        socket.emit('error', error.message || 'Invalid move');
      }
    });

    socket.on('resign', async ({ gameId, userId }) => {
      try {
        const game = games.get(gameId);
        if (!game) {
          socket.emit('error', 'Game not found');
          return;
        }

        // Determine the winner (opponent of the resigning player)
        const isWhitePlayer = game.whitePlayer === userId;
        const winner = isWhitePlayer ? 'black' : 'white';

        console.log('Game resigned:', gameId, 'Winner:', winner, 'Resigning user:', userId);
        console.log('Emitting gameOver to room:', gameId);
        
        // Emit game over event to all sockets in the game room
        io.to(gameId).emit('gameOver', { winner, reason: 'resignation' });
        
        // Also emit directly to both players' sockets as a fallback
        const whitePlayerSocketId = userSockets.get(game.whitePlayer?.toString());
        const blackPlayerSocketId = userSockets.get(game.blackPlayer?.toString());
        
        if (whitePlayerSocketId) {
          io.to(whitePlayerSocketId).emit('gameOver', { winner, reason: 'resignation' });
        }
        
        if (blackPlayerSocketId) {
          io.to(blackPlayerSocketId).emit('gameOver', { winner, reason: 'resignation' });
        }

        // Update game in database
        if (MONGODB_URI && !MONGODB_URI.includes('xxxxx')) {
          await GameModel.findByIdAndUpdate(gameId, {
            status: 'finished',
            fen: game.chess.fen(),
            pgn: game.chess.pgn(),
          });
        }

        // Remove game from memory
        games.delete(gameId);
      } catch (error) {
        console.error('Error in resign handler:', error);
        socket.emit('error', error.message || 'Failed to resign');
      }
    });

    socket.on('reportPlayer', async ({ gameId, reportedUserId, reporterUserId, reason }) => {
      try {
        console.log('Player report received:', {
          gameId,
          reportedUserId,
          reporterUserId,
          reason,
        });
        
        // Here you could save the report to a database
        // For now, we'll just log it
        console.log('REPORT:', {
          gameId,
          reportedUser: reportedUserId,
          reporter: reporterUserId,
          reason: reason,
          timestamp: new Date().toISOString(),
        });
        
        socket.emit('reportSubmitted', { success: true });
      } catch (error) {
        console.error('Error processing report:', error);
        socket.emit('reportSubmitted', { success: false, error: error.message });
      }
    });

    // Handle draw requests
    socket.on('requestDraw', ({ gameId, userId }) => {
      try {
        console.log('📝📝📝 requestDraw event received on server');
        console.log('GameId:', gameId);
        console.log('UserId:', userId);
        console.log('Socket ID:', socket.id);
        
        const game = games.get(gameId);
        if (!game) {
          console.error('❌ Game not found:', gameId);
          socket.emit('error', 'Game not found');
          return;
        }

        // Get opponent's socket ID
        const userIdStr = userId?.toString();
        const whitePlayerStr = game.whitePlayer?.toString();
        const blackPlayerStr = game.blackPlayer?.toString();
        
        let opponentId = null;
        if (whitePlayerStr === userIdStr) {
          opponentId = blackPlayerStr;
        } else if (blackPlayerStr === userIdStr) {
          opponentId = whitePlayerStr;
        } else {
          console.error('❌ User not found in game players');
        }

        if (opponentId) {
          // Only send draw request to the opponent, NOT to the entire room
          const opponentSocketId = userSockets.get(opponentId);
          if (opponentSocketId) {
            console.log('📝 Sending drawRequest to opponent socket:', opponentSocketId);
            io.to(opponentSocketId).emit('drawRequest');
            console.log('✅ Draw request sent to opponent only');
          } else {
            console.warn('⚠️ Opponent socket not found');
            socket.emit('error', 'Opponent is not online');
          }
        } else {
          console.error('❌ Could not determine opponent ID');
          socket.emit('error', 'Could not find opponent');
        }
      } catch (error) {
        console.error('Error in requestDraw handler:', error);
        socket.emit('error', error.message || 'Failed to request draw');
      }
    });

    socket.on('acceptDraw', async ({ gameId, userId }) => {
      try {
        const game = games.get(gameId);
        if (!game) {
          socket.emit('error', 'Game not found');
          return;
        }

        console.log('✅ Draw accepted by', userId);
        
        // Emit draw accepted to all players in the game
        io.to(gameId).emit('drawAccepted');
        
        // Also emit gameOver with draw
        io.to(gameId).emit('gameOver', { winner: 'draw', reason: 'draw_accepted' });

        // Update game in database
        if (MONGODB_URI && !MONGODB_URI.includes('xxxxx')) {
          await GameModel.findByIdAndUpdate(gameId, {
            status: 'finished',
            fen: game.chess.fen(),
            pgn: game.chess.pgn(),
          });
        }
      } catch (error) {
        console.error('Error in acceptDraw handler:', error);
        socket.emit('error', error.message || 'Failed to accept draw');
      }
    });

    socket.on('declineDraw', ({ gameId, userId }) => {
      try {
        const game = games.get(gameId);
        if (!game) {
          socket.emit('error', 'Game not found');
          return;
        }

        console.log('❌ Draw declined by', userId);
        
        // Emit draw declined to all players in the game
        io.to(gameId).emit('drawDeclined');
      } catch (error) {
        console.error('Error in declineDraw handler:', error);
        socket.emit('error', error.message || 'Failed to decline draw');
      }
    });

    socket.on('disconnect', (reason) => {
      console.log('=== Client disconnected ===');
      console.log('Socket ID:', socket.id);
      console.log('User ID:', socket.userId);
      console.log('Reason:', reason);
      
      // Remove user from online list
      if (socket.userId) {
        const userIdStr = socket.userId.toString();
        userSockets.delete(userIdStr);
        
        // Broadcast that user went offline
        io.emit('userOffline', userIdStr);
        
        // Broadcast updated online users list
        const onlineUserIds = Array.from(userSockets.keys()).map(id => {
          const idStr = (id?.toString() || String(id)).trim();
          return idStr;
        });
        io.emit('onlineUsers', onlineUserIds);
        
        console.log('✅ Removed user from online list:', userIdStr);
        console.log('✅ Updated online users list broadcasted');
      }
    });
  });

  httpServer
    .once('error', (err) => {
      console.error(err);
      process.exit(1);
    })
    .listen(port, hostname, () => {
      console.log(`> Ready on http://${hostname}:${port}`);
    });
});
