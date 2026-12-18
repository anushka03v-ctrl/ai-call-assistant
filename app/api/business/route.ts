
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import connectDB from "@/lib/mongodb";
import { verifyToken } from "@/lib/auth";
import Business from "@/models/Business";

// Check logged-in user
async function getUserId() {
  const cookieStore = await cookies();
  const token = cookieStore.get("auth_token")?.value;

  if (!token) {
    return null;
  }

  const payload = await verifyToken(token);

  if (!payload?.sub) {
    return null;
  }

  return payload.sub;
}

// GET: Fetch only logged-in user's businesses
export async function GET() {
  try {
    const userId = await getUserId();

    if (!userId) {
      return NextResponse.json(
        { success: false, message: "Unauthorized. Please login." },
        { status: 401 }
      );
    }

    await connectDB();

    const businesses = await Business.find({
      ownerId: userId,
    }).sort({ createdAt: -1 });

    return NextResponse.json(
      {
        success: true,
        businesses,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Fetch businesses error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch businesses",
      },
      { status: 500 }
    );
  }
}

// POST: Create business for logged-in user
export async function POST(request: Request) {
  try {
    const userId = await getUserId();

    if (!userId) {
      return NextResponse.json(
        { success: false, message: "Unauthorized. Please login." },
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

    // Validate required fields
    if (
      !ownerName?.trim() ||
      !businessName?.trim() ||
      !businessType ||
      !phone?.trim() ||
      !email?.trim()
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Please fill all required fields.",
        },
        { status: 400 }
      );
    }

    const allowedTypes = ["Restaurant", "Doctor", "Gym", "Salon"];

    if (!allowedTypes.includes(businessType)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid business type.",
        },
        { status: 400 }
      );
    }

    await connectDB();

    // Only trusted fields are saved.
    // ownerId comes from the verified JWT, not request body.
    const business = await Business.create({
      ownerId: userId,
      ownerName: ownerName.trim(),
      businessName: businessName.trim(),
      businessType,
      phone: phone.trim(),
      email: email.trim().toLowerCase(),
      address: address?.trim() || "",
      description: description?.trim() || "",
      workingHours: workingHours?.trim() || "",
      language: language || "English",
      voice: voice || "Rachel",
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
    console.error("Business creation error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to create business",
      },
      { status: 500 }
    );
  }
}
