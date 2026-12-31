-- Dados de exemplo: nomes e preços precisam ser trocados pelos reais.
INSERT INTO especialistas (nome, especialidade) VALUES
  ('Lívia Torres', 'Ajuste de pulseira e elos'),
  ('Rafael Couto', 'Configuração e treino com o relógio'),
  ('Nina Duarte',  'Primeiro relógio inteligente');

INSERT INTO servicos (nome, descricao, duracao_min, preco_centavos) VALUES
  ('Prova no pulso',        'Experimente até seis modelos e saia com o tamanho da pulseira anotado.', 30, 0),
  ('Configuração completa', 'Transferimos seus dados, ajustamos os avisos e testamos a IA com a sua voz.', 60, 0),
  ('Ajuste e revisão',      'Troca de elos, limpeza e teste de vedação.', 30, 6000);

INSERT INTO modelos (slug, nome, formato, preco_base_centavos, cores) VALUES
  ('kairo',  'Kairo',  'redondo',    489000, '{titanio,grafite,noite}'),
  ('alba',   'Alba',   'redondo',    369000, '{champanhe,aco,titanio}'),
  ('vesper', 'Vésper', 'almofada',   429000, '{noite,aco,champanhe}'),
  ('norte',  'Norte',  'retangular', 399000, '{aco,grafite,champanhe}'),
  ('cume',   'Cume',   'redondo',    549000, '{grafite,titanio,noite}'),
  ('mare',   'Maré',   'redondo',    469000, '{aco,noite,grafite}');

INSERT INTO pulseiras (slug, nome, acrescimo_centavos) VALUES
  ('silicone', 'Silicone',     0),
  ('trama',    'Trama',    19000),
  ('couro',    'Couro',    39000),
  ('metal',    'Elos',     89000);
