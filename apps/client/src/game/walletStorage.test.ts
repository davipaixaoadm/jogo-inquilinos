import { describe, expect, it } from 'vitest';
import { TEST_MONEY, testMoneyMode, withTestMoney } from './walletStorage';

describe('dinheiro infinito (teste)', () => {
  it('o link liga e desliga; sem nada no link, vale o salvo', () => {
    expect(testMoneyMode('?dinheiro=infinito', false)).toBe(true);
    expect(testMoneyMode('?dinheiro=normal', true)).toBe(false);
    expect(testMoneyMode('', true)).toBe(true);
    expect(testMoneyMode('', false)).toBe(false);
    expect(testMoneyMode('?x=1&dinheiro=infinito', false)).toBe(true);
  });

  it('ligado, o dinheiro fica sempre cheio e os preços pagos continuam', () => {
    const wallet = { money: 120, paid: { 'movel-1': 80 } };
    expect(withTestMoney(wallet, true)).toEqual({ money: TEST_MONEY, paid: { 'movel-1': 80 } });
    expect(withTestMoney(wallet, false)).toBe(wallet);
  });
});
