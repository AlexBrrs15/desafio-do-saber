import { describe, it, expect } from "vitest";

describe("Testes iniciais do Desafio do Saber", () => {

    it("deve confirmar que o ambiente de testes está funcionando", () => {
        const resultado = 2 + 3;

        expect(resultado).toBe(5);
    });

});