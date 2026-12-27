
"use client";

import { useEffect, useState } from "react";

interface Business {
  _id: string;
  businessName: string;
  businessType: string;
}

interface Knowledge {
  _id: string;
  title: string;
  content: string;
  createdAt: string;
}

export default function KnowledgeBasePage() {
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [selectedBusiness, setSelectedBusiness] = useState("");
  const [knowledge, setKnowledge] = useState<Knowledge[]>([]);

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  const [loadingBusinesses, setLoadingBusinesses] = useState(true);
  const [loadingKnowledge, setLoadingKnowledge] = useState(false);
  const [saving, setSaving] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [viewingItem, setViewingItem] = useState<Knowledge | null>(null);
  const [editingItem, setEditingItem] = useState<Knowledge | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");

  // Fetch businesses
  useEffect(() => {
    async function fetchBusinesses() {
      try {
        const response = await fetch("/api/business");
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Failed to fetch businesses");
        }

        const businessList = Array.isArray(data)
          ? data
          : data.businesses || [];

        setBusinesses(businessList);

        if (businessList.length > 0) {
          setSelectedBusiness(businessList[0]._id);
        }
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Something went wrong"
        );
      } finally {
        setLoadingBusinesses(false);
      }
    }

    fetchBusinesses();
  }, []);

  // Fetch knowledge
  async function fetchKnowledge() {
    if (!selectedBusiness) {
      setKnowledge([]);
      return;
    }

    setLoadingKnowledge(true);
    setError("");

    try {
      const response = await fetch(
        `/api/business/${selectedBusiness}/knowledge-base`
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to fetch knowledge");
      }

      setKnowledge(data.knowledge || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setLoadingKnowledge(false);
    }
  }

  useEffect(() => {
    fetchKnowledge();
  }, [selectedBusiness]);

  // Search filter
  const filteredKnowledge = knowledge.filter((item) => {
    const search = searchTerm.trim().toLowerCase();

    return (
      item.title.toLowerCase().includes(search) ||
      item.content.toLowerCase().includes(search)
    );
  });

  // Add knowledge
  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!selectedBusiness) {
      setError("Please select a business first");
      return;
    }

    if (!title.trim() || !content.trim()) {
      setError("Please enter both title and content");
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `/api/business/${selectedBusiness}/knowledge-base`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            title,
            content,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to save knowledge");
      }

      setKnowledge((previous) => [
        data.knowledge,
        ...previous,
      ]);

      setTitle("");
      setContent("");
      setMessage("Knowledge added successfully!");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setSaving(false);
    }
  }

  // View details
  async function handleView(item: Knowledge) {
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `/api/business/${selectedBusiness}/knowledge-base/${item._id}`
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to load details");
      }

      setViewingItem(data.knowledge);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    }
  }

  // Open edit form
  function handleEdit(item: Knowledge) {
    setEditingItem(item);
    setEditTitle(item.title);
    setEditContent(item.content);
    setError("");
    setMessage("");
  }

  // Update knowledge
  async function handleUpdate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!editingItem || !selectedBusiness) return;

    if (!editTitle.trim() || !editContent.trim()) {
      setError("Title and content cannot be empty");
      return;
    }

    setActionLoading(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `/api/business/${selectedBusiness}/knowledge-base/${editingItem._id}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            title: editTitle,
            content: editContent,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to update knowledge");
      }

      setKnowledge((previous) =>
        previous.map((item) =>
          item._id === editingItem._id
            ? data.knowledge
            : item
        )
      );

      setEditingItem(null);
      setEditTitle("");
      setEditContent("");
      setMessage("Knowledge updated successfully!");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setActionLoading(false);
    }
  }

  // Delete knowledge
  async function handleDelete(item: Knowledge) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${item.title}"?`
    );

    if (!confirmed) return;

    setActionLoading(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `/api/business/${selectedBusiness}/knowledge-base/${item._id}`,
        {
          method: "DELETE",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to delete knowledge");
      }

      setKnowledge((previous) =>
        previous.filter((record) => record._id !== item._id)
      );

      if (viewingItem?._id === item._id) {
        setViewingItem(null);
      }

      if (editingItem?._id === item._id) {
        setEditingItem(null);
      }

      setMessage("Knowledge deleted successfully!");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setActionLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gray-100 text-gray-800">

      {/* Sidebar */}
      <aside className="fixed left-0 top-0 hidden h-screen w-64 bg-slate-900 p-6 text-white md:block">
        <h1 className="mb-10 text-2xl font-bold">
          AI Call Assistant
        </h1>

        <nav className="space-y-3">
          <a
            href="/dashboard"
            className="block rounded-lg px-4 py-3 text-gray-300 hover:bg-slate-800"
          >
            Dashboard
          </a>

          <a
            href="/dashboard#businesses"
            className="block rounded-lg px-4 py-3 text-gray-300 hover:bg-slate-800"
          >
            My Businesses
          </a>

          <a
            href="/dashboard#conversations"
            className="block rounded-lg px-4 py-3 text-gray-300 hover:bg-slate-800"
          >
            Conversations
          </a>

          <a
            href="/dashboard/knowledge-base"
            className="block rounded-lg bg-blue-600 px-4 py-3 font-medium text-white"
          >
            Knowledge Base
          </a>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="p-5 md:ml-64 md:p-10">

        <div className="mb-8">
          <p className="text-sm font-medium text-blue-600">
            BUSINESS MANAGEMENT
          </p>

          <h1 className="mt-2 text-3xl font-bold text-gray-900">
            AI Knowledge Base
          </h1>

          <p className="mt-2 text-gray-500">
            Add and manage information about your business.
          </p>
        </div>

        {/* Messages */}
        {error && (
          <p className="mb-5 rounded-lg bg-red-50 p-3 text-sm text-red-600">
            {error}
          </p>
        )}

        {message && (
          <p className="mb-5 rounded-lg bg-green-50 p-3 text-sm text-green-700">
            {message}
          </p>
        )}

        {/* Business Selection */}
        <section className="mb-8 rounded-xl bg-white p-6 shadow-sm">
          <label className="mb-3 block font-semibold">
            Select Business
          </label>

          {loadingBusinesses ? (
            <p className="text-gray-500">Loading businesses...</p>
          ) : businesses.length === 0 ? (
            <div className="rounded-lg bg-yellow-50 p-4 text-yellow-800">
              No businesses found. Please create a business first.

              <a
                href="/dashboard"
                className="ml-2 font-semibold underline"
              >
                Go to Dashboard
              </a>
            </div>
          ) : (
            <select
              value={selectedBusiness}
              onChange={(e) => {
                setSelectedBusiness(e.target.value);
                setSearchTerm("");
              }}
              className="w-full rounded-lg border border-gray-300 bg-white p-3 outline-none focus:border-blue-500 md:w-96"
            >
              {businesses.map((business) => (
                <option key={business._id} value={business._id}>
                  {business.businessName} ({business.businessType})
                </option>
              ))}
            </select>
          )}
        </section>

        {/* Add Knowledge Form */}
        <section className="mb-8 rounded-xl bg-white p-6 shadow-sm">
          <h2 className="mb-2 text-xl font-bold">
            Add Business Knowledge
          </h2>

          <p className="mb-6 text-sm text-gray-500">
            Add details such as services, pricing, timings, policies
            and frequently asked questions.
          </p>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="mb-2 block font-medium">
                Knowledge Title
              </label>

              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Example: Business Working Hours"
                maxLength={150}
                required
                className="w-full rounded-lg border border-gray-300 p-3 outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="mb-2 block font-medium">
                Knowledge Content
              </label>

              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Enter your business information here..."
                rows={6}
                maxLength={20000}
                required
                className="w-full resize-y rounded-lg border border-gray-300 p-3 outline-none focus:border-blue-500"
              />

              <p className="mt-1 text-right text-xs text-gray-400">
                {content.length}/20000 characters
              </p>
            </div>

            <button
              type="submit"
              disabled={saving || !selectedBusiness}
              className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? "Saving..." : "Add Knowledge"}
            </button>
          </form>
        </section>

        {/* Saved Knowledge */}
        <section className="rounded-xl bg-white p-6 shadow-sm">

          <div className="mb-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold">
                  Saved Knowledge
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  Information saved for the selected business.
                </p>
              </div>

              <span className="rounded-full bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-700">
                {filteredKnowledge.length} / {knowledge.length} Records
              </span>
            </div>

            {/* Search */}
            <div className="mt-5">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by title or content..."
                className="w-full rounded-lg border border-gray-300 p-3 outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {loadingKnowledge ? (
            <p className="py-8 text-center text-gray-500">
              Loading knowledge...
            </p>
          ) : knowledge.length === 0 ? (
            <div className="rounded-lg border border-dashed border-gray-300 py-12 text-center">
              <h3 className="font-semibold text-gray-700">
                No Knowledge Added Yet
              </h3>

              <p className="mt-2 text-sm text-gray-500">
                Add your first business information using the form above.
              </p>
            </div>
          ) : filteredKnowledge.length === 0 ? (
            <div className="rounded-lg border border-dashed border-gray-300 py-12 text-center">
              <h3 className="font-semibold text-gray-700">
                No Matching Knowledge Found
              </h3>

              <p className="mt-2 text-sm text-gray-500">
                Try searching with another title or keyword.
              </p>

              <button
                onClick={() => setSearchTerm("")}
                className="mt-4 font-semibold text-blue-600 hover:underline"
              >
                Clear Search
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredKnowledge.map((item) => (
                <div
                  key={item._id}
                  className="rounded-lg border border-gray-200 p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <h3 className="text-lg font-semibold text-gray-900">
                      {item.title}
                    </h3>

                    <span className="text-xs text-gray-400">
                      {new Date(item.createdAt).toLocaleDateString()}
                    </span>
                  </div>

                  <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-gray-600">
                    {item.content.length > 180
                      ? `${item.content.slice(0, 180)}...`
                      : item.content}
                  </p>

                  {/* Action Buttons */}
                  <div className="mt-5 flex flex-wrap gap-3 border-t border-gray-100 pt-4">
                    <button
                      onClick={() => handleView(item)}
                      disabled={actionLoading}
                      className="rounded-lg bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-50"
                    >
                      View Details
                    </button>

                    <button
                      onClick={() => handleEdit(item)}
                      disabled={actionLoading}
                      className="rounded-lg bg-amber-50 px-4 py-2 text-sm font-semibold text-amber-700 hover:bg-amber-100 disabled:opacity-50"
                    >
                      Edit
                    </button>

                    <button
                      onClick={() => handleDelete(item)}
                      disabled={actionLoading}
                      className="rounded-lg bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* View Details Modal */}
        {viewingItem && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-2xl rounded-xl bg-white p-6 shadow-xl">
              <div className="mb-5 flex items-center justify-between gap-3">
                <h2 className="text-xl font-bold text-gray-900">
                  Knowledge Details
                </h2>

                <button
                  onClick={() => setViewingItem(null)}
                  className="text-2xl text-gray-500 hover:text-gray-900"
                >
                  ×
                </button>
              </div>

              <h3 className="mb-2 font-semibold text-gray-700">
                {viewingItem.title}
              </h3>

              <div className="max-h-96 overflow-y-auto rounded-lg bg-gray-50 p-4">
                <p className="whitespace-pre-wrap text-sm leading-7 text-gray-700">
                  {viewingItem.content}
                </p>
              </div>

              <p className="mt-4 text-xs text-gray-400">
                Created: {new Date(viewingItem.createdAt).toLocaleString()}
              </p>

              <button
                onClick={() => setViewingItem(null)}
                className="mt-5 rounded-lg bg-slate-900 px-5 py-2 font-semibold text-white hover:bg-slate-800"
              >
                Close
              </button>
            </div>
          </div>
        )}

        {/* Edit Modal */}
        {editingItem && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-2xl rounded-xl bg-white p-6 shadow-xl">
              <div className="mb-6 flex items-center justify-between gap-3">
                <h2 className="text-xl font-bold text-gray-900">
                  Edit Knowledge
                </h2>

                <button
                  onClick={() => setEditingItem(null)}
                  className="text-2xl text-gray-500 hover:text-gray-900"
                >
                  ×
                </button>
              </div>

              <form onSubmit={handleUpdate} className="space-y-5">
                <div>
                  <label className="mb-2 block font-medium">
                    Knowledge Title
                  </label>

                  <input
                    type="text"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    maxLength={150}
                    required
                    className="w-full rounded-lg border border-gray-300 p-3 outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block font-medium">
                    Knowledge Content
                  </label>

                  <textarea
                    value={editContent}
                    onChange={(e) => setEditContent(e.target.value)}
                    rows={7}
                    maxLength={20000}
                    required
                    className="w-full resize-y rounded-lg border border-gray-300 p-3 outline-none focus:border-blue-500"
                  />

                  <p className="mt-1 text-right text-xs text-gray-400">
                    {editContent.length}/20000 characters
                  </p>
                </div>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="submit"
                    disabled={actionLoading}
                    className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    {actionLoading ? "Updating..." : "Save Changes"}
                  </button>

                  <button
                    type="button"
                    onClick={() => setEditingItem(null)}
                    className="rounded-lg border border-gray-300 px-6 py-3 font-semibold text-gray-700 hover:bg-gray-100"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

      </main>
    </div>
  );
}

