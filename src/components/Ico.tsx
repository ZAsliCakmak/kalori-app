import {
  Apple, Armchair, Bike, Camera, Candy, Check, ChevronLeft, ChevronRight, Circle, Coffee, Download, Droplet, Dumbbell,
  Flame, Footprints, Grip, Images, Leaf, Minus, Moon, Pencil, Plus, RefreshCw, Scale, SlidersHorizontal, Sparkles, Sun,
  Sunrise, Trash2, X, Zap, type LucideIcon,
} from "lucide-react-native";

/** Eski ikon adlarını tek çizgi setine (Lucide) bağlar; tüm ekranlarda aynı çizgi kalınlığı. */
const MAP: Record<string, LucideIcon> = {
  add: Plus, "add-circle-outline": Plus, remove: Minus, close: X, checkmark: Check,
  "chevron-back": ChevronLeft, "chevron-forward": ChevronRight,
  "trash-outline": Trash2, "pencil-outline": Pencil, "create-outline": Pencil,
  "options-outline": SlidersHorizontal, "download-outline": Download,
  flame: Flame, "flame-outline": Flame, "flash-outline": Zap, sparkles: Sparkles,
  "nutrition-outline": Apple, leaf: Leaf, "leaf-outline": Leaf,
  water: Droplet, "water-outline": Candy, "ellipse-outline": Circle, "apps-outline": Grip,
  "sunny-outline": Sunrise, "restaurant-outline": Sun, "moon-outline": Moon, "cafe-outline": Coffee,
  "fitness-outline": Dumbbell, "barbell-outline": Dumbbell, "scale-outline": Scale,
  "walk-outline": Footprints, "bicycle-outline": Bike, "bed-outline": Armchair,
  camera: Camera, refresh: RefreshCw, "images-outline": Images,
};

export function Ico({ name, size = 20, color, style }: { name: string; size?: number; color?: string; style?: any }) {
  const C = MAP[name] ?? Circle;
  return <C size={size} strokeWidth={1.75} color={color} style={style} />;
}
