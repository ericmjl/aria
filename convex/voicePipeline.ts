"use node";

import { v } from "convex/values";
import { action } from "./_generated/server";
import { api, internal } from "./_generated/api";
import { Id } from "./_generated/dataModel";

const GROQ_ARTIFACTS_MODEL = "openai/gpt-oss-120b";

/** True if title is missing or looks like a datetime (e.g. "3/6/2026, 10:53:42 PM") and should be backfilled. */
function shouldBackfillTitle(title: string | undefined): boolean {
  const t = title?.trim();
  if (!t) return true;
  // Match locale-style dates (e.g. 3/6/2026, 10:53:42 PM) or ISO-style (2026-03-06 22:53:42)
  return /^\d{1,4}[\/\-]\d{1,2}[\/\-]\d{2,4}([,\s]+\d{1,2}:\d{2}(:\d{2})?(\s*[AP]M)?)?$/i.test(t) ||
    /^\d{2,4}[\/\-]\d{1,2}[\/\-]\d{1,2}[T\s]\d{1,2}:\d{2}/.test(t);
}

// @spec PIPE-BE-001 through PIPE-BE-013
export const runVoicePipeline = action({
  args: { recordingId: v.id("recordings") },
  handler: async (ctx, args) => {
    const recording = await ctx.runQuery(api.recordings.getRecordingById, {
      recordingId: args.recordingId,
    });
    if (!recording) throw new Error("Recording not found");

    const audioUrl = await ctx.storage.getUrl(recording.audioStorageId);
    if (!audioUrl) throw new Error("Audio blob not found");

    const groqApiKey = process.env.GROQ_API_KEY;
    if (!groqApiKey) {
      await ctx.runMutation(api.recordings.updateRecordingPipeline, {
        recordingId: args.recordingId,
        status: "failed",
        errorMessage: "Missing GROQ_API_KEY (set with: npx convex env set GROQ_API_KEY \"your-key\")",
      });
      return;
    }

    try {
      await ctx.runMutation(api.recordings.updateRecordingPipeline, {
        recordingId: args.recordingId,
        status: "transcribing",
      });

      const transcript = await transcribeWithGroq(audioUrl, groqApiKey);
      if (!transcript.segments?.length) {
        await ctx.runMutation(api.recordings.updateRecordingPipeline, {
          recordingId: args.recordingId,
          status: "failed",
          errorMessage: "No transcript segments returned",
        });
        return;
      }

      await ctx.runMutation(api.recordings.updateRecordingPipeline, {
        recordingId: args.recordingId,
        status: "transcribed",
        transcriptSegments: transcript.segments,
      });

      await ctx.runMutation(api.recordings.updateRecordingPipeline, {
        recordingId: args.recordingId,
        status: "post_processing",
      });

      const result = await getArtifactsFromGroq(transcript.text, groqApiKey);

      await ctx.runMutation(api.recordings.updateRecordingPipeline, {
        recordingId: args.recordingId,
        status: "ready",
        transcriptSegments: transcript.segments,
        title: result?.title,
        artifacts: result ? { summary: result.summary, keyPoints: result.keyPoints, actionItems: result.actionItems } : undefined,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      await ctx.runMutation(api.recordings.updateRecordingPipeline, {
        recordingId: args.recordingId,
        status: "failed",
        errorMessage: message,
      });
    }
  },
});

/**
 * Groq Whisper: plain REST transcription (no diarization; single speaker segments).
 * Audio at audioUrl is expected to be WebM (from our recorder); Groq supports webm and it keeps file size small.
 */
async function transcribeWithGroq(
  audioUrl: string,
  apiKey: string
): Promise<{ text: string; segments: { speakerId: string; text: string }[] }> {
  const form = new FormData();
  form.append("url", audioUrl);
  form.append("model", "whisper-large-v3-turbo");
  form.append("response_format", "verbose_json");
  form.append("timestamp_granularities[]", "segment");

  const response = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
    },
    body: form,
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Groq transcription error: ${response.status} ${text}`);
  }

  const data = (await response.json()) as {
    text?: string;
    segments?: Array<{ text: string }>;
  };

  const text = (data.text ?? "").trim();
  const segments: { speakerId: string; text: string }[] = [];
  if (data.segments?.length) {
    for (const seg of data.segments) {
      const t = (seg.text ?? "").trim();
      if (t) segments.push({ speakerId: "speaker_0", text: t });
    }
  }
  if (segments.length === 0 && text) {
    segments.push({ speakerId: "speaker_0", text });
  }

  return { text, segments };
}

async function getArtifactsFromGroq(
  transcriptText: string,
  apiKey: string
): Promise<{ title: string; summary: string; keyPoints: string[]; actionItems: string[] } | null> {
  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: GROQ_ARTIFACTS_MODEL,
      messages: [
        {
          role: "user",
          content: `Given this transcript, respond with a JSON object only (no markdown) with keys: "title" (short phrase, 3-8 words, capturing the main topic), "summary" (string), "keyPoints" (array of strings), "actionItems" (array of strings).\n\nTranscript:\n${transcriptText.slice(0, 12000)}`,
        },
      ],
      temperature: 0.3,
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Groq API error: ${response.status} ${text}`);
  }

  const data = (await response.json()) as { choices?: Array<{ message?: { content?: string } }> };
  const content = data.choices?.[0]?.message?.content;
  if (!content) return null;

  try {
    const parsed = JSON.parse(content.trim()) as {
      title?: string;
      summary?: string;
      keyPoints?: string[];
      actionItems?: string[];
    };
    return {
      title: (typeof parsed.title === "string" && parsed.title.trim() ? parsed.title.trim() : "") || "Untitled",
      summary: parsed.summary ?? "",
      keyPoints: Array.isArray(parsed.keyPoints) ? parsed.keyPoints : [],
      actionItems: Array.isArray(parsed.actionItems) ? parsed.actionItems : [],
    };
  } catch {
    return null;
  }
}

async function getTitleFromGroq(text: string, apiKey: string): Promise<string | null> {
  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: GROQ_ARTIFACTS_MODEL,
      messages: [
        {
          role: "user",
          content: `Summarize this in 3–8 words as a short title (no quotes, no period):\n\n${text.slice(0, 8000)}`,
        },
      ],
      temperature: 0.3,
    }),
  });
  if (!response.ok) return null;
  const data = (await response.json()) as { choices?: Array<{ message?: { content?: string } }> };
  const content = data.choices?.[0]?.message?.content?.trim();
  return content || null;
}

/** Backfill missing title from transcript or summary; call from frontend when showing a recording without a title. */
export const backfillRecordingTitle = action({
  args: { recordingId: v.id("recordings") },
  handler: async (ctx, args) => {
    const recording = await ctx.runQuery(api.recordings.getRecordingById, {
      recordingId: args.recordingId,
    });
    if (!recording || !shouldBackfillTitle(recording.title)) return;
    const textFromTranscript =
      recording.transcriptSegments?.map((s) => s.text).filter(Boolean).join(" ") || "";
    const textFromSummary = recording.artifacts?.summary ?? "";
    const source = textFromTranscript || textFromSummary;
    if (!source.trim()) return;
    const groqApiKey = process.env.GROQ_API_KEY;
    if (!groqApiKey) return;
    const title = await getTitleFromGroq(source, groqApiKey);
    if (!title) return;
    await ctx.runMutation(internal.recordings.setRecordingTitleInternal, {
      recordingId: args.recordingId,
      title,
    });
  },
});
