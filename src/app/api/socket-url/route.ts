import { NextResponse } from 'next/server';

export async function GET() {
  const socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:3000';
  return NextResponse.json({ socketUrl }, { status: 200 });
}






