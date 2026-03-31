import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ImagePlus, Loader2, Upload as UploadIcon, X } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Constants } from "@/integrations/supabase/types";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getStoragePathFromPublicUrl } from "@/lib/storage";
import { validateTextFields } from "@/services/moderation";

const categories = Constants.public.Enums.artwork_category;
const ARTWORKS_BUCKET = "artworks";

export default function Upload() {
  const { user, profile, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { id: artworkId } = useParams<{ id: string }>();
  const isEditing = Boolean(artworkId);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<string>("");
  const [tags, setTags] = useState("");
  const [price, setPrice] = useState("");
  const [isForSale, setIsForSale] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [existingImageUrl, setExistingImageUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [loadingArtwork, setLoadingArtwork] = useState(false);

  useEffect(() => {
    if (!isEditing || authLoading || !profile || !artworkId) return;

    void (async () => {
      setLoadingArtwork(true);
      try {
        const { data, error } = await supabase
          .from("artworks")
          .select("id, artist_id, title, description, category, tags, price, is_for_sale, image_url")
          .eq("id", artworkId)
          .single();

        if (error || !data) {
          toast.error("Artwork not found");
          navigate("/explore");
          return;
        }

        if (data.artist_id !== profile.id) {
          toast.error("You can only edit your own artwork");
          navigate(`/artwork/${artworkId}`);
          return;
        }

        setTitle(data.title || "");
        setDescription(data.description || "");
        setCategory(data.category || "");
        setTags((data.tags || []).join(", "));
        setPrice(data.price?.toString() || "");
        setIsForSale(Boolean(data.is_for_sale));
        setImagePreview(data.image_url || null);
        setExistingImageUrl(data.image_url || null);
      } catch (error) {
        console.error("Error loading artwork for editing:", error);
        toast.error("Failed to load artwork details.");
      } finally {
        setLoadingArtwork(false);
      }
    })();
  }, [artworkId, authLoading, isEditing, navigate, profile]);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      toast.error("Image must be less than 10MB");
      return;
    }

    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file");
      return;
    }

    setImageFile(file);
    const reader = new FileReader();
    reader.onloadend = () => setImagePreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  const clearImage = () => {
    setImageFile(null);
    setImagePreview(existingImageUrl);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user || !profile) {
      toast.error("You must be logged in");
      return;
    }

    if (profile.role !== "artist") {
      toast.error("Only artists can upload artworks");
      return;
    }

    if (!imageFile && !existingImageUrl) {
      toast.error("Please select an image");
      return;
    }

    if (!title.trim()) {
      toast.error("Please enter a title");
      return;
    }

    if (!category) {
      toast.error("Please select a category");
      return;
    }

    setUploading(true);

    try {
      await validateTextFields([
        { label: "Title", value: title },
        { label: "Description", value: description },
        { label: "Tags", value: tags },
      ]);

      let imageUrl = existingImageUrl;
      let uploadedFilePath: string | null = null;

      if (imageFile) {
        const fileExt = imageFile.name.split(".").pop() || "jpg";
        const safeFileName = imageFile.name
          .replace(/\.[^/.]+$/, "")
          .replace(/[^a-zA-Z0-9-_]/g, "-")
          .toLowerCase();
        const filePath = `${user.id}/${safeFileName}-${crypto.randomUUID()}.${fileExt}`;

        const { error: uploadError } = await supabase.storage
          .from(ARTWORKS_BUCKET)
          .upload(filePath, imageFile);

        if (uploadError) {
          const uploadErrorMeta = uploadError as { details?: string; hint?: string; statusCode?: string };
          console.error("Artwork image upload failed:", {
            message: uploadError.message,
            details: uploadErrorMeta.details,
            hint: uploadErrorMeta.hint,
            statusCode: uploadErrorMeta.statusCode,
            filePath,
            bucket: ARTWORKS_BUCKET,
          });
          toast.error(
            uploadError.message.includes("Bucket")
              ? "Artwork upload failed because the Supabase storage bucket is missing or misconfigured."
              : "Artwork image upload failed. Please check the file and your storage permissions, then try again.",
          );
          return;
        }

        const { data: urlData } = supabase.storage
          .from(ARTWORKS_BUCKET)
          .getPublicUrl(filePath);

        imageUrl = urlData.publicUrl;
        uploadedFilePath = filePath;
      }

      const parsedTags = tags
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean);

      const payload = {
        artist_id: profile.id,
        title: title.trim(),
        description: description.trim() || null,
        category: category as typeof categories[number],
        image_url: imageUrl,
        tags: parsedTags.length > 0 ? parsedTags : null,
        price: price ? parseFloat(price) : null,
        is_for_sale: isForSale,
      };

      if (isEditing && artworkId) {
        const { error: updateError } = await supabase
          .from("artworks")
          .update(payload)
          .eq("id", artworkId);

        if (updateError) {
          console.error("Artwork update failed:", {
            message: updateError.message,
            details: updateError.details,
            hint: updateError.hint,
            code: updateError.code,
            payload,
          });
          toast.error("Saving the updated artwork failed. Please check the form data and try again.");
          return;
        }

        if (uploadedFilePath && existingImageUrl && existingImageUrl !== imageUrl) {
          const oldPath = getStoragePathFromPublicUrl(existingImageUrl, ARTWORKS_BUCKET);
          if (oldPath) {
            const { error: cleanupError } = await supabase.storage
              .from(ARTWORKS_BUCKET)
              .remove([oldPath]);
            if (cleanupError) {
              console.error("Old artwork image cleanup failed:", cleanupError);
            }
          }
        }

        toast.success("Artwork updated successfully!");
        navigate(`/artwork/${artworkId}`);
      } else {
        const { error: insertError } = await supabase.from("artworks").insert(payload);

        if (insertError) {
          console.error("Artwork insert failed:", {
            message: insertError.message,
            details: insertError.details,
            hint: insertError.hint,
            code: insertError.code,
            payload,
          });
          toast.error(
            insertError.message.includes("row-level security")
              ? "Artwork image upload succeeded, but your account is not allowed to create artwork records yet."
              : "Artwork image upload succeeded, but saving the artwork details failed. Please check the form data and try again.",
          );
          return;
        }

        toast.success("Artwork uploaded successfully!");
        navigate("/explore");
      }
    } catch (error) {
      console.error("Error uploading artwork:", error);
      toast.error(
        isEditing
          ? "Artwork update failed before it could finish. Please try again."
          : "Artwork upload failed before it could finish. Please try again.",
      );
    } finally {
      setUploading(false);
    }
  };

  if (authLoading || loadingArtwork) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="pt-32 pb-20 text-center">
          <h1 className="text-3xl font-display font-bold mb-4">Sign In Required</h1>
          <p className="text-muted-foreground mb-6">You need to sign in to upload artwork.</p>
          <Button variant="hero" onClick={() => navigate("/login")}>
            Sign In
          </Button>
        </div>
        <Footer />
      </div>
    );
  }

  if (profile?.role !== "artist") {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="pt-32 pb-20 text-center">
          <h1 className="text-3xl font-display font-bold mb-4">Artists Only</h1>
          <p className="text-muted-foreground">Only artist accounts can upload artworks.</p>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main className="pt-24 pb-20">
        <div className="container max-w-2xl mx-auto px-4">
          <div className="mb-8">
            <h1 className="text-3xl font-display font-bold mb-2">
              {isEditing ? "Edit Artwork" : "Upload Artwork"}
            </h1>
            <p className="text-muted-foreground">
              {isEditing
                ? "Update your artwork details without changing the existing layout."
                : "Share your masterpiece with the world"}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <Label className="mb-2 block">Artwork Image *</Label>
              {imagePreview ? (
                <div className="relative rounded-xl overflow-hidden border border-border bg-muted">
                  <img
                    src={imagePreview}
                    alt="Preview"
                    className="w-full max-h-96 object-contain"
                  />
                  <button
                    type="button"
                    onClick={clearImage}
                    className="absolute top-3 right-3 p-1.5 rounded-full bg-background/80 hover:bg-background transition-colors"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <label className="flex flex-col items-center justify-center h-64 border-2 border-dashed border-border rounded-xl cursor-pointer hover:border-primary/50 hover:bg-muted/30 transition-colors">
                  <ImagePlus className="h-10 w-10 text-muted-foreground mb-3" />
                  <span className="text-muted-foreground text-sm">
                    Click to upload or drag & drop
                  </span>
                  <span className="text-muted-foreground/60 text-xs mt-1">
                    PNG, JPG, WEBP up to 10MB
                  </span>
                  <input type="file" accept="image/*" onChange={handleImageSelect} className="hidden" />
                </label>
              )}
            </div>

            <div>
              <Label htmlFor="title" className="mb-2 block">
                Title *
              </Label>
              <Input
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Give your artwork a name"
                maxLength={200}
                required
              />
            </div>

            <div>
              <Label htmlFor="description" className="mb-2 block">
                Description
              </Label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Tell the story behind your artwork..."
                rows={4}
                maxLength={2000}
              />
            </div>

            <div>
              <Label className="mb-2 block">Category *</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {cat.replace("_", " ").replace(/\b\w/g, (char) => char.toUpperCase())}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="tags" className="mb-2 block">
                Tags
              </Label>
              <Input
                id="tags"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder="abstract, modern, colorful (comma-separated)"
                maxLength={500}
              />
            </div>

            <div className="flex items-start gap-4">
              <div className="flex items-center gap-2 pt-8">
                <input
                  type="checkbox"
                  id="forSale"
                  checked={isForSale}
                  onChange={(e) => setIsForSale(e.target.checked)}
                  className="accent-primary h-4 w-4"
                />
                <Label htmlFor="forSale">For sale</Label>
              </div>
              {isForSale && (
                <div className="flex-1">
                  <Label htmlFor="price" className="mb-2 block">
                    Price ($)
                  </Label>
                  <Input
                    id="price"
                    type="number"
                    min="0"
                    step="0.01"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="0.00"
                  />
                </div>
              )}
            </div>

            <Button
              type="submit"
              variant="hero"
              size="xl"
              className="w-full"
              disabled={uploading}
            >
              {uploading ? (
                <>
                  <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                  {isEditing ? "Saving..." : "Uploading..."}
                </>
              ) : (
                <>
                  <UploadIcon className="h-5 w-5 mr-2" />
                  {isEditing ? "Save Changes" : "Upload Artwork"}
                </>
              )}
            </Button>
          </form>
        </div>
      </main>

      <Footer />
    </div>
  );
}
