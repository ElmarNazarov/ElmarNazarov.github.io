// Two languages. English is the text in index.html; Russian lives here, by the data-t key of each element.
// ?lang=ru in the address opens the page in Russian; the choice is also remembered.
(() => {
const RU = {
  title: 'Эльмар Назаров', name: 'Эльмар Назаров',
  about: 'Эльмар Назаров, ведущий full-stack инженер, прикладной ИИ и машинное обучение. Прокатитесь по городу, построенному из года моей работы.',
  sections: 'Разделы', language: 'Язык',
  navNumbers: 'Цифры', navProjects: 'Проекты', navGarage: 'Гараж', navGames: 'Игры', navSkills: 'Навыки', navContact: 'Контакты',
  lead: 'Ведущий full-stack инженер, прикладной ИИ и машинное обучение. Создаю ключевые для бизнеса системы: от архитектуры до продакшена.',
  drive: 'Сесть за руль', see: 'Смотреть проекты', tapHint: 'Нажимайте на льва, машины и башни. Они отвечают.',
  yearTitle: 'Этот город - мой год',
  yearText: 'Каждая яркая башня у дороги показывает одну неделю. Чем она выше, тем больше я сделал, а каждый светящийся этаж означает день, когда я работал. Нажмите на башню, чтобы увидеть её неделю.',
  figAll: 'контрибуций за все годы', figStreak: 'дней подряд', figYear: 'контрибуций за последний год', figRepos: 'репозиториев с моим кодом',
  asof: 'По данным GitHub, обновлено',
  projects: 'Проекты', projectsHint: 'Выберите проект, и загорится его голограмма. Её можно вращать.',
  lens: 'Доказывает, что преобразование данных между схемами безопасно, или показывает конкретные записи, которые его ломают. Rust, решатель Z3 и адаптеры WebAssembly в песочнице.',
  bug: 'Превращает баг-репорт в проверенную минимальную капсулу, которую можно воспроизвести: изолированное окружение, синтетические данные и исполняемый тест.',
  rollout: 'Репетирует релиз до того, как его увидят пользователи: ищет безопасный порядок деплоев и миграций, а затем проверяет его шаг за шагом в изолированной лаборатории с настоящими контейнерами. Go, Rust и Next.js.',
  state: 'Находит расхождения между ERP, базами данных и потоками событий, объясняет каждое с доказательствами и репетирует исправление в изолированной лаборатории. Ваши системы только читает и ничего в них не пишет. Go и Rust.',
  lensLink: 'ContractLens на GitHub', bugLink: 'BugClone на GitHub', rolloutLink: 'RolloutLab на GitHub', stateLink: 'StateForensics на GitHub',
  erpName: 'Корпоративная ERP/CRM-платформа', erp: 'Платформа в продакшене, которая объединяет продажи, закупки, анализ каталогов поставщиков, склад, логистику и бухгалтерию.',
  dataName: 'Данные поставщиков с помощью ИИ', data: 'Извлекает и сопоставляет данные о товарах поставщиков: дообученные NER-модели, извлечение цен на CPU и сопоставление записей с помощью LLM.',
  chatName: 'ИИ-ассистент для CRM', chat: 'RAG-ассистент, доступный с телефона: интеграции через MCP, поддержка нескольких LLM-провайдеров, оценка качества и наблюдаемость.',
  garage: 'Гараж', garageText: 'Выберите машину и цвет, а затем покрутите её, чтобы рассмотреть. На ней вы и поедете, когда сядете за руль.', ride: 'Машина', colour: 'Цвет',
  games: 'Игры', gamesText: 'Три маленькие игры из этого города. Играть можно пальцем, мышкой или с клавиатуры.', close: 'Закрыть',
  towerGame: 'Небоскрёб', towerText: 'Ставьте этажи друг на друга. Всё, что свисает, отрежется.', bugsGame: 'Охота на баги', bugsText: 'Ловите жуков в окнах. Льва не трогайте.', dashGame: 'Львиный рывок', dashText: 'Прыгайте через жуков и коробки, собирайте коммиты.',
  stack: 'С чем я работаю', stackText: 'Более 5 лет создаю корпоративные платформы, масштабируемые API, распределённые системы и приложения с ИИ и руковожу командами, которые их выпускают.',
  backend: 'Бэкенд', frontend: 'Фронтенд и мобильные приложения', ai: 'ИИ и машинное обучение', dataStack: 'Данные', cloud: 'Облако и эксплуатация',
  aiList: 'OpenAI API, Anthropic Claude, ИИ-агенты, RAG, MCP, векторный поиск, оценка и наблюдаемость LLM, Hugging Face, PyTorch, scikit-learn, Whisper',
  talk: 'Давайте поговорим', talkText: 'Напишите мне о продукте, команде или сложной задаче.', email: 'Почта',
  quit: 'Закончить', how: 'Рулите стрелками или ведите пальцем. Собирайте зелёные коммиты и объезжайте красных жуков.', again: 'Ещё заезд', back: 'Вернуться на сайт',
};
const few = new Intl.PluralRules('ru'), ru = (n, one, some, many) => ({ one, few: some })[few.select(n)] || many;
const en = (n, one, many) => n === 1 ? one : many;
const day = (iso, locale) => new Date(iso + 'T00:00').toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' }).replace(/\s*г\.$/, '');
// What the city itself says
const SAYS = {
  en: {
    number: n => n.toLocaleString('en-US'), date: d => day(d, 'en-GB'),
    sound: on => on ? 'Sound on' : 'Sound off', commits: n => en(n, 'commit', 'commits'), seconds: n => en(n, 'second', 'seconds'),
    best: (score, best) => score > best ? 'That is your new best drive.' : `Your best drive: ${best}.`,
    cries: ['Roar!', 'Hold on tight!', 'Faster!', 'Lion coming through!'], wish: 'Make a wish',
    week: (d, n, days) => `Week of ${day(d, 'en-GB')}: ${n} ${en(n, 'contribution', 'contributions')} on ${days} ${en(days, 'day', 'days')}`,
    names: {}, play: 'Play', again: 'Play again', perfect: 'Perfect', newRecord: 'That is your new best score.', record: n => `Best score: ${n}`, points: n => `${n} ${en(n, 'point', 'points')}`,
    games: {
      tower: { name: 'Skyscraper', how: 'Tap or press space to drop the floor. Three perfect floors in a row make the tower wider again.' },
      bugs: { name: 'Bug hunt', how: 'You have 30 seconds. A red bug gives 1 point, a golden one 3, and hitting the lion costs 3. On a keyboard: arrows and space.' },
      dash: { name: 'Lion dash', how: 'Tap or press space to jump. Tap again in the air to jump twice. Commits give 10 points.' },
    },
  },
  ru: {
    number: n => n.toLocaleString('ru-RU'), date: d => day(d, 'ru-RU'),
    sound: on => on ? 'Звук вкл' : 'Звук выкл', commits: n => ru(n, 'коммит', 'коммита', 'коммитов'), seconds: n => ru(n, 'секунда', 'секунды', 'секунд'),
    best: (score, best) => score > best ? 'Это ваш новый рекорд.' : `Ваш рекорд: ${best}.`,
    cries: ['Р-р-р!', 'Держитесь крепче!', 'Быстрее!', 'Дорогу льву!'], wish: 'Загадайте желание',
    week: (d, n, days) => `Неделя с ${day(d, 'ru-RU')}: ${n} ${ru(n, 'контрибуция', 'контрибуции', 'контрибуций')} за ${days} ${ru(days, 'день', 'дня', 'дней')}`,
    // the words under the big numbers follow the number
    figures: {
      all: n => ru(n, 'контрибуция', 'контрибуции', 'контрибуций') + ' за все годы', streak: n => ru(n, 'день', 'дня', 'дней') + ' подряд',
      year: n => ru(n, 'контрибуция', 'контрибуции', 'контрибуций') + ' за последний год', repos: n => ru(n, 'репозиторий', 'репозитория', 'репозиториев') + ' с моим кодом',
    },
    play: 'Играть', again: 'Ещё раз', perfect: 'Идеально', newRecord: 'Это ваш новый рекорд.', record: n => `Рекорд: ${n}`, points: n => `${n} ${ru(n, 'очко', 'очка', 'очков')}`,
    games: {
      tower: { name: 'Небоскрёб', how: 'Нажмите на экран или пробел, чтобы поставить этаж. Три идеальных этажа подряд снова расширяют башню.' },
      bugs: { name: 'Охота на баги', how: 'У вас 30 секунд. Красный жук даёт 1 очко, золотой 3, а удар по льву отнимает 3. С клавиатуры: стрелки и пробел.' },
      dash: { name: 'Львиный рывок', how: 'Нажмите на экран или пробел, чтобы прыгнуть. Второе нажатие в воздухе даёт ещё прыжок. За коммит 10 очков.' },
    },
    names: { Kart: 'Карт', Racer: 'Гоночная', Truck: 'Пикап', Hovercar: 'Ховеркар', Mint: 'Мятный', Lime: 'Лайм', Teal: 'Бирюзовый', White: 'Белый', Amber: 'Янтарный', Sky: 'Небесный' },
  },
};
const root = document.documentElement, all = s => [...document.querySelectorAll(s)], EN = new Map();
// data-t is the text, data-t-label the aria-label, data-t-content the content of a meta tag
const spots = [['data-t', e => e.textContent, (e, v) => { e.textContent = v; }], ...['aria-label', 'content'].map(a => ['data-t-' + a.replace('aria-', ''), e => e.getAttribute(a), (e, v) => e.setAttribute(a, v)])];
const LANG = window.LANG = {
  now: 'en',
  get says() { return SAYS[LANG.now]; },
  apply(to) {
    LANG.now = root.lang = to;
    for (const [attr, read, put] of spots) for (const e of all(`[${attr}]`)) {
      const key = e.getAttribute(attr); if (!EN.has(key)) EN.set(key, read(e));
      put(e, to === 'ru' ? RU[key] ?? EN.get(key) : EN.get(key));
    }
    all('.lang button').forEach(b => b.setAttribute('aria-pressed', b.lang === to));
    dispatchEvent(new Event('langchange'));
  },
  start() {
    let to = new URLSearchParams(location.search).get('lang');
    try { to ??= localStorage.getItem('lang'); } catch { /* private mode */ }
    LANG.apply(to === 'ru' ? 'ru' : 'en');
    all('.lang button').forEach(b => { b.onclick = () => pick(b.lang); });
  },
};
function pick(to) {
  if (to === LANG.now) return;
  // the texts differ in length: keep the section being read where it is
  const mid = innerHeight / 2, here = all('section').find(s => s.getBoundingClientRect().bottom > mid), top = here?.getBoundingClientRect().top;
  LANG.apply(to);
  if (here) scrollBy({ top: here.getBoundingClientRect().top - top, behavior: 'instant' });
  try { localStorage.setItem('lang', to); } catch { /* private mode */ }
  try { const u = new URL(location); to === 'ru' ? u.searchParams.set('lang', 'ru') : u.searchParams.delete('lang'); history.replaceState(null, '', u); } catch { /* opened as a file */ }
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) all('.copy > *, header nav, .name').forEach(e => e.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,.8,.3,1)' }));
}
})();
