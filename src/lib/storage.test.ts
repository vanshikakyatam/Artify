import { describe, expect, it } from "vitest";
import { getStoragePathFromPublicUrl } from "@/lib/storage";

describe("getStoragePathFromPublicUrl", () => {
  it("extracts the object path from a Supabase public URL", () => {
    expect(
      getStoragePathFromPublicUrl(
        "https://demo.supabase.co/storage/v1/object/public/artworks/user-1/file-name.jpg",
        "artworks",
      ),
    ).toBe("user-1/file-name.jpg");
  });

  it("returns null when the URL does not belong to the bucket", () => {
    expect(
      getStoragePathFromPublicUrl(
        "https://demo.supabase.co/storage/v1/object/public/avatars/user-1/file-name.jpg",
        "artworks",
      ),
    ).toBeNull();
  });
});
