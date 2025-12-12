import mongoose, { Document, Schema } from 'mongoose';

export enum ChatType {
  DM = 'DM',
  GROUP = 'GROUP',
}

export interface IChat extends Document {
  type: ChatType;
  name?: string;
  participants: mongoose.Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const ChatSchema = new Schema<IChat>(
  {
    type: {
      type: String,
      enum: Object.values(ChatType),
      required: true,
    },
    name: {
      type: String,
      required: function(this: IChat) {
        return this.type === ChatType.GROUP;
      },
      trim: true,
    },
    participants: [
      {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true,
      },
    ],
  },
  {
    timestamps: true,
  }
);

// Index for faster queries
ChatSchema.index({ participants: 1 });

export default mongoose.model<IChat>('Chat', ChatSchema);

