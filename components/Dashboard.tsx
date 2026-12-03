"use client";
import { Copy, Check, X, History, RotateCcw, Trash2, ChevronDown, ChevronUp, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { Navbar } from "@/components/Navbar";
import ToneSelector from "@/components/ToneSelector";
import TypeSelector from "@/components/TypeSelector";
import LengthSelector from "@/components/LengthSelector";
import LanguageSelector from "@/components/LanguageSelector";
import { grammarPrompt, refinePrompt, summarizePrompt, translatePrompt } from "../app/utils/prompt";
import { useRef, useState, useEffect, useCallback } from "react";
import { toast } from "sonner";

interface HistoryItem {
  id: string;
  input: string;
  output: string;
  tone: string | null;
  type: string | null;
  length: string | null;
  language: string | null;
  mode: "grammar" | "refine" | "summarize" | "translate";
  timestamp: number;
}

const HISTORY_KEY = "tweak-history";
const MAX_HISTORY_ITEMS = 20;

function loadHistory(): HistoryItem[] {
  if (typeof window === "undefined") return [];
  try {
    const stored = localStorage.getItem(HISTORY_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

function saveHistory(history: HistoryItem[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  } catch {
    // Ignore quota exceeded errors
  }
}

export default function Dashboard() {
  const [tone, setTone] = useState<string | null>(null);
  const [length, setLength] = useState<string | null>(null);
  const [type, setType] = useState<string | null>(null);
  const [language, setLanguage] = useState<string | null>("Spanish");
  const [mode, setMode] = useState<"grammar" | "refine" | "summarize" | "translate">("refine");
  const [result, setResult] = useState<string | null>(null);
  const [displayedText, setDisplayedText] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [loading, setLoading] = useState(false);
  const [copy, setCopy] = useState(false);
  const [isClearing, setIsClearing] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>(() => loadHistory());
  const [showHistory, setShowHistory] = useState(false);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const fullTextRef = useRef<string>("");

  const startTypewriter = useCallback((text: string) => {
    fullTextRef.current = text;
    setDisplayedText("");
    setIsTyping(true);
    setResult(text);
  }, []);

  const addToHistory = useCallback(
    (item: Omit<HistoryItem, "id" | "timestamp">) => {
      const newItem: HistoryItem = {
        ...item,
        id: crypto.randomUUID(),
        timestamp: Date.now(),
      };
      setHistory((prev) => {
        const updated = [newItem, ...prev].slice(0, MAX_HISTORY_ITEMS);
        saveHistory(updated);
        return updated;
      });
    },
    []
  );

  const clearHistory = useCallback(() => {
    setHistory([]);
    saveHistory([]);
    toast.success("History cleared");
  }, []);

  const restoreHistoryItem = useCallback(
    (item: HistoryItem) => {
      if (textRef.current) {
        textRef.current.value = item.input;
      }
      setType(item.type);
      setTone(item.tone);
      setLength(item.length);
      startTypewriter(item.output);
    },
    []
  );

  useEffect(() => {
    if (!isTyping) return;

    let charIndex = 0;
    const fullText = fullTextRef.current;

    if (!fullText) {
      toast.error("No text found!");
      setLoading(false);
      return;
    }

    const interval = setInterval(() => {
      charIndex++;
      setDisplayedText(fullText.slice(0, charIndex));

      if (charIndex % 5 === 0) {
        window.scrollTo({
          top: document.body.scrollHeight,
          behavior: "smooth",
        });
      }

      if (charIndex >= fullText.length) {
        clearInterval(interval);
        setIsTyping(false);
        setLoading(false);
        setCopy(true);
      }
    }, 20);

    return () => clearInterval(interval);
  }, [isTyping]);

  const refineText = async (promptType: "grammar" | "refine" | "summarize" | "translate") => {
    try {
      if (loading) return;

      setResult(null);
      setDisplayedText("");
      setCopy(false);

      const input = textRef.current?.value ?? "";

      if (!input.trim()) {
        toast.info(
          promptType === "grammar"
            ? "Paste some text for grammar correction."
            : "Paste some text for refining.",
        );
        return;
      }

      let prompt: string;

      switch (promptType) {
        case "grammar":
          prompt = grammarPrompt({ text: input });
          break;
        case "refine":
          prompt = refinePrompt({
            text: input,
            tone: tone,
            postType: type,
            length: length,
          });
          break;
        case "summarize":
          prompt = summarizePrompt({
            text: input,
            length: length,
          });
          break;
        case "translate":
          prompt = translatePrompt({
            text: input,
            targetLanguage: language || "Spanish",
            tone: tone,
          });
          break;
        default:
          prompt = refinePrompt({
            text: input,
            tone: tone,
            postType: type,
            length: length,
          });
      }

      setLoading(true);

      const response = await fetch("/api/refine", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, stream: true }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || "Failed to refine text");
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let fullText = "";

      if (reader) {
        setDisplayedText("");
        setIsTyping(true);
        setCopy(false);

        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            const chunk = decoder.decode(value, { stream: true });
            const lines = chunk.split("\n").filter((line) => line.trim());

            for (const line of lines) {
              if (line.startsWith("data: ")) {
                const data = line.slice(6);
                if (data === "[DONE]") {
                  setIsTyping(false);
                  setLoading(false);
                  setCopy(true);
                  fullTextRef.current = fullText;
                  setResult(fullText);
                  break;
                }
                try {
                  const parsed = JSON.parse(data);
                  if (parsed.text) {
                    fullText += parsed.text;
                    setDisplayedText(fullText);
                  }
                } catch {
                  // Ignore parse errors
                }
              }
            }
          }
        } finally {
          reader.releaseLock();
        }
      }
    } catch (error) {
      setLoading(false);
      const err = error as { response?: { status?: number }; status?: number };
      if (err.response?.status === 429 || err.status === 429) {
        toast.error("Free plan limit reached.", {
          description:
            "You can refine up to 5 texts per minute. Please wait a moment before trying again.",
        });
      } else {
        toast.error("Something went wrong!");
      }
    }
  };

  const refineTextWithHistory = useCallback(
    async (promptType: "grammar" | "refine" | "summarize" | "translate") => {
      const input = textRef.current?.value ?? "";
      if (!input.trim()) {
        const messages: Record<string, string> = {
          grammar: "Paste some text for grammar correction.",
          refine: "Paste some text for refining.",
          summarize: "Paste some text to summarize.",
          translate: "Paste some text to translate.",
        };
        toast.info(messages[promptType]);
        return;
      }

      await refineText(promptType);

      // Add to history after successful refinement
      if (fullTextRef.current && textRef.current) {
        addToHistory({
          input: textRef.current.value,
          output: fullTextRef.current,
          tone,
          type,
          length,
          language,
          mode: promptType,
        });
      }
    },
    [refineText, addToHistory, tone, type, length, language]
  );

  const copyResult = () => {
    if (!fullTextRef.current) return;
    navigator.clipboard.writeText(fullTextRef.current);
    toast.success("Text Copied!");
  };

  const clearInput = () => {
    setTone(null);
    setLength(null);
    setType(null);
    setIsTyping(false);
    setLoading(false);
    setCopy(false);
    if (textRef.current) {
      textRef.current.value = "";
      textRef.current.focus();
    }
    if (result) {
      setIsClearing(true);
      setTimeout(() => {
        setIsClearing(false);
        setResult(null);
        setDisplayedText("");
        fullTextRef.current = "";
        window.scrollTo({ top: 0, behavior: "smooth" });
      }, 500);
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const downloadResult = (format: "txt" | "md" | "json" = "txt") => {
    if (!fullTextRef.current) return;

    const input = textRef.current?.value ?? "";
    const timestamp = new Date().toISOString().split("T")[0];
    const mode = result ? "refine" : "grammar";

    let content: string;
    let mimeType: string;
    let extension: string;

    if (format === "json") {
      content = JSON.stringify(
        {
          input,
          output: fullTextRef.current,
          tone,
          type,
          length,
          mode,
          timestamp: new Date().toISOString(),
        },
        null,
        2
      );
      mimeType = "application/json";
      extension = "json";
    } else if (format === "md") {
      content = `# Tweak Result\n\n**Mode:** ${mode}\n**Date:** ${timestamp}\n\n## Input\n\n${input}\n\n## Output\n\n${fullTextRef.current}`;
      mimeType = "text/markdown";
      extension = "md";
    } else {
      content = fullTextRef.current;
      mimeType = "text/plain";
      extension = "txt";
    }

    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `tweak-${mode}-${timestamp}.${extension}`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Downloaded as .${extension}`);
  };

  return (
    <>
      <Navbar />
      <div className="relative flex flex-col items-center w-full min-h-screen h-full max-w-3xl mx-auto gap-6 pt-[calc(50vh-10rem)] px-4 md:px-8">
        <div>
          <h1 className="font-extrabold text-3xl md:text-5xl text-foreground text-center">
            paste your <span className="text-primary">text </span>
            <span>below!</span>
          </h1>
        </div>
        <div className="w-full flex flex-col gap-4">
          <div className="relative">
            <Textarea
              disabled={loading}
              ref={textRef}
              maxLength={5000}
              onChange={(e) => {
                if (e.target.value.length === 5000) {
                  toast.warning("Maximum 5000 characters allowed.");
                }
              }}
              className="pr-10"
              placeholder="Paste your email, blog, social media caption, essay, or any text..."
            />
            <Button
              variant="outline"
              size="icon"
              onClick={clearInput}
              title="Clear input"
              className="absolute top-2 right-2 h-7 w-7 transition-all duration-200 active:scale-90 cursor-pointer"
            >
              <X size={14} />
            </Button>
          </div>
          <div className="flex flex-col md:flex-row items-center justify-center w-full gap-2 md:gap-1.5">
            <div className="flex items-center justify-center w-full md:auto gap-1.5 flex-wrap">
              <TypeSelector value={type} setValue={setType} />
              <ToneSelector value={tone} setValue={setTone} />
              <LengthSelector value={length} setValue={setLength} />
              {mode === "translate" && (
                <LanguageSelector value={language} setValue={setLanguage} />
              )}
            </div>
            <div className="flex items-center justify-center w-full md:w-auto gap-1.5 flex-wrap">
              <Button
                disabled={loading}
                onClick={() => refineTextWithHistory("grammar")}
                variant={"default"}
                size={"lg"}
                className="min-w-35 flex-1 md:flex-none"
              >
                {loading ? <Spinner /> : "Correct Grammar"}
              </Button>
              <Button
                disabled={loading}
                onClick={() => refineTextWithHistory("refine")}
                variant={"default"}
                size={"lg"}
                className="min-w-20 flex-1 md:flex-none"
              >
                {loading ? <Spinner /> : "Refine"}
              </Button>
              <Button
                disabled={loading}
                onClick={() => refineTextWithHistory("summarize")}
                variant={"outline"}
                size={"lg"}
                className="min-w-24 flex-1 md:flex-none"
              >
                {loading ? <Spinner /> : "Summarize"}
              </Button>
              <Button
                disabled={loading}
                onClick={() => refineTextWithHistory("translate")}
                variant={"outline"}
                size={"lg"}
                className="min-w-24 flex-1 md:flex-none"
              >
                {loading ? <Spinner /> : "Translate"}
              </Button>
            </div>
          </div>
          {(result || isClearing) && (
            <div
              ref={resultRef}
              className={`relative min-h-30 w-full rounded-md border border-border/60 bg-white/70 backdrop-blur-sm px-2 py-2 pr-10 text-sm text-foreground md:text-xs/relaxed dark:border-input dark:bg-input/30 dark:backdrop-blur-none scrollbar-none whitespace-pre-wrap mb-20 ${isClearing ? "animate-slide-up-fade" : "animate-slide-down-fade"}`}
            >
              <div className="absolute top-2 right-2 flex items-center gap-1">
                {copy && !isClearing && (
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => {
                      copyResult();
                      setCopy(false);
                      setTimeout(() => setCopy(true), 2000);
                    }}
                    title="Copy to clipboard (⌘⇧C)"
                    className="h-7 w-7 transition-all duration-200 active:scale-90 cursor-pointer"
                  >
                    <Copy size={14} />
                  </Button>
                )}
                {!copy && !isTyping && !isClearing && result && (
                  <Button
                    variant="outline"
                    size="icon"
                    disabled
                    className="h-7 w-7 text-primary"
                  >
                    <Check size={14} />
                  </Button>
                )}
                {!isClearing && result && (
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => downloadResult("txt")}
                    title="Download as .txt"
                    className="h-7 w-7 transition-all duration-200 active:scale-90 cursor-pointer"
                  >
                    <Download size={14} />
                  </Button>
                )}
              </div>
              {displayedText}
              {isTyping && (
                <span className="inline-block w-0.5 h-4 bg-foreground ml-0.5 animate-pulse align-text-bottom" />
              )}
            </div>
          )}

          {/* History Panel */}
          {history.length > 0 && (
            <div className="w-full animate-slide-down-fade">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowHistory(!showHistory)}
                className="w-full justify-between"
              >
                <span className="flex items-center gap-2">
                  <History className="h-4 w-4" />
                  History ({history.length})
                </span>
                {showHistory ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </Button>
              {showHistory && (
                <div className="w-full max-h-60 overflow-y-auto rounded-md border border-border/60 bg-white/70 backdrop-blur-sm p-2 dark:border-input dark:bg-input/30 dark:backdrop-blur-none">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs text-muted-foreground">Click to restore</span>
                    <Button
                      variant="ghost"
                      size="xs"
                      onClick={clearHistory}
                      className="text-destructive hover:text-destructive"
                    >
                      <Trash2 className="h-3 w-3 mr-1" />
                      Clear
                    </Button>
                  </div>
                  <ul className="space-y-1">
                    {history.map((item) => (
                      <li key={item.id} className="group">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="w-full justify-start text-left p-2 hover:bg-accent transition-colors"
                          onClick={() => restoreHistoryItem(item)}
                        >
                          <div className="flex items-center justify-between w-full">
                            <div className="flex items-center gap-2 min-w-0 flex-1">
                              <span className="text-xs font-medium text-foreground truncate">
                                {item.mode === "grammar" ? "✏️ Grammar" : "✨ Refine"}
                              </span>
                              <span className="text-xs text-muted-foreground hidden sm:inline">
                                • {new Date(item.timestamp).toLocaleString()}
                              </span>
                            </div>
                            <RotateCcw className="h-3 w-3 text-muted-foreground group-hover:text-foreground transition-colors" />
                          </div>
                          <div className="mt-1 text-xs text-muted-foreground line-clamp-1">
                            {item.input.slice(0, 80)}{item.input.length > 80 ? "..." : ""}
                          </div>
                          <div className="flex items-center gap-1 mt-1 text-[10px] text-muted-foreground">
                            {item.tone && <span className="px-1.5 py-0.5 rounded bg-muted">{item.tone}</span>}
                            {item.type && <span className="px-1.5 py-0.5 rounded bg-muted">{item.type}</span>}
                            {item.length && <span className="px-1.5 py-0.5 rounded bg-muted">{item.length}</span>}
                          </div>
                        </Button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      <footer className="fixed bottom-4 left-0 right-0 text-center text-sm tracking-wide text-foreground/80 dark:text-foreground/40 font-light">
        made by Shanmukha Rajah with <span className="text-primary">♥</span>
      </footer>
    </>
  );
}
