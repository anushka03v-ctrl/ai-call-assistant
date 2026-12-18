
"use client";

import { useEffect, useState } from "react";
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

function ConversationSection({
  assistant,
}: {
  assistant: Assistant;
}) {
  const conversation = useConversation();

  const [starting, setStarting] = useState(false);
  const [ending, setEnding] = useState(false);
  const [error, setError] = useState("");

  const startConversation = async () => {
    try {
      setError("");
      setStarting(true);

      console.log("Starting conversation...");
      console.log("Agent ID:", assistant.elevenLabsAgentId);

      // Check Agent ID
      if (!assistant.elevenLabsAgentId) {
        throw new Error(
          "ElevenLabs Agent ID missing. Please create an assistant first."
        );
      }

      // Check microphone support
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error(
          "Microphone is not supported. Please use Chrome."
        );
      }

      // Request microphone permission
      await navigator.mediaDevices.getUserMedia({
        audio: true,
      });

      console.log("Microphone permission granted");

      // Start ElevenLabs conversation
      await conversation.startSession({
        agentId: assistant.elevenLabsAgentId,
      });

      console.log("Conversation started successfully");

    } catch (error) {
      console.error("Start conversation error:", error);

      if (error instanceof Error) {
        setError(error.message);
      } else {
        setError(String(error));
      }
    } finally {
      setStarting(false);
    }
  };

  const endConversation = async () => {
    try {
      setError("");
      setEnding(true);

      await conversation.endSession();

      console.log("Conversation ended successfully");

    } catch (error) {
      console.error("End conversation error:", error);

      if (error instanceof Error) {
        setError(error.message);
      } else {
        setError(String(error));
      }
    } finally {
      setEnding(false);
    }
  };

  return (
    <div className="mt-8 border-t pt-8">

      <h2 className="text-2xl font-bold mb-3">
        AI Voice Conversation
      </h2>

      <p className="text-gray-600 mb-5">
        Talk directly with your AI Assistant.
      </p>

      <div className="flex gap-4 flex-wrap">

        <button
          onClick={startConversation}
          disabled={
            starting ||
            ending ||
            conversation.status === "connected"
          }
          className="bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white px-6 py-3 rounded-lg font-semibold"
        >
          {starting
            ? "Starting..."
            : conversation.status === "connected"
            ? "Conversation Active"
            : "Start Conversation"}
        </button>

        <button
          onClick={endConversation}
          disabled={
            ending ||
            conversation.status !== "connected"
          }
          className="bg-red-600 hover:bg-red-700 disabled:bg-gray-400 text-white px-6 py-3 rounded-lg font-semibold"
        >
          {ending ? "Ending..." : "End Conversation"}
        </button>

      </div>

      <div className="mt-5 bg-gray-50 p-4 rounded-lg">

        <p>
          <strong>Status:</strong>{" "}
          {conversation.status}
        </p>

        {error && (
          <div className="mt-3 text-red-600">
            <strong>Error:</strong>
            <p className="mt-1 break-words">{error}</p>
          </div>
        )}

      </div>

    </div>
  );
}

function AIAssistantPageContent() {
  const params = useParams();

  const id = params.id as string;

  const [assistant, setAssistant] =
    useState<Assistant | null>(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  useEffect(() => {
    if (!id) return;

    async function fetchAssistant() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          `/api/assistant?businessId=${encodeURIComponent(id)}`
        );

        const data = await response.json();

        console.log("Assistant API response:", data);

        if (!response.ok) {
          throw new Error(
            data.message || "Failed to fetch assistant"
          );
        }

        setAssistant(data.assistant);

      } catch (error) {
        console.error("Fetch assistant error:", error);

        if (error instanceof Error) {
          setError(error.message);
        } else {
          setError(String(error));
        }

      } finally {
        setLoading(false);
      }
    }

    fetchAssistant();

  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-xl">
          Loading AI Assistant...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center p-6">
          <h1 className="text-2xl font-bold text-red-600">
            Error
          </h1>

          <p className="mt-2 text-gray-600">
            {error}
          </p>
        </div>
      </div>
    );
  }

  if (!assistant) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>Assistant not found.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 p-8">

      <div className="max-w-3xl mx-auto bg-white rounded-xl shadow-lg p-8">

        <h1 className="text-3xl font-bold mb-2">
          {assistant.assistantName}
        </h1>

        <p className="text-gray-500 mb-8">
          AI Voice Assistant
        </p>

        <div className="space-y-5">

          <div>
            <h2 className="font-semibold text-gray-700">
              Business ID
            </h2>

            <p className="text-gray-600 break-all">
              {assistant.businessId}
            </p>
          </div>

          <div>
            <h2 className="font-semibold text-gray-700">
              Assistant Status
            </h2>

            <p className="text-green-600 font-semibold">
              {assistant.assistantStatus}
            </p>
          </div>

          <div>
            <h2 className="font-semibold text-gray-700">
              ElevenLabs Agent ID
            </h2>

            <p className="text-gray-600 break-all">
              {assistant.elevenLabsAgentId || "Agent ID missing"}
            </p>
          </div>

          <div>
            <h2 className="font-semibold text-gray-700">
              Instructions
            </h2>

            <div className="bg-gray-50 p-4 rounded-lg mt-2 whitespace-pre-wrap">
              {assistant.assistantInstructions}
            </div>
          </div>

        </div>

        <ConversationSection assistant={assistant} />

      </div>

    </div>
  );
}

export default function AIAssistantPage() {
  return (
    <ConversationProvider>
      <AIAssistantPageContent />
    </ConversationProvider>
  );
}
