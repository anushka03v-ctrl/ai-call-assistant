
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import mongoose from "mongoose";

import connectDB from "@/lib/mongodb";
import Business from "@/models/Business";
import { verifyToken } from "@/lib/auth";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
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
        { success: false, message: "Invalid Business ID" },
        { status: 400 }
      );
    }

    await connectDB();

    // 3. Find business belonging to logged-in user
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

    // 4. Prevent duplicate agent creation
    if (business.elevenLabsAgentId) {
      return NextResponse.json({
        success: true,
        message: "Assistant already exists",
        business: {
          id: business._id,
          assistantName: business.assistantName,
          assistantStatus: business.assistantStatus,
          elevenLabsAgentId: business.elevenLabsAgentId,
        },
      });
    }

    // 5. Check API key
    const apiKey = process.env.ELEVENLABS_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        {
          success: false,
          message: "ELEVENLABS_API_KEY is not configured",
        },
        { status: 500 }
      );
    }

    // 6. Create instructions
    const instructions = `
You are an AI assistant for ${business.businessName}.

Business type: ${business.businessType}

Owner name: ${business.ownerName}
Phone: ${business.phone}
Email: ${business.email}
Address: ${business.address}
Description: ${business.description}
Working hours: ${business.workingHours}

Language: ${business.language}

Help callers with information related to this business.
Be polite, helpful and concise.
Only answer questions related to this business.
`;

    // 7. Create ElevenLabs Agent
    const elevenLabsResponse = await fetch(
      "https://api.elevenlabs.io/v1/convai/agents/create",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "xi-api-key": apiKey,
        },
        body: JSON.stringify({
          name: `${business.businessName} AI Assistant`,
          conversation_config: {
            agent: {
              prompt: {
                prompt: instructions,
              },
            },
          },
          tags: [
            "ai-call-assistant",
            business.businessType.toLowerCase(),
          ],
        }),
      }
    );

    const elevenLabsData = await elevenLabsResponse.json();

    if (!elevenLabsResponse.ok) {
      console.error("ElevenLabs error:", elevenLabsData);

      return NextResponse.json(
        {
          success: false,
          message: "Failed to create ElevenLabs Agent",
          error: elevenLabsData,
        },
        { status: elevenLabsResponse.status }
      );
    }

    // 8. Get Agent ID
    const agentId = elevenLabsData.agent_id;

    if (!agentId) {
      return NextResponse.json(
        {
          success: false,
          message: "ElevenLabs did not return an Agent ID",
        },
        { status: 500 }
      );
    }

    // 9. Save Agent in MongoDB
    business.elevenLabsAgentId = agentId;
    business.assistantName =
      `${business.businessName} AI Assistant`;
    business.assistantInstructions = instructions;
    business.assistantStatus = "active";

    await business.save();

    return NextResponse.json({
      success: true,
      message: "AI Assistant created successfully",
      business: {
        id: business._id,
        assistantName: business.assistantName,
        assistantStatus: business.assistantStatus,
        elevenLabsAgentId: business.elevenLabsAgentId,
      },
    });

  } catch (error) {
    console.error("AI Assistant creation error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to create AI Assistant",
      },
      { status: 500 }
    );
  }
}
