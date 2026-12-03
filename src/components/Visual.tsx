import type { CSSProperties } from "react";
import {
  AlarmClock, ArrowDown, Award, Brain, CalendarDays, Check, CircleHelp, Flame, Focus, Gamepad2,
  Hand, House, Image, LogOut, MapPin, Mic, MicOff, PartyPopper, Puzzle, RotateCcw, Settings,
  ShieldAlert, Sparkles, Star, UserRound, X,
} from "lucide-react";

const boards = {
  "fruit-botanical": [
    "apple", "pear", "orange", "lemon", "banana",
    "watermelon", "grapes", "blueberries", "cherries", "strawberry",
    "kiwi", "avocado", "sunflower", "rose", "tulip",
    "hibiscus", "blossom", "daisy", "sprig", "clover",
    "tea-leaves", "potted-plant", "wheat", "mushroom", "dry-leaf",
  ],
  "home-objects": [
    "cup", "teapot", "milk", "juice", "bowl",
    "jug", "poured-water", "honey", "straw-cup", "salt",
    "chopsticks", "key", "closed-lock", "open-lock", "door",
    "service-bell", "bell", "alarm-clock", "coin", "tag",
    "safety-pin", "paperclip", "mantel-clock", "stopwatch", "hourglass",
  ],
  routine: [
    "candle", "radio", "television", "picture-frame", "vase",
    "sofa", "toothbrush", "pancakes", "shoes", "tree",
    "sunhat", "watering-can", "soap", "soup", "dinnerware",
    "medicine", "telephone", "book", "bed", "lamp",
    "car", "bicycle", "bus", "scarf", "gloves",
  ],
  "animals-objects": [
    "butterfly", "bee", "ladybug", "caterpillar", "grasshopper",
    "dove", "dog", "cat", "bird", "goldfish",
    "rabbit", "sunglasses", "socks", "log", "seedling",
    "sun", "crescent-moon", "cloud", "rainbow", "water-drop",
    "cards", "ceramic-star", "medal", "trophy", "instruments",
  ],
  rooms: [
    "living-room", "kitchen", "bedroom",
    "garden", "bathroom", "older-adult",
    "child", "walking", "care-companion",
  ],
  "familiar-details": ["lotus", "neighbor", "house-exterior", "upright-hourglass"],
} as const;

interface PhotoTile {
  board: string;
  columns: number;
  column: number;
  row: number;
}

const photoTiles = new Map<string, PhotoTile>(Object.entries(boards).flatMap(([board, photos]) => {
  const columns = Math.sqrt(photos.length);
  return photos.map((id, index) => [id, {
    board,
    columns,
    column: index % columns,
    row: Math.floor(index / columns),
  }] as const);
}));

const icons = {
  alarm: AlarmClock, arrow: ArrowDown, award: Award, brain: Brain, calendar: CalendarDays,
  check: Check, close: X, emergency: ShieldAlert, flame: Flame, focus: Focus, game: Gamepad2, hand: Hand,
  home: House, image: Image, logout: LogOut, map: MapPin, microphone: Mic,
  muted: MicOff, party: PartyPopper, puzzle: Puzzle, refresh: RotateCcw, settings: Settings,
  sparkles: Sparkles, star: Star, target: CircleHelp, user: UserRound,
};

const shapes: Record<string, string> = {
  "red-circle": "#c8323e",
  "green-circle": "#207748",
  "blue-circle": "#2566b7",
  "yellow-circle": "#e6a822",
  "purple-circle": "#7850ac",
  "blue-diamond": "#2566b7",
  "orange-diamond": "#c65b22",
  "red-triangle": "#c8323e",
  "red-square": "#c8323e",
  "new-moon": "#253149",
  "half-moon": "#253149",
  "full-moon": "#f1d795",
};

interface VisualProps {
  id: string;
  label?: string;
  className?: string;
}

/** Local photos for recognizable subjects and vector symbols for interface controls. */
export function Visual({ id, label, className = "" }: VisualProps) {
  const accessibility = label ? { role: "img", "aria-label": label } : { "aria-hidden": true as const };
  const tile = photoTiles.get(id);
  const classes = `ms-visual ${className}`;
  if (tile) {
    const step = 100 / (tile.columns - 1);
    return <span {...accessibility} data-photo={id} className={`${classes} ms-visual-photo`} style={{
      backgroundImage: `url("/imagery/${tile.board}.webp")`,
      backgroundSize: `${tile.columns * 100}% ${tile.columns * 100}%`,
      backgroundPosition: `${tile.column * step}% ${tile.row * step}%`,
    }} />;
  }

  const color = shapes[id];
  if (color) {
    const shape = id.split("-").at(-1);
    return <span {...accessibility} className={`${classes} ms-visual-shape`} data-shape={shape} data-symbol={id}
      style={{ "--ms-shape-color": color } as CSSProperties} />;
  }
  if (/^\d$/.test(id)) return <span {...accessibility} className={`${classes} ms-visual-number`}>{id}</span>;

  const Icon = icons[id as keyof typeof icons] ?? CircleHelp;
  return <span {...accessibility} className={classes}><Icon aria-hidden="true" strokeWidth={1.9} /></span>;
}

const previousGardenSymbols: Record<string, string> = {
  "🌸": "blossom", "🌺": "hibiscus", "🌻": "sunflower", "🌿": "sprig", "🪴": "potted-plant", "🪷": "lotus",
};

export function gardenVisual(stored: string) {
  const id = previousGardenSymbols[stored] ?? stored;
  return photoTiles.has(id) ? id : "seedling";
}
