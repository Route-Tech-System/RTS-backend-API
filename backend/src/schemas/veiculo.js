import {z} from require('zod');

const veiculoSchema = z.object({
    nome: z.string().min(1, {message: "O nome do veículo é obrigatório."}),
    placa: z.string().regex(/^[A-Z]{3}-\d{4}$/, {message: "A placa deve estar no formato ABC-1234."}),
    cor: z.string().min(2, {message: "A cor do veículo é obrigatória."}),
    modelo: z.string().min(1, {message: "O modelo do veículo é obrigatório."}),
    ano: z.number().int().min(1900, {message: "O ano do veículo deve ser maior ou igual a 1900."}).max(new Date().getFullYear(), {message: "O ano do veículo não pode ser maior que o ano atual."}),
})

module.exports = veiculoSchema;
