export function getStoragePathFromPublicUrl(publicUrl: string, bucket: string) {
  try {
    const pathname = new URL(publicUrl).pathname;
    const marker = `/storage/v1/object/public/${bucket}/`;
    const index = pathname.indexOf(marker);

    if (index === -1) return null;
    return decodeURIComponent(pathname.slice(index + marker.length));
  } catch {
    return null;
  }
}
