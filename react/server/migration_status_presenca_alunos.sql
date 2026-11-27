-- Atualiza a tabela da chamada criada na versão anterior da confirmação.
USE escola_segura;

ALTER TABLE presencas_alunos
    ADD COLUMN status ENUM('PRESENTE','FALTOU') NOT NULL DEFAULT 'PRESENTE' AFTER turma;
