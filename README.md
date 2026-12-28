# Cadastro de máquinas e QR de suporte (XAMPP)

Requisitos: XAMPP com PHP 8.1 ou superior (Apache + MySQL/MariaDB).

## Instalação
1. Extraia a pasta `cadastro-maquinas` em `C:\xampp\htdocs\`.
2. No XAMPP Control Panel, inicie **Apache** e **MySQL**.
3. Abra http://localhost/phpmyadmin, aba **Importar**, e envie `database/schema.sql`.
4. Acesse http://localhost/cadastro-maquinas/

## Trazer os dados da versão antiga
Os cadastros antigos estão no navegador, não no arquivo HTML. Abra o HTML antigo no mesmo
navegador de sempre, clique em **Exportar backup (JSON)** e, na versão nova, use **Importar backup**.
Os IDs das etiquetas já impressas são mantidos.

## Estrutura
    public/     única pasta servida: index.php, api/, assets/ (css, js, vendor)
    src/        regras de negócio e acesso ao banco
    config/     config.php (credenciais; fora do Git)
    database/   schema.sql
    storage/    logs
    tools/      cópia das bibliotecas para public/assets/vendor

## Antes de usar de verdade
**Usuário do banco.** O `root` sem senha é o padrão do XAMPP. Defina uma senha para o root e crie
um usuário só para o app (aba SQL do phpMyAdmin), depois ajuste `config/config.php`:

    CREATE USER 'maquinas'@'localhost' IDENTIFIED BY 'TroqueEstaSenha';
    CREATE USER 'maquinas'@'127.0.0.1' IDENTIFIED BY 'TroqueEstaSenha';
    GRANT SELECT, INSERT, UPDATE, DELETE ON cadastro_maquinas.* TO 'maquinas'@'localhost';
    GRANT SELECT, INSERT, UPDATE, DELETE ON cadastro_maquinas.* TO 'maquinas'@'127.0.0.1';

**Acesso pela rede.** Por padrão só o próprio computador acessa (`Require local` no `.htaccess` da raiz).
O app não tem login: quem alcançar a página pode editar e excluir. Para liberar a rede interna,
troque por, por exemplo, `Require ip 127.0.0.1 ::1 192.168.0.0/24` (use a faixa da sua rede).
Não publique na internet.

**Backup do banco** (agende no Agendador de Tarefas):

    C:\xampp\mysql\bin\mysqldump.exe -u root -p --default-character-set=utf8mb4 --result-file=C:\backup\maquinas.sql cadastro_maquinas

## Dependências
`qrcode-generator` 1.4.4 e `xlsx` 0.18.5 já vêm em `public/assets/vendor` (funciona sem internet).
Para recopiar: `npm install && npm run vendor`.
A `xlsx` 0.18.5 tem falhas conhecidas na leitura de arquivos maliciosos (CVE-2023-30533, CVE-2024-22363):
importe apenas planilhas de origem confiável, ou atualize pela distribuição oficial da SheetJS.

## O que mudou em relação ao HTML único
- Dados no MariaDB, compartilhados entre navegadores, no lugar do localStorage.
- A numeração é gerada no servidor e o número de máquina excluída não é reutilizado.
