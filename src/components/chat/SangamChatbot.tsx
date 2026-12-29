"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { motion, AnimatePresence, useDragControls } from "framer-motion";
import { shouldDismiss } from "@/lib/swipeDismiss";
import { useLocale } from "@/context/LocaleContext";
import { useAudio } from "@/context/AudioContext";
import { useModalScrollLock } from "@/hooks/useModalScrollLock";
import {
  X,
  Send,
  ArrowUpRight,
  PlusCircle,
  Database,
} from "lucide-react";
import { NanbaAvatar } from "./NanbaAvatar";
import { LiquidGlass } from "@/components/ui/LiquidGlass";

interface ChatMessageUI {
  id: string;
  role: "user" | "assistant";
  content: string;
  citations?: { title: string; route: string }[];
  tier?: string;
  timestamp: string;
}

const QUICK_PROMPTS = [
  "Where do I get Indian groceries in Columbus?",
  "How do I join OSU Tamil Sangam?",
  "What is the next upcoming event?",
  "Do I have to speak Tamil to join?",
  "Where are Kollywood FDFS movies?",
  "Who is on the Executive Board?",
];

const SITE_SHORTCUTS = [
  { label: "Events", href: "/events" },
  { label: "Columbus Guide", href: "/guide" },
  { label: "Join Club", href: "/join" },
  { label: "Arcade", href: "/games" },
  { label: "Board", href: "/board" },
  { label: "Ideas", href: "/ideas" },
] as const;

export interface SangamChatbotProps {
  isOpen?: boolean;
  onClose?: () => void;
  hideTrigger?: boolean;
}

export const SangamChatbot: React.FC<SangamChatbotProps> = ({
  isOpen: externalIsOpen,
  onClose: externalOnClose,
  hideTrigger = false,
}) => {
  const { locale } = useLocale();
  const { playClick, playWoodClick, playBell, playWhoosh, playSilkSwish } = useAudio();

  const [internalIsOpen, setInternalIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const isControlled = externalIsOpen !== undefined;
  const isOpen = isControlled ? externalIsOpen : internalIsOpen;

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleClose = () => {
    if (externalOnClose) {
      externalOnClose();
    } else {
      setInternalIsOpen(false);
    }
  };

  useModalScrollLock(isOpen, handleClose);
  const swipe = useDragControls();

  const handleToggle = () => {
    if (isControlled) {
      if (isOpen && externalOnClose) {
        externalOnClose();
      }
    } else {
      if (!internalIsOpen) {
        playWhoosh(0.45);
      } else {
        playSilkSwish(0.35);
      }
      setInternalIsOpen(!internalIsOpen);
    }
  };

  const [messages, setMessages] = useState<ChatMessageUI[]>([
    {
      id: "welcome-msg",
      role: "assistant",
      content:
        locale === "ta"
          ? "வணக்கம்! நான் நண்பா (Nanba) — ஓஹியோ ஸ்டேட் தமிழ் சங்கத்தின் AI தோழன் / வழிகாட்டி. நிகழ்வுகள், உறுப்பினர் சேர்க்கை, மற்றும் சங்கத்தின் செயல்பாடுகள் குறித்து எதையும் என்னிடம் கேளுங்கள்!"
          : "Vanakkam! I'm Nanba, your friendly OSU Tamil Sangam AI guide. I'm strictly bounded to answer questions using our verified website knowledge base. Ask me anything about our events, membership, leadership, or how to get involved!",
      citations: [{ title: "User Guide & FAQ", route: "/guide" }],
      timestamp: "Just now",
    },
  ]);
  const [inputQuery, setInputQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isEditorOpen, setIsEditorOpen] = useState(false);

  // Quick addition form state
  const [newTitle, setNewTitle] = useState("");
  const [newCategory, setNewCategory] = useState("Custom");
  const [newContent, setNewContent] = useState("");
  const [newKeywords, setNewKeywords] = useState("");
  const [editorStatus, setEditorStatus] = useState<"idle" | "saving" | "success" | "error">("idle");

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen]);

  const msgCounterRef = useRef(1);

  const handleSendMessage = useCallback(async (textToSend?: string) => {
    const query = (textToSend || inputQuery).trim();
    if (!query || isLoading) return;

    playClick();
    setInputQuery("");

    const userMessage: ChatMessageUI = {
      id: `user-${msgCounterRef.current++}`,
      role: "user",
      content: query,
      timestamp: "Just now",
    };

    const newThread = [...messages, userMessage];
    setMessages(newThread);
    setIsLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: newThread.map((m) => ({ role: m.role, content: m.content })),
          locale,
        }),
      });

      const data = await res.json();

      if (data.success && data.message) {
        setMessages((prev) => [
          ...prev,
          {
            id: `assistant-${msgCounterRef.current++}`,
            role: "assistant",
            content: data.message,
            citations: data.citations || [],
            tier: data.tier,
            timestamp: "Just now",
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: `assistant-err-${msgCounterRef.current++}`,
            role: "assistant",
            content:
              locale === "ta"
                ? "மன்னிக்கவும், தகவலைப் பெறுவதில் சிக்கல் ஏற்பட்டது. தயவுசெய்து மீண்டும் முயற்சிக்கவும்."
                : "I ran into a temporary issue retrieving that information. Please try asking again or check our User Guide (/guide).",
            citations: [{ title: "User Guide & FAQ", route: "/guide" }],
            timestamp: "Just now",
          },
        ]);
      }
    } catch (err) {
      console.error("[SangamChatbot] Error sending message:", err);
      setMessages((prev) => [
        ...prev,
        {
          id: `assistant-err-${msgCounterRef.current++}`,
          role: "assistant",
          content:
            "Network error connecting to the knowledge engine. Please ensure your connection is active.",
          timestamp: "Just now",
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  }, [inputQuery, isLoading, locale, messages, playClick]);

  const handleAddKnowledgeItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newContent.trim()) return;

    setEditorStatus("saving");
    try {
      const res = await fetch("/api/knowledge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          titleEn: newTitle.trim(),
          category: newCategory,
          contentEn: newContent.trim(),
          keywords: newKeywords.split(",").map((k) => k.trim()).filter(Boolean),
          route: "/guide",
        }),
      });

      const data = await res.json();
      if (data.success) {
        setEditorStatus("success");
        playBell(880);
        setTimeout(() => {
          setNewTitle("");
          setNewContent("");
          setNewKeywords("");
          setEditorStatus("idle");
          setIsEditorOpen(false);
          // Insert system notification into chat
          setMessages((prev) => [
            ...prev,
            {
              id: `sys-${Date.now()}`,
              role: "assistant",
              content: `Knowledge Base updated with new entry: "${data.item.titleEn}". I can now answer questions regarding this topic!`,
              citations: [{ title: data.item.titleEn, route: "/guide" }],
              timestamp: "Just now",
            },
          ]);
        }, 1200);
      } else {
        setEditorStatus("error");
      }
    } catch (err) {
      console.error("[SangamChatbot] Failed to save knowledge item:", err);
      setEditorStatus("error");
    }
  };

  return (
    <>
      {/* 1. Frameless Corner Rail Trigger (Hidden when docked) */}
      {!hideTrigger && (
        <div id="global-sangam-chatbot" className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50">
          <LiquidGlass
            as="button"
            type="button"
            onClick={handleToggle}
            variant="obsidian"
            intensity="subtle"
            frost="dusted"
            pulliReveal
            interactive
            chamfered
            aria-label="Ask Nanba - OSU Tamil Sangam AI Assistant"
            className="sangam-bracket relative group min-h-11 text-ink-alabaster px-3.5 py-2 hover:text-accent-zari flex items-center gap-2 transition-colors duration-state cursor-pointer overflow-hidden focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent-zari"
          >
            <NanbaAvatar size={16} className="w-4 h-4 shrink-0 transition-transform group-hover:scale-110" />
            <span className="font-mono text-xs font-semibold uppercase tracking-[0.14em]">
              Ask Nanba
            </span>
          </LiquidGlass>
        </div>
      )}

      {/* 2. Full-Bleed Atmospheric Obsidian Curtain */}
      {mounted && createPortal(
        <AnimatePresence>
          {isOpen && (
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Ask Nanba - OSU Tamil Sangam AI Assistant"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 24, transition: { duration: 0.18, ease: [0.23, 1, 0.32, 1] as const } }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] as const }}
              // Touch only: pull the header down to close. Upward pulls barely move.
              drag="y"
              dragListener={false}
              dragControls={swipe}
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0.04, bottom: 0.7 }}
              onDragEnd={(_, info) => {
                if (shouldDismiss(info.offset.y, info.velocity.y)) handleClose();
              }}
              className="fixed inset-0 bg-[#09050F]/94 z-[100] flex flex-col items-center justify-center px-3 sm:px-8 py-4 sm:py-8 text-left"
            >
              <LiquidGlass
                variant="obsidian"
                intensity="deep"
                frost="etched"
                pulliReveal
                interactive
                chamfered
                className="w-full max-w-2xl h-full max-h-[840px] flex flex-col overflow-hidden px-4 sm:px-7 py-5"
              >
                {/* Header */}
                <div
                  data-swipe-handle
                  onPointerDown={(e) => {
                    if (e.pointerType === "touch" && !(e.target as Element).closest("button, a")) swipe.start(e);
                  }}
                  className="pb-4 flex touch-none items-center justify-between text-ink-alabaster shrink-0"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-surface-card-dark/60 border border-accent-zari/35 flex items-center justify-center shrink-0">
                      <NanbaAvatar size={22} className="w-5.5 h-5.5" />
                    </div>
                    <div>
                      <h3 className="text-base font-semibold font-serif text-ink-alabaster tracking-tight flex items-center gap-2">
                        <span>Nanba</span>
                        <span lang="ta" style={{ letterSpacing: 0 }} className="text-xs font-tamil text-accent-zari font-normal">
                          நண்பா
                        </span>
                      </h3>
                      <p className="text-xs font-mono uppercase tracking-[0.14em] text-ink-sand/80">
                        Sangam Knowledge Companion
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setIsEditorOpen(!isEditorOpen)}
                      title="Edit Knowledge Base"
                      aria-label="Toggle Knowledge Base Editor"
                      className={`sangam-bracket px-2.5 py-1.5 min-h-[36px] flex items-center gap-1.5 text-xs font-mono uppercase tracking-[0.14em] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent-zari transition-colors duration-press cursor-pointer ${
                        isEditorOpen
                          ? "text-brand-teal-dark"
                          : "text-ink-sand hover:text-ink-alabaster"
                      }`}
                    >
                      <Database className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Index</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleClose}
                      aria-label="Close Chat"
                      className="sangam-bracket px-3 py-1.5 min-h-[36px] flex items-center gap-1.5 text-xs font-mono uppercase tracking-[0.16em] text-accent-zari hover:text-ink-alabaster transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent-zari"
                    >
                      <span>ESC / CLOSE</span>
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="sangam-hairline shrink-0" aria-hidden="true" />

                {/* Cohesive Site Navigation Strip */}
                <nav
                  aria-label="Quick site navigation"
                  className="py-2.5 flex items-center gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden border-b border-accent-zari/15 shrink-0"
                >
                  <span className="font-mono text-xs uppercase tracking-[0.16em] text-ink-sand/70 shrink-0 mr-1">
                    Jump to:
                  </span>
                  {SITE_SHORTCUTS.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={handleClose}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#1E1330] border border-accent-zari/20 hover:border-accent-zari/60 text-xs font-mono uppercase tracking-wider text-ink-alabaster hover:text-accent-zari transition-colors shrink-0"
                    >
                      <span>{item.label}</span>
                      <ArrowUpRight className="w-2.5 h-2.5 opacity-75" />
                    </Link>
                  ))}
                </nav>

            {/* Quick Knowledge Base Editor Inline Drawer */}
            <AnimatePresence>
              {isEditorOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="py-4 text-xs font-body overflow-y-auto max-h-[320px] shrink-0"
                >
                  <div className="flex items-center justify-between mb-2.5">
                    <span className="font-mono text-xs font-semibold text-accent-zari uppercase flex items-center gap-1.5 tracking-[0.16em]">
                      <PlusCircle className="w-3.5 h-3.5 text-accent-zari" />
                      Add Knowledge to AI Engine
                    </span>
                    <Link
                      href="/guide"
                      onClick={handleClose}
                      className="text-xs font-mono uppercase tracking-wider text-brand-teal-dark hover:underline flex items-center gap-0.5"
                    >
                      Open Full Guide & Manager →
                    </Link>
                  </div>

                  <form onSubmit={handleAddKnowledgeItem} className="space-y-2.5">
                    <div>
                      <input
                        type="text"
                        placeholder="Title (e.g. Chai & Samosa Study Hours)"
                        value={newTitle}
                        onChange={(e) => setNewTitle(e.target.value)}
                        required
                        className="w-full px-3 py-2 bg-[#160e22]/80 border border-accent-zari/25 text-xs text-ink-alabaster placeholder-ink-sand/60 focus:outline-none focus:border-accent-zari"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={newCategory}
                        onChange={(e) => setNewCategory(e.target.value)}
                        className="px-2.5 py-2 bg-[#160e22]/80 border border-accent-zari/25 text-xs text-ink-alabaster focus:outline-none focus:border-accent-zari"
                      >
                        <option value="Events">Events</option>
                        <option value="Membership">Membership</option>
                        <option value="Board">Board</option>
                        <option value="FAQ">FAQ</option>
                        <option value="Guide">Guide</option>
                        <option value="Custom">Custom Fact</option>
                      </select>
                      <input
                        id="editor-keywords-input"
                        name="keywords"
                        type="text"
                        placeholder="Keywords (comma-separated)"
                        aria-label="Fact Keywords"
                        value={newKeywords}
                        onChange={(e) => setNewKeywords(e.target.value)}
                        className="px-2.5 py-2 bg-[#160e22]/80 border border-accent-zari/25 text-xs text-ink-alabaster placeholder-ink-sand/60 focus:outline-none focus:border-accent-zari"
                      />
                    </div>
                    <div>
                      <textarea
                        id="editor-content-input"
                        name="content"
                        rows={2}
                        placeholder="Exact fact or description (e.g. We meet every Wednesday at 6 PM at the Union)..."
                        aria-label="Fact Description"
                        value={newContent}
                        onChange={(e) => setNewContent(e.target.value)}
                        required
                        className="w-full px-3 py-2 bg-[#160e22]/80 border border-accent-zari/25 text-xs text-ink-alabaster placeholder-ink-sand/60 focus:outline-none focus:border-accent-zari"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={editorStatus === "saving"}
                      className="sangam-chamfer w-full py-2.5 bg-brand-teal hover:bg-brand-teal-hover text-ink-alabaster text-xs font-mono uppercase font-semibold transition-colors cursor-pointer disabled:opacity-50 tracking-[0.14em]"
                    >
                      {editorStatus === "saving" ? "Indexing Entry..." : editorStatus === "success" ? "Saved to Knowledge Base!" : "Save & Index Fact"}
                    </button>
                  </form>
                  <div className="sangam-hairline mt-4" aria-hidden="true" />
                </motion.div>
              )}
            </AnimatePresence>

            {/* Messages Scroll Area */}
            <div data-lenis-prevent className="flex-1 py-6 space-y-6 overflow-y-auto overscroll-contain">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex flex-col ${
                    m.role === "user" ? "items-end" : "items-start"
                  }`}
                >
                  {m.role === "user" ? (
                    <div className="sangam-chamfer-sm max-w-[82%] px-4 py-3 bg-[#1c122b]/70 text-ink-alabaster border-r-2 border-accent-zari/60">
                      <p className="text-sm leading-relaxed whitespace-pre-line font-body font-normal">
                        {m.content}
                      </p>
                    </div>
                  ) : (
                    <div className="flex items-start gap-3 max-w-[92%]">
                      <div className="w-6 h-6 rounded-full bg-[#1c122b]/80 border border-accent-zari/30 flex items-center justify-center shrink-0 mt-0.5">
                        <NanbaAvatar size={18} className="w-4.5 h-4.5" />
                      </div>
                      <div className="pl-3 border-l border-accent-zari/25 text-ink-alabaster">
                        <p className="text-sm leading-relaxed whitespace-pre-line font-body font-normal">
                          {m.content}
                        </p>

                        {/* Citations / Links */}
                        {m.citations && m.citations.length > 0 && (
                          <div className="mt-3 pt-2.5 flex flex-wrap items-center gap-2.5">
                            <span className="text-xs font-mono uppercase font-semibold text-ink-sand/80 tracking-[0.14em]">
                              Sources
                            </span>
                            {m.citations.map((cit, idx) => (
                              <Link
                                key={idx}
                                href={cit.route}
                                onClick={handleClose}
                                className="sangam-bracket inline-flex items-center gap-1 px-2.5 py-1 text-xs font-mono uppercase tracking-wider text-brand-teal-dark hover:text-accent-zari transition-colors"
                              >
                                <span>{cit.title}</span>
                                <ArrowUpRight className="w-2.5 h-2.5" />
                              </Link>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ))}

              {isLoading && (
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-[#1c122b]/80 border border-accent-zari/30 flex items-center justify-center shrink-0 mt-0.5">
                    <NanbaAvatar size={18} className="w-4.5 h-4.5" animated />
                  </div>
                  <div className="py-1 flex items-center gap-2">
                    <span className="text-xs font-mono uppercase tracking-wider text-ink-sand">
                      Nanba is consulting the archives...
                    </span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Quick Prompt Suggestions */}
            <div className="py-3 shrink-0">
              <div className="sangam-hairline mb-3" aria-hidden="true" />
              <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                {QUICK_PROMPTS.map((prompt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSendMessage(prompt)}
                    className="sangam-bracket whitespace-nowrap px-3 py-1.5 text-xs font-mono uppercase tracking-wider text-ink-sand hover:text-accent-zari transition-colors shrink-0 cursor-pointer"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>

            {/* Input Bar */}
            <div className="pt-3 shrink-0">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendMessage();
                }}
                className="flex items-center gap-2.5"
              >
                <input
                  id="sangam-chat-input"
                  name="chat_message"
                  type="text"
                  value={inputQuery}
                  onChange={(e) => setInputQuery(e.target.value)}
                  placeholder={
                    locale === "ta"
                      ? "நண்பாவிடம் கேளுங்கள் (நிகழ்வுகள், சேர்க்கை)..."
                      : "Ask Nanba about events, joining, tickets, board..."
                  }
                  aria-label="Ask Nanba AI Assistant"
                  className="flex-1 px-4 py-3 text-sm bg-[#160e22]/70 border border-accent-zari/25 text-ink-alabaster placeholder-ink-sand/60 focus:outline-none focus:border-accent-zari font-body transition-colors"
                />
                <button
                  type="submit"
                  disabled={!inputQuery.trim() || isLoading}
                  aria-label="Send message to Nanba"
                  className="sangam-chamfer-sm p-3 min-w-[46px] min-h-[46px] flex items-center justify-center bg-brand-teal hover:bg-brand-teal-hover text-ink-alabaster active:scale-95 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent-zari disabled:opacity-40 transition duration-press cursor-pointer"
                >
                  <Send className="w-4 h-4 text-ink-alabaster" />
                </button>
              </form>
            </div>
              </LiquidGlass>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
  </>
);
};
