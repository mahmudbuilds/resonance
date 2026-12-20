"use node";

import { v } from "convex/values";
import { internal } from "./_generated/api";
import { action, internalAction } from "./_generated/server";
import {
  cloneVoiceRest,
  DEFAULT_TTS_MODEL,
  deleteVoiceRest,
  formatInworldError,
  getCustomVoiceCapacityRest,
  getInworldApiKeys,
  InworldApiError,
  type InworldAudioEncoding,
  type InworldDeliveryMode,
  type InworldTextNormalization,
  isKeyExhaustionError,
  listVoicesRest,
  synthesizeSpeechRest,
} from "./lib/inworldApi";

const deliveryModeValidator = v.union(
  v.literal("STABLE"),
  v.literal("BALANCED"),
  v.literal("CREATIVE"),
);

const encodingValidator = v.union(
  v.literal("MP3"),
  v.literal("WAV"),
  v.literal("OGG_OPUS"),
  v.literal("FLAC"),
);

const normalizationValidator = v.union(v.literal("ON"), v.literal("OFF"));

export const listVoices = action({
  args: {},
  handler: async () => {
    const keys = getInworldApiKeys();
    if (keys.length === 0) {
      throw new Error("No Inworld API keys configured.");
    }

    for (const key of keys) {
      try {
        return await listVoicesRest(key);
      } catch (error) {
        if (isKeyExhaustionError(error)) {
          console.warn("Inworld API key out of credits, trying next key...");
          continue;
        }
        throw new Error(formatInworldError(error));
      }
    }
    throw new Error("All Inworld API keys are exhausted.");
  },
});

export const getCustomVoiceCapacity = action({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      return { usedCustomVoices: 0, maxCustomVoices: null };
    }

    const keys = getInworldApiKeys();
    if (keys.length === 0) {
      return { usedCustomVoices: 0, maxCustomVoices: null };
    }

    for (const key of keys) {
      try {
        return await getCustomVoiceCapacityRest(key);
      } catch (error) {
        if (isKeyExhaustionError(error)) continue;
        console.warn("Failed to read custom voice capacity:", error);
        return { usedCustomVoices: 0, maxCustomVoices: null };
      }
    }
    return { usedCustomVoices: 0, maxCustomVoices: null };
  },
});

export const deleteRemoteVoice = internalAction({
  args: {
    inworldVoiceId: v.optional(v.string()),
    voiceIdByKeySlot: v.optional(v.record(v.string(), v.string())),
  },
  handler: async (_ctx, { inworldVoiceId, voiceIdByKeySlot }) => {
    const keys = getInworldApiKeys();
    if (keys.length === 0) return;

    const targets: Array<{ key: string; voiceId: string }> = [];
    if (voiceIdByKeySlot) {
      for (const [slotStr, remoteId] of Object.entries(voiceIdByKeySlot)) {
        const idx = Number.parseInt(slotStr, 10);
        if (!Number.isNaN(idx) && keys[idx] && remoteId) {
          targets.push({ key: keys[idx], voiceId: remoteId });
        }
      }
    } else if (inworldVoiceId && keys[0]) {
      targets.push({ key: keys[0], voiceId: inworldVoiceId });
    }

    for (const target of targets) {
      try {
        await deleteVoiceRest(target.key, target.voiceId);
      } catch (error) {
        if (error instanceof InworldApiError && error.status === 404) {
          continue;
        }
        console.warn(
          `Could not delete remote Inworld voice ${target.voiceId}:`,
          formatInworldError(error),
        );
      }
    }
  },
});

export const generateSpeech = action({
  args: {
    text: v.string(),
    voice: v.string(),
    model: v.optional(v.string()),
    speakingRate: v.optional(v.number()),
    temperature: v.optional(v.number()),
    deliveryMode: v.optional(deliveryModeValidator),
    encoding: v.optional(encodingValidator),
    language: v.optional(v.string()),
    applyTextNormalization: v.optional(normalizationValidator),
    enhanceGeneration: v.optional(v.boolean()),
  },
  handler: async (
    ctx,
    {
      text,
      voice,
      model,
      speakingRate,
      temperature,
      deliveryMode,
      encoding,
      language,
      applyTextNormalization,
      enhanceGeneration,
    },
  ) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Please sign in to generate speech.");

    const trimmedText = text.trim();
    if (!trimmedText) throw new Error("Please enter text to synthesize.");
    if (trimmedText.length > 5000) {
      throw new Error("Scripts are limited to 5,000 characters per render.");
    }

    const user = await ctx.runQuery(internal.users.getUserByToken, {
      tokenIdentifier: identity.tokenIdentifier,
    });
    if (!user) {
      throw new Error(
        "Your account profile is still syncing. Please try again in a moment.",
      );
    }

    const requiredCredits = trimmedText.length;
    if (user.credits < requiredCredits) {
      throw new Error(
        `Insufficient credits. This script needs ${requiredCredits.toLocaleString()} characters, but your balance is ${user.credits.toLocaleString()}.`,
      );
    }

    const keys = getInworldApiKeys();
    if (keys.length === 0) {
      throw new Error("No Inworld API keys configured.");
    }

    const voiceDoc = await ctx.runQuery(internal.voice.getVoiceByInworldId, {
      inworldVoiceId: voice,
    });

    const chosenModel = model?.trim() || DEFAULT_TTS_MODEL;
    const chosenEncoding: InworldAudioEncoding = encoding ?? "MP3";
    const chosenDelivery: InworldDeliveryMode = deliveryMode ?? "BALANCED";
    const chosenNormalization: InworldTextNormalization | undefined =
      applyTextNormalization;

    for (let i = 0; i < keys.length; i++) {
      const key = keys[i];
      const keySlot = String(i);

      try {
        // Lazy auto-clone onto fallback key slots when a cloned voice has cached audio
        let effectiveVoiceId = voice;

        if (voiceDoc?.voiceIdByKeySlot) {
          const mappedId = voiceDoc.voiceIdByKeySlot[keySlot];
          if (mappedId) {
            effectiveVoiceId = mappedId;
          } else if (voiceDoc.sampleStorageId) {
            const sampleBlob = await ctx.storage.get(voiceDoc.sampleStorageId);
            if (sampleBlob) {
              const sampleBytes = new Uint8Array(
                await sampleBlob.arrayBuffer(),
              );
              const cloned = await cloneVoiceRest(key, {
                audioSample: sampleBytes,
                displayName: voiceDoc.displayName,
                langCode: voiceDoc.langCode || "EN_US",
                removeBackgroundNoise: voiceDoc.removeBackgroundNoise ?? true,
              });
              await ctx.runMutation(internal.voice.saveKeySlotVoiceId, {
                voiceDocId: voiceDoc._id,
                keySlot,
                inworldVoiceId: cloned.voiceId,
              });
              effectiveVoiceId = cloned.voiceId;
            }
          }
        }

        const result = await synthesizeSpeechRest(key, {
          text: trimmedText,
          voiceId: effectiveVoiceId,
          modelId: chosenModel,
          speakingRate: speakingRate ?? 1.0,
          temperature,
          deliveryMode: chosenDelivery,
          encoding: chosenEncoding,
          language: language || undefined,
          applyTextNormalization: chosenNormalization,
          enhanceGeneration: enhanceGeneration ?? false,
          endUserId: user._id,
        });

        const audioBlob = new Blob(
          [result.audioBytes as unknown as Uint8Array<ArrayBuffer>],
          { type: result.mimeType },
        );

        const storageId = await ctx.storage.store(audioBlob);
        const audioUrl = await ctx.storage.getUrl(storageId);

        if (!audioUrl) {
          await ctx.storage.delete(storageId);
          throw new Error("Could not generate playback URL for stored audio.");
        }

        try {
          await ctx.runMutation(internal.inworld.recordGeneration, {
            userId: user._id,
            inworldVoiceId: voice,
            prompt: trimmedText,
            storageId,
            audioUrl,
            format: result.extension,
            isPreview: false,
            model: result.modelId,
            deliveryMode: chosenModel.startsWith("inworld-tts-2")
              ? chosenDelivery
              : undefined,
            speakingRate: speakingRate ?? 1.0,
            charsUsed: requiredCredits,
          });
        } catch (dbErr) {
          await ctx.storage.delete(storageId);
          throw dbErr;
        }

        return [storageId, audioUrl] as const;
      } catch (error) {
        if (isKeyExhaustionError(error)) {
          console.warn(
            `Inworld API key slot ${i} exhausted, trying next key...`,
          );
          continue;
        }
        throw new Error(formatInworldError(error));
      }
    }

    throw new Error("All Inworld API keys are exhausted.");
  },
});

export const generatePreviewSpeeches = action({
  args: { voiceIds: v.array(v.string()) },
  handler: async (ctx, { voiceIds }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("User not authenticated");

    const keys = getInworldApiKeys();
    if (keys.length === 0) {
      throw new Error("No Inworld API keys configured.");
    }

    const previewPrompt =
      "Hi everyone! I am glad to give you a quick first look at how this voice sounds in a calm, natural studio read.";

    const results = await Promise.allSettled(
      voiceIds.map(async (voiceId) => {
        const result = await synthesizeSpeechRest(keys[0], {
          text: previewPrompt,
          voiceId,
          modelId: DEFAULT_TTS_MODEL,
          speakingRate: 1.0,
          deliveryMode: "BALANCED",
          encoding: "MP3",
        });

        const audioBlob = new Blob(
          [result.audioBytes as unknown as Uint8Array<ArrayBuffer>],
          { type: result.mimeType },
        );
        const storageId = await ctx.storage.store(audioBlob);
        const audioUrl = await ctx.storage.getUrl(storageId);

        if (audioUrl) {
          await ctx.runMutation(internal.inworld.recordGeneration, {
            inworldVoiceId: voiceId,
            prompt: previewPrompt,
            storageId,
            audioUrl,
            format: result.extension,
            isPreview: true,
            model: result.modelId,
          });
        }
        return { voiceId, audioUrl };
      }),
    );

    return results;
  },
});
