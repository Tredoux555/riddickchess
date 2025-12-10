'use client';

import { useEffect, useState, useRef } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { io, Socket } from 'socket.io-client';
import ChallengeNotification from '@/components/ChallengeNotification';

interface User {
  _id: string;
  name: string;
  email: string;
}

interface Game {
  _id: string;
  whitePlayer: User;
  blackPlayer: User;
  status: string;
}

export default function Home() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [users, setUsers] = useState<User[]>([]);
  const [games, setGames] = useState<Game[]>([]);
  const [loading, setLoading] = useState(true);
  const [socket, setSocket] = useState<Socket | null>(null);
  const [hiddenUsers, setHiddenUsers] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [onlineUserIds, setOnlineUserIds] = useState<Set<string>>(new Set());
  const [pendingChallenge, setPendingChallenge] = useState<{
    challengerId: string;
    challengerName: string;
    challengeId: string;
  } | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  
  // Refs for scrolling
  const searchBarRef = useRef<HTMLInputElement>(null);
  const gamesSectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login');
      return;
    }

    if (status === 'authenticated') {
      fetchUsers();
      fetchGames();
      
      // Function to get socket URL - try multiple methods
      const getSocketUrl = async (): Promise<string> => {
        // First, try to get from API (dynamic, always current)
        try {
          const response = await fetch('/api/socket-url');
          if (response.ok) {
            const data = await response.json();
            if (data.socketUrl) {
              console.log('🔌 Got socket URL from API:', data.socketUrl);
              return data.socketUrl;
            }
          }
        } catch (error) {
          console.log('🔌 Could not get socket URL from API:', error);
        }
        
        // Fallback to environment variable (set at build time)
        if (process.env.NEXT_PUBLIC_SOCKET_URL) {
          console.log('🔌 Using socket URL from env:', process.env.NEXT_PUBLIC_SOCKET_URL);
          return process.env.NEXT_PUBLIC_SOCKET_URL;
        }
        
        // Final fallback to current origin
        const fallback = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
        console.log('🔌 Using fallback socket URL:', fallback);
        return fallback;
      };
      
      // Initialize socket connection with dynamic URL
      let newSocket: any = null;
      let currentSocketUrl = '';
      
      const initializeSocket = async () => {
        // Get socket URL dynamically
        currentSocketUrl = await getSocketUrl();
        console.log('🔌 Connecting to socket URL:', currentSocketUrl);
        console.log('🔌 Socket URL from env:', process.env.NEXT_PUBLIC_SOCKET_URL);
        console.log('🔌 Window origin:', typeof window !== 'undefined' ? window.location.origin : 'N/A');
        
        // Close existing socket if any
        if (newSocket) {
          console.log('🔌 Closing existing socket');
          newSocket.close();
        }
        
        // Create socket but don't connect yet
        // Use polling first (more stable with ngrok), then upgrade to websocket
        newSocket = io(currentSocketUrl, {
        transports: ['polling', 'websocket'], // Try polling first (more stable with ngrok)
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionAttempts: Infinity, // Keep trying to reconnect
        reconnectionDelayMax: 5000,
        timeout: 20000,
        autoConnect: true,
        forceNew: false, // Reuse connection if possible
        upgrade: true, // Allow transport upgrades
      });
        
        console.log('🔌 Socket created, setting up event listeners...');

      // CRITICAL: Set up ALL event listeners IMMEDIATELY, before connection
      // Listen for online users list - MUST BE FIRST
      newSocket.on('onlineUsers', (userIds: any) => {
        console.log('=== ✅✅✅ RECEIVED onlineUsers EVENT ✅✅✅ ===');
        console.log('Raw data received:', userIds);
        console.log('Type:', typeof userIds, Array.isArray(userIds));
        console.log('Current user ID:', (session?.user as any)?.id);
        
        let userIdArray: string[] = [];
        if (Array.isArray(userIds)) {
          userIdArray = userIds;
        } else if (userIds && typeof userIds === 'object') {
          // Try to convert object to array
          userIdArray = Object.values(userIds) as string[];
        } else {
          console.error('❌ Invalid userIds format:', userIds);
          return;
        }
        
        console.log('User IDs array (before normalization):', userIdArray);
        const normalizedIds = userIdArray.map((id: any) => {
          const idStr = typeof id === 'string' ? id : (id?.toString?.() || String(id));
          return idStr.trim();
        });
        console.log('Normalized IDs:', normalizedIds);
        console.log('Normalized IDs count:', normalizedIds.length);
        console.log('Setting online user IDs to Set:', normalizedIds);
        setOnlineUserIds(new Set(normalizedIds));
        console.log('✅ State updated! Online users Set:', Array.from(new Set(normalizedIds)));
        // Re-fetch users to ensure we have the latest data
        fetchUsers();
      });
      
      // Also listen for ANY event to test if socket is receiving events
      newSocket.onAny((eventName: string, ...args: any[]) => {
        console.log('🔔 Socket received event:', eventName, args);
        if (eventName === 'onlineUsers') {
          console.log('🔔🔔🔔 GOT onlineUsers via onAny!', args);
        }
      });
      
      console.log('✅ Set up onlineUsers event listener');

      newSocket.on('connect', () => {
        console.log('✅✅✅ Socket connected! Socket ID:', newSocket.id);
        console.log('Socket connected state:', newSocket.connected);
        console.log('Socket transport:', newSocket.io.engine?.transport?.name);
        const userId = (session?.user as any)?.id;
        const userIdStr = typeof userId === 'string' ? userId : userId?.toString() || '';
        if (userIdStr) {
          console.log('🔵🔵🔵 Registering user:', userIdStr);
          console.log('🔵🔵🔵 User ID type:', typeof userId, 'Value:', userId);
          // The server will automatically send onlineUsers when user registers
          newSocket.emit('registerUser', { userId: userIdStr });
          console.log('✅✅✅ Emitted registerUser event with userId:', userIdStr);
          console.log('✅✅✅ Socket ID when emitting:', newSocket.id);
          console.log('✅✅✅ Socket connected when emitting:', newSocket.connected);
          
          // Also request it manually as backup - multiple times
          const requestOnlineUsers = () => {
            if (newSocket.connected) {
              console.log('📤 Emitting getOnlineUsers... (socket connected:', newSocket.connected, ')');
              newSocket.emit('getOnlineUsers');
              console.log('✅ Emitted getOnlineUsers');
            } else {
              console.error('❌ Socket not connected! Cannot emit getOnlineUsers');
            }
          };
          
          setTimeout(requestOnlineUsers, 500);
          setTimeout(requestOnlineUsers, 1500);
          setTimeout(requestOnlineUsers, 3000);
          setTimeout(requestOnlineUsers, 5000);
          setTimeout(requestOnlineUsers, 10000);
        } else {
          console.error('❌❌❌ No user ID found in session!', session);
          console.error('❌❌❌ Session user:', session?.user);
        }
      });

      newSocket.on('disconnect', (reason: string) => {
        console.log('❌ Socket disconnected. Reason:', reason);
        if (reason === 'io server disconnect') {
          // Server disconnected the socket, try to reconnect manually
          console.log('Server disconnected socket, attempting manual reconnect...');
          newSocket.connect();
        } else if (reason === 'transport close' || reason === 'transport error') {
          // This often indicates ngrok issues
          console.warn('⚠️ Possible ngrok tunnel issue detected. Socket will attempt to reconnect...');
        }
        // Otherwise, let the automatic reconnection handle it
      });

      newSocket.on('connect_error', (error: any) => {
        console.error('❌ Socket connection error:', error);
        if (error.message && (error.message.includes('3200') || error.message.includes('ngrok') || error.message.includes('ERR_NGROK'))) {
          console.error('⚠️⚠️⚠️ NGROK ERROR 3200 DETECTED ⚠️⚠️⚠️');
          console.error('The ngrok tunnel may have expired or crashed.');
          console.log('🔄 Attempting to reconnect...');
          
          // Wait a bit then reconnect
          setTimeout(() => {
            if (newSocket) {
              newSocket.connect();
            }
          }, 3000);
        } else if (error.message && error.message.includes('ECONNREFUSED')) {
          console.error('⚠️ Connection refused. Make sure the server is running on port 3000.');
        } else {
          console.error('Socket connection error details:', error.message || error);
        }
      });
      
      // Listen for reconnection attempts
      newSocket.on('reconnect_attempt', (attemptNumber: number) => {
        console.log('🔄 Attempting to reconnect... (attempt', attemptNumber, ')');
      });
      
      newSocket.on('reconnect_failed', () => {
        console.error('❌ Reconnection failed after all attempts');
      });

      // Listen for users coming online - SET UP BEFORE connect
      newSocket.on('userOnline', (userId: any) => {
        console.log('User came online:', userId);
        const userIdStr = typeof userId === 'string' ? userId : (userId?.toString?.() || String(userId));
        setOnlineUserIds(prev => {
          const newSet = new Set([...prev, userIdStr]);
          console.log('Updated online users:', Array.from(newSet));
          return newSet;
        });
      });

      // Listen for users going offline - SET UP BEFORE connect
      newSocket.on('userOffline', (userId: any) => {
        console.log('User went offline:', userId);
        const userIdStr = typeof userId === 'string' ? userId : (userId?.toString?.() || String(userId));
        setOnlineUserIds(prev => {
          const newSet = new Set(prev);
          newSet.delete(userIdStr);
          console.log('Updated online users:', Array.from(newSet));
          return newSet;
        });
      });

      // Listen for challenge requests
      newSocket.on('challengeRequest', (data: { 
        challengerId: string; 
        challengerName: string; 
        challengeId: string;
      }) => {
        setPendingChallenge({
          challengerId: data.challengerId,
          challengerName: data.challengerName,
          challengeId: data.challengeId,
        });
      });

      // Listen for challenge accepted (game created)
      newSocket.on('challengeAccepted', (data: { gameId: string }) => {
        fetchGames();
        router.push(`/game/${data.gameId}`);
      });

      // Listen for challenge declined (when you sent a challenge and it was declined)
      newSocket.on('challengeDeclined', () => {
        alert('Your challenge was declined.');
      });

      setSocket(newSocket);
      return newSocket;
      };
      
      // Initialize socket
      initializeSocket().catch((error) => {
        console.error('❌ Error initializing socket:', error);
      });
      
      // Set up intervals
      // Auto-refresh games list every 5 seconds
      const refreshInterval = setInterval(() => {
        fetchGames();
      }, 5000);

      // Also periodically request online users to ensure we have the latest list
      const onlineUsersInterval = setInterval(() => {
        if (newSocket && newSocket.connected) {
          console.log('Periodically requesting online users...');
          newSocket.emit('getOnlineUsers');
        }
      }, 10000); // Every 10 seconds

      return () => {
        if (newSocket) {
          newSocket.close();
        }
        if (refreshInterval) clearInterval(refreshInterval);
        if (onlineUsersInterval) clearInterval(onlineUsersInterval);
      };
    }
  }, [status, router, session]);

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Element;
      if (menuOpen && !target.closest('.relative')) {
        setMenuOpen(false);
      }
    };
    if (menuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [menuOpen]);

  // Show loading while checking session
  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="text-xl font-semibold text-gray-700 mb-2">Loading...</div>
          <div className="text-sm text-gray-500">Checking authentication...</div>
        </div>
      </div>
    );
  }

  const fetchUsers = async () => {
    try {
      const res = await fetch('/api/users/list');
      if (res.ok) {
        const data = await res.json();
        console.log('Fetched users from API:', data.users?.length || 0);
        setUsers(data.users || []);
      } else {
        const errorData = await res.json().catch(() => ({ error: `HTTP ${res.status}: ${res.statusText}` }));
        console.error('Failed to fetch users:', errorData.error || res.statusText);
        console.error('Response status:', res.status);
        console.error('Response URL:', res.url);
      }
    } catch (err) {
      console.error('Failed to fetch users:', err);
    }
  };

  const fetchGames = async () => {
    try {
      const res = await fetch('/api/games');
      if (res.ok) {
        const data = await res.json();
        setGames(data.games || []);
      } else {
        const errorData = await res.json().catch(() => ({ error: `HTTP ${res.status}: ${res.statusText}` }));
        console.error('Failed to fetch games:', errorData.error || res.statusText);
        console.error('Response status:', res.status);
        console.error('Response URL:', res.url);
      }
    } catch (err) {
      console.error('Failed to fetch games:', err);
    } finally {
      setLoading(false);
    }
  };

  const sendChallenge = async (opponentId: string) => {
    if (!socket || !socket.connected) {
      alert('Not connected. Please wait a moment and try again.');
      return;
    }

    const challengerId = (session?.user as any)?.id;
    const challengerName = session?.user?.name || 'Someone';
    const challengeId = `${challengerId}-${opponentId}-${Date.now()}`;

    // Send challenge request via Socket.IO
    socket.emit('sendChallenge', {
      opponentId,
      challengerId,
      challengerName,
      challengeId,
    });

    console.log('Challenge sent to:', opponentId);
  };

  const handleAcceptChallenge = async () => {
    if (!socket || !pendingChallenge) return;

    // Accept the challenge
    socket.emit('acceptChallenge', {
      challengeId: pendingChallenge.challengeId,
      challengerId: pendingChallenge.challengerId,
    });

    setPendingChallenge(null);
  };

  const handleDeclineChallenge = () => {
    if (!socket || !pendingChallenge) return;

    // Decline the challenge
    socket.emit('declineChallenge', {
      challengeId: pendingChallenge.challengeId,
      challengerId: pendingChallenge.challengerId,
    });

    setPendingChallenge(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="text-xl font-semibold text-gray-700 mb-2">Loading...</div>
          <div className="text-sm text-gray-500">Loading your games...</div>
        </div>
      </div>
    );
  }

  const currentUserId = (session?.user as any)?.id;
  const currentUserIdStr = (typeof currentUserId === 'string' ? currentUserId : (currentUserId?.toString?.() || String(currentUserId || ''))).trim();
  
  const otherUsers = users.filter((u) => {
    const userId = (typeof u._id === 'string' ? u._id : (String(u._id) || '')).trim();
    const isNotCurrentUser = userId !== currentUserIdStr;
    
    // Check if user is online (normalize ID comparison)
    let isOnline = false;
    const onlineIdsArray = Array.from(onlineUserIds);
    console.log('Checking if user is online:', userId, 'Online IDs:', onlineIdsArray);
    
    for (const onlineId of Array.from(onlineUserIds)) {
      const onlineIdStr = (typeof onlineId === 'string' ? onlineId : String(onlineId || '')).trim();
      const userIdStr = userId.trim();
      if (onlineIdStr === userIdStr) {
        isOnline = true;
        console.log('✅ User is online:', userId, 'matched with', onlineIdStr);
        break;
      }
    }
    
    if (!isOnline && isNotCurrentUser) {
      console.log('❌ User is offline:', userId);
    }
    
    const matchesSearch = searchQuery === '' || 
      u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.email.toLowerCase().includes(searchQuery.toLowerCase());
    
    // If searching, show all matching users (including hidden ones)
    // If not searching, hide the hidden users
    const isNotHidden = searchQuery !== '' ? true : !hiddenUsers.has(userId);
    
    // Only show online users
    return isNotCurrentUser && isOnline && isNotHidden && matchesSearch;
  });
  
  // Debug logging
  console.log('=== USER FILTERING DEBUG ===');
  console.log('All users from API:', users.length);
  console.log('Users data:', users.map(u => {
    const userId = typeof u._id === 'string' ? u._id : String(u._id || '');
    return {
      _id: u._id,
      _idString: userId,
      name: u.name,
      email: u.email
    };
  }));
  console.log('Online user IDs from socket (Set):', Array.from(onlineUserIds));
  console.log('Online user IDs (normalized):', Array.from(onlineUserIds).map((id: any) => {
    return typeof id === 'string' ? id : (id?.toString?.() || String(id || ''));
  }));
  console.log('Current user ID:', currentUserIdStr);
  
  // Check each user individually
  users.forEach(u => {
    const userId = typeof u._id === 'string' ? u._id : String(u._id || '');
    const isOnline = Array.from(onlineUserIds).some((onlineId: any) => {
      const onlineIdStr = typeof onlineId === 'string' ? onlineId : (onlineId?.toString?.() || String(onlineId || ''));
      return onlineIdStr.trim() === userId.trim();
    });
    console.log(`User ${u.name} (${userId}): isOnline=${isOnline}, isCurrent=${userId === currentUserIdStr}`);
  });
  
  console.log('Filtered users count:', otherUsers.length);
  console.log('Filtered users:', otherUsers.map(u => ({
    _id: typeof u._id === 'string' ? u._id : String(u._id || ''),
    name: u.name
  })));
  console.log('===========================');

  const hideUser = (userId: string) => {
    setHiddenUsers(prev => new Set([...prev, userId]));
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {pendingChallenge && (
        <ChallengeNotification
          challengerName={pendingChallenge.challengerName}
          challengerId={pendingChallenge.challengerId}
          onAccept={handleAcceptChallenge}
          onDecline={handleDeclineChallenge}
        />
      )}
      <nav className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center gap-4">
              <h1 className="text-xl font-bold text-gray-900">Chess App</h1>
              {/* Navigation Menu */}
              <div className="relative">
                <button
                  onClick={() => setMenuOpen(!menuOpen)}
                  className="px-3 py-2 text-sm font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-100 rounded-md transition-colors"
                  aria-label="Navigation menu"
                >
                  Menu
                </button>
                {menuOpen && (
                  <div className="absolute left-0 mt-2 w-48 bg-white rounded-md shadow-lg py-1 z-50 border border-gray-200">
                    <button
                      onClick={() => {
                        searchBarRef.current?.focus();
                        searchBarRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        setMenuOpen(false);
                      }}
                      className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    >
                      Go to Search Bar
                    </button>
                    <button
                      onClick={() => {
                        gamesSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        setMenuOpen(false);
                      }}
                      className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    >
                      Go to Games
                    </button>
                  </div>
                )}
              </div>
            </div>
            <div className="flex items-center gap-4">
              <span className="text-sm text-gray-700">
                Welcome, {session?.user?.name}
              </span>
              {(session?.user as any)?.role === 'admin' && (
                <Link
                  href="/admin"
                  className="text-sm text-indigo-600 hover:text-indigo-500"
                >
                  Admin Panel
                </Link>
              )}
              <Link
                href="/api/auth/signout"
                className="text-sm text-gray-600 hover:text-gray-900"
              >
                Sign Out
              </Link>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Start a New Game</h2>
          <div className="bg-white shadow rounded-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-medium text-gray-900">Select an Opponent</h3>
              <div className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${socket?.connected ? 'bg-green-500' : 'bg-red-500'}`}></div>
                <span className="text-xs text-gray-500">
                  {socket?.connected ? 'Online' : 'Connecting...'}
                </span>
              </div>
            </div>
            <div className="mb-4">
              <input
                ref={searchBarRef}
                type="text"
                placeholder="Search players by name or email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              />
            </div>
            {otherUsers.length === 0 ? (
              <p className="text-gray-500">
                {searchQuery 
                  ? `No online users found matching "${searchQuery}"` 
                  : 'No other users online at the moment'}
              </p>
            ) : (
              <div className="space-y-2">
                {otherUsers.map((user) => {
                  const userId = typeof user._id === 'string' ? user._id : String(user._id || '');
                  return (
                    <div
                      key={user._id}
                      className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50"
                    >
                      <div className="flex items-center gap-3">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            hideUser(userId);
                          }}
                          className="text-red-500 hover:text-red-700 transition-colors"
                          title="Hide user"
                        >
                          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                          <div>
                            <p className="font-medium text-gray-900">{user.name}</p>
                            <p className="text-sm text-gray-500">{user.email}</p>
                          </div>
                        </div>
                      </div>
                      <button
                        onClick={() => sendChallenge(user._id)}
                        className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
                      >
                        Challenge
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div ref={gamesSectionRef}>
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Your Games</h2>
          <div className="bg-white shadow rounded-lg">
            {games.length === 0 ? (
              <div className="p-6 text-center text-gray-500">No games yet</div>
            ) : (
              <ul className="divide-y divide-gray-200">
                {games.map((game) => (
                  <li key={game._id} className="p-4 hover:bg-gray-50">
                    <Link href={`/game/${game._id}`} className="block">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-gray-900">
                            vs{' '}
                            {game.whitePlayer._id === currentUserId ||
                            game.whitePlayer.toString() === currentUserId
                              ? game.blackPlayer.name
                              : game.whitePlayer.name}
                          </p>
                          <p className="text-xs text-gray-500">Status: {game.status}</p>
                        </div>
                        <span className="text-indigo-600">View Game →</span>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
