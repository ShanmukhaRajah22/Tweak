"use client";
import { Copy, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { Navbar } from "@/components/Navbar";
import ToneSelector from "@/components/ToneSelector";
import TypeSelector from "@/components/TypeSelector";
import LengthSelector from "@/components/LengthSelector";
import { grammarPrompt, refinePrompt } from "../app/utils/prompt";
import { useRef, useState, useEffect, useCallback } from "react";
import axios from "axios";
import { toast } from "sonner";

export default function Dashboard() {
  const [tone, setTone] = useState<string | null>(null);
  const [length, setLength] = useState<string | null>(null);
  const [type, setType] = useState<string | null>(null);
  const [result, setResult] = useState<string | null>(null);
  const [displayedText, setDisplayedText] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [loading, setLoading] = useState(false);
  const [copy, setCopy] = useState(false);
  const [isClearing, setIsClearing] = useState(false);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const fullTextRef = useRef<string>("");

  const startTypewriter = useCallback((text: string) => {
    fullTextRef.current = text;
    setDisplayedText("");
    setIsTyping(true);
    setResult(text);
  }, []);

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

  const refineText = async (promptType: "grammar" | "refine") => {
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

      const prompt =
        promptType === "grammar"
          ? grammarPrompt({
              text: input,
            })
          : refinePrompt({
              text: input,
              tone: tone,
              postType: type,
              length: length,
            });

      setLoading(true);

      const response = await axios.post<{ text: string }>("/api/refine", {
        prompt,
      });
      startTypewriter(response.data.text);
    } catch (error) {
      setLoading(false);
      if (axios.isAxiosError(error)) {
        if (error.response?.status === 429) {
          toast.error("Free plan limit reached.", {
            description:
              "You can refine up to 5 texts per minute. Please wait a moment before trying again.",
          });
        } else {
          toast.error("Something went wrong!");
        }
      } else {
        toast.error("Unexpected error!");
      }
    }
  };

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
            <div className="flex items-center justify-center w-full md:auto gap-1.5">
              <TypeSelector value={type} setValue={setType} />
              <ToneSelector value={tone} setValue={setTone} />
              <LengthSelector value={length} setValue={setLength} />
            </div>
            <div className="flex items-center justify-center w-full md:w-auto gap-1.5">
              <Button
                disabled={loading}
                onClick={() => refineText("grammar")}
                variant={"default"}
                size={"lg"}
                className="min-w-35 flex-1 md:flex-none"
              >
                {loading ? <Spinner /> : "Correct Grammar"}
              </Button>
              <Button
                disabled={loading}
                onClick={() => refineText("refine")}
                variant={"default"}
                size={"lg"}
                className="min-w-20 flex-1 md:flex-none"
              >
                {loading ? <Spinner /> : "Refine"}
              </Button>
            </div>
          </div>
          {(result || isClearing) && (
            <div
              ref={resultRef}
              className={`relative min-h-30 w-full rounded-md border border-border/60 bg-white/70 backdrop-blur-sm px-2 py-2 pr-10 text-sm text-foreground md:text-xs/relaxed dark:border-input dark:bg-input/30 dark:backdrop-blur-none scrollbar-none whitespace-pre-wrap mb-20 ${isClearing ? "animate-slide-up-fade" : "animate-slide-down-fade"}`}
            >
              {copy && !isClearing && (
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => {
                    copyResult();
                    setCopy(false);
                    setTimeout(() => setCopy(true), 2000);
                  }}
                  title="Copy to clipboard"
                  className="absolute top-2 right-2 h-7 w-7 transition-all duration-200 active:scale-90 cursor-pointer"
                >
                  <Copy size={14} />
                </Button>
              )}
              {!copy && !isTyping && !isClearing && result && (
                <Button
                  variant="outline"
                  size="icon"
                  disabled
                  className="absolute top-2 right-2 h-7 w-7 text-primary"
                >
                  <Check size={14} />
                </Button>
              )}
              {displayedText}
              {isTyping && (
                <span className="inline-block w-0.5 h-4 bg-foreground ml-0.5 animate-pulse align-text-bottom" />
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
