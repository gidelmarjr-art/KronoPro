# O estúdio

O KronoPro não foi fotografado: ele é descrito em código, peça por peça, e as fotos saem de uma câmera virtual. É daqui que vêm as imagens, os filmes e os modelos 3D do site. Volte ao [arquivo principal](../README.md) para ver o resultado.

## Do código à foto

1. **Forma.** Cada peça é construída em milímetros, com fórmulas simples de curva, disco e tubo. Os dez relógios dividem as mesmas funções: mudam o contorno, que pode ser redondo, reto, oval ou de oito lados, e as medidas.
2. **Superfície.** A placa, a bateria, a bobina e as outras peças de dentro recebem três imagens cada: cor, relevo e brilho. É o que dá trilhas de cobre, solda, etiqueta impressa e metal escovado.
3. **Foto.** O Blender monta a cena, acende as luzes de estúdio e fotografa.
4. **Site.** As mesmas formas viram arquivos leves para o 3D que gira no navegador.

A forma e a superfície usam a mesma planta da placa. Por isso o componente desenhado na imagem cai exatamente sobre o volume dele.

## Onde fica cada coisa

| Arquivo | O que faz |
| --- | --- |
| `malha.py` | As formas básicas: curva, disco, tubo e contorno arredondado |
| `relogio.py` | Os dez relógios e as pulseiras |
| `miolo.py` | As peças de dentro do Kairo e a planta da placa |
| `mapas.py` | Cor, relevo e brilho de cada peça de dentro |
| `cena.py` | Materiais, montagem e luz |
| `fotografar.py` | As fotos e os filmes do site |
| `exportar.py` | Os modelos 3D, as medidas e os contornos usados pelo site |
| `telas.mjs` | As telas do relógio para as fotos, com o mesmo desenho que o site usa ao vivo. O Prumo e o Nível têm telas próprias |
| `prova.py` | Fotos rápidas, em baixa resolução, para conferir a forma |
