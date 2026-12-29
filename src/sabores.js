// Tudo o que muda entre um sabor e outro. Textos de `rotulo` são os que estão impressos na lata.
export const SABORES = [
  { id: 'original', nome: 'Original', rotulo: 'Taurina + cafeína', agarra: 'Na Original, é um raio.', claro: '#f2b41c', fundo: '#1d1408', pele: '#17120d', ventosa: '#e9b23a' },
  { id: 'morango', nome: 'Morango', rotulo: 'Strawberry', agarra: 'No Morango, a fruta madura.', claro: '#ff6b78', fundo: '#3d0712', pele: '#62040f', ventosa: '#ff9aa6' },
  { id: 'limao', nome: 'Limão', rotulo: 'Lime', agarra: 'No Limão, a rodela inteira.', claro: '#c6f135', fundo: '#0f2a0c', pele: '#0d4f16', ventosa: '#d3f56a' },
  { id: 'uva', nome: 'Uva', rotulo: 'Grape', agarra: 'Na Uva, o cacho todo.', claro: '#b79cff', fundo: '#1f0b45', pele: '#480d74', ventosa: '#cdb8ff' },
];

// Cole aqui o endereço da loja, do WhatsApp ou da página de compra.
// Enquanto estiver vazio, o botão "Comprar" não aparece no site.
export const LINK_COMPRAR = '';

// Endereço público do site. O WhatsApp e as redes só mostram a imagem do link se ela tiver o endereço completo.
export const ENDERECO = 'https://hashsz.github.io/kraken-energy/';
