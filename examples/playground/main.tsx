import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Demo } from './Demo';
import { Source } from './Source';
import './playground.css';
import spark from './spark.svg';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <header className="masthead">
      <div className="wrap">
        <h1>
          <img src={spark} alt="" width="40" height="38" />
          Reglyph <span>Playground</span>
        </h1>
        <a href="./unstyled.html">Без CSS пакета</a>
        <Source />
      </div>
    </header>
    <main className="wrap">
      <Demo />
      <Demo support />
    </main>
    <footer className="wrap">
      <span>
        <kbd>Enter</kbd> Отправить
      </span>
      <span>
        <kbd>Shift</kbd> + <kbd>Enter</kbd> Новая строка
      </span>
      <span>История хранится до обновления страницы</span>
    </footer>
  </StrictMode>,
);
