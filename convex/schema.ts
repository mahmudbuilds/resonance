import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  // 1. Users & Preferences
  users: defineTable({
    name: v.optional(v.string()),
    email: v.optional(v.string()),
    tokenIdentifier: v.string(),
    credits: v.number(),
    systemUpdates: v.optional(v.boolean()),
    usageAlerts: v.optional(v.boolean()),
    securityLogs: v.optional(v.boolean()),
    useHaptics: v.optional(v.boolean()),
  }).index("by_token", ["tokenIdentifier"]),

  // 2. Studio & Cloned Voices
  voices: defineTable({
    userId: v.optional(v.id("users")),
    displayName: v.string(),
    inworldVoiceId: v.optional(v.string()),
    sampleUrl: v.optional(v.string()),
    sampleStorageId: v.optional(v.id("_storage")),
    audioMimeType: v.optional(v.string()),
    removeBackgroundNoise: v.optional(v.boolean()),
    voiceIdByKeySlot: v.optional(v.record(v.string(), v.string())),
    isPublic: v.boolean(),
    langCode: v.optional(v.string()),
    description: v.optional(v.string()),
    tags: v.optional(v.array(v.string())),
    playCount: v.optional(v.number()),
  })
    .index("by_user", ["userId"])
    .index("by_public", ["isPublic"])
    .index("by_voiceID", ["inworldVoiceId"])
    .index("by_playCount", ["playCount"])
    .index("by_playCount_and_public", ["isPublic", "playCount"])
    .index("by_plays_and_private", ["userId", "playCount"]),

  // 3. Generation History
  generations: defineTable({
    userId: v.optional(v.id("users")),
    isPreview: v.optional(v.boolean()),
    inworldVoiceId: v.string(),
    prompt: v.string(),
    storageId: v.id("_storage"),
    audioUrl: v.string(),
    format: v.string(),
    model: v.optional(v.string()),
    deliveryMode: v.optional(v.string()),
    speakingRate: v.optional(v.number()),
    charsUsed: v.optional(v.number()),
  })
    .index("by_user", ["userId"])
    .index("by_voiceID_and_isPreview", ["inworldVoiceId", "isPreview"]),
});
