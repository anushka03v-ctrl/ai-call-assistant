
import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import mongoose from "mongoose";

import connectDB from "@/lib/mongodb";
import { verifyToken } from "@/lib/auth";
import Business from "@/models/Business";
import Conversation from "../../../models/Conversation";

// Get logged-in user ID from JWT
async function getUserId(): Promise<string | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("auth_token")?.value;

    if (!token) {
      console.log("Auth token cookie not found");
      return null;
    }

    const decoded = await verifyToken(token);

    if (!decoded || !decoded.sub) {
      console.log("Invalid token or user ID missing");
      return null;
    }

    return decoded.sub;
  } catch (error) {
    console.error("Authentication error:", error);
    return null;
  }
}

// GET: Fetch conversations
export async function GET(request: NextRequest) {
  try {
    await connectDB();

    const userId = await getUserId();

    if (!userId) {
      return NextResponse.json(
        { error: "Unauthorized. Please login." },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const businessId = searchParams.get("businessId");

    const filter: any = {
      ownerId: userId,
    };

    if (businessId) {
      if (!mongoose.Types.ObjectId.isValid(businessId)) {
        return NextResponse.json(
          { error: "Invalid business ID" },
          { status: 400 }
        );
      }

      filter.businessId = businessId;
    }

    const conversations = await Conversation.find(filter)
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json(
      {
        success: true,
        conversations,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("GET conversations error:", error);

    return NextResponse.json(
      { error: "Failed to fetch conversations" },
      { status: 500 }
    );
  }
}

// POST: Create conversation
export async function POST(request: NextRequest) {
  try {
    await connectDB();

    const userId = await getUserId();

    if (!userId) {
      return NextResponse.json(
        { error: "Unauthorized. Please login." },
        { status: 401 }
      );
    }

    const body = await request.json();

    const { businessId, status, startedAt } = body;

    if (!businessId) {
      return NextResponse.json(
        { error: "Business ID is required" },
        { status: 400 }
      );
    }

    if (!mongoose.Types.ObjectId.isValid(businessId)) {
      return NextResponse.json(
        { error: "Invalid business ID" },
        { status: 400 }
      );
    }

    const business = await Business.findOne({
      _id: businessId,
      ownerId: userId,
    });

    if (!business) {
      return NextResponse.json(
        { error: "Business not found or access denied" },
        { status: 404 }
      );
    }

    const allowedStatuses = [
      "ongoing",
      "completed",
      "failed",
    ];

    const conversationStatus =
      status && allowedStatuses.includes(status)
        ? status
        : "ongoing";

    const conversation = await Conversation.create({
      businessId: business._id,
      ownerId: userId,
      status: conversationStatus,
      startedAt: startedAt ? new Date(startedAt) : new Date(),
      transcript: "",
      duration: 0,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Conversation created successfully",
        conversation,
        conversationId: conversation._id,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST conversations error:", error);

    return NextResponse.json(
      { error: "Failed to create conversation" },
      { status: 500 }
    );
  }
}

// PATCH: Update conversation
export async function PATCH(request: NextRequest) {
  try {
    await connectDB();

    const userId = await getUserId();

    if (!userId) {
      return NextResponse.json(
        { error: "Unauthorized. Please login." },
        { status: 401 }
      );
    }

    const body = await request.json();

    const {
      conversationId,
      transcript,
      duration,
      status,
      endedAt,
    } = body;

    if (!conversationId) {
      return NextResponse.json(
        { error: "Conversation ID is required" },
        { status: 400 }
      );
    }

    if (!mongoose.Types.ObjectId.isValid(conversationId)) {
      return NextResponse.json(
        { error: "Invalid conversation ID" },
        { status: 400 }
      );
    }

    const allowedStatuses = [
      "ongoing",
      "completed",
      "failed",
    ];

    const updateData: any = {};

    if (typeof transcript === "string") {
      updateData.transcript = transcript;
    }

    if (
      typeof duration === "number" &&
      Number.isFinite(duration) &&
      duration >= 0
    ) {
      updateData.duration = duration;
    }

    if (status !== undefined) {
      if (!allowedStatuses.includes(status)) {
        return NextResponse.json(
          { error: "Invalid conversation status" },
          { status: 400 }
        );
      }

      updateData.status = status;
    }

    if (endedAt) {
      const parsedDate = new Date(endedAt);

      if (Number.isNaN(parsedDate.getTime())) {
        return NextResponse.json(
          { error: "Invalid endedAt date" },
          { status: 400 }
        );
      }

      updateData.endedAt = parsedDate;
    }

    const updatedConversation =
      await Conversation.findOneAndUpdate(
        {
          _id: conversationId,
          ownerId: userId,
        },
        {
          $set: updateData,
        },
        {
          returnDocument: "after",
          runValidators: true,
        }
      );

    if (!updatedConversation) {
      return NextResponse.json(
        { error: "Conversation not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: "Conversation updated successfully",
        conversation: updatedConversation,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("PATCH conversations error:", error);

    return NextResponse.json(
      { error: "Failed to update conversation" },
      { status: 500 }
    );
  }
}

