
import {
  createContext,
  useContext,
  useState,
  type ReactNode,
} from "react";
import { Amigo, Mensagem } from "../types/social";
import { contatos } from "../data/contatos";

type SocialContextType = {
  amigos: Amigo[];
  mensagens: Record<string, Mensagem[]>;
  adicionarAmigo: (id: string) => Amigo | null;
  enviarMensagem: (amigoId: string, texto: string) => void;
};

const SocialContext = createContext<SocialContextType | undefined>(
  undefined
);

export function SocialProvider({ children }: { children: ReactNode }) {
  const [amigos, setAmigos] = useState<Amigo[]>(
    contatos.filter((contato) => contato.aceito)
  );

  const [mensagens, setMensagens] = useState<
    Record<string, Mensagem[]>
  >({
    USUARIOTESTE: [
      {
        id: "mensagem-inicial",
        remetenteId: "USUARIOTESTE",
        texto: "Olá! Sou o usuário de teste.",
        data: new Date().toISOString(),
      },
    ],
  });

  function adicionarAmigo(id: string): Amigo | null {
    const idFormatado = id.trim().toUpperCase();

    const contato = contatos.find(
      (item) => item.id === idFormatado
    );

    if (!contato) {
      return null;
    }

    setAmigos((anteriores) => {
      const jaExiste = anteriores.some(
        (amigo) => amigo.id === contato.id
      );

      if (jaExiste) {
        return anteriores;
      }

      return [...anteriores, contato];
    });

    return contato;
  }

  function enviarMensagem(amigoId: string, texto: string) {
    const textoFormatado = texto.trim();

    if (!textoFormatado) return;

    const novaMensagem: Mensagem = {
      id: `${Date.now()}-${Math.random()}`,
      remetenteId: "EU",
      texto: textoFormatado,
      data: new Date().toISOString(),
    };

    setMensagens((anteriores) => ({
      ...anteriores,
      [amigoId]: [
        ...(anteriores[amigoId] || []),
        novaMensagem,
      ],
    }));
  }

  return (
    <SocialContext.Provider
      value={{
        amigos,
        mensagens,
        adicionarAmigo,
        enviarMensagem,
      }}
    >
      {children}
    </SocialContext.Provider>
  );
}

export function useSocial() {
  const context = useContext(SocialContext);

  if (!context) {
    throw new Error(
      "useSocial precisa estar dentro de SocialProvider"
    );
  }

  return context;
}
