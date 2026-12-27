
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import mongoose from "mongoose";

import connectDB from "@/lib/mongodb";
import Business from "@/models/Business";
import { verifyToken } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    // 1. Verify login
    const cookieStore = await cookies();
    const token = cookieStore.get("auth_token")?.value;

    if (!token) {
      return NextResponse.json(
        { success: false, message: "Please login first" },
        { status: 401 }
      );
    }

    const payload = await verifyToken(token);

    if (!payload?.sub) {
      return NextResponse.json(
        { success: false, message: "Invalid token" },
        { status: 401 }
      );
    }

    // 2. Read request
    const body = await request.json();
    const { businessId, phoneNumber } = body;

    if (!businessId || !mongoose.isValidObjectId(businessId)) {
      return NextResponse.json(
        { success: false, message: "Valid Business ID required" },
        { status: 400 }
      );
    }

    if (
      typeof phoneNumber !== "string" ||
      !/^\+[1-9]\d{7,14}$/.test(phoneNumber)
    ) {
      return NextResponse.json(
        { success: false, message: "Valid phone number required in international format" },
        { status: 400 }
      );
    }

    // 3. Connect database
    await connectDB();

    // 4. Verify business ownership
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

    if (!business.elevenLabsAgentId) {
      return NextResponse.json(
        { success: false, message: "ElevenLabs Agent ID not found" },
        { status: 400 }
      );
    }

    // 5. Check Twilio configuration
    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;
    const twilioPhoneNumber = process.env.TWILIO_PHONE_NUMBER;

    if (!accountSid || !authToken || !twilioPhoneNumber) {
      return NextResponse.json(
        {
          success: false,
          message: "Twilio programmable phone number is not configured yet.",
          callStarted: false,
        },
        { status: 503 }
      );
    }

    // Actual call integration will be added after
    // a programmable Twilio number is available.

    return NextResponse.json(
      {
        success: false,
        callStarted: false,
        message: "Twilio number is configured, but calling integration is pending.",
      },
      { status: 501 }
    );

  } catch (error) {
    console.error("Twilio call API error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to process call request" },
      { status: 500 }
    );
  }
}
