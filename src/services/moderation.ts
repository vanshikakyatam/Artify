import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";

const DEFAULT_BANNED_WORDS = [
  "abuse",
  "bastard",
  "bitch",
  "damn",
  "fuck",
  "nude",
  "nudes",
  "porn",
  "sex",
  "shit",
  "slut",
  "vulgar",
] as const;

const IMAGE_MODERATION_URL = import.meta.env.VITE_IMAGE_MODERATION_URL;
const IMAGE_MODERATION_API_KEY = import.meta.env.VITE_IMAGE_MODERATION_API_KEY;
const IMAGE_MAX_SIZE_BYTES = 10 * 1024 * 1024;

export class ModerationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ModerationError";
  }
}

export interface ModerationTextInput {
  title: string;
  description?: string;
  location?: string;
}

export interface ModeratedFieldInput {
  label: string;
  value?: string | null;
}

interface ImageModerationApiResponse {
  safe: boolean;
  reason?: string;
  categories?: string[];
}

let bannedWordsCache: string[] | null = null;

function getConfiguredBannedWords() {
  const configuredWords = import.meta.env.VITE_BANNED_WORDS
    ?.split(",")
    .map((word) => word.trim().toLowerCase())
    .filter(Boolean);

  return configuredWords && configuredWords.length > 0
    ? configuredWords
    : [...DEFAULT_BANNED_WORDS];
}

async function getBannedWords() {
  if (bannedWordsCache) {
    return bannedWordsCache;
  }

  const { data, error } = await supabase
    .from("moderation_banned_words")
    .select("word")
    .eq("is_active", true)
    .order("word", { ascending: true });

  if (error) {
    bannedWordsCache = getConfiguredBannedWords();
    return bannedWordsCache;
  }

  const dbWords = (data || [])
    .map((entry) => entry.word.trim().toLowerCase())
    .filter(Boolean);

  bannedWordsCache = dbWords.length > 0 ? dbWords : getConfiguredBannedWords();
  return bannedWordsCache;
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function findBlockedWord(value: string) {
  const normalizedValue = value.toLowerCase();
  const bannedWords = await getBannedWords();

  return bannedWords.find((word) => {
    const expression = new RegExp(`\\b${escapeRegExp(word)}\\b`, "i");
    return expression.test(normalizedValue);
  });
}

function fileToBase64(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new ModerationError("Unable to read the selected image."));
    reader.onload = () => {
      const result = reader.result;
      if (typeof result !== "string") {
        reject(new ModerationError("Unable to read the selected image."));
        return;
      }

      const base64 = result.split(",")[1];
      if (!base64) {
        reject(new ModerationError("Unable to process the selected image."));
        return;
      }

      resolve(base64);
    };
    reader.readAsDataURL(file);
  });
}

export async function validateTextFields(fields: ModeratedFieldInput[]) {
  for (const field of fields) {
    const value = field.value?.trim();
    if (!value) continue;

    const blockedWord = await findBlockedWord(value);
    if (blockedWord) {
      throw new ModerationError(
        `${field.label} contains inappropriate language and cannot be submitted.`,
      );
    }
  }
}

export async function validateEventText(input: ModerationTextInput) {
  await validateTextFields([
    { label: "Title", value: input.title },
    { label: "Description", value: input.description },
    { label: "Location", value: input.location },
  ]);
}

export async function moderateEventImage(file: File) {
  if (!file.type.startsWith("image/")) {
    throw new ModerationError("Please select a valid image file.");
  }

  if (file.size > IMAGE_MAX_SIZE_BYTES) {
    throw new ModerationError("Image must be less than 10MB.");
  }

  if (!IMAGE_MODERATION_URL) {
    throw new ModerationError("Image moderation is not configured for this environment.");
  }

  const imageBase64 = await fileToBase64(file);
  const response = await fetch(IMAGE_MODERATION_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(IMAGE_MODERATION_API_KEY
        ? { Authorization: `Bearer ${IMAGE_MODERATION_API_KEY}` }
        : {}),
    },
    body: JSON.stringify({
      filename: file.name,
      contentType: file.type,
      imageBase64,
    }),
  });

  if (!response.ok) {
    throw new ModerationError("Image moderation failed. Please try again.");
  }

  const result = (await response.json()) as ImageModerationApiResponse;
  if (!result.safe) {
    const reason = result.reason || "The image appears unsafe or inappropriate.";
    throw new ModerationError(reason);
  }
}

export async function moderateEventSubmission(input: ModerationTextInput, imageFile: File) {
  await validateEventText(input);
  await moderateEventImage(imageFile);
}

export async function logModerationAttempt(input: {
  userId?: string | null;
  entityType: string;
  entityId?: string | null;
  moderationTarget: string;
  status: "approved" | "rejected" | "error";
  reason?: string;
  details?: Json;
}) {
  const { error } = await supabase.from("moderation_audit_logs").insert({
    user_id: input.userId ?? null,
    entity_type: input.entityType,
    entity_id: input.entityId ?? null,
    moderation_target: input.moderationTarget,
    status: input.status,
    reason: input.reason ?? null,
    details: input.details ?? null,
  });

  if (error) {
    console.error("Failed to log moderation attempt:", error);
  }
}
