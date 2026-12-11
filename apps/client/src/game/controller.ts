import {
  blockedTiles,
  buyFurniture,
  canPlace,
  createRoom,
  findFreeSpot,
  findPath,
  floorAt,
  formatMoney,
  FURNITURE_TYPES,
  furnitureType,
  isFloorItem,
  isInsideRoom,
  isWallItem,
  itemsOn,
  nextDirections,
  occupiedTiles,
  otherWall,
  putFurniture,
  renovate,
  renovationEstimate,
  sameTile,
  sellFurniture,
  setFloor,
  setWall,
  wallAt,
  storeFurniture,
  withMoved,
  type PlacedFurniture,
  type Estimate,
  type FinishKind,
  type Room,
  type RoomFinishes,
  type RoomLayout,
  type FurnitureType,
  type Tile,
  type Wallet,
} from '@inquilinos/shared';
import { furnitureArt, furnitureSurface } from '../furniture/art';
import {
  clampCamera,
  fitCamera,
  panCamera,
  screenToWorld,
  zoomCameraAt,
  zoomLimits,
  type Camera,
} from './camera';
import { depthOrder } from './depth';
import {
  ART_SCALE,
  avatarBox,
  dropTarget,
  furnitureBox,
  furnitureLift,
  furnitureRect,
  hitFurniture,
  wallSpot,
  wallTarget,
  type TopSurface,
} from './furniture';
import { distance, listenGestures } from './gestures';
import { roomSurfaces, wallSegmentAt, type SurfaceChoice } from './surfaces';
import { DEFAULT_FLOOR, DEFAULT_WALL, surfaceArt } from '../surfaces/art';
import { tileToWorld, worldToTile, type Point } from './iso';
import { loadFinishes, saveFinishes } from './finishStorage';
import { loadLayout, saveLayout } from './layoutStorage';
import { loadWallet, saveWallet } from './walletStorage';
import { Walker } from './walker';
import { AVATAR_ID, type CreateView, type FurnitureSprite, type SceneView } from './engines/types';

export interface GameStats {
  fps: number;
}

/** Móvel como a interface mostra: o id dele na sala e o item do catálogo. */
export interface FurnitureLabel {
  id: string;
  type: FurnitureType;
}

/** Móvel do inventário: na sala ou guardado, e quanto o jogador pagou. */
export interface InventoryItem extends FurnitureLabel {
  placed: boolean;
  paid: number;
}

/**
 * O que a reforma pinta: o piso ou a parede `id`, ou, com `id` null, tirar
 * (volta ao cimento ou ao reboco).
 */
export interface RenovationTool {
  kind: FinishKind;
  id: string | null;
}

/** Reforma aberta, como a interface mostra: a ferramenta e o orçamento até agora. */
export interface RenovationUi extends Estimate {
  /** Null: nada escolhido (um dedo move a câmera). */
  tool: RenovationTool | null;
}

/** O que a interface (React) mostra. */
export interface GameUiState {
  money: number;
  /** Móveis do jogador (na sala e guardados), na ordem do catálogo. */
  inventory: InventoryItem[];
  /** Móvel selecionado para mexer. */
  selected: FurnitureLabel | null;
  /** Aviso curto; some sozinho. */
  message: string | null;
  /** Reforma aberta (a casa sem móveis), ou null. */
  renovation: RenovationUi | null;
}

/** Jogo rodando: estado para a interface e ações dos botões. */
export interface Game {
  getState(): GameUiState;
  subscribe(listener: () => void): () => void;
  /** Põe na sala um móvel guardado, no lugar livre mais perto do meio, já selecionado. */
  placeStored(id: string): void;
  /** Compra um item do catálogo; ele fica guardado. */
  buy(typeId: string): void;
  /** Vende um móvel do jogador (na sala ou guardado) pela metade do que pagou. */
  sell(id: string): void;
  rotateSelected(): void;
  storeSelected(): void;
  deselect(): void;
  /** Abre a reforma: a casa sem móveis, para pôr e tirar pisos e paredes. */
  startRenovation(): void;
  /** Escolhe o que pintar (null: nada). */
  chooseFinish(tool: RenovationTool | null): void;
  /** Desfaz o rascunho e fecha a reforma, sem custo. */
  cancelRenovation(): void;
  /** Paga o orçamento de uma vez, grava os pisos e as paredes e fecha a reforma. */
  finishRenovation(): void;
  destroy(): void;
}

/** Kitnet: 6 tiles no eixo x e 8 no eixo y (ver docs/GDD.md). */
const KITNET_WIDTH = 6;
const KITNET_DEPTH = 8;
const AVATAR_START: Tile = { x: 1, y: 1 };
const MESSAGE_MS = 2500;
/** Opacidade do móvel enquanto é arrastado, para ver o piso embaixo. */
const DRAG_ALPHA = 0.6;
/** Avermelha o móvel arrastado quando o lugar não serve. */
const INVALID_TINT = 0xff8080;
/** Passo da pincelada (px de mundo, menos que meio tile): o arrastar rápido não pula tiles. */
const PAINT_STEP = 8;

const tileKey = (tile: Tile) => `${tile.x},${tile.y}`;

/** Tile livre mais perto de `wanted` (o layout salvo pode ter um móvel onde o avatar começa). */
function nearestWalkable(room: Room, wanted: Tile, isWalkable: (tile: Tile) => boolean): Tile {
  let best = wanted;
  let bestDistance = Infinity;
  for (let y = 0; y < room.depth; y++) {
    for (let x = 0; x < room.width; x++) {
      const distance = (x - wanted.x) ** 2 + (y - wanted.y) ** 2;
      if (distance < bestDistance && isWalkable({ x, y })) {
        best = { x, y };
        bestDistance = distance;
      }
    }
  }
  return best;
}

/** Móvel selecionado. `preview` é onde ele aparece agora (muda enquanto arrasta). */
interface Selection {
  id: string;
  preview: PlacedFurniture;
  /**
   * Arrastando: distância do dedo até o centro do tile de trás (subido, se
   * o item está em cima de um tampo), em px de mundo.
   */
  grab: Point | null;
  /** O lugar do `preview` é válido. */
  valid: boolean;
}

/** Reforma aberta: o rascunho dos pisos, que só vale ao concluir. */
interface RenovationDraft {
  draft: RoomFinishes;
  tool: RenovationTool | null;
  /** O rascunho antes da pincelada: se encostar um segundo dedo, volta para ele. */
  strokeStart: RoomFinishes | null;
  /** Último ponto da pincelada, em px de mundo. */
  last: Point | null;
}

/**
 * Kitnet: tocar no piso para andar (desviando dos móveis), arrastar para
 * mover a câmera, pinça para zoom. Toque longo num móvel seleciona e arrasta;
 * com ele selecionado, dá para girar e guardar pelos botões.
 */
export async function startGame(
  host: HTMLElement,
  createView: CreateView,
  onStats?: (stats: GameStats) => void,
): Promise<Game> {
  const room = createRoom(KITNET_WIDTH, KITNET_DEPTH);
  let layout = loadLayout(room);
  let wallet: Wallet = loadWallet(layout);
  saveWallet(wallet);
  let blocked = new Set<string>();
  const updateBlocked = () => {
    blocked = new Set(blockedTiles(layout.placed).map(tileKey));
  };
  updateBlocked();
  const isWalkable = (tile: Tile) => isInsideRoom(room, tile) && !blocked.has(tileKey(tile));
  const walker = new Walker(nearestWalkable(room, AVATAR_START, isWalkable));
  let marker: Tile | null = null;
  let view: SceneView | null = null;
  let selection: Selection | null = null;
  let finishes = loadFinishes(room);
  let renovation: RenovationDraft | null = null;

  // Estado da interface.
  let message: string | null = null;
  let messageTimer: ReturnType<typeof setTimeout> | null = null;
  const listeners = new Set<() => void>();
  const catalogOrder = Object.keys(FURNITURE_TYPES);
  const label = (id: string, typeId: string): FurnitureLabel => ({
    id,
    type: furnitureType(typeId),
  });
  const placedIds = () => new Set(layout.placed.map((p) => p.id));
  const buildUiState = (): GameUiState => {
    const inRoom = placedIds();
    return {
      money: wallet.money,
      inventory: [...layout.placed, ...layout.stored]
        .sort((a, b) => catalogOrder.indexOf(a.type) - catalogOrder.indexOf(b.type))
        .map((item) => ({
          ...label(item.id, item.type),
          placed: inRoom.has(item.id),
          paid: wallet.paid[item.id] ?? 0,
        })),
      selected: selection ? label(selection.id, selection.preview.type) : null,
      message,
      renovation: renovation && {
        tool: renovation.tool,
        ...renovationEstimate(finishes, renovation.draft),
      },
    };
  };
  let uiState = buildUiState();
  const emit = () => {
    uiState = buildUiState();
    for (const listener of listeners) listener();
  };
  const showMessage = (text: string) => {
    message = text;
    emit();
    if (messageTimer) clearTimeout(messageTimer);
    messageTimer = setTimeout(() => {
      message = null;
      messageTimer = null;
      emit();
    }, MESSAGE_MS);
  };

  // Desenho dos móveis e ordem com o avatar.
  let sprites: FurnitureSprite[] = [];
  let depthIds: string[] = [];
  let furnitureBoxes: ReturnType<typeof furnitureBox>[] = [];
  let lastOrder: string[] = [];
  /** Quadros e tapetes: cada um na camada dele (não entram na ordem com os objetos). */
  let wallIds: string[] = [];
  let floorIds: string[] = [];
  /** Itens em cima de cada tampo, de trás para frente: desenhados logo depois do móvel. */
  let topIds = new Map<string, string[]>();
  /** Reordena móveis e avatar (só manda para o motor se mudar). */
  const updateDepth = (force = false) => {
    const boxes = [...furnitureBoxes, avatarBox(walker.position)];
    const order = [
      ...wallIds,
      ...floorIds,
      ...depthOrder(boxes).flatMap((i) => [depthIds[i]!, ...(topIds.get(depthIds[i]!) ?? [])]),
    ];
    if (!force && order.join(',') === lastOrder.join(',')) return;
    lastOrder = order;
    view?.setDepthOrder(order);
  };
  /** Os móveis como aparecem agora: o selecionado no `preview`, com o que está em cima dele. */
  const shownFurniture = () =>
    selection ? withMoved(layout.placed, selection.preview) : layout.placed;
  const render = () => {
    // Na reforma, a casa aparece vazia.
    const shown = renovation ? [] : shownFurniture();
    // O que está em cima do móvel arrastado vai junto, do mesmo jeito.
    const dragged = new Set(
      selection?.grab ? [selection.id, ...itemsOn(shown, selection.id).map((p) => p.id)] : [],
    );
    sprites = shown.map((placed) => {
      const art = furnitureArt(placed.type, placed.direction);
      const dragging = dragged.has(placed.id);
      return {
        id: placed.id,
        art,
        rect: furnitureRect(placed, art, furnitureLift(placed, shown)),
        alpha: dragging ? DRAG_ALPHA : 1,
        tint: dragging && !selection?.valid ? INVALID_TINT : undefined,
        floor: isFloorItem(placed),
        wall: isWallItem(placed),
      };
    });
    const objects = shown.filter(
      (p) => furnitureType(p.type).layer === 'object' && p.on === undefined,
    );
    wallIds = shown.filter(isWallItem).map((p) => p.id);
    floorIds = shown.filter(isFloorItem).map((p) => p.id);
    topIds = new Map(
      objects.map((base) => [
        base.id,
        itemsOn(shown, base.id)
          .sort((a, b) => a.x + a.y - (b.x + b.y))
          .map((p) => p.id),
      ]),
    );
    furnitureBoxes = objects.map(furnitureBox);
    depthIds = [...objects.map((p) => p.id), AVATAR_ID];
    view?.setFurniture(sprites);
    updateDepth(true);
    if (!selection) {
      view?.setHighlight([], 'selected');
    } else {
      const kind = selection.grab === null ? 'selected' : selection.valid ? 'valid' : 'invalid';
      const { preview } = selection;
      view?.setHighlight(occupiedTiles(preview), kind, {
        outlineOnly: isFloorItem(preview),
        lift: furnitureLift(preview, shown),
        ...(isWallItem(preview) ? { wall: preview.direction === 0 ? 0 : 1 } : {}),
      });
    }
  };

  // Piso e paredes: os da reforma (o rascunho, enquanto ela está aberta), ou o cimento e o reboco.
  const surfaceChoice: SurfaceChoice = {
    floor: (tile) => surfaceArt(floorAt(renovation?.draft ?? finishes, tile) ?? DEFAULT_FLOOR),
    wall: (side, index) =>
      surfaceArt(wallAt(renovation?.draft ?? finishes, { side, index }) ?? DEFAULT_WALL),
  };
  const drawSurfaces = () => view?.setSurfaces(roomSurfaces(room, surfaceChoice));

  /** Põe (ou tira) no rascunho o escolhido, no tile ou trecho de parede do ponto de mundo. */
  const paintAt = (world: Point): boolean => {
    if (!renovation?.tool) return false;
    const { kind, id } = renovation.tool;
    const { draft } = renovation;
    let next: RoomFinishes | null;
    if (kind === 'piso') {
      next = setFloor(room, draft, worldToTile(world), id);
    } else {
      const segment = wallSegmentAt(room, world);
      next = segment && setWall(room, draft, segment, id);
    }
    if (!next || next === draft) return false;
    renovation.draft = next;
    return true;
  };
  /** Pincelada do último ponto até `point` (px da tela), tile por tile. */
  const paintTo = (point: Point) => {
    if (!renovation) return;
    const world = screenToWorld(camera, point);
    const from = renovation.last ?? world;
    const steps = Math.max(1, Math.ceil(distance(from, world) / PAINT_STEP));
    let changed = false;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const step = { x: from.x + (world.x - from.x) * t, y: from.y + (world.y - from.y) * t };
      changed = paintAt(step) || changed;
    }
    renovation.last = world;
    if (changed) {
      drawSurfaces();
      emit();
    }
  };
  /** Fecha a reforma: piso e paredes voltam a ser os gravados, e os móveis e o avatar voltam. */
  const closeRenovation = () => {
    renovation = null;
    drawSurfaces();
    view?.setAvatarVisible(true);
    render();
    emit();
  };

  /** Móvel desenhado no ponto da tela (o da frente ganha). */
  const hit = (point: Point): string | null => {
    const byId = new Map(sprites.map((s) => [s.id, s]));
    const frontToBack = [...lastOrder]
      .reverse()
      .flatMap((id) => (byId.has(id) ? [byId.get(id)!] : []));
    return hitFurniture(screenToWorld(camera, point), frontToBack);
  };

  // Regras de onde o móvel pode ficar: as da sala (shared) e não em cima do avatar.
  const avatarTiles = () => {
    const { x, y } = walker.position;
    return [{ x: Math.round(x), y: Math.round(y) }, walker.pathStart];
  };
  const isFreeOfAvatar = (tile: Tile) => !avatarTiles().some((t) => sameTile(t, tile));
  /**
   * Tapete pode ficar embaixo do avatar; o item em cima de um tampo e o quadro
   * na parede não encostam nele.
   */
  const fits = (candidate: PlacedFurniture) =>
    canPlace(room, layout.placed, candidate) &&
    (furnitureType(candidate.type).layer !== 'object' ||
      candidate.on !== undefined ||
      occupiedTiles(candidate).every(isFreeOfAvatar));
  /** Tampos onde o item arrastado pode encaixar, da frente para trás. */
  const topsFor = (id: string): TopSurface[] => {
    const rank = new Map(lastOrder.map((other, i) => [other, i]));
    return layout.placed
      .filter((p) => p.id !== id && p.on === undefined && furnitureType(p.type).hasTop)
      .sort((a, b) => (rank.get(b.id) ?? 0) - (rank.get(a.id) ?? 0))
      .map((base) => ({ base, lift: furnitureSurface(base.type) * ART_SCALE }));
  };

  /** Grava a mudança e refaz o caminho do avatar se um móvel entrou na frente. */
  const commit = (next: RoomLayout) => {
    layout = next;
    saveLayout(layout);
    updateBlocked();
    if (walker.isWalking) {
      const path = findPath(walker.pathStart, walker.destination, isWalkable);
      walker.follow(path ?? []);
      if (!path) marker = null;
    }
  };
  const commitWallet = (next: Wallet) => {
    wallet = next;
    saveWallet(wallet);
  };
  const placedNow = (id: string) => layout.placed.find((p) => p.id === id) ?? null;

  const select = (id: string) => {
    const placed = placedNow(id);
    if (!placed) return;
    selection = { id, preview: placed, grab: null, valid: true };
    render();
    emit();
  };
  const deselect = () => {
    if (!selection) return;
    selection = null;
    render();
    emit();
  };
  const startDrag = (point: Point) => {
    if (!selection) return;
    const world = screenToWorld(camera, point);
    const anchor = isWallItem(selection.preview)
      ? wallSpot(selection.preview)
      : tileToWorld(selection.preview);
    const lift = furnitureLift(selection.preview, layout.placed);
    selection.grab = { x: world.x - anchor.x, y: world.y - (anchor.y - lift) };
    selection.valid = true;
    render();
  };

  let width = host.clientWidth;
  let height = host.clientHeight;
  let camera = fitCamera(room, width, height);
  let limits = zoomLimits(camera.zoom);
  /** Enquanto o jogador não mexer na câmera, ela sempre enquadra a sala inteira. */
  let userMovedCamera = false;

  const moveCamera = (next: Camera) => {
    userMovedCamera = true;
    camera = clampCamera(next, room, width, height);
    view?.setCamera(camera);
  };

  let frames = 0;
  let elapsed = 0;

  const onFrame = (dtMs: number) => {
    walker.update(dtMs);
    if (!walker.isWalking) marker = null;
    view?.setAvatar(tileToWorld(walker.position));
    view?.setMarker(renovation ? null : marker);
    updateDepth();

    frames++;
    elapsed += dtMs;
    if (elapsed >= 500) {
      onStats?.({ fps: Math.round((frames * 1000) / elapsed) });
      frames = 0;
      elapsed = 0;
    }
  };

  view = await createView({ host, room, width, height, camera, onFrame });
  drawSurfaces();
  view.setAvatar(tileToWorld(walker.position));
  render();

  const stopGestures = listenGestures(host, {
    onTap: (point) => {
      if (renovation) {
        // Com um piso escolhido, o toque vira pincelada (onPress).
        if (!renovation.tool) showMessage('Escolha um piso ou uma parede embaixo.');
        return;
      }
      // Tocar no tapete é tocar no piso (anda); só o toque longo pega o tapete.
      const touched = hit(point);
      const isRug = touched !== null && floorIds.includes(touched);
      const id = isRug && touched !== selection?.id ? null : touched;
      if (selection) {
        // Com um móvel selecionado, tocar fora dele termina; em outro, troca.
        if (id && id !== selection.id) select(id);
        else if (!id) deselect();
        return;
      }
      if (id) {
        showMessage('Toque e segure o móvel para mexer nele.');
        return;
      }
      const tile = worldToTile(screenToWorld(camera, point));
      if (sameTile(tile, walker.destination)) return;
      // Tile bloqueado, fora da sala ou sem caminho: o avatar não sai do lugar.
      const path = findPath(walker.pathStart, tile, isWalkable);
      if (!path) return;
      walker.follow(path);
      marker = tile;
    },
    onPan: (dx, dy) => moveCamera(panCamera(camera, dx, dy)),
    onZoom: (center, factor) => moveCamera(zoomCameraAt(camera, center, factor, limits)),
    onPress: (point) => {
      if (renovation) {
        // Com um piso escolhido, um dedo pinta (dois dedos movem a câmera).
        if (!renovation.tool) return false;
        renovation.strokeStart = renovation.draft;
        renovation.last = null;
        paintTo(point);
        return 'paint';
      }
      // Encostar no móvel selecionado já arrasta, sem esperar o toque longo.
      if (!selection || hit(point) !== selection.id) return false;
      startDrag(point);
      return true;
    },
    onLongPress: (point) => {
      if (renovation) return false;
      const id = hit(point);
      if (!id) return false;
      navigator.vibrate?.(15);
      select(id);
      startDrag(point);
      return true;
    },
    onDrag: (point) => {
      if (renovation) {
        if (renovation.strokeStart) paintTo(point);
        return;
      }
      if (!selection?.grab) return;
      const world = screenToWorld(camera, point);
      const anchor = { x: world.x - selection.grab.x, y: world.y - selection.grab.y };
      const { preview } = selection;
      const next = isWallItem(preview)
        ? wallTarget(preview, anchor, room)
        : dropTarget(preview, anchor, topsFor(selection.id));
      if (sameTile(next, preview) && next.on === preview.on && next.direction === preview.direction)
        return;
      selection.preview = next;
      selection.valid = fits(next);
      render();
    },
    onDragEnd: (point) => {
      if (renovation) {
        // Pincelada interrompida (segundo dedo): desfaz só ela.
        const start = renovation.strokeStart;
        renovation.strokeStart = null;
        renovation.last = null;
        if (!point && start && start !== renovation.draft) {
          renovation.draft = start;
          drawSurfaces();
          emit();
        }
        return;
      }
      if (!selection?.grab) return;
      const current = placedNow(selection.id);
      const { preview } = selection;
      const moved =
        current !== null &&
        (!sameTile(current, preview) ||
          current.on !== preview.on ||
          current.direction !== preview.direction);
      if (point && moved) {
        const next = fits(preview) ? putFurniture(room, layout, preview) : null;
        if (next) commit(next);
        else showMessage('Aí não cabe. O móvel voltou para onde estava.');
      }
      selection.grab = null;
      selection.preview = placedNow(selection.id) ?? preview;
      selection.valid = true;
      render();
    },
  });

  const resizeObserver = new ResizeObserver(() => {
    const newWidth = host.clientWidth;
    const newHeight = host.clientHeight;
    if (newWidth === 0 || newHeight === 0) return;
    if (newWidth === width && newHeight === height) return;

    const fit = fitCamera(room, newWidth, newHeight);
    limits = zoomLimits(fit.zoom);
    if (userMovedCamera) {
      // Mantém no centro da tela o mesmo ponto da sala e o mesmo zoom.
      const center = screenToWorld(camera, { x: width / 2, y: height / 2 });
      const zoom = Math.min(Math.max(camera.zoom, limits.min), limits.max);
      camera = clampCamera(
        { zoom, x: newWidth / 2 - center.x * zoom, y: newHeight / 2 - center.y * zoom },
        room,
        newWidth,
        newHeight,
      );
    } else {
      camera = fit;
    }
    width = newWidth;
    height = newHeight;
    view?.resize(width, height);
    view?.setCamera(camera);
  });
  resizeObserver.observe(host);

  return {
    getState: () => uiState,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    placeStored: (id) => {
      const item = layout.stored.find((s) => s.id === id);
      if (!item) return;
      const center = { x: Math.floor(room.width / 2), y: Math.floor(room.depth / 2) };
      // Tapete e quadro não encostam no avatar: qualquer lugar livre serve.
      const anywhere = furnitureType(item.type).layer !== 'object';
      for (const direction of [0, 1] as const) {
        const spot = findFreeSpot(
          room,
          layout.placed,
          { ...item, direction },
          center,
          anywhere ? undefined : isFreeOfAvatar,
        );
        const next = spot && putFurniture(room, layout, { id, ...spot, direction });
        if (next) {
          commit(next);
          select(id);
          showMessage('Arraste o móvel para mudar de lugar.');
          return;
        }
      }
      showMessage('Não tem espaço livre na sala.');
    },
    buy: (typeId) => {
      const result = buyFurniture(layout, wallet, typeId);
      if (!result) {
        showMessage('Dinheiro não dá para este item.');
        return;
      }
      commit(result.layout);
      commitWallet(result.wallet);
      const { name, stars, price } = furnitureType(typeId);
      showMessage(
        `Comprou ${name} ${'★'.repeat(stars)} por ${formatMoney(price)}. Está no inventário.`,
      );
    },
    sell: (id) => {
      const item = [...layout.placed, ...layout.stored].find((f) => f.id === id);
      if (!item || (selection?.id === id && selection.grab)) return;
      const carried = itemsOn(layout.placed, id).length > 0;
      const result = sellFurniture(layout, wallet, id);
      if (!result) return;
      if (selection?.id === id) selection = null;
      commit(result.layout);
      commitWallet(result.wallet);
      render();
      const { name, stars } = furnitureType(item.type);
      showMessage(
        `Vendeu ${name} ${'★'.repeat(stars)} por ${formatMoney(result.value)}.` +
          (carried ? ' O que estava em cima foi guardado.' : ''),
      );
    },
    rotateSelected: () => {
      if (!selection || selection.grab) return;
      const current = placedNow(selection.id);
      if (!current) return;
      if (isWallItem(current)) {
        // Na parede, girar é ir para a outra parede, na mesma distância do canto.
        const moved = otherWall(current);
        const next = fits(moved) ? putFurniture(room, layout, moved) : null;
        if (!next) {
          showMessage('Na outra parede não cabe. Arraste o quadro antes.');
          return;
        }
        commit(next);
        selection.preview = moved;
        render();
        return;
      }
      // Gira 90° por vez; se a próxima posição não cabe, tenta a seguinte
      // (de costas ocupa os mesmos tiles que de frente).
      for (const direction of nextDirections(furnitureType(current.type), current.direction)) {
        const rotated: PlacedFurniture = { ...current, direction };
        const next = fits(rotated) ? putFurniture(room, layout, rotated) : null;
        if (next) {
          commit(next);
          selection.preview = rotated;
          render();
          return;
        }
      }
      showMessage('Girado não cabe aqui. Mova o móvel antes.');
    },
    storeSelected: () => {
      if (!selection || selection.grab) return;
      const carried = itemsOn(layout.placed, selection.id).length > 0;
      const next = storeFurniture(layout, selection.id);
      if (!next) return;
      commit(next);
      selection = null;
      render();
      emit();
      if (carried) showMessage('O que estava em cima foi guardado junto.');
    },
    deselect,
    startRenovation: () => {
      if (renovation || selection?.grab) return;
      selection = null;
      marker = null;
      renovation = { draft: finishes, tool: null, strokeStart: null, last: null };
      view?.setAvatarVisible(false);
      render();
      emit();
      showMessage('Pinte com um dedo. Dois dedos movem a câmera.');
    },
    chooseFinish: (tool) => {
      if (!renovation) return;
      renovation.tool = tool;
      emit();
    },
    cancelRenovation: () => {
      if (renovation) closeRenovation();
    },
    finishRenovation: () => {
      if (!renovation) return;
      const { area, walls, cost, removed } = renovationEstimate(finishes, renovation.draft);
      if (area + walls + removed === 0) {
        closeRenovation();
        return;
      }
      const result = renovate(wallet, finishes, renovation.draft);
      if (!result) {
        showMessage(`Dinheiro não dá: a reforma custa ${formatMoney(cost)}.`);
        return;
      }
      finishes = result.finishes;
      saveFinishes(finishes);
      commitWallet(result.wallet);
      closeRenovation();
      showMessage(
        result.cost > 0
          ? `Reforma concluída por ${formatMoney(result.cost)}.`
          : 'Reforma concluída.',
      );
    },
    destroy: () => {
      if (messageTimer) clearTimeout(messageTimer);
      listeners.clear();
      resizeObserver.disconnect();
      stopGestures();
      view?.destroy();
      view = null;
    },
  };
}
