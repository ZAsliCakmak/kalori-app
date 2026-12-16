import { UtensilsCrossed } from "lucide-react-native";
import { Image, View } from "react-native";
import { COLORS } from "@/components/ui";
import { foodPhoto } from "@/lib/foodPhotos";

/**
 * Besinin yuvarlak fotoğrafı. Sıra: kayıttaki fotoğraf (çekilen tabak veya ürün görseli),
 * sonra temel besinin gömülü fotoğrafı; ikisi de yoksa sade bir tabak simgesi.
 */
export function FoodThumb({ name, image, size = 48, ring }: { name?: string; image?: string; size?: number; ring?: boolean }) {
  const local = foodPhoto(name);
  const source = image ? { uri: image } : local;
  const frame = { width: size, height: size, borderRadius: size / 2, borderWidth: ring ? 2 : 0, borderColor: COLORS.card };
  if (!source)
    return (
      <View className="items-center justify-center bg-pill" style={frame}>
        <UtensilsCrossed size={size * 0.42} strokeWidth={1.75} color={COLORS.muted} />
      </View>
    );
  return <Image source={source} style={[frame, { backgroundColor: COLORS.pill }]} resizeMode="cover" accessibilityIgnoresInvertColors />;
}
