/** Desfazer e refazer: guarda cópias do que está sendo editado antes de cada mudança. */
export class History<T> {
  private undoStack: T[] = [];
  private redoStack: T[] = [];

  constructor(
    private readonly clone: (value: T) => T,
    private readonly limit = 100,
  ) {}

  get canUndo(): boolean {
    return this.undoStack.length > 0;
  }

  get canRedo(): boolean {
    return this.redoStack.length > 0;
  }

  /** Registra o estado de antes de uma mudança. */
  push(before: T): void {
    this.undoStack.push(this.clone(before));
    if (this.undoStack.length > this.limit) this.undoStack.shift();
    this.redoStack = [];
  }

  undo(current: T): T | null {
    const previous = this.undoStack.pop();
    if (previous === undefined) return null;
    this.redoStack.push(this.clone(current));
    return previous;
  }

  redo(current: T): T | null {
    const next = this.redoStack.pop();
    if (next === undefined) return null;
    this.undoStack.push(this.clone(current));
    return next;
  }
}
