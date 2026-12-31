'use strict';
// JSON embedded in a query field, as in the settings dialog.
module.exports = Array.from({ length: 4 }, (_, variant) => ({
  direction: variant % 2 ? 'rtl' : 'ltr',
  customScrollbars: true,
  layout: { style: 'vertical', navbar: { width: 240, folded: variant === 1 } },
  theme: Object.fromEntries(['main', 'navbar', 'toolbar', 'footer'].map(region => [region, {
    palette: {
      mode: variant < 2 ? 'light' : 'dark',
      primary: { main: '#28547c', light: '#bcc1c9', dark: '#171f25' },
      text: { primary: 'rgb(15, 30, 51)', secondary: 'rgb(71, 85, 105)' }
    }
  }])),
  label: ['A + B', '100% & more', 'π = 3.14', 'أهلاً'][variant]
}));
