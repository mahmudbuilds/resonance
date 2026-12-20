"use client";

import {
  ArrowsClockwiseIcon,
  ClockCounterClockwiseIcon,
  DownloadSimpleIcon,
  FunnelSimpleIcon,
  GlobeHemisphereWestIcon,
  ListBulletsIcon,
  MagnifyingGlassIcon,
  MusicNotesSimpleIcon,
  PlayIcon,
  PlusIcon,
  PulseIcon,
  SpinnerGapIcon,
  SquaresFourIcon,
  TrashIcon,
} from "@phosphor-icons/react";
import { useAction, useMutation, useQuery } from "convex/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { useHaptics } from "@/components/haptics/HapticsProvider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { WaveformPlayer } from "@/components/waveform-player/WaveformPlayer";
import { api } from "../../../../convex/_generated/api";
import type { Doc, Id } from "../../../../convex/_generated/dataModel";

const NO_DESCRIPTION = "No vocal description available for this voice.";

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === "string" && error.trim()) return error;
  return fallback;
}

export default function VoicesPage() {
  const trigger = useHaptics();
  const router = useRouter();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedLocale, setSelectedLocale] = useState("all");
  const [selectedClass, setSelectedClass] = useState("all");
  const [activeTab, setActiveTab] = useState("registry");
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");
  const [isSyncing, setIsSyncing] = useState(false);
  const [downloadingId, setDownloadingId] = useState<Id<"generations"> | null>(
    null,
  );

  const voices = useQuery(api.voice.getUserVoices);
  const generations = useQuery(api.inworld.listUserGenerations);
  const seedDefaultVoices = useAction(api.voice.seedDefaultVoices);
  const deleteGeneration = useMutation(api.inworld.deleteUserGeneration);

  const voicesList: Doc<"voices">[] = voices ?? [];
  const historyList: Doc<"generations">[] = useMemo(
    () => (generations ?? []).filter((g) => !g.isPreview),
    [generations],
  );

  const availableLocales = useMemo(() => {
    const map = new Map<string, string>();
    for (const v of voicesList) {
      if (v.langCode) {
        const prefix = v.langCode.split(/[_-]/)[0].toLowerCase();
        if (prefix && !map.has(prefix)) {
          map.set(prefix, v.langCode.toUpperCase());
        }
      }
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [voicesList]);

  const voiceNameByInworldId = useMemo(() => {
    const map = new Map<string, string>();
    for (const v of voicesList) {
      if (v.inworldVoiceId) {
        map.set(v.inworldVoiceId, v.displayName || "Unnamed voice");
      }
    }
    return map;
  }, [voicesList]);

  const filteredVoices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return voicesList.filter((voice) => {
      const name = voice.displayName ?? "Unnamed voice";
      const desc = voice.description ?? "";
      const searchMatch =
        q === "" ||
        name.toLowerCase().includes(q) ||
        desc.toLowerCase().includes(q) ||
        (voice.tags?.some((t) => t.toLowerCase().includes(q)) ?? false);

      const accent = voice.langCode ?? "";
      const localeMatch =
        selectedLocale === "all" ||
        accent.toLowerCase().startsWith(selectedLocale.toLowerCase());

      const isCloned = !voice.isPublic;
      const classMatch =
        selectedClass === "all" ||
        (selectedClass === "public" && !isCloned) ||
        (selectedClass === "cloned" && isCloned);

      return searchMatch && localeMatch && classMatch;
    });
  }, [voicesList, searchQuery, selectedLocale, selectedClass]);

  const handleUseVoice = (id: string) => {
    if (typeof window !== "undefined") {
      localStorage.setItem("selectedVoice", JSON.stringify(id));
      trigger("success");
      toast.success("Voice profile loaded into Text to Speech");
      router.push("/app/text-to-speech");
    }
  };

  const handleSyncVoices = async () => {
    setIsSyncing(true);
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
      toast.error(getErrorMessage(error, "Could not sync voices"), {
        id: toastId,
      });
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <div className="min-h-full px-4 py-5 sm:px-8 sm:py-8 lg:px-10 lg:py-8">
      <div className="mx-auto max-w-[1280px] space-y-5 sm:space-y-6 animate-editorial-enter min-w-0">
        {/* Header */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <h1 className="font-serif font-normal text-[1.95rem] sm:text-[2.3rem] tracking-[-0.03em] leading-[1.08] text-foreground">
              Voice Library
            </h1>
            <p className="text-[13px] text-muted-foreground max-w-xl leading-relaxed">
              Browse studio speakers and your cloned profiles, or replay and
              export past audio generations.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:flex items-center gap-2.5 shrink-0 w-full sm:w-auto">
            <Button
              type="button"
              variant="outline"
              onClick={handleSyncVoices}
              disabled={isSyncing}
              className="rounded-xl bg-card border-border h-10 px-4 text-xs font-medium cursor-pointer justify-center"
            >
              {isSyncing ? (
                <SpinnerGapIcon className="size-3.5 mr-1.5 animate-spin" />
              ) : (
                <ArrowsClockwiseIcon className="size-3.5 mr-1.5" />
              )}
              Sync voices
            </Button>

            <Button
              asChild
              className="rounded-xl bg-primary text-primary-foreground hover:opacity-90 h-10 px-5 text-xs font-medium shrink-0 justify-center"
            >
              <Link href="/app/voice-cloning">
                <PlusIcon weight="bold" className="size-3.5 mr-1.5" />
                Clone voice
              </Link>
            </Button>
          </div>
        </header>

        {/* Tabs & View Switcher */}
        <Tabs
          value={activeTab}
          onValueChange={setActiveTab}
          className="w-full space-y-4 sm:space-y-5"
        >
          <div className="flex items-center justify-between gap-2.5">
            <TabsList className="bg-card border border-border p-1 rounded-xl h-10 sm:h-11 flex-1 sm:flex-initial">
              <TabsTrigger
                value="registry"
                className="flex-1 sm:flex-initial rounded-lg px-3 sm:px-4 h-8 text-xs font-medium data-[state=active]:bg-primary data-[state=active]:text-primary-foreground gap-1.5 sm:gap-2 transition-all"
              >
                <SquaresFourIcon className="size-3.5 shrink-0" />
                <span>Profiles</span>
                {voices && (
                  <span className="font-mono text-[11px] opacity-75">
                    {voicesList.length}
                  </span>
                )}
              </TabsTrigger>
              <TabsTrigger
                value="generations"
                className="flex-1 sm:flex-initial rounded-lg px-3 sm:px-4 h-8 text-xs font-medium data-[state=active]:bg-primary data-[state=active]:text-primary-foreground gap-1.5 sm:gap-2 transition-all"
              >
                <ClockCounterClockwiseIcon className="size-3.5 shrink-0" />
                <span>History</span>
                {historyList.length > 0 && (
                  <span className="font-mono text-[11px] opacity-75">
                    {historyList.length}
                  </span>
                )}
              </TabsTrigger>
            </TabsList>

            {activeTab === "registry" && (
              <div className="inline-flex items-center gap-1 bg-card border border-border p-1 rounded-xl shrink-0">
                <button
                  type="button"
                  aria-label="List view"
                  onClick={() => setViewMode("list")}
                  className={`flex size-8 items-center justify-center rounded-lg transition-colors cursor-pointer ${
                    viewMode === "list"
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <ListBulletsIcon className="size-4" />
                </button>
                <button
                  type="button"
                  aria-label="Grid view"
                  onClick={() => setViewMode("grid")}
                  className={`flex size-8 items-center justify-center rounded-lg transition-colors cursor-pointer ${
                    viewMode === "grid"
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <SquaresFourIcon className="size-4" />
                </button>
              </div>
            )}
          </div>

          {/* Filter Bar */}
          {activeTab === "registry" && (
            <div className="bento-card p-3 sm:p-4">
              <div className="flex flex-col lg:flex-row gap-2.5 sm:gap-3 items-stretch lg:items-center">
                <div className="relative flex-1 min-w-0">
                  <MagnifyingGlassIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
                  <Input
                    placeholder="Search voices, tags, or descriptions..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10 bg-secondary/75 border-0 h-10 rounded-xl text-sm shadow-none focus-visible:ring-1"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5 shrink-0">
                  <Select
                    value={selectedLocale}
                    onValueChange={setSelectedLocale}
                  >
                    <SelectTrigger className="w-full lg:w-[175px] bg-secondary/75 border-0 h-10 rounded-xl text-xs font-medium px-3.5 shadow-none">
                      <div className="flex items-center gap-2 truncate">
                        <GlobeHemisphereWestIcon className="size-3.5 text-muted-foreground shrink-0" />
                        <SelectValue placeholder="All locales" />
                      </div>
                    </SelectTrigger>
                    <SelectContent
                      position="popper"
                      sideOffset={6}
                      className="rounded-xl"
                    >
                      <SelectItem value="all">All locales</SelectItem>
                      {availableLocales.map(([prefix, label]) => (
                        <SelectItem key={prefix} value={prefix}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Select
                    value={selectedClass}
                    onValueChange={setSelectedClass}
                  >
                    <SelectTrigger className="w-full lg:w-[175px] bg-secondary/75 border-0 h-10 rounded-xl text-xs font-medium px-3.5 shadow-none">
                      <div className="flex items-center gap-2 truncate">
                        <FunnelSimpleIcon className="size-3.5 text-muted-foreground shrink-0" />
                        <SelectValue placeholder="All classes" />
                      </div>
                    </SelectTrigger>
                    <SelectContent
                      position="popper"
                      sideOffset={6}
                      className="rounded-xl"
                    >
                      <SelectItem value="all">All classes</SelectItem>
                      <SelectItem value="public">Public studio</SelectItem>
                      <SelectItem value="cloned">Cloned voice</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          )}

          {/* Voices Registry Tab */}
          <TabsContent value="registry" className="mt-0 outline-none">
            {voices === undefined ? (
              <div className="bento-card p-6 space-y-2.5">
                {[0, 1, 2, 3, 4].map((idx) => (
                  <div
                    key={idx}
                    className="bento-row p-4 flex items-center gap-4"
                  >
                    <Skeleton className="size-10 rounded-xl shrink-0" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-40 rounded-full" />
                      <Skeleton className="h-3 w-64 rounded-full" />
                    </div>
                    <Skeleton className="h-8 w-20 rounded-xl" />
                  </div>
                ))}
              </div>
            ) : voicesList.length === 0 ? (
              <div className="bento-card text-center py-20 px-6">
                <div className="size-12 bg-secondary rounded-xl flex items-center justify-center mx-auto mb-4">
                  <MusicNotesSimpleIcon className="size-5 text-muted-foreground" />
                </div>
                <h2 className="font-serif text-xl font-normal text-foreground mb-1.5">
                  No voice profiles found
                </h2>
                <p className="text-sm text-muted-foreground max-w-sm mx-auto leading-relaxed mb-6">
                  Sync studio speakers from Inworld or clone your own custom
                  voice to get started.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleSyncVoices}
                    disabled={isSyncing}
                    className="rounded-xl h-10 px-5 text-xs font-medium"
                  >
                    {isSyncing ? (
                      <SpinnerGapIcon className="size-3.5 mr-1.5 animate-spin" />
                    ) : (
                      <ArrowsClockwiseIcon className="size-3.5 mr-1.5" />
                    )}
                    Sync studio voices
                  </Button>
                  <Button
                    asChild
                    className="rounded-xl bg-primary text-primary-foreground hover:opacity-90 h-10 px-5 text-xs font-medium"
                  >
                    <Link href="/app/voice-cloning">
                      <PlusIcon weight="bold" className="size-3.5 mr-1.5" />
                      Clone voice
                    </Link>
                  </Button>
                </div>
              </div>
            ) : filteredVoices.length === 0 ? (
              <div className="bento-card text-center py-16 px-6 space-y-4 animate-panel-swap">
                <p className="text-sm text-muted-foreground">
                  No voices match your current search or filters.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSearchQuery("");
                    setSelectedLocale("all");
                    setSelectedClass("all");
                  }}
                  className="rounded-xl h-9 px-5 text-xs font-medium"
                >
                  Reset filters
                </Button>
              </div>
            ) : viewMode === "list" ? (
              <div
                key="list-view"
                className="bento-card p-3.5 sm:p-6 animate-panel-swap min-w-0 overflow-hidden"
              >
                <div className="hidden md:grid grid-cols-12 gap-4 px-4 pb-3 text-[11.5px] font-medium text-muted-foreground border-b border-border/70 mb-2.5">
                  <div className="col-span-4">Voice</div>
                  <div className="col-span-2">Locale</div>
                  <div className="col-span-3">Description</div>
                  <div className="col-span-1 text-right">Plays</div>
                  <div className="col-span-2 text-right">Action</div>
                </div>

                <div className="space-y-2">
                  {filteredVoices.map((voice) => {
                    const isCloned = !voice.isPublic;
                    const voiceName = voice.displayName || "Unnamed voice";
                    const description = voice.description?.trim() || null;
                    const plays = voice.playCount?.toLocaleString() ?? "0";
                    return (
                      <div
                        key={voice._id}
                        className="bento-row px-3.5 py-3 md:px-4 grid grid-cols-12 gap-x-3 gap-y-2 md:gap-4 items-center group"
                      >
                        <div className="col-span-9 md:col-span-4 flex items-center gap-3 min-w-0">
                          <div className="size-9 rounded-xl bg-card border border-border flex items-center justify-center text-xs font-semibold text-foreground shrink-0 group-hover:bg-primary group-hover:text-primary-foreground group-hover:border-primary transition-colors">
                            {voiceName[0]}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="text-[13.5px] font-medium text-foreground truncate">
                                {voiceName}
                              </span>
                              <span
                                className={`text-[10px] font-medium px-2 py-0.5 rounded-md shrink-0 ${
                                  isCloned
                                    ? "bg-primary text-primary-foreground"
                                    : "bg-card border border-border text-muted-foreground"
                                }`}
                              >
                                {isCloned ? "Cloned" : "Public"}
                              </span>
                            </div>
                            <div className="flex md:hidden items-center gap-2 text-[11px] text-muted-foreground mt-0.5 truncate">
                              <span className="font-mono text-[var(--sky-accent)] shrink-0">
                                {voice.langCode ?? "N/A"}
                              </span>
                              <span className="opacity-40">·</span>
                              <span className="tabular-nums shrink-0">
                                {plays} plays
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="hidden md:block md:col-span-2 font-mono text-xs text-[var(--sky-accent)]">
                          {voice.langCode ?? "N/A"}
                        </div>

                        <div className="hidden md:block md:col-span-3 text-xs text-muted-foreground line-clamp-1">
                          {description ?? (
                            <span className="italic">{NO_DESCRIPTION}</span>
                          )}
                        </div>

                        <div className="hidden md:block md:col-span-1 md:text-right font-mono text-xs tabular-nums text-muted-foreground">
                          {plays}
                        </div>

                        <div className="col-span-3 md:col-span-2 flex justify-end">
                          <button
                            type="button"
                            onClick={() =>
                              voice.inworldVoiceId &&
                              handleUseVoice(voice.inworldVoiceId)
                            }
                            className="rounded-lg bg-card border border-border hover:bg-primary text-foreground hover:text-primary-foreground hover:border-primary text-xs font-medium px-3 sm:px-4 h-8 transition-colors cursor-pointer whitespace-nowrap"
                          >
                            Select
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div
                key="grid-view"
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 animate-panel-swap"
              >
                {filteredVoices.map((voice) => {
                  const voiceName = voice.displayName || "Unnamed voice";
                  const isCloned = !voice.isPublic;
                  const description = voice.description?.trim() || null;
                  const mood = voice.tags?.[0] ?? "Balanced";
                  const plays = voice.playCount?.toLocaleString() ?? "0";
                  return (
                    <div
                      key={voice._id}
                      className="bento-card p-5 flex flex-col justify-between gap-4 group"
                    >
                      <div className="space-y-4">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-[10.5px] font-medium px-2.5 py-0.5 rounded-md ${
                              isCloned
                                ? "bg-primary text-primary-foreground"
                                : "bg-secondary text-muted-foreground"
                            }`}
                          >
                            {isCloned ? "Cloned voice" : "Public studio"}
                          </span>
                          <span className="font-mono text-[11px] text-[var(--sky-accent)]">
                            {voice.langCode ?? "N/A"}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="size-10 rounded-xl bg-secondary flex items-center justify-center font-semibold text-sm text-foreground shrink-0">
                              {voiceName[0]}
                            </div>
                            <h3 className="text-[15px] font-medium text-foreground truncate">
                              {voiceName}
                            </h3>
                          </div>

                          <button
                            type="button"
                            aria-label={`Use ${voiceName}`}
                            onClick={() =>
                              voice.inworldVoiceId &&
                              handleUseVoice(voice.inworldVoiceId)
                            }
                            className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground hover:opacity-90 active:scale-95 transition-all shrink-0 cursor-pointer"
                          >
                            <PlayIcon
                              weight="fill"
                              className="size-3.5 ml-0.5"
                            />
                          </button>
                        </div>

                        <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">
                          {description ?? (
                            <span className="italic">{NO_DESCRIPTION}</span>
                          )}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
                        <span className="capitalize font-medium">{mood}</span>
                        <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                          <PulseIcon className="size-3.5" />
                          {plays}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </TabsContent>

          {/* History Logs Tab */}
          <TabsContent value="generations" className="mt-0 outline-none">
            {generations === undefined ? (
              <div className="bento-card p-6 space-y-2.5">
                {[0, 1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className="bento-row p-4 flex items-center gap-4"
                  >
                    <Skeleton className="h-8 w-64 rounded-xl" />
                    <Skeleton className="h-4 flex-1 rounded-full" />
                    <Skeleton className="h-4 w-24 rounded-full" />
                  </div>
                ))}
              </div>
            ) : historyList.length === 0 ? (
              <div className="bento-card text-center py-20 px-6">
                <div className="size-12 bg-secondary rounded-xl flex items-center justify-center mx-auto mb-4">
                  <ClockCounterClockwiseIcon className="size-5 text-muted-foreground" />
                </div>
                <h2 className="font-serif text-xl font-normal text-foreground mb-1.5">
                  No history logs yet
                </h2>
                <p className="text-sm text-muted-foreground max-w-sm mx-auto leading-relaxed">
                  Generate audio in Text to Speech to see your exported tracks
                  here.
                </p>
              </div>
            ) : (
              <div className="bento-card p-4 sm:p-6 space-y-2.5 min-w-0 overflow-hidden">
                {historyList.map((g) => {
                  const voiceName =
                    voiceNameByInworldId.get(g.inworldVoiceId ?? "") ??
                    g.inworldVoiceId ??
                    "Unknown voice";
                  const ext = g.format?.toLowerCase() || "mp3";
                  return (
                    <div
                      key={g._id}
                      className="bento-row p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center gap-3.5 sm:gap-4 min-w-0"
                    >
                      <WaveformPlayer
                        url={g.audioUrl}
                        className="w-full lg:w-72 shrink-0"
                      />

                      <p className="text-[13.5px] font-medium text-foreground leading-relaxed line-clamp-2 flex-1 min-w-0">
                        {g.prompt}
                      </p>

                      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground shrink-0">
                        <span className="font-medium text-[var(--sky-accent)]">
                          @{voiceName}
                        </span>
                        <span className="font-mono text-[10.5px] uppercase font-medium px-2 py-0.5 rounded-md bg-card border border-border">
                          {ext}
                        </span>
                        <span className="font-mono text-[11px] tabular-nums">
                          {new Date(g._creationTime).toLocaleDateString()}
                        </span>

                        <button
                          type="button"
                          aria-label="Download audio"
                          disabled={downloadingId === g._id || !g.audioUrl}
                          onClick={async () => {
                            if (!g.audioUrl) return;
                            try {
                              setDownloadingId(g._id);
                              const response = await fetch(g.audioUrl);
                              if (!response.ok) throw new Error("Fetch failed");
                              const blob = await response.blob();
                              const url = window.URL.createObjectURL(blob);
                              const a = document.createElement("a");
                              a.style.display = "none";
                              a.href = url;
                              a.download = `resonance-${g._id}.${ext}`;
                              document.body.appendChild(a);
                              a.click();
                              a.remove();
                              window.URL.revokeObjectURL(url);
                              trigger("success");
                            } catch {
                              toast.error("Could not download audio file");
                            } finally {
                              setDownloadingId(null);
                            }
                          }}
                          className="flex size-8 items-center justify-center rounded-lg bg-card border border-border text-muted-foreground hover:text-foreground transition-colors cursor-pointer disabled:opacity-40"
                        >
                          {downloadingId === g._id ? (
                            <SpinnerGapIcon className="size-3.5 animate-spin" />
                          ) : (
                            <DownloadSimpleIcon className="size-3.5" />
                          )}
                        </button>

                        <button
                          type="button"
                          aria-label="Delete generation"
                          onClick={async () => {
                            trigger("error");
                            try {
                              await deleteGeneration({ generationId: g._id });
                              toast.success("Generation deleted");
                            } catch (err) {
                              toast.error(
                                getErrorMessage(
                                  err,
                                  "Could not delete generation",
                                ),
                              );
                            }
                          }}
                          className="flex size-8 items-center justify-center rounded-lg bg-card border border-border text-muted-foreground hover:text-destructive transition-colors cursor-pointer"
                        >
                          <TrashIcon className="size-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
