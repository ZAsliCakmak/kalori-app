const t = require("./theme");

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      fontFamily: {
        display: ["Quicksand_700Bold"],
        body: ["Quicksand_500Medium"],
        bodymed: ["Quicksand_600SemiBold"],
        bodysemi: ["Quicksand_700Bold"],
        serif: ["Fraunces_500Medium"],
      },
      borderRadius: {
        // Köşe sistemi: küçük öğe 10, kutucuk 14, grup/kart 20, büyük panel 28
        sm2: "10px",
        tile: "14px",
        group: "20px",
        panel: "28px",
      },
      colors: {
        bg: t.bg,
        card: t.card,
        line: t.line,
        solid: t.solid,
        ink: t.ink,
        muted: t.muted,
        faint: t.faint,
        pill: t.pill,
        surface: t.surface,
        acorn: { DEFAULT: t.acorn, soft: t.acornSoft },
        danger: t.danger,
        disabled: t.disabled,
        brand: { DEFAULT: t.brand, dark: t.brandDark, soft: t.brandSoft },
        onbrand: t.onBrand,
        protein: t.protein,
        carbs: t.carbs,
        fat: t.fat,
        warnsoft: t.warnSoft,
        dangersoft: t.dangerSoft,
        select: t.select,
        scene: t.scene,
      },
    },
  },
  plugins: [],
};
