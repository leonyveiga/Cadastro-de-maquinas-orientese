<?php
declare(strict_types=1);
header("Content-Security-Policy: default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'self'; base-uri 'self'");
header('X-Content-Type-Options: nosniff');
$v = static fn(string $f): string => $f . '?v=' . filemtime(__DIR__ . '/' . $f);
?>
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Oriente-se | Cadastro de Máquinas e QR de Suporte</title>
  <style id="pg"></style>
  <link rel="stylesheet" href="<?= $v('assets/css/app.css') ?>">
</head>
<body>
  <header>
    <div class="header-inner">
      <!-- Emblema Lótus Oriente-se -->
      <svg class="brand-mark" viewBox="0 0 120 105" aria-hidden="true">
        <path d="M60 98 C25 92 8 68 8 40 C26 42 44 62 60 98 Z" fill="#7A7D7D"/>
        <path d="M60 98 C95 92 112 68 112 40 C94 42 76 62 60 98 Z" fill="#7A7D7D"/>
        <path d="M60 98 C34 84 26 52 34 24 C50 32 56 62 60 98 Z" fill="#7A7D7D"/>
        <path d="M60 98 C86 84 94 52 86 24 C70 32 64 62 60 98 Z" fill="#7A7D7D"/>
        <path d="M60 98 C36 70 36 32 60 6 C84 32 84 70 60 98 Z" fill="#E02B27"/>
      </svg>
      <div>
        <h1>Cadastro de máquinas <span class="badge">Oriente-se</span></h1>
        <p>Cada máquina recebe um ID único. O QR abre o WhatsApp do suporte com todas as informações preenchidas.</p>
      </div>
    </div>
  </header>

  <main>
    <section class="accent-red" aria-labelledby="sec-cadastro">
      <h2 id="sec-cadastro">Nova máquina</h2>
      <form id="formMaquina" novalidate>
        <div class="grid">
          <label><span class="req">Empresa</span><input id="emp" required value="Oriente-se Ltda" placeholder="Ex.: Oriente-se Ltda"></label>
          <label><span class="req">Sigla da empresa</span><input id="empS" required maxlength="6" value="ORIE" placeholder="ORIE"></label>
          <label><span class="req">Setor</span><input id="set" required placeholder="Ex.: Financeiro"></label>
          <label><span class="req">Sigla do setor</span><input id="setS" required maxlength="5" placeholder="FIN"></label>
          <label>Filial / cidade<input id="fil" placeholder="Ex.: Contagem - MG"></label>
          <label>Nome da máquina<input id="nome" placeholder="Ex.: PC-FIN-07 ou nome do host"></label>
          <label>N° de série<input id="serie" placeholder="Conforme etiqueta do fabricante"></label>
          <label>Descrição (opcional)<input id="desc" placeholder="Dell Optiplex, mesa 4"></label>
        </div>

        <div class="box">
          <label class="chk"><input type="checkbox" id="comp"> Computador</label>
          <div id="compBox" hidden>
            <div class="grid">
              <label><span class="req">Processador</span><input id="cpu" data-comp-req placeholder="Ex.: Intel Core i5-4570"></label>
              <label><span class="req">Quantidade de RAM (GB)</span><input id="ramQ" data-comp-req type="number" min="1" step="1" placeholder="Ex.: 8"></label>
              <label><span class="req">Tipo de RAM</span>
                <select id="ramT" data-comp-req>
                  <option value="">Selecione</option>
                  <option value="DDR3">DDR3</option>
                  <option value="DDR4">DDR4</option>
                  <option value="DDR5">DDR5</option>
                </select>
              </label>
              <label><span class="req">Frequência da RAM (MHz)</span>
                <select id="ramF" data-comp-req disabled>
                  <option value="">Selecione o tipo de RAM primeiro</option>
                </select>
              </label>
              <label><span class="req">Versão do SO</span><input id="so" data-comp-req list="sos" placeholder="Windows 11 Pro 23H2"></label>
            </div>
            <datalist id="sos">
              <option value="Windows 11 Pro">
              <option value="Windows 11 Home">
              <option value="Windows 10 Pro">
              <option value="Windows 10 Home">
              <option value="Windows 7">
              <option value="Windows Server 2022">
              <option value="Ubuntu 24.04">
            </datalist>

            <label class="chk nb-toggle"><input type="checkbox" id="nb"> É notebook</label>
            <div class="aux" id="nbBox" hidden>
              <label class="chk"><input type="checkbox" id="tec"> Possui teclado auxiliar</label>
              <label class="chk"><input type="checkbox" id="mou"> Possui mouse auxiliar</label>
            </div>
          </div>
        </div>

        <div class="prev" id="prev" hidden>
          <canvas id="pc" width="400" height="520" aria-label="Pré-visualização da etiqueta QR"></canvas>
          <div class="prev-info">
            <code id="pid"></code>
            <small id="plink"></small>
            <button type="button" id="dlPrev" class="btn-dark btn-sm">Baixar imagem da etiqueta (.png)</button>
          </div>
        </div>

        <div class="row">
          <button type="submit" id="add">Cadastrar e gerar QR</button>
          <button type="button" id="clear" class="btn-clear">Limpar formulário</button>
        </div>
      </form>
    </section>

    <section aria-labelledby="sec-lista">
      <h2 id="sec-lista">Máquinas cadastradas (<span id="count">0</span>)</h2>
      <div class="search-box">
        <input type="search" id="search" aria-label="Buscar máquinas cadastradas" placeholder="Buscar por ID, nome, empresa, setor ou série...">
        <button type="button" id="clearSearch" class="sec">Limpar busca</button>
      </div>

      <div id="list" aria-live="polite"></div>

      <div class="row">
        <label>Modelo da etiqueta (Impressão / Download)
          <select id="lbl">
            <option value="sq">Quadrada 5 × 5 cm</option>
            <option value="md">Retangular 7 × 2 cm</option>
            <option value="st">Retangular 5 × 1,5 cm</option>
          </select>
        </label>
        <label>Papel
          <select id="paper">
            <option value="a4">Folha A4 (várias por página)</option>
            <option value="roll">Impressora de etiquetas (1 por etiqueta)</option>
          </select>
        </label>
        <button type="button" id="print" class="btn-dark">Imprimir selecionadas</button>
      </div>

      <div class="row">
        <button type="button" class="btn-dark" id="impApp">Importar Coleta do App (.CSV / .JSON)</button>
        <input type="file" id="fileApp" accept=".csv,.json" hidden>
        <button type="button" class="sec" id="xlsx">Exportar XLSX</button>
        <button type="button" class="sec" id="impx">Importar XLSX</button>
        <input type="file" id="filex" accept=".xlsx,.xls" hidden>
        <button type="button" class="sec" id="csv">Exportar CSV</button>
        <button type="button" class="sec" id="json">Exportar backup (JSON)</button>
        <button type="button" class="sec" id="imp">Importar backup</button>
        <input type="file" id="file" accept=".json" hidden>
      </div>
    </section>

    <section aria-labelledby="sec-config">
      <h2 id="sec-config">Configuração</h2>
      <div class="grid">
        <label>WhatsApp do suporte (DDI+DDD+número)
          <input id="wa" type="tel" value="5531971590903" placeholder="5531999999999">
        </label>
        <label>Mensagem inicial
          <input id="msg" value="Olá! Preciso de suporte.">
        </label>
      </div>
      <div class="backup-hint">
        <strong>Dica:</strong> Faça backup em JSON com frequência. Os dados ficam no banco MariaDB deste servidor.
      </div>
    </section>
  </main>

  <div id="sheet" aria-hidden="true"></div>
  <div class="toast" id="toast" role="status" aria-live="polite"></div>

  <script src="<?= $v('assets/vendor/qrcode-generator/qrcode.js') ?>"></script>
  <script src="<?= $v('assets/vendor/xlsx/xlsx.full.min.js') ?>"></script>
  <script type="module" src="assets/js/main.js"></script>
</body>
</html>
