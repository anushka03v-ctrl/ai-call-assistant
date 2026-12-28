
import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import mongoose from "mongoose";

import connectDB from "@/lib/mongodb";
import Business from "@/models/Business";
import KnowledgeBase from "@/models/KnowledgeBase";
import { verifyToken } from "@/lib/auth";

interface RouteContext {
  params: Promise<{
    id: string;
    knowledgeId: string;
  }>;
}

async function getUserId() {
  const cookieStore = await cookies();
  const token = cookieStore.get("auth_token")?.value;

  if (!token) return null;

  const payload = await verifyToken(token);

  if (!payload || !payload.sub) return null;

  return payload.sub as string;
}

// VIEW SINGLE KNOWLEDGE
export async function GET(
  request: NextRequest,
  { params }: RouteContext
) {
  try {
    const userId = await getUserId();

    if (!userId) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const { id, knowledgeId } = await params;

    if (
      !mongoose.Types.ObjectId.isValid(id) ||
      !mongoose.Types.ObjectId.isValid(knowledgeId)
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid ID" },
        { status: 400 }
      );
    }

    await connectDB();

    const business = await Business.findOne({
      _id: id,
      ownerId: userId,
    });

    if (!business) {
      return NextResponse.json(
        { success: false, message: "Business not found" },
        { status: 404 }
      );
    }

    const knowledge = await KnowledgeBase.findOne({
      _id: knowledgeId,
      businessId: id,
      ownerId: userId,
    });

    if (!knowledge) {
      return NextResponse.json(
        { success: false, message: "Knowledge not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      knowledge,
    });

  } catch (error) {
    console.error("Get Knowledge Error:", error);

    return NextResponse.json(
      { success: false, message: "Server error" },
      { status: 500 }
    );
  }
}

// EDIT KNOWLEDGE
export async function PATCH(
  request: NextRequest,
  { params }: RouteContext
) {
  try {
    const userId = await getUserId();

    if (!userId) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const { id, knowledgeId } = await params;

    if (
      !mongoose.Types.ObjectId.isValid(id) ||
      !mongoose.Types.ObjectId.isValid(knowledgeId)
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid ID" },
        { status: 400 }
      );
    }

    const body = await request.json();
    const { title, content } = body;

    if (
      title !== undefined &&
      (
        typeof title !== "string" ||
        !title.trim() ||
        title.trim().length > 150
      )
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Title is required (max 150 characters)",
        },
        { status: 400 }
      );
    }

    if (
      content !== undefined &&
      (
        typeof content !== "string" ||
        !content.trim() ||
        content.trim().length > 20000
      )
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Content is required (max 20000 characters)",
        },
        { status: 400 }
      );
    }

    if (title === undefined && content === undefined) {
      return NextResponse.json(
        { success: false, message: "Nothing to update" },
        { status: 400 }
      );
    }

    await connectDB();

    const business = await Business.findOne({
      _id: id,
      ownerId: userId,
    });

    if (!business) {
      return NextResponse.json(
        { success: false, message: "Business not found" },
        { status: 404 }
      );
    }

    const knowledge = await KnowledgeBase.findOne({
      _id: knowledgeId,
      businessId: id,
      ownerId: userId,
    });

    if (!knowledge) {
      return NextResponse.json(
        { success: false, message: "Knowledge not found" },
        { status: 404 }
      );
    }

    if (title !== undefined) {
      knowledge.title = title.trim();
    }

    if (content !== undefined) {
      knowledge.content = content.trim();
    }

    await knowledge.save();

    return NextResponse.json({
      success: true,
      message: "Knowledge updated successfully",
      knowledge,
    });

  } catch (error) {
    console.error("Update Knowledge Error:", error);

    return NextResponse.json(
      { success: false, message: "Server error" },
      { status: 500 }
    );
  }
}

// DELETE KNOWLEDGE
export async function DELETE(
  request: NextRequest,
  { params }: RouteContext
) {
  try {
    const userId = await getUserId();

    if (!userId) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const { id, knowledgeId } = await params;

    if (
      !mongoose.Types.ObjectId.isValid(id) ||
      !mongoose.Types.ObjectId.isValid(knowledgeId)
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid ID" },
        { status: 400 }
      );
    }

    await connectDB();

    // Verify business ownership
    const business = await Business.findOne({
      _id: id,
      ownerId: userId,
    });

    if (!business) {
      return NextResponse.json(
        { success: false, message: "Business not found" },
        { status: 404 }
      );
    }

    // Find knowledge
    const knowledge = await KnowledgeBase.findOne({
      _id: knowledgeId,
      businessId: id,
      ownerId: userId,
    });

    if (!knowledge) {
      return NextResponse.json(
        { success: false, message: "Knowledge not found" },
        { status: 404 }
      );
    }

    // Delete from ElevenLabs
    if (knowledge.elevenLabsDocumentId) {
      const apiKey = process.env.ELEVENLABS_API_KEY;

      if (!apiKey) {
        return NextResponse.json(
          {
            success: false,
            message: "ELEVENLABS_API_KEY is missing",
          },
          { status: 500 }
        );
      }

      const elevenLabsResponse = await fetch(
        `https://api.elevenlabs.io/v1/convai/knowledge-base/${knowledge.elevenLabsDocumentId}?force=true`,
        {
          method: "DELETE",
          headers: {
            "xi-api-key": apiKey,
          },
        }
      );

      if (
        !elevenLabsResponse.ok &&
        elevenLabsResponse.status !== 404
      ) {
        const errorText = await elevenLabsResponse.text();

        console.error(
          "ElevenLabs delete error:",
          errorText
        );

        return NextResponse.json(
          {
            success: false,
            message: "Failed to delete knowledge from ElevenLabs",
          },
          { status: 502 }
        );
      }
    }

    // Delete from MongoDB
    await KnowledgeBase.deleteOne({
      _id: knowledgeId,
      businessId: id,
      ownerId: userId,
    });

    return NextResponse.json({
      success: true,
      message: "Knowledge deleted successfully",
    });

  } catch (error) {
    console.error("Delete Knowledge Error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to delete knowledge",
      },
      { status: 500 }
    );
  }
}


