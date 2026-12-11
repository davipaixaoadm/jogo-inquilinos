import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { EditorController, loadDraft } from './controller';
import { EditorApp } from './EditorApp';
import '../index.css';
import './editor.css';

const controller = new EditorController(loadDraft());

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <EditorApp controller={controller} />
  </StrictMode>,
);
