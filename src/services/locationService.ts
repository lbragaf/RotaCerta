export function gerarLocalizacaoTeste() {
  const centroLatitude = -23.5505;
  const centroLongitude = -46.6333;

  const variacao = 0.04;

  return {
    latitude: centroLatitude + (Math.random() - 0.5) * variacao,
    longitude: centroLongitude + (Math.random() - 0.5) * variacao,
  };
}
