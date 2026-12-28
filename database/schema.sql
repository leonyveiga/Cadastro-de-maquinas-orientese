SET NAMES utf8mb4;
CREATE DATABASE IF NOT EXISTS cadastro_maquinas CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE cadastro_maquinas;

CREATE TABLE IF NOT EXISTS maquinas (
  seq         INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  id          VARCHAR(40)  NOT NULL,
  emp         VARCHAR(12)  NOT NULL,
  setor_sigla VARCHAR(12)  NOT NULL,
  num         INT UNSIGNED NOT NULL,
  empresa     VARCHAR(120) NOT NULL,
  setor       VARCHAR(120) NOT NULL,
  filial      VARCHAR(120) NOT NULL DEFAULT '',
  nome        VARCHAR(120) NULL,
  serie       VARCHAR(120) NOT NULL DEFAULT '',
  descricao   VARCHAR(255) NOT NULL DEFAULT '',
  comp        TINYINT(1)   NOT NULL DEFAULT 0,
  cpu         VARCHAR(120) NOT NULL DEFAULT '',
  ram_qtd     VARCHAR(8)   NOT NULL DEFAULT '',
  ram_tipo    VARCHAR(8)   NOT NULL DEFAULT '',
  ram_freq    VARCHAR(8)   NOT NULL DEFAULT '',
  so          VARCHAR(120) NOT NULL DEFAULT '',
  nb          TINYINT(1)   NOT NULL DEFAULT 0,
  tec         TINYINT(1)   NOT NULL DEFAULT 0,
  mou         TINYINT(1)   NOT NULL DEFAULT 0,
  created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP    NULL DEFAULT NULL,
  UNIQUE KEY uk_maquina_id (id),
  UNIQUE KEY uk_empresa_nome (empresa, nome)
) ENGINE=InnoDB;

-- Numeração por empresa+setor. Números de máquinas excluídas não são reutilizados.
CREATE TABLE IF NOT EXISTS sequencias (
  emp         VARCHAR(12)  NOT NULL,
  setor_sigla VARCHAR(12)  NOT NULL,
  ultimo      INT UNSIGNED NOT NULL,
  PRIMARY KEY (emp, setor_sigla)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS configuracoes (
  chave VARCHAR(20)  NOT NULL PRIMARY KEY,
  valor VARCHAR(500) NOT NULL
) ENGINE=InnoDB;

INSERT IGNORE INTO configuracoes (chave, valor) VALUES
  ('wa', '5531971590903'),
  ('msg', 'Olá! Preciso de suporte.'),
  ('lbl', 'sq'),
  ('paper', 'a4');
