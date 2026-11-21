
import Image from "next/image";
import { getProductImageUrl } from "@/lib/product-images";

type ProductImageProps = {
  name: string;
  imagePath: string | null;
  priority?: boolean;
};

export default function ProductImage({
  name,
  imagePath,
  priority = false,
}: ProductImageProps) {
  const imageUrl = getProductImageUrl(imagePath);

  return (
    <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-[#E9E0CE]">
      {imageUrl ? (
        <Image
          src={imageUrl}
          alt={name}
          fill
          loading={priority ? "eager" : "lazy"}
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          className="object-cover"
        />
      ) : (
        <div className="flex h-full items-center justify-center p-6 text-center text-sm text-[#103F32]">
          Product photo coming soon
        </div>
      )}
    </div>
  );
}
