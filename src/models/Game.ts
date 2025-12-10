import mongoose, { Schema, Model, Types } from 'mongoose';

export interface IGame {
  _id: string;
  whitePlayer: Types.ObjectId;
  blackPlayer: Types.ObjectId;
  fen: string;
  pgn: string;
  status: 'active' | 'finished' | 'abandoned';
  winner?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const GameSchema = new Schema<IGame>(
  {
    whitePlayer: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    blackPlayer: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    fen: {
      type: String,
      default: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    },
    pgn: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: ['active', 'finished', 'abandoned'],
      default: 'active',
    },
    winner: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
  }
);

const Game: Model<IGame> = mongoose.models.Game || mongoose.model<IGame>('Game', GameSchema);

export default Game;






