-- Endereço, entrega e pagamento do pedido. Os pedidos de antes, feitos só com nome, contato e cidade, continuam valendo.

-- o valor novo não pode ser usado nesta mesma transação: por isso nenhuma regra abaixo o menciona
ALTER TYPE status_pedido ADD VALUE IF NOT EXISTS 'aguardando_pagamento' BEFORE 'recebido';

CREATE TABLE cupons (
  codigo          text PRIMARY KEY CHECK (codigo ~ '^[A-Z0-9]{3,20}$'),
  texto           text NOT NULL,
  porcento        smallint NOT NULL DEFAULT 0 CHECK (porcento BETWEEN 0 AND 90),
  frete_gratis    boolean NOT NULL DEFAULT false,
  minimo_centavos integer NOT NULL DEFAULT 0 CHECK (minimo_centavos >= 0),
  limite          integer CHECK (limite > 0),
  usos            integer NOT NULL DEFAULT 0 CHECK (usos >= 0),
  vale_ate        timestamptz,
  ativo           boolean NOT NULL DEFAULT true,
  CHECK (limite IS NULL OR usos <= limite)
);
-- Dados de exemplo, para testar a compra.
INSERT INTO cupons (codigo, texto, porcento, frete_gratis) VALUES
  ('KRONO10', '10% de desconto nos relógios', 10, false),
  ('FRETE0',  'Entrega grátis', 0, true);

ALTER TABLE pedidos
  ALTER COLUMN cliente_contato DROP NOT NULL,
  ADD COLUMN email              text CHECK (char_length(email) <= 90),
  ADD COLUMN telefone           text CHECK (telefone ~ '^(\d{10,11})?$'),
  ADD COLUMN cpf                text CHECK (cpf ~ '^(\d{11})?$'),
  ADD COLUMN cep                text CHECK (cep ~ '^\d{8}$'),
  ADD COLUMN rua                text CHECK (char_length(rua) <= 90),
  ADD COLUMN numero             text CHECK (char_length(numero) <= 8), -- em branco: o endereço não tem número
  ADD COLUMN complemento        text CHECK (char_length(complemento) <= 40),
  ADD COLUMN bairro             text CHECK (char_length(bairro) <= 60),
  ADD COLUMN uf                 text CHECK (uf ~ '^[A-Z]{2}$'),
  ADD COLUMN referencia         text CHECK (char_length(referencia) <= 60),
  ADD COLUMN recado             text CHECK (char_length(recado) <= 120),
  ADD COLUMN entrega_local      boolean,
  ADD COLUMN entrega_metodo     text CHECK (entrega_metodo IN ('manha','noite','comum','expressa')),
  ADD COLUMN entrega_nome       text,
  ADD COLUMN entrega_chega      text,
  ADD COLUMN entrega_dia        date, -- o dia combinado, ou o último dia do prazo da transportadora
  ADD COLUMN rastreio           text CHECK (rastreio ~ '^[A-Z0-9-]{4,40}$'),
  ADD COLUMN sub_centavos       integer,
  ADD COLUMN desconto_centavos  integer NOT NULL DEFAULT 0 CHECK (desconto_centavos >= 0),
  ADD COLUMN frete_centavos     integer NOT NULL DEFAULT 0 CHECK (frete_centavos >= 0),
  ADD COLUMN cupom              text REFERENCES cupons(codigo),
  ADD COLUMN pagamento_tipo     text CHECK (pagamento_tipo IN ('pix','cartao','entrega')),
  ADD COLUMN pagamento_texto    text,
  ADD COLUMN pagamento_situacao text CHECK (pagamento_situacao IN ('pendente','pago','na_entrega','devolvido','cancelado')),
  ADD COLUMN pago_em            timestamptz,
  ADD COLUMN reserva_ate        timestamptz, -- até quando o pedido espera o pagamento
  ADD COLUMN motivo             text CHECK (motivo IN ('pix_vencido','cliente','loja','cartao_recusado')),
  ADD COLUMN atualizado_em      timestamptz NOT NULL DEFAULT now();

UPDATE pedidos SET sub_centavos = total_centavos;
ALTER TABLE pedidos
  ALTER COLUMN sub_centavos SET NOT NULL,
  -- a conta fecha sempre, mesmo com um erro no código
  ADD CONSTRAINT conta_fecha CHECK (total_centavos = sub_centavos - desconto_centavos + frete_centavos AND desconto_centavos <= sub_centavos),
  -- pedido com forma de pagamento tem tudo o que a entrega e a nota precisam
  ADD CONSTRAINT pedido_completo CHECK (pagamento_tipo IS NULL OR num_nulls(email, telefone, cpf, cep, rua, numero, complemento, bairro, uf, referencia, recado,
    entrega_local, entrega_metodo, entrega_nome, entrega_chega, entrega_dia, pagamento_texto, pagamento_situacao) = 0);
CREATE INDEX pedidos_esperando ON pedidos (reserva_ate) WHERE reserva_ate IS NOT NULL;

-- Uma tentativa de cobrar no meio de pagamento. Do cartão ficam só a bandeira e o final, no texto do pedido.
CREATE TABLE cobrancas (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pedido_id      uuid NOT NULL REFERENCES pedidos(id) ON DELETE CASCADE,
  tipo           text NOT NULL CHECK (tipo IN ('pix','cartao')),
  valor_centavos integer NOT NULL CHECK (valor_centavos > 0),
  situacao       text NOT NULL DEFAULT 'pendente' CHECK (situacao IN ('pendente','aprovada','recusada','vencida','devolvida')),
  codigo         text, -- o "copia e cola" do Pix
  vence_em       timestamptz,
  criada_em      timestamptz NOT NULL DEFAULT clock_timestamp(),
  atualizada_em  timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX cobrancas_por_pedido ON cobrancas (pedido_id, criada_em);
-- um pedido nunca tem duas cobranças abertas ao mesmo tempo
CREATE UNIQUE INDEX uma_cobranca_aberta ON cobrancas (pedido_id) WHERE situacao = 'pendente';

-- A hora em que o pedido passou por cada etapa: uma vez só em cada uma.
CREATE TABLE historico_pedido (
  pedido_id uuid NOT NULL REFERENCES pedidos(id) ON DELETE CASCADE,
  status    status_pedido NOT NULL,
  em        timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (pedido_id, status)
);
INSERT INTO historico_pedido (pedido_id, status, em) SELECT id, 'recebido', criado_em FROM pedidos;

ALTER TABLE cupons           ENABLE ROW LEVEL SECURITY;
ALTER TABLE cobrancas        ENABLE ROW LEVEL SECURITY;
ALTER TABLE historico_pedido ENABLE ROW LEVEL SECURITY;
