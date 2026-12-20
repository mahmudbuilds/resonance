"use client";

import {
  ArrowsClockwiseIcon,
  ClockCounterClockwiseIcon,
  ClockIcon,
  CoinsIcon,
  DotsThreeVerticalIcon,
  DownloadSimpleIcon,
  GaugeIcon,
  MicrophoneStageIcon,
  PauseIcon,
  PlayIcon,
  SlidersHorizontalIcon,
  SparkleIcon,
  SpinnerGapIcon,
  TextTIcon,
  TrashIcon,
} from "@phosphor-icons/react";
import { useAction, useMutation, useQuery } from "convex/react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useHaptics } from "@/components/haptics/HapticsProvider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useLocalStorage } from "@/hooks/use-local-storage";
import { formatCompactNumber } from "@/lib/utils";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";

type DeliveryMode = "STABLE" | "BALANCED" | "CREATIVE";
type AudioEncoding = "MP3" | "WAV" | "OGG_OPUS" | "FLAC";

const MODEL_OPTIONS = [
  {
    value: "inworld-tts-2",
    label: "inworld-tts-2",
    note: "Flagship quality & steering (100ms TTFB)",
  },
  {
    value: "inworld-tts-2-flash",
    label: "inworld-tts-2-flash",
    note: "Fastest & lowest cost (20ms TTFB)",
  },
];

const DELIVERY_OPTIONS: { value: DeliveryMode; label: string }[] = [
  { value: "STABLE", label: "Stable" },
  { value: "BALANCED", label: "Balanced" },
  { value: "CREATIVE", label: "Creative" },
];

const ENCODING_OPTIONS: { value: AudioEncoding; label: string }[] = [
  { value: "MP3", label: "MP3 (Recommended)" },
  { value: "WAV", label: "WAV (Uncompressed)" },
  { value: "OGG_OPUS", label: "OGG Opus" },
  { value: "FLAC", label: "FLAC (Lossless)" },
];

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === "string" && error.trim()) return error;
  return fallback;
}

export default function TextToSpeechPage() {
  const trigger = useHaptics();
  const [selectedVoice, setSelectedVoice, mounted] = useLocalStorage<
    string | null
  >("selectedVoice", null);
  const [storedModel, setModel] = useLocalStorage<string>(
    "model",
    "inworld-tts-2",
  );
  const model =
    storedModel === "inworld-tts-2" || storedModel === "inworld-tts-2-flash"
      ? storedModel
      : "inworld-tts-2";

  const voices = useQuery(api.voice.getUserVoices);
  const currentUser = useQuery(api.users.getCurrentUser);
  const userGenerations = useQuery(api.inworld.listUserGenerations);
  const generateSpeech = useAction(api.inworldGenerateSpeech.generateSpeech);
  const seedDefaultVoices = useAction(api.voice.seedDefaultVoices);
  const deleteGeneration = useMutation(api.inworld.deleteUserGeneration);

  useEffect(() => {
    if (!mounted || !voices) return;
    if (
      voices.length > 0 &&
      (!selectedVoice ||
        !voices.some((v) => v.inworldVoiceId === selectedVoice))
    ) {
      const firstId = voices[0]?.inworldVoiceId;
      if (firstId) setSelectedVoice(firstId);
    }
  }, [mounted, voices, selectedVoice, setSelectedVoice]);

  const [text, setText] = useState("");
  const [speakingRate, setSpeakingRate] = useState([1.0]);
  const [deliveryMode, setDeliveryMode] = useState<DeliveryMode>("BALANCED");
  const [encoding, setEncoding] = useState<AudioEncoding>("MP3");
  const [normalizeText, setNormalizeText] = useState(true);
  const [enhanceGeneration, setEnhanceGeneration] = useState(false);

  const [playingId, setPlayingId] = useState<Id<"generations"> | null>(null);
  const [playingProgress, setPlayingProgress] = useState(0);
  const [downloadingId, setDownloadingId] = useState<Id<"generations"> | null>(
    null,
  );
  const [isSsml, setIsSsml] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSyncingVoices, setIsSyncingVoices] = useState(false);
  const lineNumbersRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!playingId) {
      setPlayingProgress(0);
      return;
    }

    let rafId = 0;
    const syncProgress = () => {
      const audio = document.getElementById(
        `audio-${playingId}`,
      ) as HTMLAudioElement | null;
      if (
        audio &&
        !audio.paused &&
        Number.isFinite(audio.duration) &&
        audio.duration > 0
      ) {
        setPlayingProgress(audio.currentTime / audio.duration);
        rafId = requestAnimationFrame(syncProgress);
      }
    };
    rafId = requestAnimationFrame(syncProgress);
    return () => cancelAnimationFrame(rafId);
  }, [playingId]);

  const handleSyncVoices = async () => {
    setIsSyncingVoices(true);
    const toastId = toast.loading("Syncing studio voices from Inworld...");
    try {
      const result = await seedDefaultVoices({});
      toast.success(
        result.added > 0
          ? `Added ${result.added} studio voices (${result.total} total)`
          : `All ${result.total} studio voices are already synced`,
        { id: toastId },
      );
      trigger("success");
    } catch (error) {
      trigger("error");
      toast.error(getErrorMessage(error, "Failed to sync studio voices"), {
        id: toastId,
      });
    } finally {
      setIsSyncingVoices(false);
    }
  };

  const handleGenerateSpeech = async () => {
    const trimmed = text.trim();
    if (!trimmed) {
      toast.error("Please enter some text first");
      return;
    }

    if (!selectedVoice) {
      toast.error("Please choose a voice profile first");
      return;
    }

    if (currentUser && trimmed.length > currentUser.credits) {
      toast.error(
        `Insufficient credits: this script needs ${trimmed.length.toLocaleString()} characters, but your balance is ${currentUser.credits.toLocaleString()}.`,
      );
      return;
    }

    trigger("nudge");
    setIsGenerating(true);

    const promise = generateSpeech({
      text: trimmed,
      voice: selectedVoice,
      model,
      speakingRate: speakingRate[0],
      deliveryMode,
      encoding,
      applyTextNormalization: normalizeText ? "ON" : "OFF",
      enhanceGeneration,
    });

    toast.promise(promise, {
      loading: "Generating speech...",
      success: "Speech generated successfully!",
      error: (err) => getErrorMessage(err, "Failed to generate speech"),
    });

    try {
      await promise;
      trigger("success");
    } catch (e) {
      trigger("error");
      console.error(e);
    } finally {
      setIsGenerating(false);
    }
  };

  const isReady = mounted && voices !== undefined;
  const hasVoices = (voices?.length ?? 0) > 0;

  return (
    <div className="min-h-full px-4 py-5 sm:px-8 sm:py-8 lg:px-10 lg:py-8">
      <div className="mx-auto max-w-[1280px] space-y-5 sm:space-y-6 animate-editorial-enter min-w-0">
        {/* Header */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <h1 className="font-serif font-normal text-[1.95rem] sm:text-[2.3rem] tracking-[-0.03em] leading-[1.08] text-foreground">
              Text to Speech
            </h1>
            <p className="text-[13px] text-muted-foreground max-w-xl leading-relaxed">
              Write plain narration, inline steering tags like{" "}
              <span className="font-mono text-xs text-foreground">
                [say warmly]
              </span>
              , or SSML. Powered by Inworld TTS-2 with automatic long-script
              chunking.
            </p>
          </div>

          {currentUser && (
            <div
              title={`${currentUser.credits.toLocaleString()} credits remaining`}
              className="inline-flex items-center gap-2.5 rounded-xl bg-card border border-border px-3.5 py-2 w-fit max-w-full shrink-0"
            >
              <CoinsIcon
                weight="regular"
                className="size-4 text-muted-foreground shrink-0"
              />
              <span className="text-xs font-medium text-muted-foreground">
                Credits
              </span>
              <span className="font-mono text-sm font-semibold tabular-nums text-foreground">
                {formatCompactNumber(currentUser.credits)}
              </span>
            </div>
          )}
        </header>

        {/* Primary Bento Split: Script Editor + Voice Inspector */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 sm:gap-5 items-start">
          {/* Script Editor Card */}
          <section className="bento-card xl:col-span-8 min-w-0 overflow-hidden flex flex-col min-h-[420px] sm:min-h-[480px]">
            <div className="px-4 sm:px-6 py-3.5 sm:py-4 flex flex-wrap items-center justify-between gap-3 border-b border-border">
              <div className="flex items-center gap-2.5">
                <span className="flex size-8 items-center justify-center rounded-xl bg-secondary text-foreground">
                  <TextTIcon weight="bold" className="size-4" />
                </span>
                <h2 className="font-serif font-normal text-lg tracking-[-0.02em] text-foreground">
                  Script editor
                </h2>
              </div>

              <div className="flex items-center gap-3">
                <div className="inline-flex items-center gap-2 rounded-xl bg-secondary/80 px-3 py-1.5">
                  <Label
                    htmlFor="ssml"
                    className="text-xs font-medium text-foreground cursor-pointer select-none"
                  >
                    SSML
                  </Label>
                  <Switch
                    id="ssml"
                    checked={isSsml}
                    onCheckedChange={setIsSsml}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setText("")}
                  className="rounded-xl px-3.5 py-1.5 text-xs font-medium text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors cursor-pointer"
                >
                  Clear
                </button>
              </div>
            </div>

            <div className="flex-1 flex relative items-stretch">
              <div
                ref={lineNumbersRef}
                aria-hidden={!isSsml}
                className={`flex flex-col items-end pt-5 pb-5 font-mono text-xs text-muted-foreground select-none bg-secondary/40 text-right overflow-hidden pointer-events-none transition-[width,opacity,padding] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                  isSsml
                    ? "w-12 pl-3 pr-2.5 border-r border-border opacity-100"
                    : "w-0 px-0 border-r-0 opacity-0"
                }`}
              >
                {isSsml &&
                  Array.from(
                    { length: Math.max(1, text.split("\n").length) },
                    (_, index) => index + 1,
                  ).map((lineNumber) => (
                    <div
                      key={`line-${lineNumber}`}
                      style={{ height: "28px", lineHeight: "28px" }}
                      className="shrink-0 w-full text-right tabular-nums"
                    >
                      {lineNumber}
                    </div>
                  ))}
              </div>

              <Textarea
                placeholder={
                  isSsml
                    ? "<speak>\n  Write your SSML structured markup tags here...\n</speak>"
                    : "Type or paste your script here. Try steering delivery like [say softly] Welcome to the studio."
                }
                wrap={isSsml ? "off" : "soft"}
                onScroll={(e) => {
                  if (isSsml && lineNumbersRef.current) {
                    lineNumbersRef.current.scrollTop =
                      e.currentTarget.scrollTop;
                  }
                }}
                style={isSsml ? { lineHeight: "28px" } : undefined}
                className={`w-full h-full min-h-[340px] resize-none border-none shadow-none focus-visible:ring-0 rounded-none bg-transparent text-foreground placeholder:text-muted-foreground/75 overflow-y-auto ${
                  isSsml
                    ? "py-5 px-5 font-mono text-sm text-foreground overflow-x-auto"
                    : "p-6 font-sans text-[15px] leading-relaxed overflow-x-hidden"
                }`}
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                    e.preventDefault();
                    void handleGenerateSpeech();
                  }
                  if (e.key === "Tab") {
                    e.preventDefault();
                    const start = e.currentTarget.selectionStart;
                    const end = e.currentTarget.selectionEnd;
                    const newValue = `${text.substring(0, start)}    ${text.substring(end)}`;
                    setText(newValue);
                    requestAnimationFrame(() => {
                      e.currentTarget.selectionStart = start + 4;
                      e.currentTarget.selectionEnd = start + 4;
                    });
                  }
                }}
                maxLength={5000}
                spellCheck={!isSsml}
              />
            </div>

            <div className="border-t border-border px-4 sm:px-6 py-3.5 sm:py-4 flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4 bg-secondary/35">
              <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs text-muted-foreground w-full sm:w-auto">
                <span className="rounded-xl bg-card border border-border px-3 py-1">
                  <span
                    className={
                      text.length > 4500
                        ? "text-destructive font-semibold font-mono tabular-nums"
                        : "text-foreground font-semibold font-mono tabular-nums"
                    }
                  >
                    {text.length.toLocaleString()}
                  </span>
                  {" / 5,000"}
                </span>

                <span className="inline-flex items-center gap-1.5 rounded-xl bg-card border border-border px-3 py-1">
                  <ClockIcon className="size-3.5" />
                  <span className="font-mono font-semibold text-foreground tabular-nums">
                    ~{Math.ceil(text.length / 18)}s
                  </span>
                </span>

                {text.length > 1900 && (
                  <span className="text-[11px] font-medium text-[var(--sky-accent)]">
                    Auto-chunked
                  </span>
                )}

                <span className="hidden md:inline font-mono text-[11px] text-muted-foreground">
                  Ctrl+Enter
                </span>
              </div>

              <Button
                onClick={handleGenerateSpeech}
                disabled={isGenerating || !text.trim() || !selectedVoice}
                className="rounded-xl h-10 w-full sm:w-auto px-6 bg-primary hover:opacity-90 active:scale-[0.98] text-primary-foreground font-medium text-sm transition-[opacity,transform] whitespace-nowrap cursor-pointer"
              >
                {isGenerating ? (
                  <SpinnerGapIcon className="size-4 mr-2 animate-spin" />
                ) : (
                  <SparkleIcon weight="fill" className="size-4 mr-2" />
                )}
                {isGenerating ? "Synthesizing..." : "Generate speech"}
              </Button>
            </div>
          </section>

          {/* Voice & Parameters Inspector Card */}
          <aside className="bento-card xl:col-span-4 p-5 sm:p-6 space-y-5 min-w-0 xl:sticky xl:top-24">
            <div className="flex items-center gap-2.5">
              <span className="flex size-8 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <SlidersHorizontalIcon weight="bold" className="size-4" />
              </span>
              <div>
                <h2 className="font-serif font-normal text-lg tracking-[-0.02em] text-foreground leading-tight">
                  Voice settings
                </h2>
                <p className="text-[11.5px] text-muted-foreground">
                  Speaker, model, delivery, and export
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-medium text-foreground">
                    Voice profile
                  </Label>
                  {isReady && !hasVoices && (
                    <button
                      type="button"
                      onClick={handleSyncVoices}
                      disabled={isSyncingVoices}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--sky-accent)] hover:opacity-80 cursor-pointer"
                    >
                      <ArrowsClockwiseIcon
                        className={`size-3 ${isSyncingVoices ? "animate-spin" : ""}`}
                      />
                      Sync voices
                    </button>
                  )}
                </div>

                {isReady && !hasVoices ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleSyncVoices}
                    disabled={isSyncingVoices}
                    className="w-full h-11 rounded-xl text-xs font-medium"
                  >
                    {isSyncingVoices ? (
                      <SpinnerGapIcon className="size-4 mr-2 animate-spin" />
                    ) : (
                      <ArrowsClockwiseIcon className="size-4 mr-2" />
                    )}
                    Sync studio voices from Inworld
                  </Button>
                ) : (
                  <Select
                    value={isReady ? (selectedVoice ?? "") : ""}
                    onValueChange={(value) => setSelectedVoice(value)}
                    disabled={!isReady}
                  >
                    <SelectTrigger className="w-full bg-secondary/75 border-0 h-11 rounded-xl text-sm px-3.5 shadow-none">
                      <SelectValue
                        placeholder={
                          isReady
                            ? "Select a voice profile..."
                            : "Loading voices..."
                        }
                      />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl p-1">
                      {voices?.map((voice) => {
                        const isNew =
                          Date.now() - voice._creationTime <
                          7 * 24 * 60 * 60 * 1000;
                        const val = voice.inworldVoiceId;
                        if (!val) return null;
                        return (
                          <SelectItem
                            key={voice._id}
                            value={val}
                            className="rounded-lg cursor-pointer px-3 py-2"
                          >
                            <div className="flex items-center justify-between w-full gap-3">
                              <span className="truncate font-medium">
                                {voice.displayName}
                              </span>
                              <div className="flex items-center gap-1.5 shrink-0">
                                {isNew && (
                                  <Badge className="text-[10px] px-2 py-0 bg-primary text-primary-foreground border-none font-medium rounded-md">
                                    New
                                  </Badge>
                                )}
                                {voice.langCode && (
                                  <span className="text-[11px] text-muted-foreground font-mono">
                                    {voice.langCode}
                                  </span>
                                )}
                              </div>
                            </div>
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                )}
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-medium text-foreground">
                  Model
                </Label>
                <Select
                  value={model}
                  onValueChange={(value) => setModel(value)}
                >
                  <SelectTrigger className="w-full bg-secondary/75 border-0 h-11 rounded-xl text-sm px-3.5 shadow-none">
                    <SelectValue placeholder="Select model..." />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl p-1">
                    {MODEL_OPTIONS.map((opt) => (
                      <SelectItem
                        key={opt.value}
                        value={opt.value}
                        className="rounded-lg cursor-pointer py-2"
                      >
                        <div className="flex flex-col text-left">
                          <span className="font-mono text-xs font-medium">
                            {opt.label}
                          </span>
                          <span className="text-[11px] text-muted-foreground">
                            {opt.note}
                          </span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label className="text-xs font-medium text-foreground">
                    Delivery
                  </Label>
                  <Select
                    value={deliveryMode}
                    onValueChange={(v) => setDeliveryMode(v as DeliveryMode)}
                  >
                    <SelectTrigger className="w-full bg-secondary/75 border-0 h-10 rounded-xl text-xs font-medium px-3 shadow-none">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl">
                      {DELIVERY_OPTIONS.map((opt) => (
                        <SelectItem
                          key={opt.value}
                          value={opt.value}
                          className="rounded-lg text-xs"
                        >
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label className="text-xs font-medium text-foreground">
                    Format
                  </Label>
                  <Select
                    value={encoding}
                    onValueChange={(v) => setEncoding(v as AudioEncoding)}
                  >
                    <SelectTrigger className="w-full bg-secondary/75 border-0 h-10 rounded-xl text-xs font-medium px-3 shadow-none">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl">
                      {ENCODING_OPTIONS.map((opt) => (
                        <SelectItem
                          key={opt.value}
                          value={opt.value}
                          className="rounded-lg text-xs"
                        >
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="bento-row p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                    <GaugeIcon className="size-3.5 text-muted-foreground" />
                    Speaking rate
                  </div>
                  <span className="rounded-lg bg-card border border-border px-2 py-0.5 text-[11px] font-mono font-medium text-foreground tabular-nums">
                    {speakingRate[0].toFixed(1)}x
                  </span>
                </div>
                <Slider
                  value={speakingRate}
                  onValueChange={setSpeakingRate}
                  min={0.5}
                  max={1.5}
                  step={0.1}
                  className="cursor-pointer py-1.5"
                />
              </div>

              <div className="bento-row p-3.5 flex items-center justify-between gap-3">
                <div>
                  <Label
                    htmlFor="normalize-text"
                    className="text-xs font-medium text-foreground cursor-pointer"
                  >
                    Text normalization
                  </Label>
                  <p className="text-[11px] text-muted-foreground">
                    Expand numbers, dates, and symbols
                  </p>
                </div>
                <Switch
                  id="normalize-text"
                  checked={normalizeText}
                  onCheckedChange={setNormalizeText}
                />
              </div>

              <div className="bento-row p-3.5 flex items-center justify-between gap-3">
                <div>
                  <Label
                    htmlFor="enhance-audio"
                    className="text-xs font-medium text-foreground cursor-pointer"
                  >
                    Denoise output
                  </Label>
                  <p className="text-[11px] text-muted-foreground">
                    Clean background artifacts
                  </p>
                </div>
                <Switch
                  id="enhance-audio"
                  checked={enhanceGeneration}
                  onCheckedChange={setEnhanceGeneration}
                />
              </div>
            </div>
          </aside>
        </div>

        {/* Full-Width Generation History */}
        <section className="bento-card p-5 sm:p-6 min-w-0 overflow-hidden">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <span className="flex size-8 items-center justify-center rounded-xl bg-secondary text-foreground">
                <ClockCounterClockwiseIcon weight="bold" className="size-4" />
              </span>
              <h2 className="font-serif font-normal text-lg tracking-[-0.02em] text-foreground">
                Generation history
              </h2>
            </div>
            {userGenerations && userGenerations.length > 0 && (
              <span className="rounded-xl bg-secondary px-3 py-1 font-mono text-xs font-medium text-muted-foreground tabular-nums">
                {userGenerations.length} clips
              </span>
            )}
          </div>

          {!userGenerations || userGenerations.length === 0 ? (
            <div className="bento-row flex flex-col items-center justify-center py-12 px-4 text-center">
              <div className="size-11 bg-card border border-border rounded-xl flex items-center justify-center mb-3">
                <MicrophoneStageIcon className="size-5 text-muted-foreground" />
              </div>
              <p className="text-sm font-medium text-foreground">
                No audio generations yet
              </p>
              <p className="text-xs text-muted-foreground mt-1 max-w-xs leading-relaxed">
                Synthesize text above to start building your track history.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[440px] overflow-y-auto pr-1">
              {userGenerations.map((generation) => {
                const date = new Date(generation._creationTime);
                const isToday =
                  new Date().toDateString() === date.toDateString();
                const timeString = date.toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                });
                const dateString = isToday
                  ? `Today, ${timeString}`
                  : `${date.toLocaleDateString()} at ${timeString}`;

                const voice = voices?.find(
                  (v) => v.inworldVoiceId === generation.inworldVoiceId,
                );
                const voiceName =
                  voice?.displayName ||
                  generation.inworldVoiceId ||
                  "System Voice";
                const isActive = playingId === generation._id;
                const ext = generation.format?.toLowerCase() || "mp3";

                return (
                  <div
                    key={generation._id}
                    className={`bento-row relative overflow-hidden px-4 py-3.5 flex items-center justify-between gap-4 ${
                      isActive ? "ring-1 ring-[var(--sky-accent)]/35" : ""
                    }`}
                  >
                    <div className="flex items-center gap-3.5 flex-1 min-w-0">
                      <button
                        type="button"
                        aria-label={isActive ? "Pause audio" : "Play audio"}
                        className={`flex size-9 shrink-0 items-center justify-center rounded-xl transition-all active:scale-95 cursor-pointer ${
                          isActive
                            ? "bg-primary text-primary-foreground"
                            : "bg-card border border-border text-foreground hover:bg-primary hover:text-primary-foreground hover:border-primary"
                        }`}
                        onClick={() => {
                          const audio = document.getElementById(
                            `audio-${generation._id}`,
                          ) as HTMLAudioElement | null;
                          if (audio) {
                            if (audio.paused) {
                              document
                                .querySelectorAll("audio")
                                .forEach((a) => {
                                  if (a.id !== `audio-${generation._id}`) {
                                    a.pause();
                                  }
                                });
                              void audio.play().catch(() => {
                                toast.error("Could not play this audio clip.");
                              });
                              trigger("success");
                            } else {
                              audio.pause();
                            }
                          }
                        }}
                      >
                        {isActive ? (
                          <PauseIcon weight="fill" className="size-3.5" />
                        ) : (
                          <PlayIcon weight="fill" className="size-3.5 ml-0.5" />
                        )}
                      </button>

                      <audio
                        id={`audio-${generation._id}`}
                        src={generation.audioUrl}
                        preload="none"
                        className="hidden"
                        onPlay={() => setPlayingId(generation._id)}
                        onPause={() =>
                          setPlayingId((current) =>
                            current === generation._id ? null : current,
                          )
                        }
                        onEnded={() =>
                          setPlayingId((current) =>
                            current === generation._id ? null : current,
                          )
                        }
                      >
                        <track kind="captions" />
                      </audio>

                      <div className="flex flex-col min-w-0 flex-1 gap-1">
                        <p className="text-[13.5px] font-medium text-foreground truncate">
                          {generation.prompt}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                          <span className="text-[var(--sky-accent)] font-medium">
                            @{voiceName}
                          </span>
                          <span className="rounded-md bg-card border border-border px-1.5 py-0.5 font-mono text-[10px] uppercase">
                            {ext}
                          </span>
                          {generation.model && (
                            <span className="hidden sm:inline font-mono text-[10.5px]">
                              {generation.model}
                            </span>
                          )}
                          <span className="text-[11px] font-mono tabular-nums">
                            {dateString}
                          </span>
                        </div>
                      </div>
                    </div>

                    {isActive && (
                      <div
                        aria-hidden="true"
                        className="absolute inset-x-0 bottom-0 h-[2.5px] bg-border overflow-hidden pointer-events-none"
                      >
                        <div
                          className="h-full bg-[var(--sky-accent)] origin-left transition-transform duration-75 ease-linear"
                          style={{
                            transform: `scaleX(${Math.max(0.02, playingProgress)})`,
                          }}
                        />
                      </div>
                    )}

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        aria-label="Download audio"
                        disabled={
                          downloadingId === generation._id ||
                          !generation.audioUrl
                        }
                        className="flex size-8 items-center justify-center rounded-lg bg-card border border-border text-muted-foreground hover:text-foreground transition-colors disabled:opacity-40 cursor-pointer"
                        onClick={async () => {
                          if (!generation.audioUrl) return;
                          try {
                            setDownloadingId(generation._id);
                            const response = await fetch(generation.audioUrl);
                            if (!response.ok) {
                              throw new Error("Download failed");
                            }
                            const blob = await response.blob();
                            const url = window.URL.createObjectURL(blob);
                            const a = document.createElement("a");
                            a.style.display = "none";
                            a.href = url;
                            a.download = `resonance-${generation._id}.${ext}`;
                            document.body.appendChild(a);
                            a.click();
                            a.remove();
                            window.URL.revokeObjectURL(url);
                            trigger("success");
                          } catch (error) {
                            console.error("Download failed:", error);
                            toast.error("Could not download audio file");
                          } finally {
                            setDownloadingId(null);
                          }
                        }}
                      >
                        {downloadingId === generation._id ? (
                          <SpinnerGapIcon className="size-3.5 animate-spin" />
                        ) : (
                          <DownloadSimpleIcon className="size-3.5" />
                        )}
                      </button>

                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button
                            type="button"
                            aria-label="More options"
                            className="flex size-8 items-center justify-center rounded-lg bg-card border border-border text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                          >
                            <DotsThreeVerticalIcon
                              weight="bold"
                              className="size-4"
                            />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent
                          align="end"
                          className="w-36 rounded-xl p-1"
                        >
                          <DropdownMenuItem
                            className="text-destructive focus:text-destructive cursor-pointer rounded-lg text-xs font-medium px-3 py-2"
                            onClick={async () => {
                              trigger("error");
                              try {
                                await deleteGeneration({
                                  generationId: generation._id,
                                });
                                toast.success("Generation deleted");
                              } catch (err) {
                                toast.error(
                                  getErrorMessage(
                                    err,
                                    "Failed to delete generation",
                                  ),
                                );
                              }
                            }}
                          >
                            <TrashIcon className="size-3.5 mr-2" />
                            Delete audio
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
