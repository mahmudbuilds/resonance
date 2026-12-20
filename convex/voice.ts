import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc } from "./_generated/dataModel";
import {
  action,
  internalMutation,
  internalQuery,
  mutation,
  type QueryCtx,
  query,
} from "./_generated/server";
import {
  getInworldApiKeys,
  isKeyExhaustionError,
  listVoicesRest,
} from "./lib/inworldApi";

async function getAuthUser(ctx: QueryCtx): Promise<Doc<"users"> | null> {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) return null;
  return await ctx.db
    .query("users")
    .withIndex("by_token", (q) =>
      q.eq("tokenIdentifier", identity.tokenIdentifier),
    )
    .unique();
}

export const seedDefaultVoices = action({
  args: {},
  handler: async (
    ctx,
  ): Promise<{ added: number; skipped: number; total: number }> => {
    const keys = getInworldApiKeys();
    if (keys.length === 0) {
      throw new Error("No Inworld API keys configured in Convex env.");
    }

    let voices = null;
    let lastError: unknown;

    for (const key of keys) {
      try {
        voices = await listVoicesRest(key);
        break;
      } catch (error) {
        if (isKeyExhaustionError(error)) {
          lastError = error;
          continue;
        }
        throw error;
      }
    }

    if (!voices) {
      throw lastError instanceof Error
        ? lastError
        : new Error("All Inworld API keys are exhausted.");
    }

    let added = 0;
    let skipped = 0;

    for (const voice of voices) {
      if (!voice.voiceId || !voice.displayName) {
        skipped += 1;
        continue;
      }
      const existing = await ctx.runQuery(internal.voice.isVoicePresent, {
        inworldVoiceId: voice.voiceId,
      });
      if (existing) {
        skipped += 1;
        continue;
      }
      await ctx.runMutation(internal.voice.addDefaultVoices, {
        displayName: voice.displayName,
        inworldVoiceId: voice.voiceId,
        description: voice.description,
        langCode: voice.langCode,
        tags: voice.tags,
      });
      added += 1;
    }

    return { added, skipped, total: voices.length };
  },
});

export const isVoicePresent = internalQuery({
  args: {
    inworldVoiceId: v.string(),
  },
  handler: async (ctx, { inworldVoiceId }) => {
    return await ctx.db
      .query("voices")
      .withIndex("by_voiceID", (q) => q.eq("inworldVoiceId", inworldVoiceId))
      .first();
  },
});

export const addDefaultVoices = internalMutation({
  args: {
    displayName: v.string(),
    inworldVoiceId: v.string(),
    description: v.optional(v.string()),
    langCode: v.optional(v.string()),
    tags: v.optional(v.array(v.string())),
  },
  handler: async (
    ctx,
    { displayName, inworldVoiceId, description, langCode, tags },
  ) => {
    return await ctx.db.insert("voices", {
      displayName,
      inworldVoiceId,
      isPublic: true,
      description,
      langCode,
      tags,
      playCount: 0,
    });
  },
});

export const getUserVoices = query({
  args: {},
  handler: async (ctx) => {
    const user = await getAuthUser(ctx);
    const publicVoices = await ctx.db
      .query("voices")
      .withIndex("by_public", (q) => q.eq("isPublic", true))
      .take(200);

    if (!user) return publicVoices;

    const userOwnedVoices = await ctx.db
      .query("voices")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .order("desc")
      .take(100);

    return [...userOwnedVoices, ...publicVoices];
  },
});

export const saveClonedVoice = internalMutation({
  args: {
    voiceId: v.string(),
    userId: v.id("users"),
    name: v.string(),
    lang_code: v.optional(v.string()),
    transcriptions: v.optional(v.array(v.string())),
    tags: v.optional(v.array(v.string())),
    description: v.optional(v.string()),
    sampleStorageId: v.optional(v.id("_storage")),
    audioMimeType: v.optional(v.string()),
    removeBackgroundNoise: v.optional(v.boolean()),
    voiceIdByKeySlot: v.optional(v.record(v.string(), v.string())),
  },
  handler: async (
    ctx,
    {
      voiceId,
      userId,
      name,
      lang_code,
      tags,
      description,
      sampleStorageId,
      audioMimeType,
      removeBackgroundNoise,
      voiceIdByKeySlot,
    },
  ) => {
    return await ctx.db.insert("voices", {
      inworldVoiceId: voiceId,
      userId,
      displayName: name,
      langCode: lang_code,
      isPublic: false,
      tags,
      description,
      sampleStorageId,
      audioMimeType,
      removeBackgroundNoise,
      voiceIdByKeySlot,
      playCount: 0,
    });
  },
});

export const getVoiceByInworldId = internalQuery({
  args: { inworldVoiceId: v.string() },
  handler: async (ctx, { inworldVoiceId }) => {
    return await ctx.db
      .query("voices")
      .withIndex("by_voiceID", (q) => q.eq("inworldVoiceId", inworldVoiceId))
      .first();
  },
});

export const saveKeySlotVoiceId = internalMutation({
  args: {
    voiceDocId: v.id("voices"),
    keySlot: v.string(),
    inworldVoiceId: v.string(),
  },
  handler: async (ctx, { voiceDocId, keySlot, inworldVoiceId }) => {
    const voice = await ctx.db.get(voiceDocId);
    if (!voice) throw new Error("Voice document not found");
    const existing = voice.voiceIdByKeySlot ?? {};
    await ctx.db.patch(voiceDocId, {
      voiceIdByKeySlot: { ...existing, [keySlot]: inworldVoiceId },
    });
  },
});

export const listClonedVoices = query({
  args: {},
  handler: async (ctx) => {
    const user = await getAuthUser(ctx);
    if (!user) return [];

    return await ctx.db
      .query("voices")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .order("desc")
      .take(100);
  },
});

export const listClonedVoice = listClonedVoices;

export const deleteClonedVoice = mutation({
  args: {
    voiceId: v.id("voices"),
  },
  handler: async (ctx, { voiceId }) => {
    const user = await getAuthUser(ctx);
    if (!user) throw new Error("User not authenticated");

    const voice = await ctx.db.get(voiceId);
    if (!voice) throw new Error("Voice not found");
    if (voice.isPublic || voice.userId !== user._id) {
      throw new Error("Unauthorized to delete this voice");
    }

    // Free cached sample audio in Convex storage
    if (voice.sampleStorageId) {
      try {
        await ctx.storage.delete(voice.sampleStorageId);
      } catch {
        // Ignore missing storage blob
      }
    }

    // Schedule remote cleanup on Inworld so custom voice limit slots are released
    await ctx.scheduler.runAfter(
      0,
      internal.inworldGenerateSpeech.deleteRemoteVoice,
      {
        inworldVoiceId: voice.inworldVoiceId,
        voiceIdByKeySlot: voice.voiceIdByKeySlot,
      },
    );

    await ctx.db.delete(voiceId);
    return true;
  },
});

export const getNumberOfGenerations = query({
  args: {},
  handler: async (ctx) => {
    const user = await getAuthUser(ctx);
    if (!user) return 0;
    const rows = await ctx.db
      .query("generations")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .take(500);
    return rows.filter((r) => !r.isPreview).length;
  },
});

export const getNumberOfUserVoices = query({
  args: {},
  handler: async (ctx) => {
    const user = await getAuthUser(ctx);
    const publicVoices = await ctx.db
      .query("voices")
      .withIndex("by_public", (q) => q.eq("isPublic", true))
      .take(500);
    if (!user) return publicVoices.length;

    const userVoices = await ctx.db
      .query("voices")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .take(200);
    return userVoices.length + publicVoices.length;
  },
});

export const getTopVoices = query({
  args: {},
  handler: async (ctx) => {
    const user = await getAuthUser(ctx);
    const topPublic = await ctx.db
      .query("voices")
      .withIndex("by_playCount_and_public", (q) => q.eq("isPublic", true))
      .order("desc")
      .take(4);

    if (!user) return topPublic;

    const topUser = await ctx.db
      .query("voices")
      .withIndex("by_plays_and_private", (q) => q.eq("userId", user._id))
      .order("desc")
      .take(1);

    const seen = new Set<string>();
    const combined: Doc<"voices">[] = [];
    for (const v of [...topPublic.slice(0, 3), ...topUser, ...topPublic]) {
      if (combined.length >= 4) break;
      if (!seen.has(v._id)) {
        seen.add(v._id);
        combined.push(v);
      }
    }
    return combined;
  },
});

export const getVoicePreview = query({
  args: { inworldVoiceId: v.string() },
  handler: async (ctx, { inworldVoiceId }) => {
    const preview = await ctx.db
      .query("generations")
      .withIndex("by_voiceID_and_isPreview", (q) =>
        q.eq("inworldVoiceId", inworldVoiceId).eq("isPreview", true),
      )
      .first();
    if (!preview) return null;
    return (await ctx.storage.getUrl(preview.storageId)) ?? preview.audioUrl;
  },
});
