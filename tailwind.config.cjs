module.exports = {
  content: ['./index.html', './src/**/*.js'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        indigoDeep: '#2A2566',
        indigoPrimary: '#4F46E5',
        indigoSoft: '#6366F1',
        amberAccent: '#F59E0B',
      },
      boxShadow: {
        glass: '0 8px 32px rgba(42, 37, 102, 0.06), 0 1px 2px rgba(42, 37, 102, 0.04)',
        glassHover: '0 14px 36px rgba(79, 70, 229, 0.11), 0 2px 6px rgba(42, 37, 102, 0.05)',
        pill: '0 4px 14px rgba(42, 37, 102, 0.08)',
        cta: '0 10px 24px -4px rgba(49, 46, 129, 0.35)',
      }
    }
  }
};
