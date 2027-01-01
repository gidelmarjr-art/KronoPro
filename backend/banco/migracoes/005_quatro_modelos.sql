-- Quatro relógios que não são redondos. Os formatos novos entram na lista aceita pela tabela.
ALTER TABLE modelos DROP CONSTRAINT IF EXISTS modelos_formato_check;
ALTER TABLE modelos ADD CONSTRAINT modelos_formato_check CHECK (formato IN ('redondo','almofada','retangular','vertical','horizontal','oval','octogonal'));

INSERT INTO modelos (slug, nome, formato, preco_base_centavos, cores) VALUES
  ('prumo',   'Prumo',   'vertical',   379000, '{champanhe,grafite,titanio}'),
  ('nivel',   'Nível',   'horizontal', 419000, '{titanio,noite,aco}'),
  ('seixo',   'Seixo',   'oval',       389000, '{aco,champanhe,noite}'),
  ('basalto', 'Basalto', 'octogonal',  519000, '{grafite,aco,titanio}');
