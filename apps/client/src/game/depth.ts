/**
 * Ordem de desenho dos objetos da sala (móveis e avatar), de trás para frente.
 *
 * Cada objeto é uma caixa no piso, em coordenadas de tile (o centro do tile é
 * inteiro, então um tile vai de -0.5 a +0.5). Ordenar por um número só (por
 * exemplo x + y) erra com móveis compridos: o avatar ao lado da cabeceira de
 * uma cama longa ficaria atrás dela. Por isso a ordem sai de comparar as caixas
 * duas a duas: quem fica todo antes no eixo x ou no eixo y está atrás.
 */
export interface DepthBox {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

const EPS = 1e-6;

/** `a` fica atrás de `b`? Vale para caixas que não se sobrepõem no piso. */
export function isBehind(a: DepthBox, b: DepthBox): boolean {
  return a.maxX <= b.minX + EPS || a.maxY <= b.minY + EPS;
}

/** As caixas se cruzam na horizontal da tela (eixo x − y)? Se não, a ordem não importa. */
function overlapOnScreen(a: DepthBox, b: DepthBox): boolean {
  return a.minX - a.maxY < b.maxX - b.minY - EPS && b.minX - b.maxY < a.maxX - a.minY - EPS;
}

/** Quanto mais para a frente, maior. Desempate e plano B. */
function frontness(box: DepthBox): number {
  return box.minX + box.maxX + box.minY + box.maxY;
}

/** Índices das caixas na ordem de desenho, de trás para frente. */
export function depthOrder(boxes: readonly DepthBox[]): number[] {
  const n = boxes.length;
  /** after[i]: quem tem que ser desenhado depois de i. */
  const after: number[][] = boxes.map(() => []);
  /** Quantos ainda têm que ser desenhados antes de cada um. */
  const waiting = new Array<number>(n).fill(0);

  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const a = boxes[i]!;
      const b = boxes[j]!;
      if (!overlapOnScreen(a, b)) continue;
      const aBehind = isBehind(a, b);
      const bBehind = isBehind(b, a);
      const back = aBehind !== bBehind ? (aBehind ? i : j) : frontness(a) <= frontness(b) ? i : j;
      const front = back === i ? j : i;
      after[back]!.push(front);
      waiting[front]!++;
    }
  }

  const done = new Array<boolean>(n).fill(false);
  const order: number[] = [];
  const pick = (ready: (k: number) => boolean) => {
    let best = -1;
    for (let k = 0; k < n; k++) {
      if (done[k] || !ready(k)) continue;
      if (best < 0 || frontness(boxes[k]!) < frontness(boxes[best]!)) best = k;
    }
    return best;
  };
  while (order.length < n) {
    // Sem ninguém livre só se houver ciclo (não deveria): segue pelo mais de trás.
    let next = pick((k) => waiting[k] === 0);
    if (next < 0) next = pick(() => true);
    done[next] = true;
    order.push(next);
    for (const k of after[next]!) waiting[k]!--;
  }
  return order;
}
