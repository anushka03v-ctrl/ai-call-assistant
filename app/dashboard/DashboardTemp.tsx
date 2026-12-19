
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

interface Conversation {
  _id: string;
  callerName: string;
  callerPhone: string;
  transcript: string;
  duration: number;
  status: "completed" | "failed" | "ongoing";
  startedAt: string;
  endedAt: string | null;
}

export default function DashboardClient() {
  const router = useRouter();

  const [ownerName, setOwnerName] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [businessType, setBusinessType] = useState("Restaurant");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [description, setDescription] = useState("");
  const [workingHours, setWorkingHours] = useState("");
  const [language, setLanguage] = useState("English");
  const [voice, setVoice] = useState("Rachel");

  const [loading, setLoading] = useState(false);

  // Conversation History states
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState("");

  // Fetch Conversation History
  const fetchConversations = async () => {
    try {
      setHistoryLoading(true);
      setHistoryError("");

      const response = await fetch("/api/conversations", {
        method: "GET",
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to fetch conversations");
      }

      setConversations(data.conversations || []);
    } catch (error) {
      console.error("Conversation history error:", error);
      setHistoryError(
        error instanceof Error
          ? error.message
          : "Unable to load conversation history."
      );
    } finally {
      setHistoryLoading(false);
    }
  };

  // Load history when Dashboard opens
  useEffect(() => {
    fetchConversations();
  }, []);

  // Create Business and ElevenLabs Agent
  const handleSubmit = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    try {
      setLoading(true);

      // STEP 1: Create Business
      const response = await fetch("/api/business", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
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
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        alert(data.message || "Business creation failed.");
        return;
      }

      const businessId = data.business?._id || data.businessId;

      if (!businessId) {
        alert("Business created, but Business ID was not received.");
        return;
      }

      console.log("Business created:", businessId);

      // STEP 2: Create ElevenLabs Agent
      const agentResponse = await fetch(
        `/api/business/${businessId}/assistant`,
        {
          method: "POST",
        }
      );

      const agentData = await agentResponse.json();

      console.log("ElevenLabs Agent response:", agentData);

      // STEP 3: Handle Agent creation failure
      if (!agentResponse.ok) {
        const errorDetails = agentData.error
          ? JSON.stringify(agentData.error)
          : "";

        alert(
          `Business created successfully, but ElevenLabs Agent creation failed.\n\nReason: ${
            agentData.message || "Unknown error"
          }\n${errorDetails}\n\nBusiness ID: ${businessId}`
        );

        router.push(`/ai-assistent/${businessId}`);
        return;
      }

      // STEP 4: Agent created successfully
      alert("Business and AI Assistant created successfully!");

      // STEP 5: Open AI Assistant page
      router.push(`/ai-assistent/${businessId}`);

    } catch (error) {
      console.error("Creation error:", error);
      alert("Something went wrong. Please check the terminal.");
    } finally {
      setLoading(false);
    }
  };

  // Logout
  const handleLogout = async () => {
    try {
      const response = await fetch("/api/logout", {
        method: "POST",
      });

      if (!response.ok) {
        alert("Logout failed. Please try again.");
        return;
      }

      router.replace("/login");
      router.refresh();

    } catch (error) {
      console.error("Logout error:", error);
      alert("Something went wrong during logout.");
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 py-10 px-4">
      <div className="max-w-5xl mx-auto space-y-8">

        {/* Create AI Assistant */}
        <div className="bg-white rounded-2xl shadow-lg p-8">

          <div className="flex justify-start mb-6">
            <button
              onClick={handleLogout}
              className="bg-red-600 hover:bg-red-700 text-white font-semibold px-7 py-3 rounded-xl"
            >
              Logout
            </button>
          </div>

          <h1 className="text-3xl font-bold text-center text-black mb-3">
            Create AI Assistant
          </h1>

          <p className="text-center text-gray-500 mb-8">
            Add your business details to create an AI voice assistant.
          </p>

          <form onSubmit={handleSubmit} className="space-y-5">

            <input
              type="text"
              placeholder="Owner Name *"
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              required
              className="w-full border border-gray-300 rounded-xl p-4 text-black"
            />

            <input
              type="text"
              placeholder="Business Name *"
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              required
              className="w-full border border-gray-300 rounded-xl p-4 text-black"
            />

            <select
              value={businessType}
              onChange={(e) => setBusinessType(e.target.value)}
              className="w-full border border-gray-300 rounded-xl p-4 text-black"
            >
              <option value="Restaurant">Restaurant</option>
              <option value="Doctor">Doctor</option>
              <option value="Gym">Gym</option>
              <option value="Salon">Salon</option>
            </select>

            <input
              type="tel"
              placeholder="Business Phone Number *"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
              className="w-full border border-gray-300 rounded-xl p-4 text-black"
            />

            <input
              type="email"
              placeholder="Business Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-gray-300 rounded-xl p-4 text-black"
            />

            <input
              type="text"
              placeholder="Business Address *"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              required
              className="w-full border border-gray-300 rounded-xl p-4 text-black"
            />

            <textarea
              placeholder="Describe your business and services *"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
              rows={4}
              className="w-full border border-gray-300 rounded-xl p-4 text-black"
            />

            <input
              type="text"
              placeholder="Working Hours *"
              value={workingHours}
              onChange={(e) => setWorkingHours(e.target.value)}
              required
              className="w-full border border-gray-300 rounded-xl p-4 text-black"
            />

            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="w-full border border-gray-300 rounded-xl p-4 text-black"
            >
              <option value="English">English</option>
              <option value="Hindi">Hindi</option>
            </select>

            <select
              value={voice}
              onChange={(e) => setVoice(e.target.value)}
              className="w-full border border-gray-300 rounded-xl p-4 text-black"
            >
              <option value="Rachel">Rachel</option>
              <option value="Sarah">Sarah</option>
              <option value="Adam">Adam</option>
            </select>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-bold py-4 rounded-xl"
            >
              {loading
                ? "Creating Business & AI Assistant..."
                : "Create AI Assistant"}
            </button>

          </form>
        </div>

        {/* Conversation History */}
        <div className="bg-white rounded-2xl shadow-lg p-8">

          <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
            <div>
              <h2 className="text-2xl font-bold text-black">
                Conversation History
              </h2>
              <p className="text-gray-500 mt-1">
                View your saved AI voice conversations.
              </p>
            </div>

            <button
              onClick={fetchConversations}
              disabled={historyLoading}
              className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white px-5 py-3 rounded-xl font-semibold"
            >
              {historyLoading ? "Loading..." : "Refresh History"}
            </button>
          </div>

          {historyLoading ? (
            <p className="text-gray-500 text-center py-8">
              Loading conversations...
            </p>
          ) : historyError ? (
            <div className="text-center py-8">
              <p className="text-red-600 mb-4">{historyError}</p>
              <button
                onClick={fetchConversations}
                className="bg-blue-600 text-white px-5 py-2 rounded-lg"
              >
                Try Again
              </button>
            </div>
          ) : conversations.length === 0 ? (
            <p className="text-gray-500 text-center py-8">
              No conversations found.
            </p>
          ) : (
            <div className="space-y-5">

              <p className="text-gray-600">
                Total Conversations:{" "}
                <span className="font-bold text-black">
                  {conversations.length}
                </span>
              </p>

              {conversations.map((conversation) => (
                <div
                  key={conversation._id}
                  className="border border-gray-200 rounded-xl p-5"
                >

                  <div className="flex flex-wrap justify-between gap-3 mb-4">

                    <div>
                      <h3 className="text-lg font-bold text-black">
                        {conversation.callerName || "Unknown Caller"}
                      </h3>

                      <p className="text-gray-500 text-sm">
                        {conversation.callerPhone || "Phone number not available"}
                      </p>
                    </div>

                    <span
                      className={`px-3 py-1 rounded-full text-sm font-semibold ${
                        conversation.status === "completed"
                          ? "bg-green-100 text-green-700"
                          : conversation.status === "failed"
                          ? "bg-red-100 text-red-700"
                          : "bg-yellow-100 text-yellow-700"
                      }`}
                    >
                      {conversation.status}
                    </span>

                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-gray-600 mb-4">

                    <p>
                      <strong>Date:</strong>{" "}
                      {new Date(conversation.startedAt).toLocaleString()}
                    </p>

                    <p>
                      <strong>Duration:</strong>{" "}
                      {conversation.duration || 0} seconds
                    </p>

                  </div>

                  <details className="bg-gray-50 rounded-lg p-4">
                    <summary className="cursor-pointer font-semibold text-blue-600">
                      View Conversation Transcript
                    </summary>

                    <pre className="whitespace-pre-wrap break-words text-sm text-gray-800 mt-4 font-sans">
                      {conversation.transcript || "No transcript available."}
                    </pre>
                  </details>

                </div>
              ))}

            </div>
          )}

        </div>

      </div>
    </div>
  );
}


