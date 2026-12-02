import React, {useEffect, useState} from 'react';
import {createRoot} from 'react-dom/client';
import './style.css';

const dataset = 'https://github.com/Poch0cl0/gemelo_digital/tree/main/datos/nhamcs';
const recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const session = localStorage.getItem('lab-session') || crypto.randomUUID();
localStorage.setItem('lab-session', session);
const initialScenario = {seed: '1000', demand: '1', policy: 'priority'};

const words = {
  es: {
    title: 'Gemelo digital hospitalario', lab: 'Práctica de laboratorio',
    intro: 'Explora cómo la demanda y la política de atención afectan las colas del servicio de urgencias simulado.',
    news: 'Dataset NHAMCS 2022', scenario: 'Escenario', seed: 'Semilla', demand: 'Multiplicador de demanda',
    policy: 'Política', fifo: 'Orden de llegada', priority: 'Prioridad', tuned: 'Reserva ajustada',
    aging: 'Prioridad por antigüedad', run: 'Simular', running: 'Simulando…',
    arrivals: 'Llegadas', completed: 'Atenciones terminadas', max_queue: 'Cola máxima',
    wait_censored: 'Espera media (min)', comparison: 'Comparación de políticas',
    chat: 'Asistente', help: 'Prueba «Modo oscuro» o «Cambia a inglés».',
    message: 'Tu mensaje', talk: 'Hablar', listening: 'Escuchando…', send: 'Enviar',
    speechError: 'No se pudo transcribir. Revisa el permiso del micrófono o escribe tu mensaje.',
    unsupported: 'El reconocimiento de voz requiere un navegador compatible.',
    audit: 'Bitácora de este navegador', refresh: 'Actualizar', empty: 'Aún no hay eventos.',
    visit: 'Visita', theme: 'Tema', language: 'Idioma', simulation: 'Simulación',
    web: 'Interfaz', voice: 'Voz', text: 'Texto',
    dark: 'Oscuro', light: 'Claro', es: 'Español', en: 'Inglés',
    time: 'Fecha', action: 'Evento', source: 'Origen', value: 'Valor',
    error: 'No se pudo completar la solicitud. Intenta de nuevo.',
    dbError: 'La bitácora PostgreSQL no está disponible.',
    synthetic: 'Escenarios con episodios sintéticos para fines académicos.',
  },
  en: {
    title: 'Hospital digital twin', lab: 'Laboratory exercise',
    intro: 'Explore how demand and scheduling policies affect queues in a simulated emergency department.',
    news: 'NHAMCS 2022 dataset', scenario: 'Scenario', seed: 'Seed', demand: 'Demand multiplier',
    policy: 'Policy', fifo: 'First in, first out', priority: 'Priority', tuned: 'Tuned reserve',
    aging: 'Priority aging', run: 'Simulate', running: 'Simulating…',
    arrivals: 'Arrivals', completed: 'Completed visits', max_queue: 'Peak queue',
    wait_censored: 'Mean wait (min)', comparison: 'Policy comparison',
    chat: 'Assistant', help: 'Try “Dark mode” or “Switch to Spanish”.',
    message: 'Your message', talk: 'Speak', listening: 'Listening…', send: 'Send',
    speechError: 'Transcription failed. Check microphone access or type your message.',
    unsupported: 'Voice recognition requires a compatible browser.',
    audit: 'This browser’s audit log', refresh: 'Refresh', empty: 'There are no events yet.',
    visit: 'Visit', theme: 'Theme', language: 'Language', simulation: 'Simulation',
    web: 'Interface', voice: 'Voice', text: 'Text',
    dark: 'Dark', light: 'Light', es: 'Spanish', en: 'English',
    time: 'Date', action: 'Event', source: 'Source', value: 'Value',
    error: 'The request could not be completed. Try again.',
    dbError: 'The PostgreSQL audit log is unavailable.',
    synthetic: 'Scenarios use synthetic episodes for academic purposes.',
  },
};

async function request(path, body) {
  const response = await fetch('/api/' + path, body === undefined ? {} : {
    method: 'POST', headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({...body, session}),
  });
  if (!response.ok) throw new Error(response.status === 503 ? 'dbError' : 'error');
  if (response.status !== 204) return response.json();
}

function App() {
  const [language, setLanguage] = useState(localStorage.labLanguage === 'en' ? 'en' : 'es');
  const [theme, setTheme] = useState(localStorage.labTheme === 'dark' ? 'dark' : 'light');
  const [scenario, setScenario] = useState(initialScenario);
  const [results, setResults] = useState(null);
  const [running, setRunning] = useState(false);
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState([]);
  const [sending, setSending] = useState(false);
  const [listening, setListening] = useState(false);
  const [events, setEvents] = useState([]);
  const [issue, setIssue] = useState('');
  const t = words[language];
  const metrics = ['arrivals', 'completed', 'max_queue', 'wait_censored'];
  const policies = ['fifo', 'priority', 'tuned', 'aging'];
  const locale = language === 'es' ? 'es-CO' : 'en-US';
  const format = value => value == null ? '—' : value.toLocaleString(locale, {maximumFractionDigits: 2});

  async function refresh() {
    setEvents(await request('audit?session=' + session));
  }

  async function attempt(work) {
    setIssue('');
    try {
      await work();
    } catch (error) {
      setIssue(error.message === 'dbError' ? 'dbError' : 'error');
    }
  }

  useEffect(() => {
    attempt(async () => {
      await request('audit', {action: 'visit'});
      await refresh();
    });
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dataset.theme = theme;
    document.title = t.title;
    localStorage.labLanguage = language;
    localStorage.labTheme = theme;
  }, [theme, language, t.title]);

  function applyPreference(action, value) {
    if (action === 'theme') setTheme(value);
    if (action === 'language') setLanguage(value);
  }

  function preference(action, value) {
    applyPreference(action, value);
    attempt(async () => {
      await request('audit', {action, value});
      await refresh();
    });
  }

  async function simulate(event) {
    event.preventDefault();
    setRunning(true);
    await attempt(async () => {
      setResults(await request('simulate', {...scenario, seed: Number(scenario.seed), demand: Number(scenario.demand)}));
      await refresh();
    });
    setRunning(false);
  }

  async function chat(input, source) {
    if (!input.trim()) return;
    setSending(true);
    await attempt(async () => {
      const answer = await request('chat', {message: input, language, source});
      if (answer.action) applyPreference(answer.action.type, answer.action.value);
      setMessages(previous => [...previous, {input, reply: answer.reply, language: answer.language}]);
      setMessage('');
      if (source === 'voice' && 'speechSynthesis' in window) {
        const spoken = new SpeechSynthesisUtterance(answer.reply);
        spoken.lang = answer.language === 'es' ? 'es-CO' : 'en-US';
        window.speechSynthesis.speak(spoken);
      }
      await refresh();
    });
    setSending(false);
  }

  function listen() {
    const speech = new recognition();
    speech.lang = locale;
    speech.onresult = event => chat(event.results[0][0].transcript.slice(0, 500), 'voice');
    speech.onerror = () => setIssue('speechError');
    speech.onend = () => setListening(false);
    setIssue('');
    try {
      speech.start();
      setListening(true);
    } catch {
      setIssue('speechError');
    }
  }

  return <>
    <header>
      <div className="topbar">
        <span>ABS–SD <span className="muted">/ {t.lab}</span></span>
        <div className="preferences">
          <label>{t.language}<select value={language} onChange={e => preference('language', e.target.value)}>
            <option value="es">Español</option><option value="en">English</option>
          </select></label>
          <label>{t.theme}<select value={theme} onChange={e => preference('theme', e.target.value)}>
            <option value="light">{t.light}</option><option value="dark">{t.dark}</option>
          </select></label>
        </div>
      </div>
    </header>
    <main>
      <section className="hero">
        <h1>{t.title}</h1>
        <p>{t.intro}</p>
        <a href={dataset}>{t.news} ↗</a>
      </section>
      {issue && <p className="error" role="alert">{t[issue]}</p>}
      <div className="grid">
        <section className="card">
          <h2>{t.scenario}</h2>
          <form onSubmit={simulate}>
            <div className="scenario">
              <label>{t.seed}<input type="number" min="0" max="4294967295" required value={scenario.seed}
                onChange={e => setScenario({...scenario, seed: e.target.value})}/></label>
              <label>{t.demand}<input type="number" min="0" max="5" step="any" required value={scenario.demand}
                onChange={e => setScenario({...scenario, demand: e.target.value})}/></label>
              <label>{t.policy}<select value={scenario.policy} onChange={e => setScenario({...scenario, policy: e.target.value})}>
                {policies.map(policy => <option key={policy} value={policy}>{t[policy]}</option>)}
              </select></label>
            </div>
            <button className="primary" disabled={running}>{running ? t.running : t.run}</button>
          </form>
          {results && <div aria-live="polite">
            <dl className="metrics">{metrics.map(metric => <div key={metric}><dt>{t[metric]}</dt><dd>{format(results.metrics[metric])}</dd></div>)}</dl>
            <div className="table-scroll"><table>
              <caption>{t.comparison}</caption>
              <thead><tr><th>{t.policy}</th>{metrics.map(metric => <th key={metric}>{t[metric]}</th>)}</tr></thead>
              <tbody>{results.comparisons.map(row => <tr key={row.policy.name}>
                <th scope="row">{t[row.policy.name]}</th>{metrics.map(metric => <td key={metric}>{format(row.metrics[metric])}</td>)}
              </tr>)}</tbody>
            </table></div>
          </div>}
        </section>
        <section className="card">
          <h2>{t.chat}</h2>
          <p className="muted">{t.help}</p>
          <div className="messages" aria-live="polite">{messages.map(({input, reply, language: replyLanguage}, index) =>
            <div key={index}><p className="prompt">{input}</p><p lang={replyLanguage}>{reply}</p></div>)}</div>
          <form onSubmit={event => {event.preventDefault(); chat(message, 'text');}}>
            <label>{t.message}<input maxLength="500" value={message} onChange={event => setMessage(event.target.value)} required/></label>
            <div className="chat-buttons">
              <button className="primary" disabled={sending || listening}>{t.send}</button>
              <button type="button" disabled={!recognition || sending || listening} onClick={listen}>{listening ? t.listening : t.talk}</button>
            </div>
            {!recognition && <small className="muted">{t.unsupported}</small>}
          </form>
        </section>
      </div>
      <section className="card audit">
        <div className="section-heading"><h2>{t.audit}</h2><button onClick={() => attempt(refresh)}>{t.refresh}</button></div>
        {events.length ? <div className="table-scroll"><table>
          <thead><tr>{['time', 'action', 'source', 'value'].map(key => <th key={key}>{t[key]}</th>)}</tr></thead>
          <tbody>{events.map(event => <tr key={event.id}>
            <td>{new Date(event.occurred_at).toLocaleString(locale)}</td><td>{t[event.action]}</td>
            <td>{t[event.source]}</td><td>{t[event.value] ?? '—'}</td>
          </tr>)}</tbody>
        </table></div> : <p className="muted">{t.empty}</p>}
      </section>
      <footer>{t.synthetic}</footer>
    </main>
  </>;
}

createRoot(document.getElementById('root')).render(<App/>);
