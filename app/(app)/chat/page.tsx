"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ChatMessage } from "@/components/ChatMessage";
import { TypingIndicator } from "@/components/ChatMessage";
import { Button } from "@/components/ui/button";
import { trackEvent } from "@/lib/analytics";
import { ArrowLeft, Send } from "lucide-react";
import type { ChatMessage as ChatMessageType, PantryItem } from "@/lib/types";

export default function ChatPage() {
  const router = useRouter();
  const [messages, setMessages] = useState<ChatMessageType[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [pantryItems, setPantryItems] = useState<PantryItem[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const loadPantry = async () => {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push("/signin"); return; }

      const { data } = await supabase
        .from("pantry_items")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (data) setPantryItems(data as PantryItem[]);
    };
    loadPantry();
  }, [router]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, streaming]);

  const handleSubmit = useCallback(async () => {
    const text = input.trim();
    if (!text || streaming) return;

    const userMessage: ChatMessageType = {
      role: "user",
      content: text,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setStreaming(true);

    trackEvent("chat_message_sent", { message_length: text.length });

    // Build pantry context
    const pantryContext = pantryItems.length > 0
      ? `\n\nUser's current pantry:\n${pantryItems.map((item) => `- ${item.name}${item.brand ? ` (${item.brand})` : ""}: ${item.quantity} ${item.unit}, ${item.fill_level}% full, category: ${item.category}`).join("\n")}`
      : "\n\nUser's pantry is currently empty.";

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [...messages, userMessage].map((m) => ({
            role: m.role,
            content: m.content,
          })),
          pantryContext,
        }),
      });

      if (!res.ok) throw new Error("Chat request failed");

      const reader = res.body?.getReader();
      if (!reader) throw new Error("No reader");

      const decoder = new TextDecoder();
      let assistantContent = "";

      const assistantMessage: ChatMessageType = {
        role: "assistant",
        content: "",
        timestamp: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, assistantMessage]);

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        assistantContent += chunk;

        setMessages((prev) => {
          const updated = [...prev];
          updated[updated.length - 1] = {
            ...updated[updated.length - 1],
            content: assistantContent,
          };
          return updated;
        });
      }

      trackEvent("chat_response_received", {
        response_length: assistantContent.length,
      });
    } catch {
      setMessages((prev) => [
        ...prev.filter((m) => m.role !== "assistant" || m.content !== ""),
        {
          role: "assistant",
          content: "Sorry, I had trouble responding. Please try again!",
          timestamp: new Date().toISOString(),
        },
      ]);
    } finally {
      setStreaming(false);
    }
  }, [input, streaming, messages, pantryItems]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="flex flex-col h-[calc(100dvh-68px)]">
      {/* Header */}
      <div className="flex items-center gap-3 px-5 pt-6 pb-4 border-b border-border">
        <button
          onClick={() => router.back()}
          className="p-2 -ml-2 rounded-xl hover:bg-border/50 text-foreground"
          aria-label="Go back"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-xl font-bold text-foreground">Remy</h1>
          <p className="text-xs text-text-secondary">Your grocery assistant</p>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
        {messages.length === 0 && (
          <div className="flex-1 flex flex-col items-center justify-center text-center pt-16">
            <span className="text-5xl mb-4">🥕</span>
            <h2 className="text-lg font-bold text-foreground mb-2">
              Hey! I&apos;m Remy
            </h2>
            <p className="text-sm text-text-secondary max-w-[260px] mb-6">
              Ask me for meal ideas, recipes from what you have, or help with your grocery list.
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              {[
                "What can I make tonight?",
                "Help me plan this week's meals",
                "I need a quick dinner idea",
              ].map((suggestion) => (
                <button
                  key={suggestion}
                  onClick={() => {
                    setInput(suggestion);
                    inputRef.current?.focus();
                  }}
                  className="px-3 py-2 rounded-full text-xs font-medium border border-border bg-card text-foreground hover:border-primary/30 transition-colors"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg, i) => (
          <ChatMessage key={i} message={msg} />
        ))}

        {streaming && messages[messages.length - 1]?.content === "" && (
          <TypingIndicator />
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="border-t border-border px-4 py-3">
        <div className="flex items-end gap-2">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask Remy anything about food..."
            rows={1}
            className="flex-1 resize-none rounded-xl border border-border bg-card px-4 py-3 text-sm text-foreground placeholder:text-text-secondary focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/30 max-h-32"
            style={{ minHeight: "44px" }}
          />
          <Button
            size="sm"
            onClick={handleSubmit}
            disabled={!input.trim() || streaming}
            className="rounded-xl h-11 w-11 p-0 flex-shrink-0"
            aria-label="Send message"
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
