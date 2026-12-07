/** CashLab: пресет Tailwind на тех же токенах. Для будущего приложения на Tailwind + shadcn/ui.
 *  tailwind.config.js:  module.exports = { presets: [require('./tokens/tailwind.preset.js')], content: [...] }
 *  Подключите tokens/tokens.css в корневой стиль, чтобы CSS-переменные были доступны. */
module.exports = {
  theme: {
    extend: {
      colors: {
        bg: 'var(--bg)', surface: 'var(--surface)', 'surface-inverse': 'var(--surface-inverse)',
        brand: 'var(--brand)', accent: 'var(--accent)',
        text: 'var(--text)', muted: 'var(--text-muted)', inverse: 'var(--text-inverse)', border: 'var(--border)',
        // имена shadcn/ui, чтобы его компоненты сразу взяли стиль CashLab
        background: 'var(--bg)', foreground: 'var(--text)', primary: { DEFAULT: 'var(--accent)', foreground: 'var(--text-inverse)' },
        secondary: { DEFAULT: 'var(--brand)', foreground: 'var(--text)' }, card: { DEFAULT: 'var(--surface)', foreground: 'var(--text)' },
        'muted-foreground': 'var(--text-muted)', ring: 'var(--accent)', input: 'var(--border)'
      },
      spacing: { 1: 'var(--sp-1)', 2: 'var(--sp-2)', 3: 'var(--sp-3)', 4: 'var(--sp-4)', 5: 'var(--sp-5)', 6: 'var(--sp-6)', 8: 'var(--sp-7)', 10: 'var(--sp-8)', 12: 'var(--sp-9)', 16: 'var(--sp-10)' },
      borderRadius: { xs: 'var(--r-xs)', sm: 'var(--r-sm)', md: 'var(--r-md)', lg: 'var(--r-lg)', xl: 'var(--r-xl)', '2xl': 'var(--r-2xl)', full: 'var(--r-pill)' },
      fontFamily: { display: ['Inter Tight', 'system-ui', 'sans-serif'], sans: ['Golos Text', 'system-ui', 'sans-serif'] },
      transitionTimingFunction: { brand: 'cubic-bezier(.16,1,.3,1)' },
      transitionDuration: { fast: '300ms', base: '500ms', slow: '700ms' }
    }
  }
};
