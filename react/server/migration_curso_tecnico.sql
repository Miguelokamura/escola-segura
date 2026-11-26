-- Migração pontual: adiciona o curso técnico aos alunos existentes.
USE escola_segura;

ALTER TABLE alunos
    ADD COLUMN curso_tecnico VARCHAR(100) NULL AFTER turma;

ALTER TABLE alunos
    MODIFY COLUMN turma VARCHAR(60);
