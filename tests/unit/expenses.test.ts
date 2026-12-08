import { describe, expect, it } from "vitest";

import {
  balances,
  buildExpense,
  formatEuros,
  minTransfers,
  parseEuros,
  splitByAmounts,
  splitByShares,
  splitEqual,
} from "@/lib/expenses";

const sum = (l: { amountCents: number }[]) => l.reduce((a, b) => a + b.amountCents, 0);
const A = "00000000-0000-4000-8000-00000000000a";
const B = "00000000-0000-4000-8000-00000000000b";
const C = "00000000-0000-4000-8000-00000000000c";

describe("repartos", () => {
  it("a partes iguales: el céntimo sobrante, de forma determinista", () => {
    const s = splitEqual(1000, [C, A, B]);
    expect(s).toEqual([
      { participantId: A, amountCents: 334 },
      { participantId: B, amountCents: 333 },
      { participantId: C, amountCents: 333 },
    ]);
    expect(sum(s)).toBe(1000);
    expect(splitEqual(1000, [B, A, C])).toEqual(s);
    expect(splitEqual(0, [A])).toEqual([]);
  });

  it("por partes con mayor resto", () => {
    const s = splitByShares(1000, [
      { participantId: A, shares: 2 },
      { participantId: B, shares: 1 },
    ]);
    expect(s).toEqual([
      { participantId: A, amountCents: 667 },
      { participantId: B, amountCents: 333 },
    ]);
    expect(
      sum(
        splitByShares(101, [
          { participantId: A, shares: 1 },
          { participantId: B, shares: 1 },
          { participantId: C, shares: 1 },
        ]),
      ),
    ).toBe(101);
  });

  it("importes a mano tienen que cuadrar", () => {
    expect(
      splitByAmounts(1000, [
        { participantId: A, amountCents: 600 },
        { participantId: B, amountCents: 400 },
      ]),
    ).not.toBeNull();
    expect(splitByAmounts(1000, [{ participantId: A, amountCents: 600 }])).toBeNull();
  });
});

describe("balance y transferencias", () => {
  it("cena entre tres: dos transferencias", () => {
    const net = balances([
      { paidBy: A, amountCents: 9000, splits: splitEqual(9000, [A, B, C]) },
      { paidBy: B, amountCents: 3000, splits: splitEqual(3000, [A, B, C]) },
    ]);
    expect(net.get(A)).toBe(5000);
    expect(net.get(B)).toBe(-1000);
    expect(net.get(C)).toBe(-4000);
    expect(minTransfers(net)).toEqual([
      { from: C, to: A, amountCents: 4000 },
      { from: B, to: A, amountCents: 1000 },
    ]);
  });

  it("lo pagado (settlement) descuenta la deuda", () => {
    const expenses = [{ paidBy: A, amountCents: 2000, splits: splitEqual(2000, [A, B]) }];
    expect(minTransfers(balances(expenses, [{ from: B, to: A, amountCents: 1000 }]))).toEqual([]);
    expect(minTransfers(balances(expenses, [{ from: B, to: A, amountCents: 400 }]))).toEqual([
      { from: B, to: A, amountCents: 600 },
    ]);
  });

  it("los saldos suman cero", () => {
    const net = balances([
      { paidBy: B, amountCents: 1001, splits: splitEqual(1001, [A, B, C]) },
      { paidBy: C, amountCents: 333, splits: splitEqual(333, [A, B]) },
    ]);
    expect([...net.values()].reduce((a, b) => a + b, 0)).toBe(0);
  });
});

describe("importes", () => {
  it("parsea y formatea en euros", () => {
    expect(parseEuros("12,50")).toBe(1250);
    expect(parseEuros("12.5")).toBe(1250);
    expect(parseEuros("7 €")).toBe(700);
    expect(parseEuros("abc")).toBeNull();
    expect(parseEuros("1,234")).toBeNull();
    expect(formatEuros(1250)).toBe("12,50 €");
    expect(formatEuros(123456)).toBe("1234,56 €"); // norma española: sin punto con 4 cifras
    expect(formatEuros(12345678)).toBe("123.456,78 €");
    expect(formatEuros(-5)).toBe("-0,05 €");
  });
});

describe("buildExpense", () => {
  it("valida y reparte", () => {
    const r = buildExpense({
      description: " Carbón ",
      amount: "12",
      paidBy: A,
      mode: "equal",
      among: [A, B],
    });
    expect(r).toMatchObject({ ok: true, description: "Carbón", amountCents: 1200 });
    expect(
      buildExpense({ description: "", amount: "12", paidBy: A, mode: "equal", among: [A] }).ok,
    ).toBe(false);
    expect(
      buildExpense({ description: "x", amount: "0", paidBy: A, mode: "equal", among: [A] }).ok,
    ).toBe(false);
    expect(
      buildExpense({ description: "x", amount: "10", paidBy: A, mode: "equal", among: [] }).ok,
    ).toBe(false);
    const bad = buildExpense({
      description: "x",
      amount: "10",
      paidBy: A,
      mode: "amounts",
      amounts: { [A]: "3" },
    });
    expect(bad).toEqual({ ok: false, message: "Los importes tienen que sumar 10,00 €." });
    const shares = buildExpense({
      description: "x",
      amount: "9",
      paidBy: A,
      mode: "shares",
      shares: { [A]: 2, [B]: 1 },
    });
    expect(shares.ok && shares.splits).toEqual([
      { participantId: A, amountCents: 600 },
      { participantId: B, amountCents: 300 },
    ]);
  });
});
