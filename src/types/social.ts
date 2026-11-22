
export type Amigo = {
  id: string;
  nome: string;
  nomeCadastro?: string;
  aceito: boolean;
  latitude: number;
  longitude: number;
};

export type Mensagem = {
  id: string;
  remetenteId: string;
  texto: string;
  data: string;
};
