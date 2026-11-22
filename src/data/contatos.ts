
import { Amigo } from "../types/social";
import { gerarLocalizacaoTeste } from "../services/locationService";

const localizacaoTeste = gerarLocalizacaoTeste();

export const contatoTeste: Amigo = {
  id: "USUARIOTESTE",
  nome: "Nomen Lucius",
  nomeCadastro: "Nomen Lucius",
  aceito: true,
  latitude: localizacaoTeste.latitude,
  longitude: localizacaoTeste.longitude,
};

export const contatos: Amigo[] = [contatoTeste];
