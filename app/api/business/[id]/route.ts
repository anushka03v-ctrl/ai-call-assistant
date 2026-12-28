
import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";

import connectDB from "@/lib/mongodb";
import Business from "@/models/Business";
import { verifyToken } from "@/lib/auth";

async function getUserId() {
  const cookieStore = await cookies();
  const token = cookieStore.get("auth_token")?.value;

  if (!token) return null;

  const payload = await verifyToken(token);
  return payload?.sub || null;
}

// GET: Fetch all businesses of logged-in user
export async function GET() {
  try {
    const userId = await getUserId();

    if (!userId) {
      return NextResponse.json(
        { success: false, message: "Please login first." },
        { status: 401 }
      );
    }

    await connectDB();

    const businesses = await Business.find({
      ownerId: userId,
    }).sort({ createdAt: -1 });

    return NextResponse.json({
      success: true,
      businesses,
    });
  } catch (error) {
    console.error("Fetch businesses error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to fetch businesses." },
      { status: 500 }
    );
  }
}

// POST: Create a new business
export async function POST(request: NextRequest) {
  try {
    const userId = await getUserId();

    if (!userId) {
      return NextResponse.json(
        { success: false, message: "Please login first." },
        { status: 401 }
      );
    }

    const data = await request.json();

    const {
      ownerName,
      businessName,
      businessType,
      phone,
      email,
      address,
      description,
      workingHours,
      language,
      voice,
    } = data;

    if (
      !ownerName?.trim() ||
      !businessName?.trim() ||
      !phone?.trim() ||
      !email?.trim()
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Owner name, business name, phone and email are required.",
        },
        { status: 400 }
      );
    }

    if (
      !["Restaurant", "Doctor", "Gym", "Salon"].includes(businessType)
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid business type." },
        { status: 400 }
      );
    }

    await connectDB();

    const business = await Business.create({
      ownerId: userId,
      ownerName: ownerName.trim(),
      businessName: businessName.trim(),
      businessType,
      phone: phone.trim(),
      email: email.trim().toLowerCase(),
      address: address || "",
      description: description || "",
      workingHours: workingHours || "",
      language: language || "English",
      voice: voice || "Rachel",
    });

    return NextResponse.json(
      {
        success: true,
        message: "Business created successfully.",
        business,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create business error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to create business." },
      { status: 500 }
    );
  }
}

// DELETE: Delete a business owned by logged-in user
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

    if (!/^[0-9a-fA-F]{24}$/.test(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid business ID." },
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

