# Dependency Radar для GitHub

[▶ Открыть запуск с параметрами по умолчанию](https://github.com/ErmachenkoBoris/dependency-radar-test/actions/workflows/dependency-radar-dry-run.yml)

Откройте форму запуска кнопкой **Run workflow**. По умолчанию радар проверит публичные активные репозитории владельца и зависимости `@angular/core,typescript,react`. Параметры можно поменять перед запуском. [История прогонов](https://github.com/ErmachenkoBoris/dependency-radar-test/wiki/Radar-Runs)

Заполняйте списки через запятую. В `owner` укажите публичные аккаунты или организации, в `projects` — отдельные пути вида `owner/repo`. Можно заполнить оба поля. Если оба пусты, радар возьмёт владельца текущего репозитория. `exclude_owners` и `exclude_projects` имеют приоритет. В `dependencies` укажите точные npm-имена, например `axios,@angular/core,typescript`.

Публичные активные репозитории проверяются один раз по ID. В отчёте видны параметры, доля проектов с каждым пакетом и распределение мажоров среди проектов с этим пакетом. Для проектов, где пакет объявлен исключительно в `peerDependencies`, выводится отдельная таблица требований совместимости. Доля в ней считается среди полностью проверенных проектов с таким объявлением. Списки отсортированы по убыванию доли. Ссылки на проекты и манифесты находятся в артефакте запуска (14 дней).

Каждый успешный запуск сохраняет страницу в папке Wiki `Radar-Runs/`. Номер в заголовке совпадает с номером запуска Actions. Ссылка отображается в логе job `publish-wiki` и в сводке Actions. При повторе того же запуска обновляется его страница. Для запуска в другом репозитории включите Wiki и сохраните её первую страницу.

## Локальная проверка

```sh
npm ci
npm run build
npm test
./node_modules/.bin/tsc -p testing/github
node --test testing/github/report.test.cjs
GITHUB_OWNER=ErmachenkoBoris DEPENDENCIES='axios,typescript' node testing/github/.build/testing/github/run.js
```

Команда сохраняет оба отчёта в `testing/github/report/`. Публикацию выполняет отдельная job после успешного сканирования.
