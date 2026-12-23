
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

  // Business form states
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

  // Conversation states
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState("");

  // Search and filter
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // Fetch conversations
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

  useEffect(() => {
    fetchConversations();
  }, []);

  // Search and status filter
  const filteredConversations = conversations.filter((conversation) => {
    const search = searchTerm.toLowerCase();

    const matchesSearch =
      (conversation.callerName || "").toLowerCase().includes(search) ||
      (conversation.callerPhone || "").toLowerCase().includes(search);

    const matchesStatus =
      statusFilter === "all" ||
      conversation.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  // Analytics
  const totalCalls = conversations.length;

  const completedCalls = conversations.filter(
    (call) => call.status === "completed"
  ).length;

  const failedCalls = conversations.filter(
    (call) => call.status === "failed"
  ).length;

  const ongoingCalls = conversations.filter(
    (call) => call.status === "ongoing"
  ).length;

  // Create Business and ElevenLabs Agent
  const handleSubmit = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    try {
      setLoading(true);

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

      // Create ElevenLabs Agent
      const agentResponse = await fetch(
        `/api/business/${businessId}/assistant`,
        {
          method: "POST",
        }
      );

      const agentData = await agentResponse.json();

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

      alert("Business and AI Assistant created successfully!");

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

  const inputClass =
    "w-full border border-slate-200 rounded-xl p-3.5 text-slate-800 bg-white outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition";

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800">

      <div className="flex min-h-screen">

        {/* SIDEBAR */}
        <aside className="hidden md:flex w-64 bg-slate-950 text-white flex-col p-6 shrink-0">

          <div className="mb-10">
            <h1 className="text-2xl font-bold">
              <span className="text-blue-400">AI</span> Call Assistant
            </h1>
            <p className="text-slate-400 text-xs mt-2">
              Business Management
            </p>
          </div>

          <p className="text-xs text-slate-500 uppercase tracking-wider mb-4">
            Main Menu
          </p>

          <nav className="space-y-2">

            <a
              href="#overview"
              className="flex items-center gap-3 p-3 rounded-xl bg-blue-600 text-white"
            >
              <span>▦</span>
              Dashboard
            </a>

            <a
              href="#create-assistant"
              className="flex items-center gap-3 p-3 rounded-xl text-slate-300 hover:bg-slate-800"
            >
              <span>＋</span>
              Create Assistant
            </a>

            <a
              href="#analytics"
              className="flex items-center gap-3 p-3 rounded-xl text-slate-300 hover:bg-slate-800"
            >
              <span>▤</span>
              Call Analytics
            </a>

            <a
              href="#conversations"
              className="flex items-center gap-3 p-3 rounded-xl text-slate-300 hover:bg-slate-800"
            >
              <span>☷</span>
              Conversations
            </a>

          </nav>

          <div className="mt-auto">
            <div className="border-t border-slate-800 pt-5">
              <p className="text-xs text-slate-500 mb-3">
                ACCOUNT
              </p>

              <button
                onClick={handleLogout}
                className="w-full text-left p-3 rounded-xl text-red-400 hover:bg-slate-800"
              >
                ↪ Logout
              </button>
            </div>
          </div>

        </aside>

        {/* MAIN CONTENT */}
        <main className="flex-1 min-w-0">

          {/* TOP NAVBAR */}
          <header className="bg-white border-b border-slate-200 px-5 md:px-8 py-5 flex flex-wrap justify-between items-center gap-4">

            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Dashboard Overview
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Manage your AI voice assistants and calls.
              </p>
            </div>

            <button
              onClick={handleLogout}
              className="md:hidden bg-red-600 text-white px-4 py-2 rounded-lg"
            >
              Logout
            </button>

            <button
              onClick={fetchConversations}
              disabled={historyLoading}
              className="bg-blue-600 hover:bg-blue-700 disabled:bg-slate-400 text-white px-5 py-2.5 rounded-xl font-semibold"
            >
              {historyLoading ? "Loading..." : "↻ Refresh"}
            </button>

          </header>

          <div className="p-5 md:p-8 space-y-8 max-w-7xl mx-auto">

            {/* OVERVIEW */}
            <section id="overview">
              <div className="mb-5">
                <h2 className="text-xl font-bold text-slate-900">
                  Welcome to your Dashboard
                </h2>
                <p className="text-sm text-slate-500 mt-1">
                  Here is your AI assistant activity overview.
                </p>
              </div>
            </section>

            {/* ANALYTICS */}
            <section id="analytics">

              <div className="flex justify-between items-center mb-5">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    Call Analytics
                  </h2>
                  <p className="text-sm text-slate-500 mt-1">
                    Overview of your saved conversations.
                  </p>
                </div>
              </div>

              {historyLoading ? (
                <p className="text-slate-500">Loading analytics...</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">

                  <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
                    <div className="flex justify-between items-center">
                      <p className="text-sm text-slate-500">Total Calls</p>
                      <span className="bg-blue-100 text-blue-600 p-3 rounded-xl">☎</span>
                    </div>
                    <h3 className="text-3xl font-bold text-slate-900 mt-4">
                      {totalCalls}
                    </h3>
                    <p className="text-xs text-slate-400 mt-2">
                      All conversations
                    </p>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
                    <div className="flex justify-between items-center">
                      <p className="text-sm text-slate-500">Completed Calls</p>
                      <span className="bg-green-100 text-green-600 p-3 rounded-xl">✓</span>
                    </div>
                    <h3 className="text-3xl font-bold text-green-600 mt-4">
                      {completedCalls}
                    </h3>
                    <p className="text-xs text-slate-400 mt-2">
                      Successfully completed
                    </p>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
                    <div className="flex justify-between items-center">
                      <p className="text-sm text-slate-500">Failed Calls</p>
                      <span className="bg-red-100 text-red-600 p-3 rounded-xl">!</span>
                    </div>
                    <h3 className="text-3xl font-bold text-red-600 mt-4">
                      {failedCalls}
                    </h3>
                    <p className="text-xs text-slate-400 mt-2">
                      Unsuccessful calls
                    </p>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
                    <div className="flex justify-between items-center">
                      <p className="text-sm text-slate-500">Ongoing Calls</p>
                      <span className="bg-amber-100 text-amber-600 p-3 rounded-xl">◷</span>
                    </div>
                    <h3 className="text-3xl font-bold text-amber-600 mt-4">
                      {ongoingCalls}
                    </h3>
                    <p className="text-xs text-slate-400 mt-2">
                      Currently ongoing
                    </p>
                  </div>

                </div>
              )}

            </section>

            {/* CREATE ASSISTANT */}
            <section id="create-assistant" className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 md:p-8">

              <div className="mb-7">
                <h2 className="text-xl font-bold text-slate-900">
                  Create AI Assistant
                </h2>
                <p className="text-sm text-slate-500 mt-1">
                  Add your business details to create an AI voice assistant.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

                  <div>
                    <label className="block text-sm font-medium mb-2">Owner Name *</label>
                    <input
                      type="text"
                      placeholder="Enter owner name"
                      value={ownerName}
                      onChange={(e) => setOwnerName(e.target.value)}
                      required
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">Business Name *</label>
                    <input
                      type="text"
                      placeholder="Enter business name"
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                      required
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">Business Type</label>
                    <select
                      value={businessType}
                      onChange={(e) => setBusinessType(e.target.value)}
                      className={inputClass}
                    >
                      <option value="Restaurant">Restaurant</option>
                      <option value="Doctor">Doctor</option>
                      <option value="Gym">Gym</option>
                      <option value="Salon">Salon</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">Business Phone *</label>
                    <input
                      type="tel"
                      placeholder="Enter phone number"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      required
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">Business Email</label>
                    <input
                      type="email"
                      placeholder="Enter email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">Business Address *</label>
                    <input
                      type="text"
                      placeholder="Enter business address"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      required
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">Working Hours *</label>
                    <input
                      type="text"
                      placeholder="e.g. 9 AM - 8 PM"
                      value={workingHours}
                      onChange={(e) => setWorkingHours(e.target.value)}
                      required
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">Language</label>
                    <select
                      value={language}
                      onChange={(e) => setLanguage(e.target.value)}
                      className={inputClass}
                    >
                      <option value="English">English</option>
                      <option value="Hindi">Hindi</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">AI Voice</label>
                    <select
                      value={voice}
                      onChange={(e) => setVoice(e.target.value)}
                      className={inputClass}
                    >
                      <option value="Rachel">Rachel</option>
                      <option value="Sarah">Sarah</option>
                      <option value="Adam">Adam</option>
                    </select>
                  </div>

                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    Business Description *
                  </label>
                  <textarea
                    placeholder="Describe your business and services..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    required
                    rows={4}
                    className={inputClass}
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full md:w-auto bg-blue-600 hover:bg-blue-700 disabled:bg-slate-400 text-white font-bold px-8 py-3.5 rounded-xl transition"
                >
                  {loading
                    ? "Creating Business & AI Assistant..."
                    : "+ Create AI Assistant"}
                </button>

              </form>

            </section>

            {/* CONVERSATION HISTORY */}
            <section id="conversations" className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 md:p-8">

              <div className="flex flex-wrap justify-between items-center gap-4 mb-7">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    Conversation History
                  </h2>
                  <p className="text-sm text-slate-500 mt-1">
                    View and manage your saved AI voice conversations.
                  </p>
                </div>

                <button
                  onClick={fetchConversations}
                  disabled={historyLoading}
                  className="bg-blue-600 hover:bg-blue-700 disabled:bg-slate-400 text-white px-5 py-2.5 rounded-xl font-semibold"
                >
                  {historyLoading ? "Loading..." : "↻ Refresh History"}
                </button>
              </div>

              {historyLoading ? (
                <p className="text-center py-10 text-slate-500">
                  Loading conversations...
                </p>
              ) : historyError ? (
                <div className="text-center py-10">
                  <p className="text-red-600 mb-4">{historyError}</p>
                  <button
                    onClick={fetchConversations}
                    className="bg-blue-600 text-white px-5 py-2 rounded-lg"
                  >
                    Try Again
                  </button>
                </div>
              ) : conversations.length === 0 ? (
                <p className="text-center py-10 text-slate-500">
                  No conversations found.
                </p>
              ) : (
                <div className="space-y-5">

                  {/* Search and Filter */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                    <input
                      type="text"
                      placeholder="Search caller name or phone..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className={inputClass}
                    />

                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                      className={inputClass}
                    >
                      <option value="all">All Calls</option>
                      <option value="completed">Completed</option>
                      <option value="failed">Failed</option>
                      <option value="ongoing">Ongoing</option>
                    </select>

                  </div>

                  <div className="flex justify-between items-center text-sm text-slate-500">
                    <p>
                      Showing{" "}
                      <strong className="text-slate-900">
                        {filteredConversations.length}
                      </strong>{" "}
                      of{" "}
                      <strong className="text-slate-900">
                        {totalCalls}
                      </strong>{" "}
                      conversations
                    </p>
                  </div>

                  {filteredConversations.length === 0 ? (
                    <p className="text-center py-10 text-slate-500">
                      No matching conversations found.
                    </p>
                  ) : (
                    filteredConversations.map((conversation) => (
                      <div
                        key={conversation._id}
                        className="border border-slate-200 rounded-2xl p-5 hover:shadow-md transition"
                      >

                        <div className="flex flex-wrap justify-between items-start gap-4">

                          <div>
                            <h3 className="font-bold text-slate-900 text-lg">
                              {conversation.callerName || "Unknown Caller"}
                            </h3>

                            <p className="text-sm text-slate-500 mt-1">
                              {conversation.callerPhone ||
                                "Phone number not available"}
                            </p>
                          </div>

                          <span
                            className={`px-3 py-1 rounded-full text-xs font-bold ${
                              conversation.status === "completed"
                                ? "bg-green-100 text-green-700"
                                : conversation.status === "failed"
                                ? "bg-red-100 text-red-700"
                                : "bg-amber-100 text-amber-700"
                            }`}
                          >
                            {conversation.status.toUpperCase()}
                          </span>

                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-5 text-sm">

                          <div className="bg-slate-50 rounded-xl p-3">
                            <p className="text-slate-500">Date</p>
                            <p className="font-semibold text-slate-800 mt-1">
                              {new Date(conversation.startedAt).toLocaleString()}
                            </p>
                          </div>

                          <div className="bg-slate-50 rounded-xl p-3">
                            <p className="text-slate-500">Duration</p>
                            <p className="font-semibold text-slate-800 mt-1">
                              {conversation.duration || 0} seconds
                            </p>
                          </div>

                        </div>

                        <details className="mt-4 bg-slate-50 rounded-xl p-4">
                          <summary className="cursor-pointer font-semibold text-blue-600">
                            View Conversation Transcript
                          </summary>

                          <pre className="whitespace-pre-wrap break-words text-sm text-slate-700 mt-4 font-sans">
                            {conversation.transcript ||
                              "No transcript available."}
                          </pre>
                        </details>

                        <div className="mt-4 flex justify-end">
                          <button
                            onClick={() =>
                              router.push(
                                `/dashboard/Conversations/${conversation._id}`
                              )
                            }
                            className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl font-semibold transition"
                          >
                            View Details →
                          </button>
                        </div>

                      </div>
                    ))
                  )}

                </div>
              )}

            </section>

            {/* FOOTER */}
            <footer className="text-center text-sm text-slate-400 py-5">
              AI Call Assistant © 2026. All rights reserved.
            </footer>

          </div>
        </main>
      </div>
    </div>
  );
}





