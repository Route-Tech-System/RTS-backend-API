import express from "express";
import cors from "cors";
import { veiculoSchema } from "./schemas/veiculo.js";
import { validar } from "./middlewares/validar.js";


const app = express();
app.use(cors());
app.use(express.json());


// ==================== RESERVAS ====================
// Isso servira de "banco de dados".
const reserva = [];


function conflito(veiculoId, inicio, fim){
    return reserva.some(r =>
        r.veiculoId === veiculoId &&
        inicio < r.fim &&
        fim > r.inicio
    );
}

//criando a reserva
app.post('/reserva', (req, res) => {
    const { veiculoId, inicio, usuario, fim } = req.body;

    if (!veiculoId || !inicio || !usuario || !fim) {
        return res.status(400).json({ error: 'Campos obrigatórios não preenchidos' });
    }

    const ini = new Date(inicio);
    const fi = new Date(fim);

    if (ini >= fi) {
        return res.status(400).json({ error: 'Data de início deve ser anterior à data de fim' });
    }

    if (conflito(veiculoId, ini, fi)) {
        return res.status(400).json({ error: 'Conflito de reserva' });
    }
    const novaReserva = { id: reserva.length + 1, veiculoId, usuario, inicio: ini, fim: fi };
    reserva.push(novaReserva);

    res.status(201).json({ message: 'Reserva criada com sucesso', reserva: novaReserva });
});

app.get('/reserva', (req, res) => {
    res.json(reserva);
});

// ==================== VEÍCULOS ====================

// "Banco" de veículos (array em memória), já com 3 veículos do guia
const veiculos = [
  { id: 1, modelo: "Fiat Strada",  placa: "ABC1D23", ano: 2022, status: "disponivel",    quilometragem: 0 },
  { id: 2, modelo: "VW Gol",       placa: "EFG4H56", ano: 2020, status: "reservado",     quilometragem: 0 },
  { id: 3, modelo: "Toyota Hilux", placa: "JKL7M89", ano: 2023, status: "em_manutencao", quilometragem: 0 }
];

// O id é gerado pelo servidor. Usamos um contador em vez de veiculos.length + 1,
// porque depois de um DELETE o length diminui e o id se repetiria.
let proximoId = 4;

// Converte o :id da URL em número. Devolve null se não for um inteiro positivo (ex.: "abc").
function lerId(texto) {
  const id = Number(texto);
  return Number.isInteger(id) && id > 0 ? id : null;
}

// GET /veiculos e GET /veiculos?status=disponivel
app.get('/veiculos', (req, res) => {
  const { status } = req.query;

  // Sem filtro na URL: devolve todos
  if (!status) {
    return res.status(200).json(veiculos);
  }

  // Com filtro: devolve só os que têm aquele status
  const filtrados = veiculos.filter(v => v.status === status);
  res.status(200).json(filtrados);
});

// GET /veiculos/:id
app.get('/veiculos/:id', (req, res) => {
  const id = lerId(req.params.id);
  if (id === null) {
    return res.status(400).json({ erro: 'ID inválido' });
  }

  const veiculo = veiculos.find(v => v.id === id);
  if (!veiculo) {
    return res.status(404).json({ erro: 'Veículo não encontrado' });
  }

  res.status(200).json(veiculo);
});

// POST /veiculos
app.post('/veiculos', validar(veiculoSchema), (req, res) => {
  const { modelo, placa, ano, status, quilometragem } = req.body;

  const placaExiste = veiculos.some(v => v.placa === placa?.toUpperCase());
  if (placaExiste) {
    return res.status(409).json({ erro: 'Já existe um veículo com essa placa' });
  }

  const veiculo = {
    id: proximoId++,
    modelo,
    placa: placa?.toUpperCase(),
    ano,
    status,
    quilometragem: quilometragem || 0
  };

  veiculos.push(veiculo);
  res.status(201).json(veiculo);
});

// PUT /veiculos/:id
app.put('/veiculos/:id', validar(veiculoSchema), (req, res) => {
  const id = lerId(req.params.id);
  if (id === null) {
    return res.status(400).json({ erro: 'ID inválido' });
  }

  const veiculo = veiculos.find(v => v.id === id);
  if (!veiculo) {
    return res.status(404).json({ erro: 'Veículo não encontrado' });
  }

  const { modelo, placa, ano, status, quilometragem } = req.body;

  // O id não muda; só os dados são substituídos
  veiculo.modelo = modelo;
  veiculo.placa = placa?.toUpperCase();
  veiculo.ano = ano;
  veiculo.status = status;
  if (quilometragem !== undefined) veiculo.quilometragem = quilometragem;

  res.status(200).json(veiculo);
});

// DELETE /veiculos/:id
app.delete('/veiculos/:id', (req, res) => {
  const id = lerId(req.params.id);
  if (id === null) {
    return res.status(400).json({ erro: 'ID inválido' });
  }

  const posicao = veiculos.findIndex(v => v.id === id);
  if (posicao === -1) {
    return res.status(404).json({ erro: 'Veículo não encontrado' });
  }

  veiculos.splice(posicao, 1);
  res.status(200).json({ mensagem: 'Veículo removido' });
});

// ==================== MANUTENÇÕES ====================
const manutencoes = [];

const INTERVALO_KM = 10000;
const INTERVALO_MESES = 6;

// Registrar uma manutenção
app.post('/manutencoes', (req, res) => {
  const { veiculoId, tipo, data, quilometragem, custo } = req.body;

  if (!veiculoId || !tipo || !data || quilometragem === undefined) {
    return res.status(400).json({ error: 'Campos obrigatórios não preenchidos' });
  }

  const veiculo = veiculos.find(v => v.id === Number(veiculoId));
  if (!veiculo) {
    return res.status(404).json({ error: 'Veículo não encontrado' });
  }

  const manutencao = {
    id: manutencoes.length + 1,
    veiculoId: veiculo.id,
    tipo,
    data: new Date(data),
    quilometragem,
    custo: custo || 0
  };

  manutencoes.push(manutencao);
  res.status(201).json({ message: 'Manutenção registrada', manutencao });
});

// Verificar se a revisão do veículo está vencida
app.get('/veiculos/:id/revisao', (req, res) => {
  const veiculo = veiculos.find(v => v.id === Number(req.params.id));
  if (!veiculo) {
    return res.status(404).json({ error: 'Veículo não encontrado' });
  }

  const revisoes = manutencoes.filter(m => m.veiculoId === veiculo.id && m.tipo === 'revisao');
  if (revisoes.length === 0) {
    return res.json({ situacao: 'sem registro de revisão' });
  }

  const ultima = revisoes[revisoes.length - 1];
  const kmRodados = veiculo.quilometragem - ultima.quilometragem;

  const limiteData = new Date(ultima.data);
  limiteData.setMonth(limiteData.getMonth() + INTERVALO_MESES);

  const vencidaPorKm = kmRodados >= INTERVALO_KM;
  const vencidaPorData = new Date() >= limiteData;

  res.json({
    veiculo: veiculo.placa,
    kmRodadosDesdeUltimaRevisao: kmRodados,
    proximaRevisaoAteData: limiteData,
    situacao: (vencidaPorKm || vencidaPorData) ? 'VENCIDA' : 'em dia'
  });
});

// Regra de cada tipo: a cada quantos km ou meses precisa refazer
const INTERVALOS = {
  'revisao':       { km: 10000, meses: 6 },
  'troca de oleo': { km: 5000,  meses: 6 },
  'pneus':         { km: 40000, meses: 36 },
  'freios':        { km: 20000, meses: 24 }
};

// Situação de todos os tipos de manutenção de um veículo
app.get('/veiculos/:id/situacao', (req, res) => {
  const veiculo = veiculos.find(v => v.id === Number(req.params.id));
  if (!veiculo) {
    return res.status(404).json({ error: 'Veículo não encontrado' });
  }

  const resultado = Object.keys(INTERVALOS).map(tipo => {
    const regra = INTERVALOS[tipo];
    const feitas = manutencoes.filter(m => m.veiculoId === veiculo.id && m.tipo === tipo);

    if (feitas.length === 0) {
      return { tipo, situacao: 'SEM REGISTRO' };
    }

    const ultima = feitas[feitas.length - 1];
    const kmRodados = veiculo.quilometragem - ultima.quilometragem;

    const prazo = new Date(ultima.data);
    prazo.setMonth(prazo.getMonth() + regra.meses);

    const vencida = kmRodados >= regra.km || new Date() >= prazo;

    return { tipo, kmRodados, prazo, situacao: vencida ? 'VENCIDA' : 'em dia' };
  });

  res.json({ veiculo: veiculo.placa, manutencoes: resultado });
});

// ==================== MOTORISTAS ====================
const motoristas = [];

// Calcula a situação da CNH a partir da data de validade
function statusCnh(validade) {
  const dias = Math.ceil((new Date(validade) - new Date()) / (1000 * 60 * 60 * 24));
  if (dias <= 0) return { situacao: 'VENCIDA', dias };
  if (dias <= 30) return { situacao: 'perto de vencer', dias };
  return { situacao: 'em dia', dias };
}

// Cadastrar motorista
app.post('/motoristas', (req, res) => {
  const { nome, cnh, categoria, validadeCnh } = req.body;

  if (!nome || !cnh || !validadeCnh) {
    return res.status(400).json({ error: 'Nome, CNH e validade são obrigatórios' });
  }

  if (motoristas.some(m => m.cnh === cnh)) {
    return res.status(409).json({ error: 'Já existe um motorista com essa CNH' });
  }

  const motorista = {
    id: motoristas.length + 1,
    nome,
    cnh,
    categoria: categoria || 'B',
    validadeCnh: new Date(validadeCnh)
  };

  motoristas.push(motorista);
  res.status(201).json({ message: 'Motorista cadastrado com sucesso', motorista });
});

// Listar motoristas, já com a situação da CNH
app.get('/motoristas', (req, res) => {
  res.json(motoristas.map(m => ({ ...m, cnhSituacao: statusCnh(m.validadeCnh) })));
});

// ==================== NOTIFICAÇÕES ====================
app.get('/notificacoes', (req, res) => {
  const notificacoes = [];

  veiculos.forEach(veiculo => {
    Object.keys(INTERVALOS).forEach(tipo => {
      const regra = INTERVALOS[tipo];
      const feitas = manutencoes.filter(m => m.veiculoId === veiculo.id && m.tipo === tipo);

      // Nunca foi registrada
      if (feitas.length === 0) {
        notificacoes.push({
          nivel: 'info',
          mensagem: `${veiculo.placa}: nenhum registro de ${tipo}`
        });
        return;
      }

      const ultima = feitas[feitas.length - 1];
      const kmRodados = veiculo.quilometragem - ultima.quilometragem;

      const prazo = new Date(ultima.data);
      prazo.setMonth(prazo.getMonth() + regra.meses);
      const diasRestantes = Math.ceil((prazo - new Date()) / (1000 * 60 * 60 * 24));

      if (kmRodados >= regra.km || diasRestantes <= 0) {
        notificacoes.push({
          nivel: 'alerta',
          mensagem: `${veiculo.placa}: ${tipo} VENCIDA (${kmRodados} km rodados, limite ${regra.km})`
        });
      } else if (kmRodados >= regra.km * 0.8 || diasRestantes <= 30) {
        notificacoes.push({
          nivel: 'atencao',
          mensagem: `${veiculo.placa}: ${tipo} perto de vencer (${kmRodados} km rodados, faltam ${diasRestantes} dias)`
        });
      }
    });
  });

    // Avisos de CNH
  motoristas.forEach(m => {
    const cnh = statusCnh(m.validadeCnh);
    if (cnh.situacao === 'VENCIDA') {
      notificacoes.push({
        nivel: 'alerta',
        mensagem: `${m.nome}: CNH VENCIDA há ${Math.abs(cnh.dias)} dias`
      });
    } else if (cnh.situacao === 'perto de vencer') {
      notificacoes.push({
        nivel: 'atencao',
        mensagem: `${m.nome}: CNH vence em ${cnh.dias} dias`
      });
    }
  });

  // Alertas primeiro, depois atenção, depois info
  const ordem = { alerta: 0, atencao: 1, info: 2 };
  notificacoes.sort((a, b) => ordem[a.nivel] - ordem[b.nivel]);

  res.json(notificacoes);
});

// ==================== DASHBOARD ====================
app.get('/dashboard', (req, res) => {
  const agora = new Date();

  const reservasAtivas = reserva.filter(r =>
    new Date(r.inicio) <= agora && new Date(r.fim) >= agora
  ).length;

  const reservasFuturas = reserva.filter(r =>
    new Date(r.inicio) > agora
  ).length;

  const custoTotal = manutencoes.reduce((soma, m) => soma + m.custo, 0);

  const kmTotal = veiculos.reduce((soma, v) => soma + v.quilometragem, 0);
  const kmMedio = veiculos.length > 0 ? Math.round(kmTotal / veiculos.length) : 0;

  res.json({
    totalVeiculos: veiculos.length,
    kmMedio,
    totalManutencoes: manutencoes.length,
    custoTotal,
    reservasAtivas,
    reservasFuturas
  });
});

app.listen(3000, () => {
    console.log('Servidor rodando na porta 3000');
});