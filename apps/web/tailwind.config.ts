export interface TailwindConfigLike {
  readonly content: readonly string[];
  readonly theme: Readonly<Record<string, unknown>>;
  readonly plugins: readonly unknown[];
}

export const tailwindConfig: TailwindConfigLike = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: { border: 'hsl(214 32% 91%)', foreground: 'hsl(222 47% 11%)' },
    },
  },
  plugins: [],
};

export default tailwindConfig;
