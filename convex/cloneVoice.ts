"use node";

import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { action } from "./_generated/server";
import {
  cloneVoiceRest,
  detectAudioMimeType,
  formatInworldError,
  getInworldApiKeys,
  isKeyExhaustionError,
  MAX_CLONE_SAMPLE_BYTES,
} from "./lib/inworldApi";

export const cloneVoice = action({
  args: {
    name: v.string(),
    lang_code: v.optional(v.string()),
    transcriptions: v.optional(v.array(v.string())),
    audioSample: v.bytes(),
    tags: v.optional(v.array(v.string())),
    description: v.optional(v.string()),
    removeBackgroundNoise: v.optional(v.boolean()),
  },
  handler: async (
    ctx,
    {
      name,
      lang_code,
      transcriptions,
      description,
      audioSample,
      tags,
      removeBackgroundNoise,
    },
  ) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Please sign in to clone a voice.");

    const user = await ctx.runQuery(internal.users.getUserByToken, {
      tokenIdentifier: identity.tokenIdentifier,
    });
    if (!user) {
      throw new Error(
        "Your account profile is still syncing. Please try again in a moment.",
      );
    }

    const trimmedName = name.trim();
    if (!trimmedName) {
      throw new Error("Please enter a name for your voice.");
    }

    if (audioSample.byteLength === 0) {
      throw new Error("Audio sample is empty.");
    }

    if (audioSample.byteLength > MAX_CLONE_SAMPLE_BYTES) {
      throw new Error("Audio sample exceeds Inworld's 12MB upload limit.");
    }

    const keys = getInworldApiKeys();
    if (keys.length === 0) {
      throw new Error("No Inworld API keys configured.");
    }

    const sampleBytes = new Uint8Array(audioSample);
    const audioMimeType = detectAudioMimeType(sampleBytes);
    const cleanedTags = tags
      ?.map((tag) => tag.trim())
      .filter((tag) => tag.length > 0);
    const cleanDescription = description?.trim() || undefined;
    const denoise = removeBackgroundNoise ?? true;

    for (let i = 0; i < keys.length; i++) {
      const key = keys[i];
      const keySlot = String(i);

      try {
        const { voiceId } = await cloneVoiceRest(key, {
          audioSample: sampleBytes,
          displayName: trimmedName,
          langCode: lang_code || "EN_US",
          transcriptions,
          description: cleanDescription,
          tags: cleanedTags,
          removeBackgroundNoise: denoise,
        });

        let sampleStorageId: Id<"_storage"> | undefined;
        try {
          sampleStorageId = await ctx.storage.store(
            new Blob([sampleBytes], { type: audioMimeType }),
          );

          await ctx.runMutation(internal.voice.saveClonedVoice, {
            voiceId,
            userId: user._id,
            name: trimmedName,
            lang_code: lang_code || "EN_US",
            transcriptions,
            tags: cleanedTags,
            description: cleanDescription,
            sampleStorageId,
            audioMimeType,
            removeBackgroundNoise: denoise,
            voiceIdByKeySlot: { [keySlot]: voiceId },
          });
        } catch (persistErr) {
          if (sampleStorageId) {
            await ctx.storage.delete(sampleStorageId).catch(() => {});
          }
          throw persistErr;
        }

        return voiceId;
      } catch (error) {
        if (isKeyExhaustionError(error)) {
          console.warn(
            `Inworld API key slot ${i} exhausted during cloning, trying next key...`,
          );
          continue;
        }
        console.error("Inworld Clone Error:", error);
        throw new Error(`Failed to clone voice: ${formatInworldError(error)}`);
      }
    }

    throw new Error("All Inworld API keys are exhausted.");
  },
});
