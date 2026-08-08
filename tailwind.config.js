/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        'sans': ['Inter', 'sans-serif'],
        'serif': ['Lora', 'Merriweather', 'Georgia', 'serif'],
        'display': ['Frankfurter', 'sans-serif'],
      },
      colors: {
        'theme-beige': '#eadad1',
        'theme-text': '#4a4a4a',
        'theme-purple': '#e9d2eb',
      },
      boxShadow: {
        'button-3d': '4px 4px 0px #000000',
      },
      animation: {
        'blob-breathe': 'blob-breathe 8s ease-in-out infinite',
        'blob-listen': 'blob-listen 2s ease-in-out infinite',
      },
      keyframes: {
        'blob-breathe': {
          '0%, 100%': { 
            borderRadius: '60% 40% 30% 70% / 60% 30% 70% 40%',
            transform: 'scale(1)'
          },
          '50%': { 
            borderRadius: '30% 60% 70% 40% / 50% 60% 30% 60%',
            transform: 'scale(1.05)'
          },
        },
        'blob-listen': {
          '0%, 100%': { 
             borderRadius: '50% 50% 50% 50% / 50% 50% 50% 50%',
             transform: 'scale(1.05)'
          },
          '25%': { 
             borderRadius: '45% 55% 45% 55% / 55% 45% 55% 45%' 
          },
          '50%': { 
             borderRadius: '55% 45% 55% 45% / 45% 55% 45% 55%',
             transform: 'scale(1.08)'
          },
          '75%': { 
             borderRadius: '45% 55% 55% 45% / 55% 45% 45% 55%' 
          },
        }
      }
    },
  },
  plugins: [],
}