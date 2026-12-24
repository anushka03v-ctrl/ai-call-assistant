
import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import mongoose from "mongoose";

import connectDB from "@/lib/mongodb";
import Business from "@/models/Business";
import { verifyToken } from "@/lib/auth";

// Verify logged-in user
async function getUserId() {
  const cookieStore = await cookies();
  const token = cookieStore.get("auth_token")?.value;

  if (!token) return null;

  const payload = await verifyToken(token);
  return payload?.sub || null;
}

// GET: Fetch assistant information
// Existing query parameter behavior is preserved.
export async function GET(request: Request) {
  try {
    const userId = await getUserId();

    if (!userId) {
      return NextResponse.json(
        { success: false, message: "Please login first." },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const businessId = searchParams.get("businessId");

    if (!businessId || !mongoose.isValidObjectId(businessId)) {
      return NextResponse.json(
        { success: false, message: "Valid Business ID is required." },
        { status: 400 }
      );
    }

    await connectDB();

    const business = await Business.findOne({
      _id: businessId,
      ownerId: userId,
    });

    if (!business) {
      return NextResponse.json(
        { success: false, message: "Business not found." },
        { status: 404 }
      );
    }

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
      { success: false, message: "Failed to fetch assistant." },
      { status: 500 }
    );
  }
}

// PATCH: Update business details
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const userId = await getUserId();

    if (!userId) {
      return NextResponse.json(
        { success: false, message: "Please login first." },
        { status: 401 }
      );
    }

    const { id } = await params;

    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid Business ID." },
        { status: 400 }
      );
    }

    const data = await request.json();

    const allowedFields = [
      "ownerName",
      "businessName",
      "businessType",
      "phone",
      "email",
      "address",
      "description",
      "workingHours",
      "language",
      "voice",
    ];

    const updates: Record<string, string> = {};

    for (const field of allowedFields) {
      if (Object.prototype.hasOwnProperty.call(data, field)) {
        if (typeof data[field] !== "string") {
          return NextResponse.json(
            { success: false, message: `${field} must be text.` },
            { status: 400 }
          );
        }

        updates[field] = data[field].trim();
      }
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { success: false, message: "No valid fields to update." },
        { status: 400 }
      );
    }

    const requiredFields = ["ownerName", "businessName", "phone", "email"];

    for (const field of requiredFields) {
      if (field in updates && !updates[field]) {
        return NextResponse.json(
          { success: false, message: `${field} is required.` },
          { status: 400 }
        );
      }
    }

    if (
      "businessType" in updates &&
      !["Restaurant", "Doctor", "Gym", "Salon"].includes(
        updates.businessType
      )
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid business type." },
        { status: 400 }
      );
    }

    if ("email" in updates) {
      updates.email = updates.email.toLowerCase();
    }

    await connectDB();

    const business = await Business.findOneAndUpdate(
      { _id: id, ownerId: userId },
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!business) {
      return NextResponse.json(
        { success: false, message: "Business not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Business updated successfully.",
      business,
    });
  } catch (error) {
    console.error("Update business error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to update business." },
      { status: 500 }
    );
  }
}

// DELETE: Delete business
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const userId = await getUserId();

    if (!userId) {
      return NextResponse.json(
        { success: false, message: "Please login first." },
        { status: 401 }
      );
    }

    const { id } = await params;

    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid Business ID." },
        { status: 400 }
      );
    }

    await connectDB();

    const business = await Business.findOneAndDelete({
      _id: id,
      ownerId: userId,
    });

    if (!business) {
      return NextResponse.json(
        { success: false, message: "Business not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Business deleted successfully.",
    });
  } catch (error) {
    console.error("Delete business error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to delete business." },
      { status: 500 }
    );
  }
}
