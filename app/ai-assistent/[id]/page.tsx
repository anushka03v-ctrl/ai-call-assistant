
"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

interface Assistant {
  businessId: string;
  assistantName: string;
  assistantInstructions: string;
  assistantStatus: string;
  elevenLabsAgentId: string;
}

interface ApiResponse {
  assistant?: Assistant;
  error?: string;
  message?: string;
}

export default function AIAssistantPage() {
  const params = useParams();
  const id = params.id as string;

  const [assistant, setAssistant] = useState<Assistant | null>(null);
  const [phoneNumber, setPhoneNumber] = useState("");
  const [loading, setLoading] = useState(true);
  const [calling, setCalling] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function fetchAssistant() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          `/api/assistant?businessId=${id}`
        );

        const data: ApiResponse = await response.json();

        if (!response.ok) {
          throw new Error(data.error || data.message || "Failed to load assistant");
        }

        setAssistant(data.assistant ?? (data as Assistant));
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load assistant");
      } finally {
        setLoading(false);
      }
    }

    if (id) fetchAssistant();
  }, [id]);

  async function handleCall() {
    setError("");
    setMessage("");

    if (!/^\+[1-9]\d{7,14}$/.test(phoneNumber)) {
      setError("Enter a valid number with country code, e.g. +919XXXXXXXXX");
      return;
    }

    try {
      setCalling(true);

      const response = await fetch("/api/twilio/call", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          businessId: id,
          phoneNumber,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Call request failed");
      }

      setMessage(data.message || "Call request processed.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setCalling(false);
    }
  }

  if (loading) {
    return <div className="min-h-screen p-8">Loading assistant...</div>;
  }

  if (!assistant) {
    return (
      <div className="min-h-screen p-8 text-red-500">
        {error || "Assistant not found"}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          {assistant.assistantName || "AI Assistant"}
        </h1>

        <p className="text-gray-500 mb-6">AI Phone Call Assistant</p>

        <div className="bg-white border rounded-xl p-6 mb-6 space-y-4">
          <h2 className="text-xl font-bold">Assistant Details</h2>

          <p><strong>Business ID:</strong> {id}</p>
          <p><strong>Assistant Status:</strong> {assistant.assistantStatus}</p>
          <p><strong>ElevenLabs Agent ID:</strong> {assistant.elevenLabsAgentId}</p>

          <div>
            <strong>Assistant Instructions:</strong>
            <p className="mt-2 text-gray-600">
              {assistant.assistantInstructions}
            </p>
          </div>
        </div>

        <div className="bg-white border rounded-xl p-6">
          <h2 className="text-xl font-bold mb-2">Twilio Phone Call</h2>

          <p className="text-gray-500 mb-5">
            Enter a phone number to receive a call from your AI Assistant.
          </p>

          <label className="block font-medium mb-2">Phone Number</label>

          <input
            type="tel"
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(e.target.value)}
            placeholder="+91XXXXXXXXXX"
            className="w-full border rounded-lg p-3 mb-4 outline-none focus:ring-2 focus:ring-blue-500"
          />

          <button
            type="button"
            onClick={handleCall}
            disabled={calling}
            className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            {calling ? "Processing..." : "Call with Twilio"}
          </button>

          {message && (
            <p className="mt-4 text-green-700">{message}</p>
          )}

          {error && (
            <p className="mt-4 text-red-600">{error}</p>
          )}

          <div className="mt-5 rounded-lg bg-yellow-50 border border-yellow-200 p-4">
            <p className="font-semibold text-yellow-800">
              Twilio setup pending
            </p>
            <p className="text-sm text-yellow-700 mt-1">
              The button sends a request to your backend.
              Actual phone calls still require a programmable Twilio number.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
