import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import connectDB from '@/lib/mongodb';
import Game from '@/models/Game';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    await connectDB();

    const games = await Game.find({
      $or: [
        { whitePlayer: session.user.id },
        { blackPlayer: session.user.id },
      ],
    })
      .populate('whitePlayer', 'name email')
      .populate('blackPlayer', 'name email')
      .populate('winner', 'name email')
      .sort({ updatedAt: -1 });

    return NextResponse.json({ games }, { status: 200 });
  } catch (error) {
    console.error('Error fetching games:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}






