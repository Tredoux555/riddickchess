'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Chess } from 'chess.js';
import { Chessboard } from 'react-chessboard';
import { io, Socket } from 'socket.io-client';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';

interface ChessGameProps {
  gameId: string;
  userId: string;
  playerColor: 'white' | 'black';
  socket: Socket | null;
  whitePlayerId?: string;
  blackPlayerId?: string;
}

export default function ChessGame({ gameId, userId, playerColor, socket, whitePlayerId = '', blackPlayerId = '' }: ChessGameProps) {
  const router = useRouter();
  const { data: session } = useSession();
  const [game, setGame] = useState(new Chess());
  const [moveFrom, setMoveFrom] = useState<string | null>(null);
  const [optionSquares, setOptionSquares] = useState({});
  const [status, setStatus] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [showReportDialog, setShowReportDialog] = useState(false);
  const [pendingDrawRequest, setPendingDrawRequest] = useState<boolean>(false);
  const [drawRequestReceived, setDrawRequestReceived] = useState<boolean>(false);
  const [reportReason, setReportReason] = useState('');
  const [gameOver, setGameOver] = useState(false);
  const [pendingPromotion, setPendingPromotion] = useState<{from: string, to: string} | null>(null);
  const [showPromotionDialog, setShowPromotionDialog] = useState(false);
  const [promotionMove, setPromotionMove] = useState<{from: string, to: string} | null>(null);
  
  // Refs for scrolling
  const boardRef = useRef<HTMLDivElement>(null);
  const statusRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!socket) {
      console.log('❌ No socket in ChessGame useEffect');
      return;
    }

    console.log('✅ Setting up socket listeners in ChessGame, socket ID:', socket.id, 'connected:', socket.connected);

    socket.on('gameState', (data: { fen: string; pgn: string }) => {
      const newGame = new Chess();
      if (data.pgn && data.pgn.trim()) {
        try {
          newGame.loadPgn(data.pgn);
        } catch (e) {
          // If PGN loading fails, use FEN
          newGame.load(data.fen);
        }
      } else {
        newGame.load(data.fen);
      }
      setGame(newGame);
      updateStatus(newGame);
    });

    const handleMove = (data: { from: string; to: string; promotion?: string }) => {
      setGame((currentGame) => {
        const newGame = new Chess(currentGame.fen());
        try {
          newGame.move({
            from: data.from,
            to: data.to,
            promotion: data.promotion || 'q',
          });
          updateStatus(newGame);
          return newGame;
        } catch (e) {
          console.error('Invalid move received:', e);
          return currentGame;
        }
      });
    };

    socket.on('move', handleMove);

    const handleGameOver = (data: { winner?: 'white' | 'black' | 'draw'; reason?: string }) => {
      console.log('🎮🎮🎮 gameOver event received in ChessGame:', data);
      console.log('Current playerColor:', playerColor);
      console.log('Socket ID:', socket.id);
      console.log('Socket connected:', socket.connected);
      setGameOver(true); // Mark game as over
      setPendingDrawRequest(false);
      setDrawRequestReceived(false);
      if (data.winner === 'draw') {
        setStatus('Game ended in a draw!');
      } else if (data.winner === playerColor) {
        // Player won - check the reason
        if (data.reason === 'resignation') {
          setStatus('Opponent resigned. You won!');
        } else {
          setStatus('You won!');
        }
      } else {
        // Player lost
        setStatus('You lost!');
      }
      console.log('Status set to:', data.winner === playerColor ? (data.reason === 'resignation' ? 'Opponent resigned. You won!' : 'You won!') : 'You lost!');
      
      // Redirect both players to home page after 3 seconds
      setTimeout(() => {
        console.log('🔄 Redirecting to home page...');
        router.push('/');
      }, 3000);
    };

    socket.on('gameOver', handleGameOver);

    // Add a listener for all events for debugging
    socket.onAny((eventName, ...args) => {
      if (eventName === 'gameOver') {
        console.log('🔍 Socket received gameOver via onAny:', args);
      }
    });

    socket.on('error', (errorMessage: string) => {
      setError(errorMessage);
      setTimeout(() => setError(''), 3000);
    });

    return () => {
      console.log('🧹 Cleaning up socket listeners');
      socket.off('gameState');
      socket.off('move', handleMove);
      socket.off('gameOver', handleGameOver);
      socket.off('error');
      socket.offAny();
    };
  }, [socket, playerColor]);

  function updateStatus(game: Chess) {
    if (gameOver) return; // Don't update status if game is over
    
    if (game.isCheckmate()) {
      setStatus('Checkmate!');
    } else if (game.isDraw()) {
      setStatus('Draw!');
    } else if (game.isCheck()) {
      setStatus('Check!');
    } else {
      setStatus('');
    }
  }

  function getMoveOptions(square: string) {
    const moves = game.moves({
      square: square as any,
      verbose: true,
    }) as any[];

    if (moves.length === 0) {
      setOptionSquares({});
      return false;
    }

    const newSquares: any = {};
    moves.forEach((move: any) => {
      newSquares[move.to] = {
        background:
          game.get(move.to as any) && game.get(move.to as any).color !== game.get(square as any).color
            ? 'radial-gradient(circle, rgba(0,0,0,.1) 85%, transparent 85%)'
            : 'radial-gradient(circle, rgba(0,0,0,.1) 25%, transparent 25%)',
        borderRadius: '50%',
      };
    });
    newSquares[square] = {
      background: 'rgba(255, 255, 0, 0.4)',
    };
    setOptionSquares(newSquares);
    return true;
  }

  function onSquareClick(square: string) {
    if (game.turn() !== (playerColor === 'white' ? 'w' : 'b')) {
      return;
    }

    if (!moveFrom) {
      const hasMoveOptions = getMoveOptions(square);
      if (hasMoveOptions) {
        setMoveFrom(square);
      }
    } else {
      // Check if the destination square is a legal move
      const legalMoves = game.moves({
        square: moveFrom as any,
        verbose: true,
      }) as any[];
      
      const matchingMove = legalMoves.find((move: any) => move.to === square);
      
      if (!matchingMove) {
        // Not a legal move - either select new piece or clear selection
        const hasMoveOptions = getMoveOptions(square);
        if (hasMoveOptions) {
          setMoveFrom(square);
        } else {
          setMoveFrom(null);
          setOptionSquares({});
        }
        return;
      }

      // Check if this is a promotion move - only if the matching move actually has promotion
      const isPromotionMove = matchingMove.promotion !== undefined && matchingMove.promotion !== null;
      
      if (isPromotionMove) {
        // For click-based promotion, we need to manually trigger the promotion
        // Store the move and let the onPromotionPieceSelect handle it
        setPendingPromotion({ from: moveFrom, to: square });
        setMoveFrom(null);
        setOptionSquares({});
        
        // Make a temporary move to trigger the library's promotion dialog
        // We'll undo it in onPromotionPieceSelect
        const tempGame = new Chess(game.fen());
        try {
          tempGame.move({ from: moveFrom, to: square, promotion: 'q' });
          setGame(tempGame);
        } catch (e) {
          // If that fails, just use makeMove with default queen
          makeMove({ from: moveFrom, to: square, promotion: 'q' });
        }
      } else {
        // Only make move if it's legal
        const move = makeMove({
          from: moveFrom,
          to: square,
        });

        if (!move) {
          const hasMoveOptions = getMoveOptions(square);
          if (hasMoveOptions) {
            setMoveFrom(square);
          } else {
            setMoveFrom(null);
            setOptionSquares({});
          }
        }
      }
    }
  }

  function makeMove(move: { from: string; to: string; promotion?: string }) {
    // Check if it's the player's turn
    if (game.turn() !== (playerColor === 'white' ? 'w' : 'b')) {
      setError('Not your turn!');
      setTimeout(() => setError(''), 2000);
      return null;
    }

    // Just try the move - let chess.js validate it
    const gameCopy = new Chess(game.fen());
    try {
      console.log('🎯 Attempting move:', { from: move.from, to: move.to, promotion: move.promotion });
      
      // For promotion moves, make sure we pass the promotion parameter
      const moveOptions: any = {
        from: move.from,
        to: move.to,
      };
      
      if (move.promotion) {
        moveOptions.promotion = move.promotion;
      }
      
      const result = gameCopy.move(moveOptions);
      
      console.log('🎯 Move result:', result);

      if (result) {
        setGame(gameCopy);
        updateStatus(gameCopy);
        setMoveFrom(null);
        setOptionSquares({});
        setError(''); // Clear any previous errors

        if (socket) {
          socket.emit('makeMove', {
            gameId,
            userId,
            from: move.from,
            to: move.to,
            promotion: move.promotion,
          });
        }

        return result;
      }
    } catch (e: any) {
      setError(e.message || 'Invalid move');
      setTimeout(() => setError(''), 2000);
      setMoveFrom(null);
      setOptionSquares({});
      return null;
    }
    return null;
  }

  const handleResign = () => {
    console.log('🔴 Resign button clicked');
    console.log('gameId:', gameId);
    console.log('userId:', userId);
    console.log('socket:', socket);
    console.log('socket.connected:', socket?.connected);
    
    if (!gameId) {
      console.error('❌ No gameId');
      setError('Game ID not found');
      setTimeout(() => setError(''), 3000);
      return;
    }
    
    if (!userId) {
      console.error('❌ No userId');
      setError('User ID not found');
      setTimeout(() => setError(''), 3000);
      return;
    }
    
    if (window.confirm('Are you sure you want to resign? This will end the game.')) {
      if (socket) {
        if (socket.connected) {
          console.log('✅ Emitting resign event:', { gameId, userId });
          socket.emit('resign', { gameId, userId });
          setStatus('You resigned. Game over.');
          setGameOver(true);
        } else {
          console.error('❌ Socket not connected');
          setError('Connection lost. Please refresh the page.');
          setTimeout(() => setError(''), 3000);
        }
      } else {
        console.error('❌ No socket available');
        setError('Socket connection not available. Please refresh the page.');
        setTimeout(() => setError(''), 3000);
      }
    } else {
      console.log('Resign cancelled by user');
    }
  };

  const handleRequestDraw = () => {
    console.log('🔵 handleRequestDraw called');
    console.log('Socket:', socket);
    console.log('Socket connected:', socket?.connected);
    console.log('GameId:', gameId);
    console.log('UserId:', userId);
    console.log('Pending draw request:', pendingDrawRequest);
    
    if (!socket || !socket.connected || !gameId) {
      console.error('❌ Cannot request draw - socket or gameId missing');
      setError('Connection lost. Please refresh the page.');
      setTimeout(() => setError(''), 3000);
      return;
    }

    if (pendingDrawRequest) {
      console.log('⚠️ Already have pending draw request');
      setError('You already have a pending draw request');
      setTimeout(() => setError(''), 3000);
      return;
    }

    console.log('📝 Requesting draw - emitting requestDraw event');
    socket.emit('requestDraw', { gameId, userId });
    console.log('✅ Emitted requestDraw event');
    setPendingDrawRequest(true);
    setStatus('Draw request sent. Waiting for opponent...');
  };

  const handleAcceptDraw = () => {
    if (!socket || !socket.connected || !gameId) {
      setError('Connection lost. Please refresh the page.');
      setTimeout(() => setError(''), 3000);
      return;
    }

    console.log('✅ Accepting draw');
    socket.emit('acceptDraw', { gameId, userId });
    setDrawRequestReceived(false);
  };

  const handleDeclineDraw = () => {
    if (!socket || !socket.connected || !gameId) {
      setError('Connection lost. Please refresh the page.');
      setTimeout(() => setError(''), 3000);
      return;
    }

    console.log('❌ Declining draw');
    socket.emit('declineDraw', { gameId, userId });
    setDrawRequestReceived(false);
  };

  const handleReport = () => {
    setShowReportDialog(true);
  };

  const submitReport = () => {
    if (!reportReason.trim()) {
      alert('Please provide a reason for reporting.');
      return;
    }

    if (socket) {
      const opponentId = playerColor === 'white' 
        ? (blackPlayerId || '')
        : (whitePlayerId || '');
      
      socket.emit('reportPlayer', {
        gameId,
        reportedUserId: opponentId,
        reporterUserId: userId,
        reason: reportReason.trim(),
      });
      
      alert('Report submitted. Thank you for your feedback.');
      setShowReportDialog(false);
      setReportReason('');
    }
  };

  const isPlayerTurn = game.turn() === (playerColor === 'white' ? 'w' : 'b');

  // Chess.com-style custom pieces
  const renderPiece = (pieceUrl: string) => {
    return (
      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <img
          src={pieceUrl}
          alt="chess piece"
          style={{
            width: '100%',
            height: '100%',
            maxWidth: '100%',
            maxHeight: '100%',
            objectFit: 'contain',
            userSelect: 'none',
            pointerEvents: 'none',
          }}
          draggable={false}
        />
      </div>
    );
  };

  const customPieces = {
    wP: () => renderPiece('https://images.chesscomfiles.com/chess-themes/pieces/neo/200/wp.png'),
    wR: () => renderPiece('https://images.chesscomfiles.com/chess-themes/pieces/neo/200/wr.png'),
    wN: () => renderPiece('https://images.chesscomfiles.com/chess-themes/pieces/neo/200/wn.png'),
    wB: () => renderPiece('https://images.chesscomfiles.com/chess-themes/pieces/neo/200/wb.png'),
    wQ: () => renderPiece('https://images.chesscomfiles.com/chess-themes/pieces/neo/200/wq.png'),
    wK: () => renderPiece('https://images.chesscomfiles.com/chess-themes/pieces/neo/200/wk.png'),
    bP: () => renderPiece('https://images.chesscomfiles.com/chess-themes/pieces/neo/200/bp.png'),
    bR: () => renderPiece('https://images.chesscomfiles.com/chess-themes/pieces/neo/200/br.png'),
    bN: () => renderPiece('https://images.chesscomfiles.com/chess-themes/pieces/neo/200/bn.png'),
    bB: () => renderPiece('https://images.chesscomfiles.com/chess-themes/pieces/neo/200/bb.png'),
    bQ: () => renderPiece('https://images.chesscomfiles.com/chess-themes/pieces/neo/200/bq.png'),
    bK: () => renderPiece('https://images.chesscomfiles.com/chess-themes/pieces/neo/200/bk.png'),
  };

  // Handle draw requests
  useEffect(() => {
    if (!socket) return;

    const handleDrawRequest = () => {
      console.log('📝📝📝 Draw request received in client!');
      console.log('Setting drawRequestReceived to true');
      setDrawRequestReceived(true);
      console.log('✅ Draw request UI should now show');
    };

    const handleDrawAccepted = () => {
      console.log('✅ Draw accepted');
      setStatus('Draw accepted! Game ended in a draw.');
      setGameOver(true);
      setPendingDrawRequest(false);
      setDrawRequestReceived(false);
      setTimeout(() => {
        router.push('/');
      }, 3000);
    };

    const handleDrawDeclined = () => {
      console.log('❌ Draw declined');
      setDrawRequestReceived(false);
      setPendingDrawRequest(false);
      setStatus('Draw request declined');
      setTimeout(() => setStatus(''), 3000);
    };

    console.log('🔧 Setting up draw request listeners');
    socket.on('drawRequest', handleDrawRequest);
    socket.on('drawAccepted', handleDrawAccepted);
    socket.on('drawDeclined', handleDrawDeclined);
    
    // Also listen via onAny for debugging
    socket.onAny((eventName, ...args) => {
      if (eventName === 'drawRequest' || eventName === 'drawAccepted' || eventName === 'drawDeclined') {
        console.log('🔔 Received draw event via onAny:', eventName, args);
      }
    });

    return () => {
      console.log('🧹 Cleaning up draw request listeners');
      socket.off('drawRequest', handleDrawRequest);
      socket.off('drawAccepted', handleDrawAccepted);
      socket.off('drawDeclined', handleDrawDeclined);
    };
  }, [socket, router]);

  const handlePromotionSelect = (piece: 'q' | 'r' | 'b' | 'n') => {
    if (promotionMove) {
      console.log('🎯 Promotion selected:', piece, 'for move:', promotionMove);
      
      // Don't close dialog yet - wait for move to succeed
      const move = makeMove({
        from: promotionMove.from,
        to: promotionMove.to,
        promotion: piece,
      });
      
      console.log('🎯 Move result:', move);
      
      // Only close dialog if move succeeded
      if (move) {
        console.log('✅ Promotion move succeeded, closing dialog');
        setShowPromotionDialog(false);
        setPromotionMove(null);
      } else {
        // Move failed - show error but keep dialog open
        console.error('❌ Promotion move failed');
        setError('Illegal promotion move! Please try again.');
        setTimeout(() => setError(''), 3000);
      }
    }
  };

  return (
    <div className="flex flex-col items-center gap-4 p-4 w-full">
      {/* Promotion Dialog for Click-based Moves */}
      {showPromotionDialog && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-xl font-bold mb-4 text-center">Choose Promotion Piece</h3>
            <div className="flex justify-center gap-4">
              <button
                onClick={() => handlePromotionSelect('q')}
                className="px-6 py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors font-semibold"
              >
                Queen
              </button>
              <button
                onClick={() => handlePromotionSelect('r')}
                className="px-6 py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors font-semibold"
              >
                Rook
              </button>
              <button
                onClick={() => handlePromotionSelect('b')}
                className="px-6 py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors font-semibold"
              >
                Bishop
              </button>
              <button
                onClick={() => handlePromotionSelect('n')}
                className="px-6 py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors font-semibold"
              >
                Knight
              </button>
            </div>
            <button
              onClick={() => {
                setShowPromotionDialog(false);
                setPromotionMove(null);
              }}
              className="mt-4 w-full px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400 transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
      <div className="text-center w-full">
        <div className="flex items-center justify-center mb-2">
          <h2 className="text-2xl font-bold text-black">
            {playerColor === 'white' ? 'White' : 'Black'} Player
          </h2>
        </div>
        <div ref={statusRef}>
          {status && <p className="text-lg font-semibold text-blue-600">{status}</p>}
          {error && <p className="text-lg font-semibold text-red-600">{error}</p>}
          {!status && !error && !gameOver && isPlayerTurn && <p className="text-lg text-green-600">Your turn!</p>}
          {!status && !error && !gameOver && !isPlayerTurn && <p className="text-lg text-gray-600">Waiting for opponent...</p>}
          {drawRequestReceived && !gameOver && (
            <div className="mt-4 p-4 bg-yellow-100 border border-yellow-400 rounded-md">
              <p className="text-lg font-semibold text-yellow-800 mb-2">Opponent requested a draw</p>
              <div className="flex gap-2 justify-center">
                <button
                  onClick={handleAcceptDraw}
                  className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
                >
                  Accept Draw
                </button>
                <button
                  onClick={handleDeclineDraw}
                  className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors"
                >
                  Decline
                </button>
              </div>
            </div>
          )}
          {!gameOver && (
            <div className="mt-4 flex gap-2 justify-center">
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  console.log('🔵 Button clicked!');
                  handleRequestDraw();
                }}
                disabled={!socket || !socket.connected || !gameId || !userId || pendingDrawRequest || drawRequestReceived}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed"
                title={pendingDrawRequest ? 'Draw request pending' : !socket || !socket.connected ? 'Socket not connected' : !gameId || !userId ? 'Game data not loaded' : 'Request a draw'}
              >
                {pendingDrawRequest ? 'Draw Requested...' : 'Request a Draw'}
              </button>
              <button
                onClick={handleResign}
                disabled={!socket || !socket.connected || !gameId || !userId}
                className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed"
                title={!socket || !socket.connected ? 'Socket not connected' : !gameId || !userId ? 'Game data not loaded' : 'Resign from the game'}
              >
                Resign
              </button>
              <button
                onClick={handleReport}
                className="px-4 py-2 bg-orange-600 text-white rounded-md hover:bg-orange-700 transition-colors"
              >
                Report Player
              </button>
            </div>
          )}
        </div>
        
        {/* Report Dialog */}
        {showReportDialog && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
              <h3 className="text-xl font-bold mb-4">Report Player</h3>
              <p className="text-sm text-gray-600 mb-4">
                Please provide a reason for reporting this player.
              </p>
              <textarea
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                placeholder="Enter reason for reporting..."
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500 mb-4"
                rows={4}
              />
              <div className="flex gap-2 justify-end">
                <button
                  onClick={() => {
                    setShowReportDialog(false);
                    setReportReason('');
                  }}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={submitReport}
                  className="px-4 py-2 bg-orange-600 text-white rounded-md hover:bg-orange-700 transition-colors"
                >
                  Submit Report
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
      <div className="relative w-full" style={{ minHeight: '600px' }}>
        <div ref={boardRef} className="flex-shrink-0 mx-auto" style={{ maxWidth: 'min(90vw, 90vh)', aspectRatio: '1' }}>
          <Chessboard
            position={game.fen()}
            onSquareClick={onSquareClick}
            onPieceDrop={(sourceSquare, targetSquare) => {
              // Validate move before allowing drop
              if (game.turn() !== (playerColor === 'white' ? 'w' : 'b')) {
                return false;
              }
              
              const legalMoves = game.moves({
                square: sourceSquare,
                verbose: true,
              });
              
              const matchingMove = legalMoves.find(move => move.to === targetSquare);
              
              if (!matchingMove) {
                setError('Illegal move!');
                setTimeout(() => setError(''), 2000);
                return false;
              }
              
              // Check if this is a promotion move
              const boardPiece = game.get(sourceSquare as any);
              const isPawn = boardPiece?.type === 'p';
              const isPromotionRank = (playerColor === 'white' && targetSquare[1] === '8') || 
                                     (playerColor === 'black' && targetSquare[1] === '1');
              
              if (isPawn && isPromotionRank) {
                // Store pending promotion - the library will make a default move and show dialog
                setPendingPromotion({ from: sourceSquare, to: targetSquare });
                // Return true to allow the drop - the library will show promotion dialog
                // The library will make a default move (queen), which we'll replace in onPromotionPieceSelect
                return true;
              }
              
              const move = makeMove({
                from: sourceSquare,
                to: targetSquare,
              });
              
              return move !== null;
            }}
            onPromotionPieceSelect={(piece) => {
              console.log('🎯 Promotion piece selected:', piece, 'Pending:', pendingPromotion);
              
              // piece format is like "wQ", "bR", etc. - extract the piece type (2nd character)
              const pieceString = String(piece);
              const promotion = pieceString.length >= 2 ? pieceString[1]?.toLowerCase() : 'q';
              console.log('🎯 Extracted promotion type:', promotion);
              
              if (promotion === 'q' || promotion === 'r' || promotion === 'b' || promotion === 'n') {
                // The library has already updated the position with default promotion (queen)
                // We need to undo it and make the move with the correct promotion
                const gameCopy = new Chess(game.fen());
                let fromSquare = '';
                let toSquare = '';
                
                // Get the move info from pendingPromotion or from the last move
                if (pendingPromotion) {
                  fromSquare = pendingPromotion.from;
                  toSquare = pendingPromotion.to;
                } else if (gameCopy.history().length > 0) {
                  const lastMove = gameCopy.history({ verbose: true }).slice(-1)[0];
                  fromSquare = lastMove.from;
                  toSquare = lastMove.to;
                }
                
                // Undo the default queen promotion
                if (gameCopy.history().length > 0) {
                  gameCopy.undo();
                  console.log('🎯 Undid default promotion move');
                }
                
                if (fromSquare && toSquare) {
                  // Now use makeMove to properly handle the promotion with all the checks
                  const result = makeMove({
                    from: fromSquare,
                    to: toSquare,
                    promotion: promotion,
                  });
                  
                  if (result) {
                    console.log('🎯 Made promotion move with:', promotion);
                    setPendingPromotion(null);
                    return true;
                  } else {
                    console.error('🎯 Failed to make promotion move');
                    // If makeMove failed, restore the game state
                    setGame(gameCopy);
                    setPendingPromotion(null);
                    return false;
                  }
                } else {
                  console.error('🎯 Could not determine promotion squares');
                  setPendingPromotion(null);
                  return false;
                }
              } else {
                console.log('🎯 Invalid promotion type:', promotion);
                setPendingPromotion(null);
                return false;
              }
            }}
            customSquareStyles={{
              ...optionSquares,
            }}
            boardOrientation={playerColor}
            arePiecesDraggable={isPlayerTurn}
            customPieces={customPieces}
          />
        </div>
      </div>
      <div className="mt-4 text-sm text-gray-600">
        <p>FEN: {game.fen()}</p>
      </div>
    </div>
  );
}
