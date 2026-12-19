
"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

interface Conversation {
  _id: string;
  callerName: string;
  callerPhone: string;
  transcript: string;
  duration: number;
  status: string;
  startedAt: string;
  endedAt: string | null;
}

export default function ConversationDetailsPage() {
  const params = useParams();
  const router = useRouter();

  const id = params.id as string;

  const [conversation, setConversation] =
    useState<Conversation | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id) return;

    const fetchConversation = async () => {
      try {
        setLoading(true);

        const response = await fetch("/api/conversations", {
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Failed to fetch conversation");
        }

        const found = (data.conversations || []).find(
          (item: Conversation) => item._id === id
        );

        if (!found) {
          throw new Error("Conversation not found.");
        }

        setConversation(found);
      } catch (err) {
        console.error("Conversation details error:", err);
        setError(
          err instanceof Error ? err.message : "Something went wrong."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchConversation();
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <p className="text-gray-600">Loading conversation details...</p>
      </div>
    );
  }

  if (error || !conversation) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-100 gap-4">
        <p className="text-red-600">
          {error || "Conversation not found."}
        </p>

        <button
          onClick={() => router.push("/dashboard")}
          className="bg-blue-600 text-white px-5 py-3 rounded-xl"
        >
          Back to Dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 py-10 px-4">
      <div className="max-w-4xl mx-auto">

        <button
          onClick={() => router.push("/dashboard")}
          className="mb-6 bg-gray-800 hover:bg-gray-900 text-white px-5 py-3 rounded-xl"
        >
          ← Back to Dashboard
        </button>

        <div className="bg-white rounded-2xl shadow-lg p-8">

          <h1 className="text-3xl font-bold text-black mb-2">
            Call Details
          </h1>

          <p className="text-gray-500 mb-8">
            Complete information about this AI conversation.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">

            <div className="bg-gray-50 p-5 rounded-xl">
              <p className="text-gray-500 text-sm">Caller Name</p>
              <h2 className="text-lg font-bold text-black mt-1">
                {conversation.callerName || "Unknown Caller"}
              </h2>
            </div>

            <div className="bg-gray-50 p-5 rounded-xl">
              <p className="text-gray-500 text-sm">Caller Phone</p>
              <h2 className="text-lg font-bold text-black mt-1">
                {conversation.callerPhone || "Not Available"}
              </h2>
            </div>

            <div className="bg-gray-50 p-5 rounded-xl">
              <p className="text-gray-500 text-sm">Call Duration</p>
              <h2 className="text-lg font-bold text-black mt-1">
                {conversation.duration} seconds
              </h2>
            </div>

            <div className="bg-gray-50 p-5 rounded-xl">
              <p className="text-gray-500 text-sm">Call Status</p>
              <h2 className="text-lg font-bold text-black mt-1 capitalize">
                {conversation.status}
              </h2>
            </div>

            <div className="bg-gray-50 p-5 rounded-xl sm:col-span-2">
              <p className="text-gray-500 text-sm">Call Started</p>
              <h2 className="font-semibold text-black mt-1">
                {new Date(conversation.startedAt).toLocaleString()}
              </h2>
            </div>

            <div className="bg-gray-50 p-5 rounded-xl sm:col-span-2">
              <p className="text-gray-500 text-sm">Call Ended</p>
              <h2 className="font-semibold text-black mt-1">
                {conversation.endedAt
                  ? new Date(conversation.endedAt).toLocaleString()
                  : "Not Ended"}
              </h2>
            </div>

          </div>

          <div className="mt-8">
            <h2 className="text-2xl font-bold text-black mb-4">
              Conversation Transcript
            </h2>

            <div className="bg-gray-50 border border-gray-200 rounded-xl p-6">
              <pre className="whitespace-pre-wrap break-words text-gray-800 font-sans text-sm leading-7">
                {conversation.transcript || "No transcript available."}
              </pre>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
