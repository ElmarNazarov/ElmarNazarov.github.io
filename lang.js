// Four languages. English is the text in index.html; the others live here, by the data-t key of each element.
// Each language has its own address (/, /ru/, /az/, /fr/): tools/build.mjs writes those pages from index.html and this file.
// Run "node tools/build.mjs" after a change here or in index.html. The choice is also remembered; ?lang=ru still works.
(() => {
const TEXT = {};
TEXT.ru = {
  title: 'Lead Full-Stack и AI/ML инженер - Эльмар Назаров', name: 'Эльмар Назаров',
  about: 'Эльмар Назаров, ведущий full-stack разработчик (Lead Full-Stack Engineer), ИИ и машинное обучение. Python, FastAPI, Django, React, Next.js, LLM-агенты и RAG: от архитектуры до продакшена.',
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
  games: 'Игры', gamesText: 'Шесть маленьких игр из этого города. Играть можно пальцем, мышкой или с клавиатуры.', close: 'Закрыть',
  towerGame: 'Небоскрёб', towerText: 'Ставьте этажи друг на друга. Всё, что свисает, отрежется.', bugsGame: 'Охота на баги', bugsText: 'Ловите жуков в окнах. Льва не трогайте.', dashGame: 'Львиный рывок', dashText: 'Прыгайте через жуков и коробки, собирайте коммиты.',
  crossGame: 'Через дорогу', crossText: 'Перебегайте дороги, рельсы и каналы. Город не кончается.', pourGame: 'Бутылочки', pourText: 'Переливайте цвета, пока в каждой бутылочке не останется один.', antsGame: 'Муравьиный пир', antsText: 'Отправляйте муравьёв по цветам, пусть съедят всю картинку.',
  stack: 'С чем я работаю', stackText: 'Более 5 лет создаю корпоративные платформы, масштабируемые API, распределённые системы и приложения с ИИ и руковожу командами, которые их выпускают.',
  backend: 'Бэкенд', frontend: 'Фронтенд и мобильные приложения', ai: 'ИИ и машинное обучение', dataStack: 'Данные', cloud: 'Облако и эксплуатация',
  aiList: 'OpenAI API, Anthropic Claude, ИИ-агенты, RAG, MCP, векторный поиск, оценка и наблюдаемость LLM, Hugging Face, PyTorch, scikit-learn, Whisper',
  talk: 'Давайте поговорим', talkText: 'Напишите мне о продукте, команде или сложной задаче.', email: 'Почта',
  quit: 'Закончить', how: 'Рулите стрелками или ведите пальцем. Собирайте зелёные коммиты и объезжайте красных жуков.', again: 'Ещё заезд', back: 'Вернуться на сайт',
};
TEXT.az = {
  title: 'Lead Full-Stack və AI/ML mühəndis - Elmar Nazarov', name: 'Elmar Nazarov',
  about: 'Elmar Nazarov, aparıcı full-stack proqramçı (Lead Full-Stack Engineer), süni intellekt və maşın öyrənməsi. Python, FastAPI, Django, React, Next.js, LLM agentləri və RAG: arxitekturadan istifadəyə qədər.',
  sections: 'Bölmələr', language: 'Dil',
  navNumbers: 'Rəqəmlər', navProjects: 'Layihələr', navGarage: 'Qaraj', navGames: 'Oyunlar', navSkills: 'Bacarıqlar', navContact: 'Əlaqə',
  lead: 'Aparıcı full-stack mühəndis, tətbiqi süni intellekt və maşın öyrənməsi. Biznes üçün həyati vacib sistemləri arxitekturadan istifadəyə qədər qururam.',
  drive: 'Sükana keç', see: 'Layihələrə bax', tapHint: 'Şirə, maşınlara və qüllələrə toxunun. Onlar cavab verir.',
  yearTitle: 'Bu şəhər mənim bir ilimdir',
  yearText: 'Yol kənarındakı hər parlaq qüllə bir həftədir. Qüllə nə qədər hündürdürsə, o qədər çox iş görmüşəm, işıqlanan hər mərtəbə isə işlədiyim bir gündür. Həftəni görmək üçün qülləyə toxunun.',
  figAll: 'bütün illər üzrə töhfə', figStreak: 'gün ardıcıl', figYear: 'son bir ildə töhfə', figRepos: 'kodum olan repozitoriya',
  asof: 'GitHub məlumatına əsasən, yenilənib:',
  projects: 'Layihələr', projectsHint: 'Birini seçin, onun holoqramı işıqlanacaq. Holoqramı fırlatmaq olar.',
  lens: 'Sxemlər arasında məlumat çevrilməsinin təhlükəsiz olduğunu sübut edir və ya onu pozan konkret yazıları göstərir. Rust, Z3 həlledicisi və təcrid olunmuş WebAssembly adapterləri.',
  bug: 'Xəta hesabatını yoxlanılmış, minimal və təkrar işə salına bilən kapsula çevirir: təcrid olunmuş mühit, sintetik məlumat və icra olunan test.',
  rollout: 'Relizi istifadəçilərə çatmazdan əvvəl məşq etdirir: deploy və miqrasiyaların təhlükəsiz ardıcıllığını axtarır, sonra onu real konteynerlərlə təcrid olunmuş laboratoriyada addım-addım yoxlayır. Go, Rust və Next.js.',
  state: 'ERP, verilənlər bazaları və hadisə axınları arasındakı uyğunsuzluqları tapır, hər birini sübutla izah edir və düzəlişi təcrid olunmuş laboratoriyada sınayır. Sistemlərinizi yalnız oxuyur, onlara heç nə yazmır. Go və Rust.',
  lensLink: 'ContractLens GitHub-da', bugLink: 'BugClone GitHub-da', rolloutLink: 'RolloutLab GitHub-da', stateLink: 'StateForensics GitHub-da',
  erpName: 'Korporativ ERP/CRM platforması', erp: 'Satışı, satınalmanı, təchizatçı kataloqlarının təhlilini, anbarı, logistikanı və mühasibatlığı birləşdirən, real istifadədə olan platforma.',
  dataName: 'Süni intellektlə təchizatçı məlumatları', data: 'Təchizatçıların məhsul məlumatlarını çıxarır və uyğunlaşdırır: əlavə öyrədilmiş NER modelləri, CPU üzərində qiymət çıxarışı və LLM ilə yazıların tutuşdurulması.',
  chatName: 'CRM üçün süni intellekt köməkçisi', chat: 'Telefondan istifadə oluna bilən RAG köməkçisi: MCP inteqrasiyaları, bir neçə LLM provayderinin dəstəyi, keyfiyyətin qiymətləndirilməsi və müşahidə.',
  garage: 'Qaraj', garageText: 'Maşın və rəng seçin, sonra maşını fırladıb ona baxın. Sükana keçəndə həmin maşını sürəcəksiniz.', ride: 'Maşın', colour: 'Rəng',
  games: 'Oyunlar', gamesText: 'Bu şəhərdən altı kiçik oyun. Barmaqla, siçanla və ya klaviatura ilə oynayın.', close: 'Bağla',
  towerGame: 'Göydələn', towerText: 'Mərtəbələri üst-üstə yığın. Kənara çıxan hissə kəsilir.', bugsGame: 'Böcək ovu', bugsText: 'Pəncərələrdəki böcəkləri tutun. Şirə dəyməyin.', dashGame: 'Şirin qaçışı', dashText: 'Böcəklərin və qutuların üstündən tullanın, kommitləri yığın.',
  crossGame: 'Yolun o tayına', crossText: 'Yolları, relsləri və kanalları keçin. Şəhər bitmir.', pourGame: 'Rəngli butulkalar', pourText: 'Hər butulkada bir rəng qalana qədər rəngləri süzün.', antsGame: 'Qarışqa ziyafəti', antsText: 'Qarışqaları rənglərə göndərin, bütün şəkli yesinlər.',
  stack: 'Nə ilə işləyirəm', stackText: '5 ildən çoxdur ki, korporativ platformalar, miqyaslana bilən API-lər, paylanmış sistemlər və süni intellektli tətbiqlər qururam və onları hazırlayan komandalara rəhbərlik edirəm.',
  backend: 'Backend', frontend: 'Frontend və mobil', ai: 'Süni intellekt və maşın öyrənməsi', dataStack: 'Verilənlər', cloud: 'Bulud və istismar',
  aiList: 'OpenAI API, Anthropic Claude, süni intellekt agentləri, RAG, MCP, vektor axtarışı, LLM-lərin qiymətləndirilməsi və müşahidəsi, Hugging Face, PyTorch, scikit-learn, Whisper',
  talk: 'Gəlin danışaq', talkText: 'Mənə məhsul, komanda və ya çətin bir məsələ haqqında yazın.', email: 'E-poçt',
  quit: 'Sürməyi bitir', how: 'Ox düymələri ilə və ya barmağınızla idarə edin. Yaşıl kommitləri yığın, qırmızı böcəklərdən yayının.', again: 'Yenidən sür', back: 'Sayta qayıt',
};
TEXT.fr = {
  title: 'Lead développeur Full-Stack et ingénieur IA/ML - Elmar Nazarov', name: 'Elmar Nazarov',
  about: 'Elmar Nazarov, lead développeur full-stack et ingénieur IA et machine learning. Python, FastAPI, Django, React, Next.js, agents LLM et RAG : de l’architecture à la production.',
  sections: 'Sections', language: 'Langue',
  navNumbers: 'Chiffres', navProjects: 'Projets', navGarage: 'Garage', navGames: 'Jeux', navSkills: 'Compétences', navContact: 'Contact',
  lead: 'Lead développeur full-stack, IA appliquée et machine learning. Je conçois des logiciels essentiels à l’entreprise, de l’architecture à la production.',
  drive: 'Prendre le volant', see: 'Voir les projets', tapHint: 'Touchez le lion, les voitures et les tours. Ils répondent.',
  yearTitle: 'Cette ville est mon année',
  yearText: 'Chaque tour lumineuse au bord de la route représente une semaine. Plus elle est haute, plus j’ai contribué, et chaque étage éclairé est un jour travaillé. Touchez une tour pour voir sa semaine.',
  figAll: 'contributions, toutes années confondues', figStreak: 'jours d’affilée', figYear: 'contributions sur l’année écoulée', figRepos: 'dépôts contenant mon code',
  asof: 'D’après GitHub, mis à jour le',
  projects: 'Projets', projectsHint: 'Choisissez un projet pour allumer son hologramme. Faites-le glisser pour le tourner.',
  lens: 'Prouve qu’une conversion de données entre schémas est sûre, ou montre les enregistrements exacts qui la font échouer. Rust, le solveur Z3 et des adaptateurs WebAssembly isolés.',
  bug: 'Transforme un rapport de bug en une capsule vérifiée, minimale et rejouable : un environnement isolé, des données synthétiques et un test exécutable.',
  rollout: 'Répète une mise en production avant qu’elle n’atteigne les utilisateurs : cherche un ordre sûr pour les déploiements et les migrations, puis le teste étape par étape dans un laboratoire isolé avec de vrais conteneurs. Go, Rust et Next.js.',
  state: 'Trouve les écarts entre un ERP, des bases de données et des flux d’événements, explique chacun d’eux preuves à l’appui et répète la correction dans un laboratoire isolé. Il lit vos systèmes sans jamais y écrire. Go et Rust.',
  lensLink: 'ContractLens sur GitHub', bugLink: 'BugClone sur GitHub', rolloutLink: 'RolloutLab sur GitHub', stateLink: 'StateForensics sur GitHub',
  erpName: 'Plateforme ERP/CRM d’entreprise', erp: 'Une plateforme en production qui relie les ventes, les achats, l’analyse des catalogues fournisseurs, l’entrepôt, la logistique et la comptabilité.',
  dataName: 'Données fournisseurs assistées par IA', data: 'Extrait et rapproche les informations produits des fournisseurs : modèles NER affinés, extraction des prix sur CPU et rapprochement d’entités assisté par LLM.',
  chatName: 'Assistant IA pour CRM', chat: 'Un assistant RAG accessible sur mobile : intégrations MCP, prise en charge de plusieurs fournisseurs de LLM, évaluations et observabilité.',
  garage: 'Garage', garageText: 'Choisissez un véhicule et une couleur, puis faites-le tourner pour le regarder. C’est lui que vous conduirez en prenant le volant.', ride: 'Véhicule', colour: 'Couleur',
  games: 'Jeux', gamesText: 'Six petits jeux tirés de cette ville. Jouez au doigt, à la souris ou au clavier.', close: 'Fermer',
  towerGame: 'Gratte-ciel', towerText: 'Empilez les étages. Tout ce qui dépasse est coupé.', bugsGame: 'Chasse aux bugs', bugsText: 'Attrapez les bugs aux fenêtres. Épargnez le lion.', dashGame: 'Course du lion', dashText: 'Sautez par-dessus les bugs et les caisses, ramassez les commits.',
  crossGame: 'La traversée du lion', crossText: 'Traversez routes, rails et canaux. La ville est sans fin.', pourGame: 'Flacons', pourText: 'Transvasez les couleurs jusqu’à une seule par flacon.', antsGame: 'Le festin des fourmis', antsText: 'Envoyez les fourmis par couleur, qu’elles mangent toute l’image.',
  stack: 'Mes outils', stackText: 'Plus de 5 ans à créer des plateformes d’entreprise, des API évolutives, des systèmes distribués et des applications d’IA, et à diriger les équipes qui les livrent.',
  backend: 'Backend', frontend: 'Frontend et mobile', ai: 'IA et machine learning', dataStack: 'Données', cloud: 'Cloud et exploitation',
  aiList: 'OpenAI API, Anthropic Claude, agents IA, RAG, MCP, recherche vectorielle, évaluation et observabilité des LLM, Hugging Face, PyTorch, scikit-learn, Whisper',
  talk: 'Parlons-en', talkText: 'Écrivez-moi à propos d’un produit, d’une équipe ou d’un problème difficile.', email: 'E-mail',
  quit: 'Arrêter de conduire', how: 'Dirigez avec les flèches ou glissez le doigt. Ramassez les commits verts, évitez les bugs rouges.', again: 'Reconduire', back: 'Retour au site',
};
const few = new Intl.PluralRules('ru'), ru = (n, one, some, many) => ({ one, few: some })[few.select(n)] || many;
const en = (n, one, many) => n === 1 ? one : many;
const fr = (n, one, many) => n < 2 ? one : many;
// browsers do not ship Azerbaijani month names
const azDay = iso => { const [y, m, d] = iso.split('-').map(Number); return `${d} ${['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avqust', 'sentyabr', 'oktyabr', 'noyabr', 'dekabr'][m - 1]} ${y}`; };
const day = (iso, locale) => new Date(iso + 'T00:00').toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' }).replace(/\s*г\.$/, '');
// What the city itself says
const SAYS = {
  en: {
    number: n => n.toLocaleString('en-US'), date: d => day(d, 'en-GB'),
    sound: on => on ? 'Sound on' : 'Sound off', commits: n => en(n, 'commit', 'commits'), seconds: n => en(n, 'second', 'seconds'),
    best: (score, best) => score > best ? 'That is your new best drive.' : `Your best drive: ${best}.`,
    cries: ['Roar!', 'Hold on tight!', 'Faster!', 'Lion coming through!'], wish: 'Make a wish',
    week: (d, n, days) => `Week of ${day(d, 'en-GB')}: ${n} ${en(n, 'contribution', 'contributions')} on ${days} ${en(days, 'day', 'days')}`,
    names: {}, play: 'Play', again: 'Play again', perfect: 'Perfect', cityDay: 'City Day', carnival: 'Carnival', level: 'Level', passed: 'Level complete', undo: 'Undo', restart: 'Restart', hint: 'Hint', deadEnd: 'No way on from here, undo a move', stuck: 'All places are taken and the ants are stuck. Try another order.', newRecord: 'That is your new best score.', record: n => `Best score: ${n}`, points: n => `${n} ${en(n, 'point', 'points')}`,
    games: {
      tower: { name: 'Skyscraper', how: 'Tap or press space to drop the floor. Three perfect floors in a row make the tower wider again.' },
      bugs: { name: 'Bug hunt', how: 'You have 30 seconds. A red bug gives 1 point, a golden one 3, and hitting the lion costs 3. On a keyboard: arrows and space.' },
      cross: { name: 'Lion crossing', how: 'Tap to go forward, swipe or use the arrows to go any way. Do not stand still for long. A commit gives 5 points.' },
      pour: { name: 'Bottles', how: 'Tap a bottle, then the one to pour into. Pour onto the same colour or into an empty bottle. The levels never end, and each one can be solved.' },
      ants: { name: 'Ant feast', how: 'Tap a squad below and it eats its colour, but only what it can reach from outside. Places are few: block them all and the ants are stuck.' },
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
    play: 'Играть', again: 'Ещё раз', perfect: 'Идеально', cityDay: 'День города', carnival: 'Карнавал', level: 'Уровень', passed: 'Уровень пройден', undo: 'Отменить', restart: 'Заново', hint: 'Подсказка', deadEnd: 'Дальше хода не видно, отмените ход', stuck: 'Все места заняты, муравьи застряли. Попробуйте другой порядок.', newRecord: 'Это ваш новый рекорд.', record: n => `Рекорд: ${n}`, points: n => `${n} ${ru(n, 'очко', 'очка', 'очков')}`,
    games: {
      tower: { name: 'Небоскрёб', how: 'Нажмите на экран или пробел, чтобы поставить этаж. Три идеальных этажа подряд снова расширяют башню.' },
      bugs: { name: 'Охота на баги', how: 'У вас 30 секунд. Красный жук даёт 1 очко, золотой 3, а удар по льву отнимает 3. С клавиатуры: стрелки и пробел.' },
      cross: { name: 'Через дорогу', how: 'Нажатие ведёт вперёд, свайп или стрелки в любую сторону. Не стойте долго на месте. За коммит 5 очков.' },
      pour: { name: 'Бутылочки', how: 'Нажмите на бутылочку, потом на ту, куда перелить. Лить можно на такой же цвет или в пустую. Уровни не кончаются, и каждый можно пройти.' },
      ants: { name: 'Муравьиный пир', how: 'Нажмите на отряд снизу, и он съест свой цвет, но только то, до чего можно добраться снаружи. Мест мало: займёте все зря, и муравьи застрянут.' },
      dash: { name: 'Львиный рывок', how: 'Нажмите на экран или пробел, чтобы прыгнуть. Второе нажатие в воздухе даёт ещё прыжок. За коммит 10 очков.' },
    },
    names: { Kart: 'Карт', Racer: 'Гоночная', Truck: 'Пикап', Hovercar: 'Ховеркар', Mint: 'Мятный', Lime: 'Лайм', Teal: 'Бирюзовый', White: 'Белый', Amber: 'Янтарный', Sky: 'Небесный' },
  },
  az: {
    // no plural after a number
    number: n => String(n).replace(/\B(?=(\d{3})+$)/g, '.'), date: azDay,
    sound: on => on ? 'Səs açıq' : 'Səs bağlı', commits: () => 'kommit', seconds: () => 'saniyə',
    best: (score, best) => score > best ? 'Bu sizin yeni rekordunuzdur.' : `Rekordunuz: ${best}.`,
    cries: ['Rrrr!', 'Möhkəm tutun!', 'Daha sürətli!', 'Şirə yol verin!'], wish: 'Arzu tutun',
    week: (d, n, days) => `${azDay(d)} tarixindən başlayan həftə: ${days} gündə ${n} töhfə`,
    play: 'Oyna', again: 'Yenidən oyna', perfect: 'Əla', cityDay: 'Şəhər günü', carnival: 'Karnaval', level: 'Səviyyə', passed: 'Səviyyə keçildi', undo: 'Geri al', restart: 'Yenidən', hint: 'İpucu', deadEnd: 'Buradan yol görünmür, geri alın', stuck: 'Bütün yerlər doludur, qarışqalar ilişib qaldı. Başqa ardıcıllıq yoxlayın.', newRecord: 'Bu sizin yeni rekordunuzdur.', record: n => `Rekord: ${n}`, points: n => `${n} xal`,
    games: {
      tower: { name: 'Göydələn', how: 'Mərtəbəni qoymaq üçün ekrana və ya boşluq düyməsinə toxunun. Ardıcıl üç dəqiq mərtəbə qülləni yenidən genişləndirir.' },
      bugs: { name: 'Böcək ovu', how: '30 saniyəniz var. Qırmızı böcək 1 xal, qızılı böcək 3 xal verir, şirə dəymək isə 3 xal aparır. Klaviaturada: oxlar və boşluq.' },
      cross: { name: 'Yolun o tayına', how: 'Toxunuş irəli aparır, sürüşdürmə və ya oxlar istənilən tərəfə. Yerinizdə çox dayanmayın. Hər kommit 5 xaldır.' },
      pour: { name: 'Rəngli butulkalar', how: 'Əvvəl bir butulkaya, sonra süzmək istədiyinizə toxunun. Yalnız eyni rəngin üstünə və ya boş butulkaya süzmək olar. Səviyyələr bitmir və hər birini keçmək mümkündür.' },
      ants: { name: 'Qarışqa ziyafəti', how: 'Aşağıdakı dəstəyə toxunun, o öz rəngini yeyəcək, amma yalnız kənardan çata bildiyini. Yer azdır: hamısı boş yerə dolsa, qarışqalar ilişib qalar.' },
      dash: { name: 'Şirin qaçışı', how: 'Tullanmaq üçün ekrana və ya boşluq düyməsinə toxunun. Havada bir də toxunsanız, ikinci dəfə tullanarsınız. Hər kommit 10 xaldır.' },
    },
    names: { Kart: 'Kartinq', Racer: 'Yarış maşını', Truck: 'Pikap', Hovercar: 'Uçan maşın', Mint: 'Nanə', Lime: 'Laym', Teal: 'Firuzəyi', White: 'Ağ', Amber: 'Kəhrəba', Sky: 'Səma mavisi' },
  },
  fr: {
    number: n => n.toLocaleString('fr-FR'), date: d => day(d, 'fr-FR'),
    sound: on => on ? 'Son activé' : 'Son coupé', commits: n => fr(n, 'commit', 'commits'), seconds: n => fr(n, 'seconde', 'secondes'),
    best: (score, best) => score > best ? 'C’est votre nouveau record.' : `Votre record : ${best}.`,
    cries: ['Roar !', 'Accrochez-vous !', 'Plus vite !', 'Place au lion !'], wish: 'Faites un vœu',
    week: (d, n, days) => `Semaine du ${day(d, 'fr-FR')} : ${n} ${fr(n, 'contribution', 'contributions')} en ${days} ${fr(days, 'jour', 'jours')}`,
    play: 'Jouer', again: 'Rejouer', perfect: 'Parfait', cityDay: 'Fête de la ville', carnival: 'Carnaval', level: 'Niveau', passed: 'Niveau réussi', undo: 'Annuler', restart: 'Recommencer', hint: 'Indice', deadEnd: 'Aucune issue d’ici, annulez un coup', stuck: 'Toutes les places sont prises, les fourmis sont bloquées. Essayez un autre ordre.', newRecord: 'C’est votre nouveau record.', record: n => `Record : ${n}`, points: n => `${n} ${fr(n, 'point', 'points')}`,
    games: {
      tower: { name: 'Gratte-ciel', how: 'Touchez l’écran ou appuyez sur espace pour poser l’étage. Trois étages parfaits d’affilée élargissent de nouveau la tour.' },
      bugs: { name: 'Chasse aux bugs', how: 'Vous avez 30 secondes. Un bug rouge rapporte 1 point, un doré 3, et toucher le lion en coûte 3. Au clavier : flèches et espace.' },
      cross: { name: 'La traversée du lion', how: 'Touchez pour avancer, balayez ou utilisez les flèches pour aller où vous voulez. Ne restez pas sur place. Un commit rapporte 5 points.' },
      pour: { name: 'Flacons', how: 'Touchez un flacon, puis celui où verser. On verse sur la même couleur ou dans un flacon vide. Les niveaux sont infinis et tous ont une solution.' },
      ants: { name: 'Le festin des fourmis', how: 'Touchez une équipe en bas : elle mange sa couleur, mais seulement ce qui est accessible de l’extérieur. Les places sont rares : si elles se bloquent toutes, c’est perdu.' },
      dash: { name: 'Course du lion', how: 'Touchez l’écran ou appuyez sur espace pour sauter. Une seconde fois en l’air pour un double saut. Un commit rapporte 10 points.' },
    },
    names: { Kart: 'Kart', Racer: 'Bolide', Truck: 'Pick-up', Hovercar: 'Aéroglisseur', Mint: 'Menthe', Lime: 'Citron vert', Teal: 'Turquoise', White: 'Blanc', Amber: 'Ambre', Sky: 'Bleu ciel' },
  },
};
const root = document.documentElement, all = s => [...document.querySelectorAll(s)], EN = new Map();
// data-t is the text, data-t-label the aria-label, data-t-content the content of a meta tag
const spots = [['data-t', e => e.textContent, (e, v) => { e.textContent = v; }], ...['aria-label', 'content'].map(a => ['data-t-' + a.replace('aria-', ''), e => e.getAttribute(a), (e, v) => e.setAttribute(a, v)])];
const path = to => to === 'en' ? '/' : `/${to}/`;
const LANG = window.LANG = {
  now: 'en', texts: TEXT, all: SAYS,
  get says() { return SAYS[LANG.now]; },
  apply(to) {
    LANG.now = root.lang = to;
    for (const [attr, read, put] of spots) for (const e of all(`[${attr}]`)) {
      const key = e.getAttribute(attr); if (!EN.has(key)) EN.set(key, read(e));
      put(e, TEXT[to]?.[key] ?? EN.get(key));
    }
    links().forEach(a => a.lang === to ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    dispatchEvent(new Event('langchange'));
  },
  start() {
    // a translated page carries the English texts with it, for the switch
    const en = document.getElementById('en'); if (en) for (const [k, v] of Object.entries(JSON.parse(en.textContent))) EN.set(k, v);
    let to = root.lang;
    if (to === 'en') {
      to = new URLSearchParams(location.search).get('lang');
      try { to ??= localStorage.getItem('lang'); } catch { /* private mode */ }
      if (!Object.hasOwn(SAYS, to)) to = 'en';
    }
    LANG.apply(to); address(to);
    links().forEach(a => { a.onclick = e => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); pick(a.lang); }; });
  },
};
function links() { return all('.lang a'); }
function address(to) {
  try { const u = new URL(location); u.pathname = path(to); u.searchParams.delete('lang'); if (u.href !== location.href) history.replaceState(null, '', u); } catch { /* opened as a file */ }
}
function pick(to) {
  if (to === LANG.now) return;
  // the texts differ in length: keep the section being read where it is
  const mid = innerHeight / 2, here = all('section').find(s => s.getBoundingClientRect().bottom > mid), top = here?.getBoundingClientRect().top;
  const order = links().map(a => a.lang); all('.lang').forEach(e => { e.dataset.go = order.indexOf(to) > order.indexOf(LANG.now) ? 'right' : 'left'; });
  LANG.apply(to);
  if (here) scrollBy({ top: here.getBoundingClientRect().top - top, behavior: 'instant' });
  try { localStorage.setItem('lang', to); } catch { /* private mode */ }
  address(to);
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) all('.copy > *, header nav, .name').forEach(e => e.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,.8,.3,1)' }));
}
})();
