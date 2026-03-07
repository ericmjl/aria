import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

// @spec DATA-BE-001, DATA-BE-002, DATA-BE-003, DATA-BE-004, DATA-BE-005, DATA-BE-006
export const recordingsTable = defineTable({
  userId: v.string(),
  status: v.union(
    v.literal("uploaded"),
    v.literal("transcribing"),
    v.literal("transcribed"),
    v.literal("post_processing"),
    v.literal("ready"),
    v.literal("failed")
  ),
  audioStorageId: v.id("_storage"),
  createdAt: v.number(),
  title: v.optional(v.string()),
  durationSeconds: v.optional(v.number()),
  errorMessage: v.optional(v.string()),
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
})
  .index("by_userId", ["userId"])
  .index("by_userId_createdAt", ["userId", "createdAt"]);

export const usersTable = defineTable({
  email: v.string(),
  name: v.optional(v.string()),
}).index("by_email", ["email"]);

const schema = defineSchema({
  recordings: recordingsTable,
  users: usersTable,
});

export default schema;
