import { z } from "zod";

export const veiculoSchema = z.object({
  modelo: z
    .string({ message: "O modelo deve ter ao menos 3 caracteres" })
    .min(3, { message: "O modelo deve ter ao menos 3 caracteres" }),

  placa: z
    .string({ message: "A placa deve ter 7 caracteres" })
    .length(7, { message: "A placa deve ter 7 caracteres" }),

  ano: z
    .number({ message: "O ano deve ser um número inteiro positivo" })
    .int({ message: "O ano deve ser um número inteiro positivo" })
    .positive({ message: "O ano deve ser um número inteiro positivo" }),

  status: z.enum(["disponivel", "reservado", "em_manutencao"], {
    message: "Status inválido",
  }),
});