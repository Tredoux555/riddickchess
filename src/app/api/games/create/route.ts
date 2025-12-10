import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { z } from 'zod';
import connectDB from '@/lib/mongodb';
import Game from '@/models/Game';
import User from '@/models/User';

const createGameSchema = z.object({
  opponentId: z.string().min(1, 'Opponent ID is required'),
});

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const validatedData = createGameSchema.parse(body);

    await connectDB();

    const opponent = await User.findById(validatedData.opponentId);

    if (!opponent) {
      return NextResponse.json(
        { error: 'Opponent not found' },
        { status: 404 }
      );
    }

    if (opponent._id.toString() === session.user.id) {
      return NextResponse.json(
        { error: 'Cannot create game with yourself' },
        { status: 400 }
      );
    }

    const game = await Game.create({
      whitePlayer: session.user.id,
      blackPlayer: validatedData.opponentId,
      fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
      pgn: '',
      status: 'active',
    });

    const populatedGame = await Game.findById(game._id)
      .populate('whitePlayer', 'name email')
      .populate('blackPlayer', 'name email');

    return NextResponse.json(
      { game: populatedGame },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: error.errors[0].message },
        { status: 400 }
      );
    }

    console.error('Error creating game:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}






