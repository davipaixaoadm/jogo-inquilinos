import { describe, expect, it } from 'vitest';
import {
  backSpriteFromFile,
  createSprite,
  getPixel,
  setPixel,
  spriteToFile,
  type SpriteFile,
} from '../art/sprite';
import { EditorController, drawingFromFile } from './controller';

/** Móvel 1×1 com um pixel na frente (e outro nas costas, se pedir). */
function file(withBack: boolean): SpriteFile {
  const front = createSprite('caixa', { width: 1, depth: 1 }, 8);
  setPixel(front, 16, 10, 3);
  const back = createSprite('caixa', { width: 1, depth: 1 }, 8);
  if (withBack) setPixel(back, 16, 12, 7);
  return spriteToFile(front, back);
}

const exported = (editor: EditorController): SpriteFile => JSON.parse(editor.exportJson());

describe('editor: frente e costas', () => {
  it('abre na frente e troca para as costas', () => {
    const editor = new EditorController(drawingFromFile(file(true)));
    expect(editor.getState().side).toBe('front');
    expect(getPixel(editor.getState().sprite, 16, 10)).toBe(3);
    editor.setSide('back');
    expect(editor.getState().side).toBe('back');
    expect(getPixel(editor.getState().sprite, 16, 12)).toBe(7);
    expect(getPixel(editor.getState().sprite, 16, 10)).toBe(0);
  });

  it('costas em branco não vão para o arquivo', () => {
    const editor = new EditorController(drawingFromFile(file(false)));
    expect(editor.getState().backBlank).toBe(true);
    expect(exported(editor).backRows).toBeUndefined();
    editor.copyFrontToBack();
    expect(editor.getState().side).toBe('back');
    expect(editor.getState().backBlank).toBe(false);
    expect(getPixel(backSpriteFromFile(exported(editor))!, 16, 10)).toBe(3);
  });

  it('exporta as costas que vieram no arquivo', () => {
    const editor = new EditorController(drawingFromFile(file(true)));
    expect(exported(editor).backRows).toEqual(file(true).backRows);
  });

  it('mudar o tamanho muda os dois lados', () => {
    const editor = new EditorController(drawingFromFile(file(true)));
    editor.resize({ width: 2, depth: 1 }, 8);
    const out = exported(editor);
    expect(out.footprint).toEqual({ width: 2, depth: 1 });
    expect(backSpriteFromFile(out)!.width).toBe(48);
  });

  it('desfazer volta os dois lados e mostra onde foi a mudança', () => {
    const editor = new EditorController(drawingFromFile(file(true)));
    editor.setSide('back');
    editor.clearBack();
    expect(editor.getState().backBlank).toBe(true);
    editor.setSide('front');
    editor.undo();
    expect(editor.getState().side).toBe('back');
    expect(editor.getState().backBlank).toBe(false);
    expect(getPixel(editor.getState().sprite, 16, 12)).toBe(7);
    editor.redo();
    expect(editor.getState().backBlank).toBe(true);
  });

  it('abrir arquivo sem costas deixa as costas em branco e mostra a frente', () => {
    const editor = new EditorController(drawingFromFile(file(true)));
    editor.setSide('back');
    editor.open(file(false));
    expect(editor.getState().side).toBe('front');
    expect(editor.getState().backBlank).toBe(true);
  });

  it('renomear vale para os dois lados', () => {
    const editor = new EditorController(drawingFromFile(file(true)));
    editor.rename('Caixote');
    editor.setSide('back');
    expect(editor.getState().sprite.name).toBe('Caixote');
    expect(exported(editor).name).toBe('Caixote');
  });
});
