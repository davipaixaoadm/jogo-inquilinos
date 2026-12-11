import { cloneSprite, type Sprite } from '../art/sprite';

/** Desfazer e refazer: guarda cópias do móvel antes de cada mudança. */
export class History {
  private undoStack: Sprite[] = [];
  private redoStack: Sprite[] = [];

  constructor(private readonly limit = 100) {}

  get canUndo(): boolean {
    return this.undoStack.length > 0;
  }

  get canRedo(): boolean {
    return this.redoStack.length > 0;
  }

  /** Registra o estado de antes de uma mudança. */
  push(before: Sprite): void {
    this.undoStack.push(cloneSprite(before));
    if (this.undoStack.length > this.limit) this.undoStack.shift();
    this.redoStack = [];
  }

  undo(current: Sprite): Sprite | null {
    const previous = this.undoStack.pop();
    if (!previous) return null;
    this.redoStack.push(cloneSprite(current));
    return previous;
  }

  redo(current: Sprite): Sprite | null {
    const next = this.redoStack.pop();
    if (!next) return null;
    this.undoStack.push(cloneSprite(current));
    return next;
  }
}
