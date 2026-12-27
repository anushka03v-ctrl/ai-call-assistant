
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

  if (!payload || !payload.sub) return null;

  return payload.sub;
}

// GET: Fetch all businesses of logged-in user
export async function GET() {
  try {
    const userId = await getUserId();

    if (!userId) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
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
    console.error("GET Business Error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to fetch businesses" },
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
        { success: false, message: "Unauthorized" },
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

    if (!ownerName || !businessName || !phone || !email) {
      return NextResponse.json(
        { success: false, message: "Please fill all required fields" },
        { status: 400 }
      );
    }

    const allowedTypes = ["Restaurant", "Doctor", "Gym", "Salon"];

    if (!allowedTypes.includes(businessType)) {
      return NextResponse.json(
        { success: false, message: "Invalid business type" },
        { status: 400 }
      );
    }

    await connectDB();

    const business = await Business.create({
      ownerId: userId,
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
    });

    return NextResponse.json(
      {
        success: true,
        message: "Business created successfully",
        business,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST Business Error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to create business" },
      { status: 500 }
    );
  }
}
