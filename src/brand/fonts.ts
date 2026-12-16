// Fontes do projeto (Google Fonts, carregadas pelo Remotion antes de renderizar).
import {loadFont as loadBarlow} from '@remotion/google-fonts/BarlowCondensed';
import {loadFont as loadSaira} from '@remotion/google-fonts/Saira';
import {loadFont as loadStencil} from '@remotion/google-fonts/BlackOpsOne';

const barlow = loadBarlow('italic', {weights: ['700', '800', '900'], subsets: ['latin', 'latin-ext']});
const saira = loadSaira('normal', {weights: ['500', '600', '700'], subsets: ['latin', 'latin-ext']});
const stencil = loadStencil('normal', {weights: ['400'], subsets: ['latin', 'latin-ext']});

export const FONTS = {
  title: barlow.fontFamily, // Barlow Condensed extra-bold itálico (títulos, selos, etiquetas)
  caption: saira.fontFamily, // Saira (legendas)
  stamp: stencil.fontFamily, // stencil (carimbos "RODOU!")
} as const;
