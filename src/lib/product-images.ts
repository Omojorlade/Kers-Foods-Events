
const storageUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL;

export function getProductImageUrl(
  imagePath: string | null
): string | null {
  if (!imagePath || !storageUrl) {
    return null;
  }

  // Prevent URLs or unexpected paths being used here.
  const path = imagePath.replace(/^\/+/, "");

  if (
    path.includes("..") ||
    path.includes("\\") ||
    path.startsWith("http:") ||
    path.startsWith("https:")
  ) {
    return null;
  }

  const encodedPath = path
    .split("/")
    .map(encodeURIComponent)
    .join("/");

  return (
    `${storageUrl}/storage/v1/object/public/` +
    `product-images/${encodedPath}`
  );
}
