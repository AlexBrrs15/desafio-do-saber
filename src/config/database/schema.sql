-- 1. Usuários
CREATE TABLE IF NOT EXISTS usuarios (
    id SERIAL PRIMARY KEY,
    nome VARCHAR(150) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    senha_hash TEXT NOT NULL,
    perfil VARCHAR(20) NOT NULL DEFAULT 'estudante'
        CHECK (perfil IN ('estudante', 'administrador')),
    criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Anos escolares
CREATE TABLE IF NOT EXISTS anos_escolares (
    id SERIAL PRIMARY KEY,
    nome VARCHAR(50) NOT NULL UNIQUE
);

-- 3. Disciplinas
CREATE TABLE IF NOT EXISTS disciplinas (
    id SERIAL PRIMARY KEY,
    nome VARCHAR(100) NOT NULL UNIQUE,
    descricao TEXT
);

-- 4. Níveis de pontuação
CREATE TABLE IF NOT EXISTS niveis (
    id SERIAL PRIMARY KEY,
    nome VARCHAR(50) NOT NULL UNIQUE,
    pontos_minimos INTEGER NOT NULL UNIQUE
        CHECK (pontos_minimos >= 0)
);

-- 5. Desafios contextualizados
CREATE TABLE IF NOT EXISTS desafios (
    id SERIAL PRIMARY KEY,
    titulo VARCHAR(200) NOT NULL,
    contexto TEXT NOT NULL,
    ano_escolar_id INTEGER NOT NULL
        REFERENCES anos_escolares(id),
    disciplina_id INTEGER NOT NULL
        REFERENCES disciplinas(id),
    status VARCHAR(20) NOT NULL DEFAULT 'pendente'
        CHECK (status IN ('pendente', 'aprovado', 'rejeitado')),
    criado_por INTEGER REFERENCES usuarios(id),
    criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 6. Questões relacionadas aos desafios
CREATE TABLE IF NOT EXISTS questoes (
    id SERIAL PRIMARY KEY,
    desafio_id INTEGER NOT NULL
        REFERENCES desafios(id) ON DELETE CASCADE,
    enunciado TEXT NOT NULL,
    alternativas JSONB NOT NULL,
    resposta_correta VARCHAR(10) NOT NULL,
    explicacao TEXT,
    ordem INTEGER NOT NULL DEFAULT 1
);

-- 7. Tentativas dos estudantes
CREATE TABLE IF NOT EXISTS tentativas (
    id SERIAL PRIMARY KEY,
    usuario_id INTEGER NOT NULL
        REFERENCES usuarios(id),
    desafio_id INTEGER NOT NULL
        REFERENCES desafios(id),
    pontuacao INTEGER NOT NULL DEFAULT 0,
    pontos_obtidos INTEGER NOT NULL DEFAULT 0,
    iniciada_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    concluida_em TIMESTAMP
);

-- 8. Respostas dos estudantes
CREATE TABLE IF NOT EXISTS respostas (
    id SERIAL PRIMARY KEY,
    tentativa_id INTEGER NOT NULL
        REFERENCES tentativas(id) ON DELETE CASCADE,
    questao_id INTEGER NOT NULL
        REFERENCES questoes(id),
    resposta_selecionada VARCHAR(10),
    correta BOOLEAN NOT NULL DEFAULT FALSE,
    UNIQUE (tentativa_id, questao_id)
);

-- 9. Pontuação e nível dos usuários
CREATE TABLE IF NOT EXISTS progresso_usuarios (
    id SERIAL PRIMARY KEY,
    usuario_id INTEGER NOT NULL UNIQUE
        REFERENCES usuarios(id) ON DELETE CASCADE,
    pontos_totais INTEGER NOT NULL DEFAULT 0,
    nivel_id INTEGER REFERENCES niveis(id)
);