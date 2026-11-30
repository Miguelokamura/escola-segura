-- Esquema completo e atual do Escola Segura.
-- Execute este arquivo para criar a estrutura do banco.
-- Pode ser repetido em bancos com esta estrutura; tabelas existentes são preservadas.
CREATE DATABASE IF NOT EXISTS escola_segura CHARACTER SET utf8mb4;
USE escola_segura;

-- Administradores do painel.
CREATE TABLE IF NOT EXISTS administradores (
    id INT AUTO_INCREMENT PRIMARY KEY,
    usuario VARCHAR(50) UNIQUE NOT NULL,
    senha_hash VARCHAR(255) NOT NULL
);

-- Professores e turmas sob sua responsabilidade.
CREATE TABLE IF NOT EXISTS professores (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(120) NOT NULL,
    usuario VARCHAR(50) UNIQUE NOT NULL,
    senha_hash VARCHAR(255) NOT NULL,
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS professor_turmas (
    professor_id INT NOT NULL,
    turma VARCHAR(60) NOT NULL,
    PRIMARY KEY (professor_id, turma),
    FOREIGN KEY (professor_id) REFERENCES professores(id) ON DELETE CASCADE
);

-- Alunos cadastrados.
CREATE TABLE IF NOT EXISTS alunos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    matricula VARCHAR(20) UNIQUE NOT NULL,
    turma VARCHAR(60),
    curso_tecnico VARCHAR(100),
    responsavel VARCHAR(100),
    telefone VARCHAR(20),
    qr_token VARCHAR(64) UNIQUE NOT NULL,
    ativo BOOLEAN DEFAULT TRUE,
    criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 4.1 Confirmação diária de presença dos alunos em sala.
CREATE TABLE IF NOT EXISTS presencas_alunos (
    aluno_id INT NOT NULL,
    professor_id INT NULL,
    turma VARCHAR(60) NOT NULL,
    data_presenca DATE NOT NULL,
    status ENUM('PRESENTE','FALTOU') NOT NULL,
    confirmado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (aluno_id, data_presenca),
    FOREIGN KEY (aluno_id) REFERENCES alunos(id) ON DELETE CASCADE,
    FOREIGN KEY (professor_id) REFERENCES professores(id) ON DELETE SET NULL
);

-- Registros de entrada e saída, atrasos, bloqueios e justificativas.
CREATE TABLE IF NOT EXISTS registros (
    id INT AUTO_INCREMENT PRIMARY KEY,
    aluno_id INT NOT NULL,
    tipo ENUM('ENTRADA','SAIDA') NOT NULL,
    metodo ENUM('QRCODE','NFC') DEFAULT 'QRCODE',
    status ENUM('AUTORIZADO','ATRASADO','NEGADO') NOT NULL,
    minutos_atraso INT NULL,
    bloqueio_intervalo BOOLEAN NOT NULL DEFAULT FALSE,
    justificativa VARCHAR(500) NULL,
    arduino_event_id VARCHAR(64) NULL UNIQUE,
    data_hora TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (aluno_id) REFERENCES alunos(id) ON DELETE CASCADE
);

-- Lista as tabelas criadas.
SHOW TABLES;
