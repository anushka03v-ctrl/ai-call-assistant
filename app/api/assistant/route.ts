
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import mongoose from "mongoose";

import connectDB from "@/lib/mongodb";
import Business from "@/models/Business";
import { verifyToken } from "@/lib/auth";

export async function GET(request: Request) {
  try {
    // 1. Verify logged-in user
    const cookieStore = await cookies();
    const token = cookieStore.get("auth_token")?.value;

    if (!token) {
      return NextResponse.json(
        { success: false, message: "Please login first" },
        { status: 401 }
      );
    }

    const payload = await verifyToken(token);

    if (!payload || !payload.sub) {
      return NextResponse.json(
        { success: false, message: "Invalid or expired token" },
        { status: 401 }
      );
    }

    // 2. Get business ID
    const { searchParams } = new URL(request.url);
    const businessId = searchParams.get("businessId");

    if (!businessId || !mongoose.isValidObjectId(businessId)) {
      return NextResponse.json(
        { success: false, message: "Valid Business ID is required" },
        { status: 400 }
      );
    }

    // 3. Connect to database
    await connectDB();

    // 4. Find business belonging to logged-in user
    const business = await Business.findOne({
      _id: businessId,
      ownerId: payload.sub,
    });

    if (!business) {
      return NextResponse.json(
        { success: false, message: "Business not found" },
        { status: 404 }
      );
    }

    // 5. Return assistant details
    return NextResponse.json({
      success: true,
      assistant: {
        businessId: business._id,
        assistantName: business.assistantName,
        assistantInstructions: business.assistantInstructions,
        assistantStatus: business.assistantStatus,
        elevenLabsAgentId: business.elevenLabsAgentId,
      },
    });
  } catch (error) {
    console.error("Assistant API error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to fetch assistant" },
      { status: 500 }
    );
  }
}

