import { Palette, RotateCw } from 'lucide-react';
import { SCENES } from '../lib/scenes';
import { WeatherIcon } from './WeatherIcon';
import './AtmosphereControls.css';

export function AtmosphereControls({ selected, setSelected, paused, setPaused, reducedMotion }) {
  const moving = !paused && !reducedMotion;
  return (
    <section className="card appearance-card" aria-labelledby="appearance-title">
      <div className="card-header">
        <h2 id="appearance-title" className="card-title"><Palette size={15} aria-hidden="true" />Фон</h2>
        <button className="appearance-motion" type="button" role="switch" aria-label="Анимация неба"
          aria-checked={moving} disabled={reducedMotion} onClick={() => setPaused(!paused)}
          aria-describedby={reducedMotion ? 'appearance-motion-hint' : undefined}
          title={reducedMotion ? 'Движение отключено в настройках устройства' : undefined}>
          <span>Анимация</span><span className="appearance-switch" aria-hidden="true"><span /></span>
        </button>
      </div>
      <div className="appearance-scenes" role="group" aria-label="Атмосфера фона">
        {SCENES.map(({ id, label }) => <button className="appearance-scene" key={id} type="button" onClick={() => setSelected(id)} aria-pressed={selected === id}>
          {id === 'auto' ? <RotateCw size={20} strokeWidth={1.8} aria-hidden="true" /> : <WeatherIcon kind={id} size={22} />}<span>{label}</span>
        </button>)}
      </div>
      <p className="tile-note appearance-note" id={reducedMotion ? 'appearance-motion-hint' : undefined}>
        {reducedMotion ? 'Движение отключено в настройках устройства. '
          : ''}{selected === 'auto' ? 'Небо следует погоде и времени суток в городе. Нажмите на свободное небо, чтобы поднять ветер.' : 'Фон выбран вручную, прогноз не меняется.'}
      </p>
    </section>
  );
}
