# KronoPro

Site do relógio inteligente KronoPro: coleção, configurador 3D, desmonte do relógio com a rolagem, pedidos, agendamento e painel da equipe.

## Rodar

Precisa de Node 24 e do Docker aberto.

```
npm install
npm run preparar   # cria .env.local e o banco (porta 5470); a senha do painel fica num comentário do .env.local
npm run dev        # http://localhost:3000
```

Outros comandos: `npm run tipos`, `npm run build`, `npm run start`, `npm run testar` (testa a API num banco descartável; precisa do build).

## Onde fica cada coisa

| O quê | Onde |
| --- | --- |
| Cores, fonte e medidas do layout | `frontend/src/app/globals.css` (tokens no início) e `layout.tsx` |
| Textos e modelos da coleção | `frontend/src/lib/catalogo/catalogo.ts` |
| Preços, serviços e especialistas | tabelas do banco (valores iniciais em `backend/banco/migracoes/002_seed.sql`) |
| Página inicial, seção por seção | `frontend/src/components/inicio/` |
| Página do relógio por dentro (`/por-dentro`) | `frontend/src/components/dentro/` |
| Textos e dados de cada uma das quinze peças | `frontend/src/lib/relogio/etapas.ts` |
| Posição das peças, câmera e tela em cada etapa do desmonte | `ATOS` em `frontend/src/lib/relogio/desmonte.ts` |
| Mostradores desenhados ao vivo | `frontend/src/lib/relogio/telas.ts` |
| Configurador 3D | `frontend/src/lib/visor3d/` |
| Forma dos relógios, materiais e fotos | `estudio/` (Python com Blender) |

Os nomes das peças nos arquivos 3D (`peça__material`) são os mesmos usados em `desmonte.ts` e `pecas3d.ts`. Se um mudar, mude o outro.

## Estúdio

Os relógios são modelados e fotografados por código, na pasta `estudio/`:

```
python -m venv .venv
.venv/Scripts/pip install bpy numpy pillow
.venv/Scripts/python mapas.py                  # superfícies do miolo; aceita nomes: placa pecas bateria chassi bobina fundo ladrilhos aro
.venv/Scripts/python exportar.py              # arquivos 3D do site; "aberto" refaz só o relógio desmontado
.venv/Scripts/python fotografar.py hero dia   # fotos; grupos: hero, dia, produto, recurso, detalhe, faixa, aberto,
                                              # janela (filme do quadro da abertura), raiox, mesa, frente, oficina, uso
.venv/Scripts/python fotografar.py dia esc=.4 # prova rápida, sai em estudio/provas
```

As peças de dentro ficam em `miolo.py` (forma, em milímetros) e `mapas.py` (cor, relevo e brilho). As duas usam a mesma planta da placa: se mudar um componente de lugar, rode `exportar.py aberto` e depois `mapas.py placa`, nessa ordem, porque a sombra entre os componentes sai do primeiro e entra na imagem do segundo.

## Publicar

`npm run preparar-producao` cria o `.env.producao` com segredos próprios. Preencha nele a `DATABASE_URL` de um projeto novo do Supabase, rode o comando de novo para criar as tabelas e copie as variáveis para a Vercel.
