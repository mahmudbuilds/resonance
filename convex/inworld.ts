import { v } from "convex/values";
import {
  internalMutation,
  internalQuery,
  mutation,
  query,
} from "./_generated/server";

export const getCurrentUser = internalQuery({
  args: {
    tokenIdentifier: v.string(),
  },
  handler: async (ctx, { tokenIdentifier }) => {
    return await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", tokenIdentifier))
      .unique();
  },
});

/**
 * Internal atomic mutation that records a generated audio clip,
 * increments the speaker's play count (when present), and deducts credits
 * in a single database transaction.
 */
export const recordGeneration = internalMutation({
  args: {
    userId: v.optional(v.id("users")),
    inworldVoiceId: v.string(),
    prompt: v.string(),
    storageId: v.id("_storage"),
    audioUrl: v.string(),
    format: v.string(),
    isPreview: v.optional(v.boolean()),
    model: v.optional(v.string()),
    deliveryMode: v.optional(v.string()),
    speakingRate: v.optional(v.number()),
    charsUsed: v.optional(v.number()),
  },
  handler: async (
    ctx,
    {
      userId,
      inworldVoiceId,
      prompt,
      storageId,
      audioUrl,
      format,
      isPreview,
      model,
      deliveryMode,
      speakingRate,
      charsUsed,
    },
  ) => {
    const isPreviewVal = isPreview ?? false;

    if (!isPreviewVal && userId) {
      const user = await ctx.db.get(userId);
      if (!user) throw new Error("User not found");
      const cost = Math.max(0, charsUsed ?? prompt.length);
      if (user.credits < cost) {
        throw new Error(
          `Insufficient credits. This generation required ${cost} characters, but your balance is ${user.credits}.`,
        );
      }
      await ctx.db.patch(userId, { credits: user.credits - cost });
    }

    const voice = await ctx.db
      .query("voices")
      .withIndex("by_voiceID", (q) => q.eq("inworldVoiceId", inworldVoiceId))
      .first();

    if (voice) {
      await ctx.db.patch(voice._id, { playCount: (voice.playCount || 0) + 1 });
    }

    return await ctx.db.insert("generations", {
      userId,
      inworldVoiceId,
      prompt,
      storageId,
      format: format.toLowerCase(),
      audioUrl,
      isPreview: isPreviewVal,
      model,
      deliveryMode,
      speakingRate,
      charsUsed,
    });
  },
});

export const listUserGenerations = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];

    const currentUser = await ctx.db
      .query("users")
      .withIndex("by_token", (q) =>
        q.eq("tokenIdentifier", identity.tokenIdentifier),
      )
      .unique();
    if (!currentUser) return [];

    const rows = await ctx.db
      .query("generations")
      .withIndex("by_user", (q) => q.eq("userId", currentUser._id))
      .order("desc")
      .take(100);

    return await Promise.all(
      rows.map(async (row) => {
        const freshUrl = await ctx.storage.getUrl(row.storageId);
        return {
          ...row,
          audioUrl: freshUrl ?? row.audioUrl,
        };
      }),
    );
  },
});

export const deleteUserGeneration = mutation({
  args: {
    generationId: v.id("generations"),
  },
  handler: async (ctx, { generationId }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("User not authenticated");

    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) =>
        q.eq("tokenIdentifier", identity.tokenIdentifier),
      )
      .unique();
    if (!user) throw new Error("User not found");

    const generation = await ctx.db.get(generationId);
    if (!generation) throw new Error("Generation not found");
    if (generation.userId !== user._id) throw new Error("User not authorized");

    if (generation.storageId) {
      try {
        await ctx.storage.delete(generation.storageId);
      } catch {
        // Ignore missing blob so DB record can still be deleted cleanly
      }
    }
    await ctx.db.delete(generationId);
    return true;
  },
});
