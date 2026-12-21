# Bateu Fome

Cardápio digital grátis com pedido pelo WhatsApp, sem mensalidade e sem taxa por pedido. Os produtos ficam numa planilha do Google da própria loja, e o site só lê essa planilha.

**Abrir:** https://paulomunari.com.br/bateu-fome/ ([ver um exemplo](https://paulomunari.com.br/bateu-fome/?l=exemplo))

![Painel da loja com a prévia do cardápio](docs/painel.png)

![Cardápio e pedido no celular](docs/celular.png)

- Com o login do Google, o painel cria e atualiza a planilha sozinho e envia as fotos do aparelho
- Painel do dia a dia: abrir e fechar a loja, marcar o que acabou, publicar mudanças
- Guia passo a passo que confere sozinho se cada etapa funcionou
- Editor de produtos, com tamanhos, adicionais, exemplos prontos e lista colada
- Cardápio para celular, com busca, entrega ou retirada com horário, Pix copia e cola, troco e entrega grátis a partir de um valor
- Pedido pronto no WhatsApp da loja
- Link, QR Code e cartaz para imprimir, que não mudam quando os preços mudam
- Painel em português, inglês e espanhol, com tema claro e escuro

Para abrir no computador: `python -m http.server 8797` e depois `http://localhost:8797/`. Testes: `npm test`. Páginas em inglês e espanhol: `npm run idiomas` (gera `en/` e `es/` a partir do `index.html` e de `i18n/`).

## Ligar o login do Google

Sem isto, o guia usa o caminho manual, de copiar e colar na planilha.

1. Em console.cloud.google.com, crie um projeto e ative a **Google Sheets API** e a **Google Drive API**.
2. Em Google Auth Platform, preencha o nome do app e o e-mail, escolha público **Externo** e adicione a permissão `drive.file`.
3. Em Clientes, crie um do tipo **Aplicativo da Web** com as origens JavaScript `http://localhost`, `http://localhost:8797` e `https://paulomunari.com.br`.
4. Cole o ID do cliente em `js/config.js`. Ele é público; a chave secreta não é usada e não deve entrar no projeto.
5. Em Público-alvo, publique o app. Em modo de teste, só entram as contas cadastradas.

## Licença

© 2026 Paulo Munari. Código sob a [PolyForm Internal Use 1.0.0](LICENSE.md): dá para usar e modificar, inclusive no próprio negócio, mas não vender nem redistribuir. Componentes de terceiros em [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md). [Termos de uso e privacidade](https://paulomunari.com.br/bateu-fome/termos.html).
