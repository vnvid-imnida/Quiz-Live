# -*- coding: utf-8 -*-
"""Генерация отчёта по летней практике в формате DOCX."""

from docx import Document
from docx.shared import Pt, Cm, Inches
from docx.enum.text import WD_ALIGN_PARAGRAPH
import os

OUTPUT = os.path.join(os.path.dirname(__file__), 'Отчет_по_практике_v2.docx')
ASSETS = os.path.join(os.path.dirname(__file__), 'report-assets')


def set_normal_style(doc):
    style = doc.styles['Normal']
    font = style.font
    font.name = 'Times New Roman'
    font.size = Pt(14)
    style.paragraph_format.line_spacing = 1.5
    style.paragraph_format.first_line_indent = Cm(1.25)
    style.paragraph_format.space_after = Pt(0)


def add_heading(doc, text, level=1):
    p = doc.add_heading(text, level=level)
    for run in p.runs:
        run.font.name = 'Times New Roman'
        run.font.color.rgb = None
    p.paragraph_format.first_line_indent = Cm(0)
    p.paragraph_format.space_before = Pt(12)
    p.paragraph_format.space_after = Pt(6)
    return p


def add_paragraph(doc, text, bold=False, indent=True):
    p = doc.add_paragraph()
    run = p.add_run(text)
    run.font.name = 'Times New Roman'
    run.font.size = Pt(14)
    run.bold = bold
    if not indent:
        p.paragraph_format.first_line_indent = Cm(0)
    return p


def add_bullet(doc, text):
    p = doc.add_paragraph(text, style='List Bullet')
    for run in p.runs:
        run.font.name = 'Times New Roman'
        run.font.size = Pt(14)
    p.paragraph_format.first_line_indent = Cm(0)
    return p


def resolve_image(image_path):
    """Конвертировать SVG в PNG для вставки в Word."""
    if not os.path.isfile(image_path):
        return None
    if image_path.lower().endswith('.svg'):
        try:
            import cairosvg
            png_path = image_path.replace('.svg', '.png')
            cairosvg.svg2png(url=image_path, write_to=png_path, output_width=1200)
            return png_path
        except Exception:
            return None
    return image_path


def add_figure(doc, image_path, caption, width_inches=5.5):
    """Вставить рисунок с подписью, если файл существует."""
    resolved = resolve_image(image_path)
    if not resolved:
        add_paragraph(doc, f'[ВСТАВИТЬ: {caption}\nФайл: {image_path}]', indent=False)
        return
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.first_line_indent = Cm(0)
    run = p.add_run()
    run.add_picture(resolved, width=Inches(width_inches))
    cap = doc.add_paragraph(caption)
    cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
    cap.paragraph_format.first_line_indent = Cm(0)
    for run in cap.runs:
        run.font.name = 'Times New Roman'
        run.font.size = Pt(12)
        run.italic = True
    doc.add_paragraph()


def add_table(doc, headers, rows):
    table = doc.add_table(rows=1 + len(rows), cols=len(headers))
    table.style = 'Table Grid'
    hdr_cells = table.rows[0].cells
    for i, h in enumerate(headers):
        hdr_cells[i].text = h
        for p in hdr_cells[i].paragraphs:
            for run in p.runs:
                run.font.name = 'Times New Roman'
                run.font.size = Pt(12)
                run.bold = True
    for ri, row in enumerate(rows):
        row_cells = table.rows[ri + 1].cells
        for ci, val in enumerate(row):
            row_cells[ci].text = str(val)
            for p in row_cells[ci].paragraphs:
                for run in p.runs:
                    run.font.name = 'Times New Roman'
                    run.font.size = Pt(12)
    doc.add_paragraph()


def main():
    doc = Document()

  # Поля страницы
    for section in doc.sections:
        section.top_margin = Cm(2)
        section.bottom_margin = Cm(2)
        section.left_margin = Cm(3)
        section.right_margin = Cm(1.5)

    set_normal_style(doc)

    add_heading(doc, 'ОТЧЁТ ПО ПРОХОЖДЕНИЮ ЛЕТНЕЙ УЧЕБНОЙ ПРАКТИКИ', 1)

    add_paragraph(doc,
        'Настоящий отчёт подготовлен по итогам прохождения дистанционной летней учебной '
        'практики, организованной в рамках сотрудничества Санкт-Петербургского '
        'политехнического университета Петра Великого с компанией VK. В ходе практики '
        'были выполнены два взаимосвязанных направления работы: прохождение учебного курса '
        '«Базовый HTML» на образовательной платформе и самостоятельная разработка '
        'веб-приложения QuizLive для проведения интерактивных квизов в режиме реального времени.',
        indent=False)

    # 1
    add_heading(doc, '1. Формулировка решаемой проблемы', 2)
    add_paragraph(doc,
        'Современное образование и корпоративное обучение всё чаще требуют интерактивных '
        'инструментов для проверки знаний, вовлечения аудитории и оперативного получения '
        'обратной связи. Традиционные опросы и тесты в формате статичных веб-страниц или '
        'бумажных бланков не обеспечивают синхронного взаимодействия организатора и '
        'участников: невозможно одновременно показать вопрос всем пользователям, ограничить '
        'время ответа, мгновенно подсчитать баллы и опубликовать рейтинг.')
    add_paragraph(doc,
        'С другой стороны, для создания полноценного веб-приложения необходим фундамент '
        'в области вёрстки и структурирования контента. Без понимания HTML невозможно '
        'корректно проектировать пользовательский интерфейс, разрабатывать прототипы страниц '
        'и в дальнейшем интегрировать их с клиентскими фреймворками.')
    add_paragraph(doc,
        'Таким образом, решаемая проблема состоит в двух аспектах: (1) освоение базовых '
        'компетенций в области HTML-разметки в рамках дистанционного курса VK; '
        '(2) проектирование и реализация MVP веб-приложения для проведения квизов с '
        'поддержкой регистрации пользователей, создания опросов, подключения участников '
        'по коду комнаты и синхронизации хода викторины в реальном времени.')

    # 2
    add_heading(doc, '2. Постановка цели и задач практики', 2)
    add_paragraph(doc, 'Цель практики — закрепление теоретических знаний и формирование '
        'практических навыков веб-разработки путём прохождения профильного курса и '
        'выполнения индивидуального проектного задания.', bold=True, indent=False)

    add_paragraph(doc, 'Для достижения цели были поставлены следующие задачи:', indent=False)
    add_bullet(doc, 'пройти дистанционный курс «Базовый HTML» и выполнить все контрольные задания;')
    add_bullet(doc, 'изучить требования к веб-приложению для проведения интерактивных опросов;')
    add_bullet(doc, 'спроектировать пользовательский интерфейс и модель базы данных;')
    add_bullet(doc, 'разработать клиентскую часть приложения на основе современного JavaScript-фреймворка;')
    add_bullet(doc, 'реализовать серверную часть и механизм обмена данными в реальном времени (WebSocket);')
    add_bullet(doc, 'провести тестирование разработанного прототипа и оформить документацию.')

    # 3
    add_heading(doc, '3. Прохождение курса «Базовый HTML» (дистанционная практика VK)', 2)

    add_heading(doc, '3.1. Описание и структура курса', 3)
    add_paragraph(doc,
        'Курс «Базовый HTML» предназначен для начинающих и входит в программу '
        'дистанционной практики VK. Автор курса — Александр Ламков. Общая продолжительность '
        'обучения составляет около 3 часов; курс включает 18 видеоуроков длительностью '
        '5–8 минут каждый. Формат обучения — дистанционный, с возможностью прохождения '
        'в удобном темпе.')
    add_paragraph(doc,
        'HTML (HyperText Markup Language) — язык гипертекстовой разметки, используемый '
        'для описания структуры веб-страниц: заголовков, абзацев, ссылок, изображений, '
        'форм и других элементов. Курс охватывает материал «с нуля» — от настройки среды '
        'разработки и первой программы «Hello, world!» до работы с формами, тегами и атрибутами.')

    add_paragraph(doc, 'Структура курса включает следующие тематические блоки:', indent=False)
    add_bullet(doc, 'настройка среды разработки и основы работы с HTML-документом;')
    add_bullet(doc, 'актуальные теги и атрибуты HTML5;')
    add_bullet(doc, 'работа с текстовым контентом, заголовками и списками;')
    add_bullet(doc, 'вставка и разметка растровой и векторной графики;')
    add_bullet(doc, 'создание и оформление HTML-форм для ввода данных пользователем;')
    add_bullet(doc, 'семантическая разметка и базовые принципы доступности.')

    add_heading(doc, '3.2. Формы контроля и примеры выполненных заданий', 3)
    add_paragraph(doc,
        'В рамках курса для закрепления материала предусмотрены тестовые вопросы после '
        'видеоуроков, а также практические задания с автоматической самопроверкой. '
        'Задания направлены на формирование навыка чтения и написания корректной HTML-разметки.')
    add_paragraph(doc, 'Примеры типов выполненных практических заданий:', indent=False)
    add_bullet(doc, 'создание базовой HTML-страницы с корректной структурой документа (doctype, html, head, body);')
    add_bullet(doc, 'разметка текстового блока с использованием заголовков различных уровней (h1–h6) и абзацев;')
    add_bullet(doc, 'добавление гиперссылок и изображений с указанием атрибутов src, alt, href;')
    add_bullet(doc, 'формирование ненумерованных и нумерованных списков;')
    add_bullet(doc, 'создание формы с полями ввода (input), кнопкой отправки (button) и подписью полей (label).')

    add_paragraph(doc,
        'Полученные в ходе курса знания были непосредственно применены при разработке '
        'HTML-прототипа интерфейса веб-приложения QuizLive (файл design/prototype/index.html), '
        'в котором с использованием семантических тегов, форм и CSS оформлены ключевые экраны: '
        'главная страница, регистрация, личный кабинет, панель организатора, экран участника '
        'и итоговый лидерборд.')

    add_heading(doc, '3.3. Сформированные компетенции по итогам курса', 3)
    add_bullet(doc, 'понимание назначения HTML и роли разметки в веб-разработке;')
    add_bullet(doc, 'умение создавать и структурировать HTML-документ;')
    add_bullet(doc, 'знание основных тегов и атрибутов HTML5;')
    add_bullet(doc, 'навыки работы с изображениями, ссылками и формами;')
    add_bullet(doc, 'способность читать и корректировать чужой HTML-код;')
    add_bullet(doc, 'готовность к дальнейшему изучению CSS и JavaScript-фреймворков.')

    add_paragraph(doc,
        '[Место для вставки сертификата о прохождении курса «Базовый HTML» — при наличии]',
        indent=False)

    # 4
    add_heading(doc, '4. Индивидуальный проект: веб-приложение QuizLive', 2)

    add_heading(doc, '4.1. Описание проекта и требования', 3)
    add_paragraph(doc,
        'В рамках индивидуального проектного задания разработано веб-приложение QuizLive — '
        'платформа для проведения интерактивных квизов в режиме реального времени. '
        'Приложение предназначено для двух категорий пользователей:')
    add_bullet(doc, 'организатор — создаёт квизы, добавляет вопросы, настраивает правила и управляет ходом сессии;')
    add_bullet(doc, 'участник — подключается к активному квизу по коду комнаты, отвечает на вопросы и видит результаты.')

    add_paragraph(doc, 'Функциональные требования к MVP включали:', indent=False)
    add_bullet(doc, 'регистрацию и авторизацию пользователей с разделением ролей;')
    add_bullet(doc, 'создание и настройку квизов (категории, время на ответ, правила);')
    add_bullet(doc, 'добавление вопросов текстового и графического типа с одиночным и множественным выбором;')
    add_bullet(doc, 'запуск опроса с подключением участников по 6-символьному коду комнаты;')
    add_bullet(doc, 'синхронное отображение вопросов для всех участников;')
    add_bullet(doc, 'подсчёт баллов и формирование лидерборда;')
    add_bullet(doc, 'личный кабинет с историей участия и проведённых квизов.')

    add_heading(doc, '4.2. Архитектура и применяемые технологии', 3)
    add_paragraph(doc,
        'Приложение реализовано по клиент-серверной архитектуре с разделением на '
        'презентационный слой (frontend), слой бизнес-логики и API (backend) и слой '
        'хранения данных (база данных). Для обмена данными в реальном времени используется '
        'протокол WebSocket через библиотеку Socket.IO.')

    add_table(doc,
        ['Компонент', 'Технология', 'Назначение'],
        [
            ['Клиент', 'Next.js 14, React, TypeScript', 'Пользовательский интерфейс, маршрутизация'],
            ['Стили', 'CSS (глобальные переменные, адаптивная вёрстка)', 'Оформление интерфейса'],
            ['Сервер', 'Node.js, Express', 'REST API, аутентификация'],
            ['Real-time', 'Socket.IO', 'Синхронизация квиза между участниками'],
            ['БД', 'SQLite, Prisma ORM', 'Хранение пользователей, квизов, ответов'],
            ['Безопасность', 'JWT, bcrypt', 'Авторизация и хеширование паролей'],
            ['Среда разработки', 'Visual Studio Code, Cursor', 'Написание и отладка кода'],
            ['Контроль версий', 'Git', 'Управление исходным кодом'],
        ])

    add_paragraph(doc,
        'Выбор единого языка JavaScript/TypeScript на клиенте и сервере упрощает разработку '
        'и сопровождение проекта. Next.js обеспечивает удобную маршрутизацию и компонентный '
        'подход React. SQLite выбран для локальной разработки MVP как лёгкая встраиваемая СУБД, '
        'не требующая отдельной установки сервера баз данных.')
    add_paragraph(doc,
        'Схема архитектуры разработанного приложения представлена на рисунке 1.',
        indent=False)
    add_figure(doc,
        os.path.join(ASSETS, '01-architecture.svg'),
        'Рисунок 1 — Архитектура веб-приложения QuizLive')

    add_heading(doc, '4.3. Проектирование системы', 3)
    add_paragraph(doc,
        'Работа над проектом велась в соответствии с утверждённым алгоритмом: проектирование '
        'интерфейса, разработка модели данных, реализация клиентской и серверной частей, '
        'настройка WebSocket, тестирование.')

    add_paragraph(doc, 'На этапе проектирования UI были выполнены:', indent=False)
    add_bullet(doc, 'составление карты экранов (sitemap) и пользовательских сценариев (user flow);')
    add_bullet(doc, 'описание ключевых экранов и дизайн-системы (цвета, типографика, компоненты);')
    add_bullet(doc, 'создание интерактивного HTML-прототипа всех основных страниц.')

    add_paragraph(doc,
        'Модель базы данных включает 8 взаимосвязанных сущностей: User (пользователь), '
        'Quiz (шаблон квиза), Question (вопрос), AnswerOption (вариант ответа), '
        'QuizSession (активная сессия с кодом комнаты), Participant (участник сессии), '
        'SessionQuestion (фиксация показа вопроса), UserAnswer (ответ участника). '
        'Схема реализована с помощью Prisma ORM и поддерживает миграции. '
        'ER-диаграмма приведена на рисунке 2, пользовательский сценарий участника — на рисунке 3.')
    add_figure(doc,
        os.path.join(ASSETS, '02-er-diagram.svg'),
        'Рисунок 2 — ER-диаграмма базы данных QuizLive')
    add_figure(doc,
        os.path.join(ASSETS, '03-user-flow.svg'),
        'Рисунок 3 — User flow: подключение участника к квизу по коду комнаты')

    add_heading(doc, '4.4. Реализация', 3)

    add_paragraph(doc, 'Клиентская часть (frontend).', bold=True, indent=False)
    add_paragraph(doc,
        'Реализованы страницы: главная (с полем ввода кода комнаты), регистрация и вход, '
        'личный кабинет, создание и редактирование квиза, панель организатора (/host/[код]), '
        'экран участника (/play/[код]), компонент лидерборда. Интерфейс адаптирован для '
        'мобильных устройств (mobile-first), так как участники часто подключаются со смартфонов.')

    add_paragraph(doc, 'Серверная часть (backend).', bold=True, indent=False)
    add_paragraph(doc,
        'REST API предоставляет эндпоинты: /api/auth (регистрация, вход), /api/quizzes '
        '(CRUD квизов и вопросов, история участия), /api/sessions (создание сессии, '
        'подключение по коду, получение лидерборда). Авторизация реализована через JWT-токены; '
        'пароли хранятся в виде bcrypt-хешей.')

    add_paragraph(doc, 'Модуль реального времени (WebSocket).', bold=True, indent=False)
    add_paragraph(doc,
        'Socket.IO обрабатывает события: join-room (подключение к комнате), start-quiz '
        '(старт квиза организатором), next-question (переход к следующему вопросу), '
        'submit-answer (отправка ответа участником), show-answer (показ правильного ответа), '
        'quiz-finished (завершение и публикация лидерборда). Вопрос доступен для ответа '
        'только пока не истекло время и организатор не перешёл к следующему заданию.')

    add_paragraph(doc, 'Подсчёт баллов.', bold=True, indent=False)
    add_paragraph(doc,
        'Для вопросов с одиночным выбором начисляются полные баллы при выборе единственного '
        'правильного варианта. Для множественного выбора баллы начисляются только при полном '
        'совпадении набора выбранных и правильных ответов. Повторная отправка ответа на один '
        'и тот же вопрос запрещена.')

    add_paragraph(doc, 'Структура проекта:', indent=False)
    add_paragraph(doc,
        'design/prototype/ — HTML-прототип; docs/ — проектная документация; prisma/ — схема БД '
        'и демо-данные; server/ — Express API и Socket.IO; src/ — Next.js приложение. '
        'Структура каталогов проекта показана на рисунке 4, скриншоты интерфейса — на рисунках 5–7.',
        indent=False)
    add_figure(doc,
        os.path.join(ASSETS, '04-project-structure.svg'),
        'Рисунок 4 — Структура каталогов проекта QuizLive',
        width_inches=4.5)
    add_figure(doc,
        os.path.join(ASSETS, 'screenshot-01-home.png'),
        'Рисунок 5 — Главная страница приложения QuizLive')
    add_figure(doc,
        os.path.join(ASSETS, 'screenshot-02-host.png'),
        'Рисунок 6 — Панель организатора: код комнаты и управление квизом')
    add_figure(doc,
        os.path.join(ASSETS, 'screenshot-03-leaderboard.png'),
        'Рисунок 7 — Экран итогового лидерборда')

    add_heading(doc, '4.5. Тестирование', 3)
    add_paragraph(doc,
        'Для проверки работоспособности подготовлены демонстрационные данные (seed): '
        'учётные записи организатора (organizer@quiz.live) и участника (participant@quiz.live), '
        'а также демо-квиз «IT-викторина» с тремя вопросами разных типов.')
    add_paragraph(doc, 'Проверен следующий сценарий:', indent=False)
    add_bullet(doc, 'организатор входит в систему, открывает квиз и запускает сессию;')
    add_bullet(doc, 'участник подключается по коду комнаты с другого браузера;')
    add_bullet(doc, 'организатор запускает квиз и последовательно показывает вопросы;')
    add_bullet(doc, 'участник отвечает в отведённое время, баллы начисляются автоматически;')
    add_bullet(doc, 'по завершении отображается лидерборд для всех подключённых пользователей.')
    add_paragraph(doc,
        'Рекомендуется дополнительно вставить скриншот терминала с командой npm run dev '
        '(рисунок 8) и, при наличии, скрин HTML-прототипа design/prototype/index.html (рисунок 9) — '
        'см. инструкцию docs/REPORT_ATTACHMENTS.md.',
        indent=False)

    # 5
    add_heading(doc, '5. Полученные результаты', 2)
    add_paragraph(doc, 'По итогам прохождения летней учебной практики получены следующие результаты:', indent=False)

    add_paragraph(doc, 'Результаты по курсу «Базовый HTML»:', bold=True, indent=False)
    add_bullet(doc, 'успешно пройден дистанционный курс VK (18 видеоуроков, тесты и практические задания);')
    add_bullet(doc, 'освоены базовые приёмы HTML-разметки, применённые при создании прототипа интерфейса.')

    add_paragraph(doc, 'Результаты по индивидуальному проекту QuizLive:', bold=True, indent=False)
    add_bullet(doc, 'разработан работоспособный MVP веб-приложения для проведения квизов;')
    add_bullet(doc, 'реализованы регистрация, авторизация и разграничение ролей;')
    add_bullet(doc, 'реализовано создание квизов с вопросами различных типов;')
    add_bullet(doc, 'реализовано подключение участников по коду комнаты и синхронизация через WebSocket;')
    add_bullet(doc, 'реализован автоматический подсчёт баллов и отображение лидерборда;')
    add_bullet(doc, 'подготовлена проектная документация (описание UI, модель БД, README).')

    add_paragraph(doc,
        'Приложение запускается локально: клиент — http://localhost:3000, '
        'сервер API и Socket.IO — http://localhost:3001. Исходный код проекта хранится '
        'в рабочей директории практики.',
        indent=False)
    add_paragraph(doc, 'Доказательства выполнения проекта:', bold=True, indent=False)
    add_bullet(doc, 'исходный код: папка quiz website/ (или ссылка на GitHub: [вставить URL]);')
    add_bullet(doc, 'HTML-прототип: design/prototype/index.html;')
    add_bullet(doc, 'документация: docs/DESIGN.md, docs/DATABASE.md, README.md;')
    add_bullet(doc, 'схемы и скриншоты: docs/report-assets/ (рисунки 1–7 в отчёте);')
    add_bullet(doc, 'демо-данные: prisma/seed.js (organizer@quiz.live / organizer1).')

    # 6
    add_heading(doc, '6. Выводы', 2)
    add_paragraph(doc,
        'В ходе летней учебной практики в формате дистанционного сотрудничества со VK '
        'были достигнуты поставленные цели. Прохождение курса «Базовый HTML» позволило '
        'систематизировать знания о языке гипертекстовой разметки и заложить основу для '
        'дальнейшей работы с веб-технологиями. Практические задания курса и самостоятельная '
        'разработка HTML-прототипа интерфейса подтвердили понимание структуры веб-страниц, '
        'работы с формами, ссылками и медиаконтентом.')
    add_paragraph(doc,
        'Индивидуальный проект QuizLive дал опыт полного цикла разработки веб-приложения: '
        'от анализа требований и проектирования до реализации клиентской и серверной частей '
        'и настройки взаимодействия в реальном времени. Освоены технологии Next.js, React, '
        'Node.js, Express, Socket.IO, Prisma ORM, а также принципы проектирования '
        'реляционных баз данных и REST API.')
    add_paragraph(doc,
        'Разработанный прототип соответствует заявленным требованиям MVP и может быть '
        'использован как основа для дальнейшего развития: добавления загрузки изображений, '
        'развёртывания на сервере, расширения аналитики и улучшения дизайна. Практика '
        'способствовала формированию профессиональных компетенций в области веб-разработки '
        'и самостоятельной проектной деятельности.')

    add_heading(doc, 'Приложения', 2)

    add_heading(doc, 'Приложение А. Дополнительные скриншоты (вставить вручную)', 3)
    add_paragraph(doc,
        'Для усиления доказательной базы рекомендуется добавить собственные скриншоты '
        'работающего приложения (предпочтительнее статичных макетов):', indent=False)
    add_bullet(doc, 'Рисунок 8 — терминал с успешным запуском npm run dev (порты 3000 и 3001);')
    add_bullet(doc, 'Рисунок 9 — HTML-прототип (design/prototype/index.html в браузере);')
    add_bullet(doc, 'Рисунок 10 — дерево проекта в VS Code / Cursor;')
    add_bullet(doc, 'Рисунок 11 — экран участника во время ответа на вопрос (/play/КОД).')
    add_paragraph(doc,
        'Подробная инструкция по всем вставкам: docs/REPORT_ATTACHMENTS.md',
        indent=False)

    add_heading(doc, 'Приложение Б. Сертификат курса «Базовый HTML»', 3)
    add_paragraph(doc,
        '[ВСТАВИТЬ СКАН ИЛИ СКРИНШОТ СЕРТИФИКАТА VK О ПРОХОЖДЕНИИ КУРСА «БАЗОВЫЙ HTML»]',
        indent=False)

    add_heading(doc, 'Приложение В. Фрагменты исходного кода (опционально)', 3)
    add_paragraph(doc,
        'При необходимости можно приложить 1–2 страницы с фрагментами: '
        'prisma/schema.prisma (модель данных), server/socket/quizHandler.js (WebSocket), '
        'src/app/play/[roomCode]/page.tsx (экран участника). Скриншоты кода из редактора '
        'также допустимы.',
        indent=False)

    add_heading(doc, 'Список использованных источников', 2)
    sources = [
        '1. Ламков А. Курс «Базовый HTML» — образовательная платформа VK.',
        '2. MDN Web Docs. HTML: HyperText Markup Language — https://developer.mozilla.org/ru/docs/Web/HTML',
        '3. Документация Next.js — https://nextjs.org/docs',
        '4. Документация Prisma ORM — https://www.prisma.io/docs',
        '5. Документация Socket.IO — https://socket.io/docs/',
        '6. Методические указания по прохождению летней учебной практики СПбПУ.',
    ]
    for s in sources:
        p = doc.add_paragraph(s)
        p.paragraph_format.first_line_indent = Cm(0)
        for run in p.runs:
            run.font.name = 'Times New Roman'
            run.font.size = Pt(14)

    doc.save(OUTPUT)
    print(f'Отчёт сохранён: {OUTPUT}')


if __name__ == '__main__':
    main()
