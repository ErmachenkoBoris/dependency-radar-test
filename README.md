# Dependency Radar для GitHub

[▶ Открыть запуск с параметрами по умолчанию](https://github.com/ErmachenkoBoris/dependency-radar-test/actions/workflows/dependency-radar-dry-run.yml)

Откройте форму запуска кнопкой **Run workflow**. По умолчанию радар проверит публичные активные проекты группы, в которой находится радар и зависимости `@angular/core,typescript,react`. Параметры можно поменять перед запуском. [История прогонов](https://github.com/ErmachenkoBoris/dependency-radar-test/wiki/Radar-Runs)

В поле **«Ссылки на проекты через запятую»** вставьте адреса главных страниц проектов, например `https://github.com/ErmachenkoBoris/ng-lazyload-image, https://github.com/ErmachenkoBoris/dependency-radar-test`. Для исключения проектов используйте такие же ссылки в поле исключений. Можно указать и группы, например `https://github.com/ErmachenkoBoris`. Если нужны только отдельные проекты, поле групп оставьте пустым.

Публичные активные репозитории проверяются один раз по ID. В отчёте видны параметры, доля проектов с каждым пакетом и распределение мажоров среди проектов с этим пакетом. Для проектов, где пакет объявлен исключительно в `peerDependencies`, выводится отдельная таблица требований совместимости. Доля в ней считается среди полностью проверенных проектов с таким объявлением. Списки отсортированы по убыванию доли. Ссылки на проекты и манифесты находятся в артефакте запуска (14 дней).

Каждый успешный запуск сохраняет страницу в папке Wiki `Radar-Runs/`. Номер в заголовке совпадает с номером запуска Actions. Ссылка отображается в логе job `publish-wiki` и в сводке Actions. При повторе того же запуска обновляется его страница. Для запуска в другом репозитории включите Wiki и сохраните её первую страницу.

## Локальная проверка

```sh
npm ci
npm run build
npm test
./node_modules/.bin/tsc -p testing/github
node --test testing/github/report.test.cjs
RADAR_PROJECTS=https://github.com/ErmachenkoBoris/ng-lazyload-image DEPENDENCIES='axios,typescript' node testing/github/.build/testing/github/run.js
```

Команда сохраняет оба отчёта в `testing/github/report/`. Публикацию выполняет отдельная job после успешного сканирования.
