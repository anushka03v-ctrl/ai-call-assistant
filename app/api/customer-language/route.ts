
import { NextResponse } from "next/server";
import mongoose from "mongoose";

import connectDB from "@/lib/mongodb";
import Business from "@/models/Business";
import CustomerLanguagePreference from "@/models/CustomerLanguagePreference";

export async function POST(request: Request) {
  try {
    await connectDB();

    const body = await request.json();

    const { businessId, customerPhone, language } = body;

    if (!businessId || !mongoose.Types.ObjectId.isValid(businessId)) {
      return NextResponse.json(
        { success: false, message: "Invalid business ID" },
        { status: 400 }
      );
    }

    if (!["hi", "en", "hinglish"].includes(language)) {
      return NextResponse.json(
        { success: false, message: "Invalid language" },
        { status: 400 }
      );
    }

    const phone = String(customerPhone || "").replace(/\s/g, "");

    // International format required, e.g. +919876543210
    if (!/^\+[1-9]\d{7,14}$/.test(phone)) {
      return NextResponse.json(
        {
          success: false,
          message: "Enter a valid phone number with country code, e.g. +919876543210",
        },
        { status: 400 }
      );
    }

    const business = await Business.findById(businessId);

    if (!business) {
      return NextResponse.json(
        { success: false, message: "Business not found" },
        { status: 404 }
      );
    }

    await CustomerLanguagePreference.findOneAndUpdate(
      {
        businessId: business._id,
        customerPhone: phone,
      },
      {
        $set: { language },
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
      }
    );

    return NextResponse.json({
      success: true,
      message: "Language preference saved successfully",
    });
  } catch (error) {
    console.error("Customer language API error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to save language preference" },
      { status: 500 }
    );
  }
}
