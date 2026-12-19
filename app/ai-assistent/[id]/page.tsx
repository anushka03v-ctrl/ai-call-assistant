
"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import {
  ConversationProvider,
  useConversation,
} from "@elevenlabs/react";

interface Assistant {
  businessId: string;
  assistantName: string;
  assistantInstructions: string;
  assistantStatus: string;
  elevenLabsAgentId: string;
}

interface ApiResponse {
  conversation?: {
    _id?: string;
  };
  _id?: string;
  conversationId?: string;
  message?: string;
  error?: string;
}

function AIAssistantContent() {
  const params = useParams();
  const id = params.id as string;

  const [assistant, setAssistant] = useState<Assistant | null>(null);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState("");
  const [transcript, setTranscript] = useState("");
  const [savedMessage, setSavedMessage] = useState("");

  const conversationIdRef = useRef<string | null>(null);
  const transcriptRef = useRef("");
  const startTimeRef = useRef<number | null>(null);

  const conversation = useConversation({
    onMessage: (message: any) => {
      console.log("ElevenLabs message:", message);

      const source =
        message.source === "user"
          ? "Customer"
          : message.source === "ai"
            ? "AI Assistant"
            : "Conversation";

      const messageText =
        message.message ?? message.text ?? "";

      if (!messageText) return;

      const newMessage = `${source}: ${messageText}`;

      transcriptRef.current += newMessage + "\n";
      setTranscript(transcriptRef.current);
    },
  });

  // API response safely read karne ke liye
  async function readResponse(response: Response): Promise<ApiResponse> {
    const text = await response.text();

    let data: ApiResponse;

    try {
      data = JSON.parse(text);
    } catch {
      console.error("Invalid API response:", text);

      throw new Error(
        `Server returned invalid JSON. HTTP Status: ${response.status}. Check the API route.`
      );
    }

    if (!response.ok) {
      throw new Error(
        data.error || data.message || `Request failed: ${response.status}`
      );
    }

    return data;
  }

  // Assistant details fetch
  useEffect(() => {
    async function fetchAssistant() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          `/api/assistant?businessId=${id}`
        );

        const data = await readResponse(response);

        const assistantData = (data as any).assistant ?? data;

        setAssistant(assistantData);
      } catch (err) {
        console.error("Assistant fetch error:", err);

        setError(
          err instanceof Error
            ? err.message
            : "Failed to load assistant"
        );
      } finally {
        setLoading(false);
      }
    }

    if (id) {
      fetchAssistant();
    }
  }, [id]);

  // Conversation database mein update
  async function updateConversation(
    status: "completed" | "failed"
  ) {
    const conversationId = conversationIdRef.current;

    if (!conversationId) {
      console.log("No conversation ID available.");
      return;
    }

    const startTime = startTimeRef.current;
    const duration = startTime
      ? Math.floor((Date.now() - startTime) / 1000)
      : 0;

    const response = await fetch("/api/conversations", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        conversationId,
        transcript: transcriptRef.current,
        duration,
        status,
        endedAt: new Date().toISOString(),
      }),
    });

    await readResponse(response);

    setSavedMessage("Conversation ended and saved");

    console.log("Conversation updated:", conversationId);
    console.log("Conversation ended and saved");
  }

  // Start conversation
  async function startConversation() {
    if (!assistant?.elevenLabsAgentId) {
      setError("ElevenLabs Agent ID missing");
      return;
    }

    try {
      setStarting(true);
      setError("");
      setSavedMessage("");
      setTranscript("");

      transcriptRef.current = "";
      conversationIdRef.current = null;

      // Microphone permission
      const stream =
        await navigator.mediaDevices.getUserMedia({
          audio: true,
        });

      stream.getTracks().forEach((track) => track.stop());

      // MongoDB mein conversation create
      const createResponse = await fetch("/api/conversations", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          businessId: id,
          status: "ongoing",
          startedAt: new Date().toISOString(),
        }),
      });

      const createData = await readResponse(createResponse);

      const newConversationId =
        createData.conversation?._id ??
        createData._id ??
        createData.conversationId;

      if (!newConversationId) {
        throw new Error(
          "Conversation created, but conversation ID was not returned by the API."
        );
      }

      conversationIdRef.current = newConversationId;
      startTimeRef.current = Date.now();

      // ElevenLabs session start
      await conversation.startSession({
        agentId: assistant.elevenLabsAgentId,
      });

      console.log("ElevenLabs conversation started");
    } catch (error) {
      console.error("Start conversation error:", error);

      if (error instanceof Error) {
        console.error("Error name:", error.name);
        console.error("Error message:", error.message);
        console.error("Error stack:", error.stack);
        console.error("Error cause:", error.cause);
      }

      console.error("Raw error object:", error);

      setError(
        error instanceof Error
          ? error.message
          : "Failed to start conversation"
      );

      // Failed session ko database mein update
      try {
        await updateConversation("failed");
      } catch (saveError) {
        console.error(
          "Failed conversation save error:",
          saveError
        );
      }
    } finally {
      setStarting(false);
    }
  }

  // End conversation
  async function endConversation() {
    try {
      setError("");

      await conversation.endSession();

      await updateConversation("completed");
    } catch (error) {
      console.error("End conversation error:", error);

      if (error instanceof Error) {
        console.error("Error name:", error.name);
        console.error("Error message:", error.message);
        console.error("Error stack:", error.stack);
        console.error("Error cause:", error.cause);
      }

      setError(
        error instanceof Error
          ? error.message
          : "Failed to end conversation"
      );
    }
  }

  if (loading) {
    return <div className="p-8">Loading assistant...</div>;
  }

  if (!assistant) {
    return (
      <div className="p-8 text-red-500">
        {error || "Assistant not found"}
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-6">
      <h1 className="text-3xl font-bold mb-2">
        {assistant.assistantName || "AI Assistant"}
      </h1>

      <p className="text-gray-500 mb-6">
        AI Voice Assistant
      </p>

      <div className="border rounded-lg p-5 mb-6 space-y-3">
        <p>
          <strong>Business ID:</strong> {id}
        </p>

        <p>
          <strong>Assistant Status:</strong>{" "}
          {assistant.assistantStatus}
        </p>

        <p>
          <strong>ElevenLabs Agent ID:</strong>{" "}
          {assistant.elevenLabsAgentId}
        </p>

        <div>
          <strong>Instructions:</strong>
          <p className="mt-1 text-gray-600">
            {assistant.assistantInstructions}
          </p>
        </div>
      </div>

      <div className="border rounded-lg p-5">
        <h2 className="text-xl font-bold mb-2">
          AI Voice Conversation
        </h2>

        <p className="text-gray-500 mb-5">
          Talk directly with your AI Assistant.
        </p>

        <div className="flex gap-3 flex-wrap">
          <button
            onClick={startConversation}
            disabled={
              starting ||
              conversation.status === "connected"
            }
            className="bg-blue-600 text-white px-5 py-2 rounded-lg disabled:opacity-50"
          >
            {starting
              ? "Starting..."
              : "Start Conversation"}
          </button>

          <button
            onClick={endConversation}
            disabled={
              conversation.status !== "connected"
            }
            className="bg-red-600 text-white px-5 py-2 rounded-lg disabled:opacity-50"
          >
            End Conversation
          </button>
        </div>

        <p className="mt-5">
          <strong>Status:</strong>{" "}
          {conversation.status}
        </p>

        {error && (
          <div className="mt-4 p-3 bg-red-100 text-red-700 rounded-lg">
            <strong>Error:</strong> {error}
          </div>
        )}

        {savedMessage && (
          <div className="mt-4 p-3 bg-green-100 text-green-700 rounded-lg">
            {savedMessage}
          </div>
        )}

        <div className="mt-6">
          <h3 className="font-bold mb-2">
            Conversation Transcript
          </h3>

          <div className="bg-gray-100 text-gray-800 rounded-lg p-4 min-h-24 whitespace-pre-wrap">
            {transcript || "No conversation messages yet."}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AIAssistantPage() {
  return (
    <ConversationProvider>
      <AIAssistantContent />
    </ConversationProvider>
  );
}

