// Exemplo de cobertura de material: saldo no fim de cada dia, com uma entrega marcada.
export const DIAS = 10;
export const ENTREGA = { dia: 5, quanto: 900 };
const ESTOQUE = 1200;

/** `falta` é o primeiro dia em que o estoque não cobre o consumo; zero quando cobre todos. */
export const cobertura = (consumo: number) => {
  let saldo = ESTOQUE;
  let falta = 0;
  const saldos = Array.from({ length: DIAS }, (_, i) => {
    saldo += (i + 1 === ENTREGA.dia ? ENTREGA.quanto : 0) - consumo;
    if (saldo < 0) { falta ||= i + 1; saldo = 0; }
    return saldo;
  });
  return { saldos, falta };
};
