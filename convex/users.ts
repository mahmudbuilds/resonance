import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import {
  internalMutation,
  internalQuery,
  mutation,
  query,
} from "./_generated/server";

const STARTER_CREDITS = 5000;

export const storeUser = mutation({
  args: {},
  handler: async (ctx): Promise<Id<"users"> | null> => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;

    const existing = await ctx.db
      .query("users")
      .withIndex("by_token", (q) =>
        q.eq("tokenIdentifier", identity.tokenIdentifier),
      )
      .unique();

    if (existing) {
      return existing._id;
    }

    return await ctx.db.insert("users", {
      name: identity.name ?? identity.nickname ?? "Creator",
      email: identity.email ?? undefined,
      tokenIdentifier: identity.tokenIdentifier,
      credits: STARTER_CREDITS,
      systemUpdates: true,
      usageAlerts: true,
      securityLogs: true,
      useHaptics: false,
    });
  },
});

export const getUserByToken = internalQuery({
  args: { tokenIdentifier: v.string() },
  handler: async (ctx, { tokenIdentifier }) => {
    return await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", tokenIdentifier))
      .unique();
  },
});

export const deductCredits = internalMutation({
  args: {
    userId: v.id("users"),
    amount: v.number(),
  },
  handler: async (ctx, { userId, amount }) => {
    if (amount < 0) throw new Error("Credit deduction cannot be negative");
    const user = await ctx.db.get(userId);
    if (!user) throw new Error("User not found");
    if (user.credits < amount) {
      throw new Error(
        `Insufficient credits. You need ${amount} characters, but only have ${user.credits}.`,
      );
    }
    const remaining = user.credits - amount;
    await ctx.db.patch(userId, { credits: remaining });
    return remaining;
  },
});

export const getCurrentUser = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;
    return await ctx.db
      .query("users")
      .withIndex("by_token", (q) =>
        q.eq("tokenIdentifier", identity.tokenIdentifier),
      )
      .unique();
  },
});

export const updateUser = mutation({
  args: {
    name: v.optional(v.string()),
    email: v.optional(v.string()),
    systemUpdates: v.optional(v.boolean()),
    usageAlerts: v.optional(v.boolean()),
    securityLogs: v.optional(v.boolean()),
    useHaptics: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Unauthorized");

    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) =>
        q.eq("tokenIdentifier", identity.tokenIdentifier),
      )
      .unique();

    if (!user) throw new Error("User not found");

    const patchData: {
      name?: string;
      email?: string;
      systemUpdates?: boolean;
      usageAlerts?: boolean;
      securityLogs?: boolean;
      useHaptics?: boolean;
    } = {};

    if (args.name !== undefined) patchData.name = args.name;
    if (args.email !== undefined) patchData.email = args.email;
    if (args.systemUpdates !== undefined)
      patchData.systemUpdates = args.systemUpdates;
    if (args.usageAlerts !== undefined)
      patchData.usageAlerts = args.usageAlerts;
    if (args.securityLogs !== undefined)
      patchData.securityLogs = args.securityLogs;
    if (args.useHaptics !== undefined) patchData.useHaptics = args.useHaptics;

    await ctx.db.patch(user._id, patchData);
    return { success: true };
  },
});

export const decommissionAccount = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Unauthorized");

    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) =>
        q.eq("tokenIdentifier", identity.tokenIdentifier),
      )
      .unique();

    if (!user) throw new Error("User not found");

    // 1. Delete user generation records and their stored audio blobs
    const generations = await ctx.db
      .query("generations")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .take(500);

    for (const gen of generations) {
      try {
        await ctx.storage.delete(gen.storageId);
      } catch {
        // Ignore already-removed storage objects
      }
      await ctx.db.delete(gen._id);
    }

    // 2. Delete user-owned cloned voices, cached sample audio, and schedule Inworld cleanup
    const voices = await ctx.db
      .query("voices")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .take(200);

    for (const voice of voices) {
      if (voice.sampleStorageId) {
        try {
          await ctx.storage.delete(voice.sampleStorageId);
        } catch {
          // Ignore already-removed storage objects
        }
      }

      if (!voice.isPublic) {
        await ctx.scheduler.runAfter(
          0,
          internal.inworldGenerateSpeech.deleteRemoteVoice,
          {
            inworldVoiceId: voice.inworldVoiceId,
            voiceIdByKeySlot: voice.voiceIdByKeySlot,
          },
        );
      }

      await ctx.db.delete(voice._id);
    }

    // 3. Delete the user profile document
    await ctx.db.delete(user._id);

    return { success: true };
  },
});
