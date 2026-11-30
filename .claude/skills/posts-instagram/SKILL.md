---
name: posts-instagram
description: Cria um post de Instagram (1 card estático com 1 imagem + legenda) para o consultório odontológico da Dra. Marina Costa, em conformidade com as regras de publicidade do CFO e do CDC. Aceita um tema opcional; sem tema, pesquisa na internet 3 temas em alta que possam ser correlacionados aos serviços do consultório e pede ao usuário para escolher. Use quando pedirem post, conteúdo ou legenda para o Instagram da Dra. Marina.
argument-hint: "[tema opcional]"
---

# Posts de Instagram da Dra. Marina Costa

Tema recebido: $ARGUMENTS

Siga as etapas na ordem. Escreva tudo em português do Brasil.

## 1. Conhecer o consultório

Leia `dra-marina-info.md` na raiz do projeto. Ele é a única fonte de fatos sobre a Dra. Marina, os serviços, o público, os horários e os canais de agendamento. Nunca invente informações (equipamentos, especializações, tempo de formação, prêmios, preços, endereço). Se faltar algum dado necessário, pergunte ao usuário.

Dados fixos de identificação:
- Dra. Marina Costa, cirurgiã-dentista
- CRO-SP 39489

Use `post-instagram-avaliacao.md` como modelo aprovado de tom e formato.

## 2. Definir o tema

**Se um tema foi informado acima**, use-o e siga para a etapa 3.

**Se nenhum tema foi informado:**
1. Pesquise na web (WebSearch, várias buscas no mesmo turno) assuntos em alta no Brasil na data atual. Considere:
   - notícias e assuntos virais da semana;
   - datas comemorativas e campanhas de saúde do mês (por exemplo, campanhas do calendário de saúde, Dia do Dentista, festas de fim de ano, férias, Carnaval, volta às aulas);
   - tendências de comportamento, bem-estar e estética;
   - estações do ano e hábitos sazonais (bebidas geladas, viagens, alimentação de festas).
2. Escolha os 3 temas com ligação mais natural e responsável com os serviços do consultório: odontologia preventiva e clínica geral, estética dental (clareamento, lentes de contato dental, implantes) e urgências.
3. Descarte temas que:
   - envolvam tragédias, mortes, doenças graves em pessoas reais, política ou religião;
   - dependam do nome ou da imagem de celebridades e terceiros;
   - só funcionem com promessa de resultado, medo ou sensacionalismo.
4. Apresente os 3 temas com AskUserQuestion. Em cada opção, informe o tema, a correlação proposta com a odontologia e, na descrição, a fonte que mostra que o assunto está em alta.
5. Gere o post apenas com o tema escolhido.

## 3. Escrever o post

O formato é fixo: **1 card estático com 1 imagem + legenda**. A frase começa na imagem e termina na legenda. Isso leva a pessoa a abrir o texto completo.

### Tom de voz
- Profissional, mas compreensível para o público leigo (adultos de 25 a 55 anos). Explique termos técnicos com palavras simples.
- Acolhedor e calmo, coerente com um consultório que atende sem pressa.
- Com apelo comercial: mostre o benefício para o paciente (segurança, clareza, planejamento, conforto) e termine com uma chamada para agendar.
- **Sem emojis, sem ícones ou símbolos decorativos (•, ✓, ➜ etc.) e sem hashtags.**

### Imagem
- Tamanho 1080 x 1350 px (proporção 4:5). Texto dentro dos 1012 px centrais, porque a grade do perfil corta as laterais.
- Foto real da Dra. Marina no consultório, de jaleco, com expressão acolhedora, luz clara e ambiente organizado. Sem pacientes, sem fotos de dentes, sem antes e depois, sem banco de imagens.
- Frase-gancho incompleta, com no máximo 15 palavras, terminando em "...".
- Linha pequena no rodapé: "continua na legenda".
- Texto no terço superior, sobre área de fundo liso, sem cobrir o rosto. Fonte sem serifa em negrito, alto contraste, cores da identidade visual do consultório.
- Assinatura discreta: Dra. Marina Costa | Cirurgiã-dentista | CRO-SP 39489.
- Texto alternativo pronto para colar em "Configurações avançadas" > "Escrever texto alternativo".

### Legenda
- Começa com "..." completando a frase da imagem. Os primeiros 125 caracteres (o que aparece antes do "mais") devem trazer a mensagem principal.
- Parágrafos curtos, de 1 a 3 frases, separados por linha em branco.
- Conteúdo educativo antes da oferta.
- Uma única chamada para ação: agendar a avaliação pelo telefone, por mensagem no Instagram ou pelo Google.
- Horário de atendimento: segunda a sexta-feira, das 9h às 18h.
- Assinatura final:
  Dra. Marina Costa
  Cirurgiã-dentista | CRO-SP 39489

## 4. Regras legais (obrigatórias)

Base: Código de Ética Odontológica (Resolução CFO-118/2012, art. 44), Resolução CFO-196/2019 (imagens em redes sociais), Resolução CFO-271/2025 (alterou artigos do código; conferir a redação no site do CFO em caso de dúvida) e Código de Defesa do Consumidor, art. 37 (publicidade enganosa ou abusiva).

É proibido:
- prometer ou sugerir resultado garantido ("sorriso perfeito", "resultado garantido", "sem dor", "definitivo");
- autopromoção com superlativos ou comparações ("a melhor", "referência na região", "o mais moderno", "único");
- divulgar preços, descontos, promoções, formas de pagamento ou serviços gratuitos (inclusive "avaliação grátis");
- usar fotos de antes, durante e depois, imagens de pacientes ou depoimentos;
- sensacionalismo, medo ou urgência artificial ("últimas vagas", "não perca", "corra");
- citar informações que não estejam em `dra-marina-info.md`.

É obrigatório:
- identificar nome, profissão e CRO-SP 39489 na imagem e na legenda.

## 5. Revisão final

Antes de salvar, releia o post inteiro e corrija qualquer ocorrência de:
- palavras proibidas: melhor, garantido, garantia, perfeito, definitivo, sem dor, único, referência, grátis, gratuito, promoção, desconto, últimas vagas, não perca, R$;
- emojis, símbolos decorativos e o caractere "#";
- frase da imagem com mais de 15 palavras ou que não termine em "...";
- legenda que não comece com "..." ou que tenha mais de uma chamada para ação;
- falta do CRO-SP 39489.

## 6. Entregar

Salve o arquivo `post-instagram-<slug-do-tema>.md` na raiz do projeto, com estas seções:

1. Título, formato, objetivo e estratégia
2. **Imagem**: especificações técnicas, fotografia, texto na imagem, diagramação, texto alternativo
3. **Legenda**: o texto pronto para copiar
4. **Boas práticas aplicadas**
5. **Sugestões para a publicação**: responder aos comentários na primeira hora, divulgar nos Stories com uma enquete relacionada ao tema, fixar no perfil quando o conteúdo apresentar a forma de trabalho do consultório
6. **Checklist de conformidade (CFO e CDC)**: tabela com cada regra da etapa 4 e como o post a atende
7. Se o tema veio da pesquisa, as fontes usadas, como links em markdown

Na resposta ao usuário, mostre a frase da imagem e o início da legenda, informe o link do arquivo e lembre que o arquivo descreve a imagem, mas não a gera: a foto precisa ser feita e a arte montada (por exemplo, no Canva). Diga também que o material é uma orientação e não substitui um parecer jurídico ou a consulta ao CRO-SP.
