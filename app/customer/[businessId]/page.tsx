
"use client";

import { useState } from "react";
import { useParams } from "next/navigation";

const languages = [
  { name: "Hindi", subtitle: "हिंदी में बात करें", code: "hi" },
  { name: "English", subtitle: "Speak in English", code: "en" },
  { name: "Hinglish", subtitle: "Hindi + English mix", code: "hinglish" },
];

export default function CustomerPage() {
  const params = useParams<{ businessId: string }>();
  const businessId = params.businessId;

  const [selectedLanguage, setSelectedLanguage] = useState("hi");
  const [customerPhone, setCustomerPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"success" | "error" | "">("");

  async function handleContinue() {
    setMessage("");
    setMessageType("");

    if (!customerPhone.trim()) {
      setMessageType("error");
      setMessage("Please enter your phone number.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch("/api/customer-language", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          businessId,
          customerPhone,
          language: selectedLanguage,
        }),
      });

      const data = await response.json();

      console.log("API STATUS:", response.status);
      console.log("API RESPONSE:", data);

      if (!response.ok) {
        setMessageType("error");
        setMessage(data.message || "Unable to save language preference.");
        return;
      }

      sessionStorage.setItem(
        `customer-language-${businessId}`,
        selectedLanguage
      );

      setMessageType("success");
      setMessage("Language preference saved successfully!");

    } catch (error) {
      console.error("Customer language error:", error);

      setMessageType("error");
      setMessage("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-black flex items-center justify-center p-5">
      <div className="w-full max-w-lg rounded-2xl border border-slate-700 bg-slate-900 p-7 shadow-xl">

        <h1 className="text-3xl font-bold text-white text-center">
          AI Call Assistant
        </h1>

        <p className="mt-3 text-center text-slate-300">
          Select your preferred language
        </p>

        <div className="mt-8 space-y-4">
          {languages.map((language) => (
            <button
              type="button"
              key={language.code}
              onClick={() => {
                setSelectedLanguage(language.code);
                setMessage("");
                setMessageType("");
              }}
              className={`w-full rounded-xl border p-5 text-left transition ${
                selectedLanguage === language.code
                  ? "border-blue-500 bg-blue-500/20"
                  : "border-slate-600 bg-slate-800 hover:border-slate-400"
              }`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-white">
                    {language.name}
                  </h2>

                  <p className="mt-1 text-sm text-slate-300">
                    {language.subtitle}
                  </p>
                </div>

                <span className="text-blue-400 text-xl">
                  {selectedLanguage === language.code ? "●" : "○"}
                </span>
              </div>
            </button>
          ))}
        </div>

        <div className="mt-7">
          <label className="mb-2 block text-sm font-medium text-white">
            Your Phone Number
          </label>

          <input
            type="tel"
            value={customerPhone}
            onChange={(e) => {
              setCustomerPhone(e.target.value);
              setMessage("");
              setMessageType("");
            }}
            placeholder="+919876543210"
            className="w-full rounded-xl border border-slate-600 bg-slate-800 p-4 text-white placeholder:text-slate-400 outline-none focus:border-blue-500"
          />

          <p className="mt-2 text-xs text-slate-300">
            Enter your number with country code, e.g. +91.
          </p>
        </div>

        <button
          type="button"
          onClick={handleContinue}
          disabled={loading}
          className="mt-7 w-full rounded-xl bg-blue-600 py-3 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? "Saving..." : "Continue"}
        </button>

        {message && (
          <div
            role="alert"
            className={`mt-5 rounded-xl border-2 p-5 text-center text-base font-bold shadow-lg ${
              messageType === "success"
                ? "border-green-300 bg-green-600 text-white"
                : "border-red-300 bg-red-600 text-white"
            }`}
          >
            {messageType === "success" ? "✓ " : "⚠ "}
            {message}
          </div>
        )}

      </div>
    </main>
  );
}








