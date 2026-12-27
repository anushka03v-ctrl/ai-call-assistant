
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import mongoose from "mongoose";

import connectDB from "@/lib/mongodb";
import Business from "@/models/Business";
import KnowledgeBase from "@/models/KnowledgeBase";
import { verifyToken } from "@/lib/auth";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(
  request: Request,
  { params }: RouteContext
) {
  try {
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
        { success: false, message: "Invalid or expired token" },
        { status: 401 }
      );
    }

    const { id } = await params;

    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid business ID" },
        { status: 400 }
      );
    }

    await connectDB();

    const business = await Business.findOne({
      _id: id,
      ownerId: payload.sub,
    });

    if (!business) {
      return NextResponse.json(
        { success: false, message: "Business not found" },
        { status: 404 }
      );
    }

    const knowledge = await KnowledgeBase.find({
      businessId: id,
      ownerId: payload.sub,
    }).sort({ createdAt: -1 });

    return NextResponse.json({
      success: true,
      knowledge,
    });
  } catch (error) {
    console.error("Knowledge Base GET error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to fetch knowledge" },
      { status: 500 }
    );
  }
}

export async function POST(
  request: Request,
  { params }: RouteContext
) {
  let createdDocumentId: string | null = null;
  let apiKey: string | undefined;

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
        { success: false, message: "Invalid or expired token" },
        { status: 401 }
      );
    }

    // 2. Get business ID
    const { id } = await params;

    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid business ID" },
        { status: 400 }
      );
    }

    // 3. Validate knowledge data
    const body = await request.json();
    const { title, content } = body;

    if (
      typeof title !== "string" ||
      typeof content !== "string" ||
      !title.trim() ||
      !content.trim()
    ) {
      return NextResponse.json(
        { success: false, message: "Title and content are required" },
        { status: 400 }
      );
    }

    if (title.length > 150 || content.length > 20000) {
      return NextResponse.json(
        { success: false, message: "Title or content is too long" },
        { status: 400 }
      );
    }

    // 4. Connect MongoDB
    await connectDB();

    // 5. Verify business ownership
    const business = await Business.findOne({
      _id: id,
      ownerId: payload.sub,
    });

    if (!business) {
      return NextResponse.json(
        { success: false, message: "Business not found" },
        { status: 404 }
      );
    }

    // 6. Check existing ElevenLabs Agent
    if (!business.elevenLabsAgentId) {
      return NextResponse.json(
        {
          success: false,
          message: "Please create an AI Assistant for this business first.",
        },
        { status: 400 }
      );
    }

    // 7. Check ElevenLabs API key
    apiKey = process.env.ELEVENLABS_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        {
          success: false,
          message: "ELEVENLABS_API_KEY is not configured",
        },
        { status: 500 }
      );
    }

    const cleanTitle = title.trim();
    const cleanContent = content.trim();

    // 8. Create text document in ElevenLabs
    const documentResponse = await fetch(
      "https://api.elevenlabs.io/v1/convai/knowledge-base/text",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "xi-api-key": apiKey,
        },
        body: JSON.stringify({
          name: cleanTitle,
          text: cleanContent,
        }),
      }
    );

    const documentData = await documentResponse.json();

    if (!documentResponse.ok || !documentData.id) {
      console.error("ElevenLabs document creation error:", documentData);

      return NextResponse.json(
        {
          success: false,
          message: "Failed to create ElevenLabs knowledge document",
        },
        { status: 502 }
      );
    }

    createdDocumentId = documentData.id;

    // 9. Fetch current Agent configuration
    const agentResponse = await fetch(
      `https://api.elevenlabs.io/v1/convai/agents/${business.elevenLabsAgentId}`,
      {
        method: "GET",
        headers: {
          "xi-api-key": apiKey,
        },
        cache: "no-store",
      }
    );

    const agentData = await agentResponse.json();

    if (!agentResponse.ok) {
      console.error("ElevenLabs agent fetch error:", agentData);

      throw new Error("Failed to fetch ElevenLabs Agent configuration");
    }

    // 10. Preserve existing Agent settings
    const conversationConfig =
      agentData.conversation_config || {};

    const agentConfig =
      conversationConfig.agent || {};

    const promptConfig =
      agentConfig.prompt || {};

    const existingKnowledgeBase = Array.isArray(
      promptConfig.knowledge_base
    )
      ? promptConfig.knowledge_base
      : [];

    // 11. Attach new document to Agent
    const updatedKnowledgeBase = [
      ...existingKnowledgeBase.filter(
        (item: { id?: string }) => item.id !== createdDocumentId
      ),
      {
        type: "text",
        name: cleanTitle,
        id: createdDocumentId,
        usage_mode: "auto",
      },
    ];

    const updatedConversationConfig = {
      ...conversationConfig,
      agent: {
        ...agentConfig,
        prompt: {
          ...promptConfig,
          knowledge_base: updatedKnowledgeBase,
        },
      },
    };

    const updateResponse = await fetch(
      `https://api.elevenlabs.io/v1/convai/agents/${business.elevenLabsAgentId}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "xi-api-key": apiKey,
        },
        body: JSON.stringify({
          conversation_config: updatedConversationConfig,
        }),
      }
    );

    const updateData = await updateResponse.json();

    if (!updateResponse.ok) {
      console.error("ElevenLabs agent update error:", updateData);

      throw new Error("Failed to attach document to ElevenLabs Agent");
    }

    // 12. Save knowledge in MongoDB
    const knowledge = await KnowledgeBase.create({
      businessId: id,
      ownerId: payload.sub,
      title: cleanTitle,
      content: cleanContent,
      elevenLabsDocumentId: createdDocumentId,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Knowledge added and connected to AI Assistant successfully",
        knowledge,
      },
      { status: 201 }
    );

  } catch (error) {
    console.error("Knowledge Base POST error:", error);

    // Roll back ElevenLabs document if the operation failed
    if (createdDocumentId && apiKey) {
      try {
        await fetch(
          `https://api.elevenlabs.io/v1/convai/knowledge-base/${createdDocumentId}?force=true`,
          {
            method: "DELETE",
            headers: {
              "xi-api-key": apiKey,
            },
          }
        );
      } catch (cleanupError) {
        console.error(
          "ElevenLabs document cleanup error:",
          cleanupError
        );
      }
    }

    return NextResponse.json(
      {
        success: false,
        message: "Failed to add or connect knowledge to AI Assistant",
      },
      { status: 500 }
    );
  }
}

