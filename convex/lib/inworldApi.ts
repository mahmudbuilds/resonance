/**
 * Shared Inworld AI REST API helpers grounded in official docs.inworld.ai specifications.
 * Works in both Convex Node actions and default runtime (uses standard fetch + Uint8Array).
 */

export const INWORLD_API_BASE = "https://api.inworld.ai";
export const MAX_UNARY_TTS_CHARS = 1900; // Safe margin below the 2,000 UTF-16 code unit endpoint cap
export const MAX_CLONE_SAMPLE_BYTES = 12 * 1024 * 1024; // Official 12MB instant voice clone limit
export const DEFAULT_TTS_MODEL = "inworld-tts-2";

export type InworldDeliveryMode = "STABLE" | "BALANCED" | "CREATIVE";
export type InworldAudioEncoding = "MP3" | "WAV" | "OGG_OPUS" | "FLAC";
export type InworldTextNormalization = "ON" | "OFF";

export const AUDIO_ENCODING_META: Record<
  InworldAudioEncoding,
  { mimeType: string; extension: string }
> = {
  MP3: { mimeType: "audio/mpeg", extension: "mp3" },
  WAV: { mimeType: "audio/wav", extension: "wav" },
  OGG_OPUS: { mimeType: "audio/ogg", extension: "ogg" },
  FLAC: { mimeType: "audio/flac", extension: "flac" },
};

export function isTts2Model(modelId: string): boolean {
  return modelId.startsWith("inworld-tts-2");
}

export function getInworldApiKeys(): string[] {
  return [
    process.env.INWORLD_API_KEY,
    process.env.INWORLD_API_KEY2,
    process.env.INWORLD_API_KEY3,
  ]
    .filter(
      (key): key is string => typeof key === "string" && key.trim().length > 0,
    )
    .map((key) => key.trim());
}

export class InworldApiError extends Error {
  status: number;
  details: unknown;

  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.name = "InworldApiError";
    this.status = status;
    this.details = details;
  }
}

export function isKeyExhaustionError(error: unknown): boolean {
  if (error instanceof InworldApiError) {
    if (error.status === 402) return true;
    const msg = error.message.toLowerCase();
    return (
      msg.includes("no credits remaining") ||
      msg.includes("insufficient credits") ||
      msg.includes("quota exceeded") ||
      msg.includes("out of credits")
    );
  }
  if (typeof error === "object" && error !== null) {
    const err = error as {
      message?: unknown;
      status?: unknown;
      code?: unknown;
      response?: { status?: unknown };
    };
    const status = Number(err.status ?? err.code ?? err.response?.status ?? 0);
    if (status === 402) return true;
    const msg =
      typeof err.message === "string" ? err.message.toLowerCase() : "";
    return (
      msg.includes("no credits remaining") ||
      msg.includes("insufficient credits") ||
      msg.includes("quota exceeded") ||
      msg.includes("out of credits")
    );
  }
  return false;
}

export function formatInworldError(error: unknown): string {
  if (error instanceof InworldApiError) {
    return error.message;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return "Unexpected Inworld API error";
}

function uint8ToBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== "undefined") {
    return Buffer.from(bytes).toString("base64");
  }
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

function base64ToUint8(base64: string): Uint8Array {
  if (typeof Buffer !== "undefined") {
    return new Uint8Array(Buffer.from(base64, "base64"));
  }
  const binary = atob(base64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

export function detectAudioMimeType(bytes: Uint8Array): string {
  if (bytes.length >= 4) {
    // RIFF....WAVE
    if (
      bytes[0] === 0x52 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x46 &&
      bytes[3] === 0x46
    ) {
      return "audio/wav";
    }
    // fLaC
    if (
      bytes[0] === 0x66 &&
      bytes[1] === 0x4c &&
      bytes[2] === 0x61 &&
      bytes[3] === 0x43
    ) {
      return "audio/flac";
    }
    // OggS
    if (
      bytes[0] === 0x4f &&
      bytes[1] === 0x67 &&
      bytes[2] === 0x67 &&
      bytes[3] === 0x53
    ) {
      return "audio/ogg";
    }
    // WebM / EBML
    if (
      bytes[0] === 0x1a &&
      bytes[1] === 0x45 &&
      bytes[2] === 0xdf &&
      bytes[3] === 0xa3
    ) {
      return "audio/webm";
    }
  }
  if (bytes.length >= 3) {
    // ID3 tag (MP3)
    if (bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33) {
      return "audio/mpeg";
    }
  }
  if (bytes.length >= 2 && bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0) {
    return "audio/mpeg";
  }
  return "audio/wav";
}

function normalizeBcp47(lang?: string): string | undefined {
  if (!lang) return undefined;
  const trimmed = lang.trim();
  if (!trimmed || trimmed.toUpperCase() === "AUTO") return undefined;
  return trimmed.replace("_", "-");
}

function splitTextIntoChunks(
  text: string,
  maxChars = MAX_UNARY_TTS_CHARS,
): string[] {
  const trimmed = text.trim();
  if (trimmed.length <= maxChars) return [trimmed];

  const chunks: string[] = [];
  let remaining = trimmed;

  while (remaining.length > maxChars) {
    const windowStr = remaining.slice(0, maxChars);

    // Prefer splitting on paragraph, sentence, or whitespace boundaries
    let splitIdx = Math.max(
      windowStr.lastIndexOf("\n\n"),
      windowStr.lastIndexOf("\n"),
      windowStr.lastIndexOf(". "),
      windowStr.lastIndexOf("! "),
      windowStr.lastIndexOf("? "),
      windowStr.lastIndexOf("; "),
    );

    if (splitIdx < maxChars * 0.4) {
      splitIdx = windowStr.lastIndexOf(" ");
    }

    if (splitIdx < maxChars * 0.2) {
      splitIdx = maxChars;
    } else if (
      windowStr[splitIdx] === "." ||
      windowStr[splitIdx] === "!" ||
      windowStr[splitIdx] === "?" ||
      windowStr[splitIdx] === ";"
    ) {
      splitIdx += 1;
    }

    const piece = remaining.slice(0, splitIdx).trim();
    if (piece.length > 0) chunks.push(piece);
    remaining = remaining.slice(splitIdx).trim();
  }

  if (remaining.length > 0) chunks.push(remaining);
  return chunks;
}

function concatenateWavChunks(chunks: Uint8Array[]): Uint8Array {
  if (chunks.length === 1) return chunks[0];
  const headerSize = 44;
  const first = chunks[0];
  if (first.length < headerSize) return concatenateRawBytes(chunks);

  const pcmParts: Uint8Array[] = [];
  let totalDataLength = 0;

  for (const chunk of chunks) {
    const isRiff =
      chunk.length >= headerSize &&
      chunk[0] === 0x52 &&
      chunk[1] === 0x49 &&
      chunk[2] === 0x46 &&
      chunk[3] === 0x46;
    const pcm = isRiff ? chunk.subarray(headerSize) : chunk;
    pcmParts.push(pcm);
    totalDataLength += pcm.length;
  }

  const out = new Uint8Array(headerSize + totalDataLength);
  out.set(first.subarray(0, headerSize), 0);

  const view = new DataView(out.buffer, out.byteOffset, out.byteLength);
  view.setUint32(4, 36 + totalDataLength, true);
  view.setUint32(40, totalDataLength, true);

  let offset = headerSize;
  for (const part of pcmParts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

function concatenateRawBytes(chunks: Uint8Array[]): Uint8Array {
  if (chunks.length === 1) return chunks[0];
  const total = chunks.reduce((sum, c) => sum + c.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}

async function fetchInworldJson(
  url: string,
  init: RequestInit,
  timeoutMs: number,
  maxRetries = 2,
): Promise<Record<string, unknown>> {
  let lastError: unknown;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    if (attempt > 0) {
      const delayMs = Math.min(1000 * 2 ** (attempt - 1), 8000);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, { ...init, signal: controller.signal });
      clearTimeout(timer);

      if (response.ok) {
        if (response.status === 204) return {};
        const text = await response.text();
        return text ? (JSON.parse(text) as Record<string, unknown>) : {};
      }

      let errorMessage = `Inworld API error (${response.status} ${response.statusText})`;
      let details: unknown;
      try {
        const body = (await response.json()) as {
          message?: string;
          error?: { message?: string } | string;
        };
        details = body;
        if (typeof body.message === "string" && body.message.trim()) {
          errorMessage = body.message;
        } else if (typeof body.error === "string" && body.error.trim()) {
          errorMessage = body.error;
        } else if (
          typeof body.error === "object" &&
          body.error !== null &&
          typeof body.error.message === "string"
        ) {
          errorMessage = body.error.message;
        }
      } catch {
        // Response body was not JSON
      }

      const apiError = new InworldApiError(
        errorMessage,
        response.status,
        details,
      );

      // Retry transient 429/5xx errors
      if (
        (response.status === 429 || response.status >= 500) &&
        attempt < maxRetries
      ) {
        lastError = apiError;
        continue;
      }
      throw apiError;
    } catch (error) {
      clearTimeout(timer);
      if (error instanceof InworldApiError) {
        throw error;
      }
      lastError = error;
      if (
        error instanceof Error &&
        error.name === "AbortError" &&
        attempt >= maxRetries
      ) {
        throw new Error(`Inworld API request timed out after ${timeoutMs}ms`);
      }
      if (attempt >= maxRetries) {
        throw error;
      }
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("Inworld API request failed");
}

export interface SynthesizeParams {
  text: string;
  voiceId: string;
  modelId?: string;
  speakingRate?: number;
  temperature?: number;
  deliveryMode?: InworldDeliveryMode;
  encoding?: InworldAudioEncoding;
  language?: string;
  applyTextNormalization?: InworldTextNormalization;
  enhanceGeneration?: boolean;
  endUserId?: string;
}

export interface SynthesizeResult {
  audioBytes: Uint8Array;
  encoding: InworldAudioEncoding;
  mimeType: string;
  extension: string;
  processedCharacters: number;
  modelId: string;
}

export async function synthesizeSpeechRest(
  apiKey: string,
  params: SynthesizeParams,
): Promise<SynthesizeResult> {
  const modelId = params.modelId || DEFAULT_TTS_MODEL;
  const encoding: InworldAudioEncoding = params.encoding || "MP3";
  const meta = AUDIO_ENCODING_META[encoding];
  const chunks = splitTextIntoChunks(params.text);
  const language = normalizeBcp47(params.language);
  const speakingRate = Math.min(1.5, Math.max(0.5, params.speakingRate ?? 1.0));

  const audioParts: Uint8Array[] = [];
  let totalProcessedChars = 0;

  for (const chunkText of chunks) {
    const body: Record<string, unknown> = {
      text: chunkText,
      voiceId: params.voiceId,
      modelId,
      audioConfig: {
        audioEncoding: encoding,
        speakingRate,
        sampleRateHertz: 48000,
      },
    };

    if (isTts2Model(modelId)) {
      // Per docs.inworld.ai: temperature is ignored on inworld-tts-2; use deliveryMode instead
      body.deliveryMode = params.deliveryMode || "BALANCED";
    } else if (
      typeof params.temperature === "number" &&
      params.temperature > 0
    ) {
      body.temperature = Math.min(2, params.temperature);
    }

    if (language) {
      body.language = language;
    }

    if (params.applyTextNormalization) {
      body.applyTextNormalization = params.applyTextNormalization;
    }

    if (typeof params.enhanceGeneration === "boolean") {
      body.enhanceGeneration = params.enhanceGeneration;
    }

    if (params.endUserId) {
      // Stable opaque ASCII ID (<=256 chars) for Inworld usage attribution
      body.user = params.endUserId.slice(0, 256);
    }

    const json = await fetchInworldJson(
      `${INWORLD_API_BASE}/tts/v1/voice`,
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      },
      90_000,
    );

    const audioContent = json.audioContent;
    if (typeof audioContent !== "string" || audioContent.length === 0) {
      throw new InworldApiError(
        "Inworld TTS returned an empty audio response.",
        502,
        json,
      );
    }

    audioParts.push(base64ToUint8(audioContent));
    const usage = json.usage as
      | { processedCharactersCount?: number }
      | undefined;
    totalProcessedChars +=
      typeof usage?.processedCharactersCount === "number"
        ? usage.processedCharactersCount
        : chunkText.length;
  }

  const audioBytes =
    encoding === "WAV"
      ? concatenateWavChunks(audioParts)
      : concatenateRawBytes(audioParts);

  return {
    audioBytes,
    encoding,
    mimeType: meta.mimeType,
    extension: meta.extension,
    processedCharacters: totalProcessedChars,
    modelId,
  };
}

export interface InworldVoiceRecord {
  voiceId: string;
  displayName: string;
  langCode?: string;
  description?: string;
  tags?: string[];
  source?: string;
}

export async function listVoicesRest(
  apiKey: string,
  lang?: string | string[],
): Promise<InworldVoiceRecord[]> {
  const url = new URL(`${INWORLD_API_BASE}/voices/v1/voices`);
  if (lang) {
    const arr = Array.isArray(lang) ? lang : [lang];
    for (const item of arr) {
      url.searchParams.append("languages", item);
    }
  }

  const json = await fetchInworldJson(
    url.toString(),
    {
      method: "GET",
      headers: { Authorization: `Basic ${apiKey}` },
    },
    30_000,
  );

  if (!Array.isArray(json.voices)) {
    throw new InworldApiError(
      'Unexpected Inworld voices response: missing "voices" array.',
      502,
      json,
    );
  }

  return json.voices as InworldVoiceRecord[];
}

export interface CloneVoiceRestParams {
  audioSample: Uint8Array;
  displayName: string;
  langCode?: string;
  transcriptions?: string[];
  description?: string;
  tags?: string[];
  removeBackgroundNoise?: boolean;
}

export async function cloneVoiceRest(
  apiKey: string,
  params: CloneVoiceRestParams,
): Promise<{ voiceId: string; raw: Record<string, unknown> }> {
  const sampleObj: Record<string, string> = {
    audioData: uint8ToBase64(params.audioSample),
  };
  if (params.transcriptions?.[0]) {
    sampleObj.transcription = params.transcriptions[0];
  }

  const body: Record<string, unknown> = {
    displayName: params.displayName.trim(),
    langCode: params.langCode || "EN_US",
    voiceSamples: [sampleObj],
  };

  if (params.description?.trim()) {
    body.description = params.description.trim();
  }
  if (params.tags?.length) {
    const cleanedTags = params.tags.map((t) => t.trim()).filter(Boolean);
    if (cleanedTags.length > 0) body.tags = cleanedTags;
  }
  if (params.removeBackgroundNoise !== false) {
    body.audioProcessingConfig = { removeBackgroundNoise: true };
  }

  const json = await fetchInworldJson(
    `${INWORLD_API_BASE}/voices/v1/voices:clone`,
    {
      method: "POST",
      headers: {
        Authorization: `Basic ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    },
    300_000,
    1,
  );

  const voiceObj = json.voice as
    | { voiceId?: string; id?: string; name?: string }
    | undefined;
  const voiceId =
    voiceObj?.voiceId ??
    voiceObj?.id ??
    voiceObj?.name ??
    (typeof json.voiceId === "string" ? json.voiceId : undefined) ??
    (typeof json.id === "string" ? json.id : undefined) ??
    (typeof json.name === "string" ? json.name : undefined);

  if (!voiceId) {
    throw new InworldApiError(
      "Inworld cloned the voice but did not return a voice identifier.",
      502,
      json,
    );
  }

  return { voiceId, raw: json };
}

export async function deleteVoiceRest(
  apiKey: string,
  voiceId: string,
): Promise<void> {
  await fetchInworldJson(
    `${INWORLD_API_BASE}/voices/v1/voices/${encodeURIComponent(voiceId)}`,
    {
      method: "DELETE",
      headers: { Authorization: `Basic ${apiKey}` },
    },
    30_000,
    1,
  );
}

export async function getCustomVoiceCapacityRest(apiKey: string): Promise<{
  usedCustomVoices: number;
  maxCustomVoices: number | null;
}> {
  const json = await fetchInworldJson(
    `${INWORLD_API_BASE}/voices/v1/voices:customVoiceCapacity`,
    {
      method: "GET",
      headers: { Authorization: `Basic ${apiKey}` },
    },
    20_000,
    1,
  );

  return {
    usedCustomVoices:
      typeof json.usedCustomVoices === "number" ? json.usedCustomVoices : 0,
    maxCustomVoices:
      typeof json.maxCustomVoices === "number" ? json.maxCustomVoices : null,
  };
}
