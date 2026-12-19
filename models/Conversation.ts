
import mongoose, { Schema, models, model } from "mongoose";

const ConversationSchema = new Schema(
  {
    businessId: {
      type: Schema.Types.ObjectId,
      ref: "Business",
      required: true,
      index: true,
    },

    ownerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    callerName: {
      type: String,
      default: "Unknown Caller",
      trim: true,
    },

    callerPhone: {
      type: String,
      default: "",
      trim: true,
    },

    transcript: {
      type: String,
      default: "",
    },

    duration: {
      type: Number,
      default: 0,
    },

    status: {
      type: String,
      enum: ["completed", "failed", "ongoing"],
      default: "ongoing",
    },

    startedAt: {
      type: Date,
      default: Date.now,
    },

    endedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

const Conversation =
  models.Conversation ||
  model("Conversation", ConversationSchema);

export default Conversation;
