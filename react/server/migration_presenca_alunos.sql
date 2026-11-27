-- Execute uma vez para armazenar a chamada diária dos alunos em sala.
USE escola_segura;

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
