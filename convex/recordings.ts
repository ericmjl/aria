import { v } from "convex/values";
import { mutation, query, internalMutation } from "./_generated/server";
import { api } from "./_generated/api";

// When auth is disabled (testing), use this placeholder so sync and record still work.
const DEV_USER_ID = "dev-user";

function userId(ctx: { auth: { getUserIdentity: () => Promise<{ subject: string } | null> } }) {
  return ctx.auth.getUserIdentity().then((identity) => identity?.subject ?? DEV_USER_ID);
}

// @spec DATA-BE-007, DATA-BE-008
export const createRecording = mutation({
  args: {
    audioStorageId: v.id("_storage"),
    durationSeconds: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const uid = await userId(ctx);
    const recordingId = await ctx.db.insert("recordings", {
      userId: uid,
      status: "uploaded",
      audioStorageId: args.audioStorageId,
      createdAt: Date.now(),
      durationSeconds: args.durationSeconds,
    });
    await ctx.scheduler.runAfter(0, api.voicePipeline.runVoicePipeline, {
      recordingId,
    });
    return recordingId;
  },
});

// @spec DATA-BE-009
export const listRecordings = query({
  args: {},
  handler: async (ctx) => {
    const uid = await userId(ctx);
    return await ctx.db
      .query("recordings")
      .withIndex("by_userId_createdAt", (q) => q.eq("userId", uid))
      .order("desc")
      .take(100);
  },
});

// @spec DATA-BE-010, DATA-BE-011
export const getRecording = query({
  args: { recordingId: v.id("recordings") },
  handler: async (ctx, args) => {
    const uid = await userId(ctx);
    const recording = await ctx.db.get(args.recordingId);
    if (!recording || recording.userId !== uid) return null;
    return recording;
  },
});

// Internal: used by voice pipeline action only (no auth check).
export const getRecordingById = query({
  args: { recordingId: v.id("recordings") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.recordingId);
  },
});

// Internal: used by voice pipeline action
export const updateRecordingPipeline = mutation({
  args: {
    recordingId: v.id("recordings"),
    status: v.union(
      v.literal("transcribing"),
      v.literal("transcribed"),
      v.literal("post_processing"),
      v.literal("ready"),
      v.literal("failed")
    ),
    errorMessage: v.optional(v.string()),
    title: v.optional(v.string()),
    transcriptSegments: v.optional(
      v.array(
        v.object({
          speakerId: v.string(),
          text: v.string(),
          startTime: v.optional(v.number()),
          endTime: v.optional(v.number()),
        })
      )
    ),
    artifacts: v.optional(
      v.object({
        summary: v.string(),
        keyPoints: v.array(v.string()),
        actionItems: v.array(v.string()),
      })
    ),
  },
  handler: async (ctx, args) => {
    const { recordingId, ...updates } = args;
    const recording = await ctx.db.get(recordingId);
    if (!recording) throw new Error("Recording not found");
    await ctx.db.patch(recordingId, updates);
  },
});

// @spec DATA-BE-013 - generate upload URL for client
export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await userId(ctx); // ensure we have a userId (real or dev)
    return await ctx.storage.generateUploadUrl();
  },
});

// Delete a recording and its audio blob (owner only).
export const deleteRecording = mutation({
  args: { recordingId: v.id("recordings") },
  handler: async (ctx, args) => {
    const uid = await userId(ctx);
    const recording = await ctx.db.get(args.recordingId);
    if (!recording || recording.userId !== uid) throw new Error("Recording not found");
    await ctx.storage.delete(recording.audioStorageId);
    await ctx.db.delete(args.recordingId);
  },
});

// Internal: used by backfillRecordingTitle action to set title without auth.
export const setRecordingTitleInternal = internalMutation({
  args: { recordingId: v.id("recordings"), title: v.string() },
  handler: async (ctx, args) => {
    const recording = await ctx.db.get(args.recordingId);
    if (!recording) return;
    await ctx.db.patch(args.recordingId, { title: args.title });
  },
});
