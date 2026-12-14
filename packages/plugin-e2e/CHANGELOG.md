# Changelog

## [4.2.0](https://github.com/grafana/plugin-tools/compare/@grafana/plugin-e2e@4.1.1...@grafana/plugin-e2e@4.2.0) (2026-12-09)


### Features

* **plugin-e2e:** add a localStorage option and dismiss Grafana Assistant guides by default ([#3203](https://github.com/grafana/plugin-tools/issues/3203)) ([1fc13a2](https://github.com/grafana/plugin-tools/commit/1fc13a21f62d6922ac2d54c698bb8a8f271c761d))

## [4.1.1](https://github.com/grafana/plugin-tools/compare/@grafana/plugin-e2e@4.1.0...@grafana/plugin-e2e@4.1.1) (2026-11-19)


### Bug Fixes

* **plugin-e2e:** support Grafana flags that change the UI and datasource URLs ([#3111](https://github.com/grafana/plugin-tools/issues/3111)) ([293922b](https://github.com/grafana/plugin-tools/commit/293922b7c4f73de1d47b2bedaf9344645f34db5a))

## [4.1.0](https://github.com/grafana/plugin-tools/compare/@grafana/plugin-e2e@4.0.1...@grafana/plugin-e2e@4.1.0) (2026-11-18)


### Features

* **plugin-e2e:** Support the panel actions popover in clickOnMenuItem ([#2988](https://github.com/grafana/plugin-tools/issues/2988)) ([b445745](https://github.com/grafana/plugin-tools/commit/b44574577387679f22f62a7ecf9b4ea74b87cff4))


### Bug Fixes

* **plugin-e2e:** support OpenFeature-migrated toggles and reduce flakes ([#3109](https://github.com/grafana/plugin-tools/issues/3109)) ([80c179a](https://github.com/grafana/plugin-tools/commit/80c179a8a0a15a9cd94288b2897e86b453313cf2))

## [4.0.1](https://github.com/grafana/plugin-tools/compare/@grafana/plugin-e2e@4.0.0...@grafana/plugin-e2e@4.0.1) (2026-11-06)


### Bug Fixes

* **plugin-e2e:** skip viz picker toggle when picker is open ([#3079](https://github.com/grafana/plugin-tools/issues/3079)) ([5648132](https://github.com/grafana/plugin-tools/commit/564813287809774faac112f6e2f8039c3e74e2f3))

## [4.0.0](https://github.com/grafana/plugin-tools/compare/@grafana/plugin-e2e@3.15.4...@grafana/plugin-e2e@4.0.0) (2026-11-03)


### ⚠ BREAKING CHANGES

* update minimum supported node version ([#3048](https://github.com/grafana/plugin-tools/issues/3048))

### Features

* update minimum supported node version ([#3048](https://github.com/grafana/plugin-tools/issues/3048)) ([0f16572](https://github.com/grafana/plugin-tools/commit/0f16572a15189061581aceb3fc773bba4bca5bdd))

## [3.15.4](https://github.com/grafana/plugin-tools/compare/@grafana/plugin-e2e@3.15.3...@grafana/plugin-e2e@3.15.4) (2026-10-28)


### Bug Fixes

* allow node 26 in plugin-e2e engines ([#3024](https://github.com/grafana/plugin-tools/issues/3024)) ([58b1ff9](https://github.com/grafana/plugin-tools/commit/58b1ff9c03ab009b600ed21957fe06c34bf3a5a0))
* detect dashboard layout from the page in addPanel ([#3031](https://github.com/grafana/plugin-tools/issues/3031)) ([9adcf12](https://github.com/grafana/plugin-tools/commit/9adcf1236d280df48acf325dbfaacaabfcf42a85))

## [3.15.3](https://github.com/grafana/plugin-tools/compare/@grafana/plugin-e2e@3.15.2...@grafana/plugin-e2e@3.15.3) (2026-10-22)


### Bug Fixes

* **plugin-e2e:** derive AxeBuilder type from the dynamic import ([#3019](https://github.com/grafana/plugin-tools/issues/3019)) ([7779b05](https://github.com/grafana/plugin-tools/commit/7779b05c3c7e25f123f667c03637ea8f48fa53cb))

## [3.15.2](https://github.com/grafana/plugin-tools/compare/@grafana/plugin-e2e@3.15.1...@grafana/plugin-e2e@3.15.2) (2026-10-19)


### Bug Fixes

* **plugin-e2e:** print one line when an OFREP route fails ([#2991](https://github.com/grafana/plugin-tools/issues/2991)) ([9889388](https://github.com/grafana/plugin-tools/commit/9889388a4387bc838ee0e782ecab7eb966c07a29))

## [3.15.1](https://github.com/grafana/plugin-tools/compare/@grafana/plugin-e2e@3.15.0...@grafana/plugin-e2e@3.15.1) (2026-10-13)


### Bug Fixes

* **plugin-e2e:** type route.fetch response as APIResponse ([#2956](https://github.com/grafana/plugin-tools/issues/2956)) ([209c9ec](https://github.com/grafana/plugin-tools/commit/209c9ec76dde79c07ab01281f4910514b5f40f0e))

## [3.15.0](https://github.com/grafana/plugin-tools/compare/@grafana/plugin-e2e@3.14.1...@grafana/plugin-e2e@3.15.0) (2026-10-09)


### Features

* **plugin-e2e:** vendor e2e-selectors instead of depending on it ([#2907](https://github.com/grafana/plugin-tools/issues/2907)) ([390ef30](https://github.com/grafana/plugin-tools/commit/390ef306602d278e4b01faf1c4df28bfd93f7a68))

## [3.14.1](https://github.com/grafana/plugin-tools/compare/@grafana/plugin-e2e@3.14.0...@grafana/plugin-e2e@3.14.1) (2026-10-06)


### Bug Fixes

* **docs:** redirect dead plugin-tools urls and fix two broken links ([#2931](https://github.com/grafana/plugin-tools/issues/2931)) ([d26d21c](https://github.com/grafana/plugin-tools/commit/d26d21c6d3be60ba7db7a4576f794e2fcddeb324))

## [3.14.0](https://github.com/grafana/plugin-tools/compare/@grafana/plugin-e2e@3.13.0...@grafana/plugin-e2e@3.14.0) (2026-09-17)


### Features

* **plugin-e2e:** enable runtime e2e-selectors by default ([#2886](https://github.com/grafana/plugin-tools/issues/2886)) ([a5b5480](https://github.com/grafana/plugin-tools/commit/a5b5480d683f5a8f31a2a852e7407aeb3c9d51b0))

## [3.13.0](https://github.com/grafana/plugin-tools/compare/@grafana/plugin-e2e@3.12.0...@grafana/plugin-e2e@3.13.0) (2026-09-16)


### Features

* **plugin-e2e:** fetch e2e-selectors from Grafana at runtime ([#2819](https://github.com/grafana/plugin-tools/issues/2819)) ([f771f00](https://github.com/grafana/plugin-tools/commit/f771f007f26f7d0ae9865802945fa18f7316b8d4))
* **plugin-e2e:** log when runtime selectors are used ([#2885](https://github.com/grafana/plugin-tools/issues/2885)) ([0be56f7](https://github.com/grafana/plugin-tools/commit/0be56f766ea9565e7ddf283d70a2c19c3eef90e8))

## [3.12.0](https://github.com/grafana/plugin-tools/compare/@grafana/plugin-e2e@3.11.2...@grafana/plugin-e2e@3.12.0) (2026-09-07)


### Features

* **plugin-e2e:** expose response body from waitForQueryDataResponse ([#2854](https://github.com/grafana/plugin-tools/issues/2854)) ([e0e8411](https://github.com/grafana/plugin-tools/commit/e0e8411d235c0aa1e111a941434a5c7fbfd032b5))


### Bug Fixes

* **plugin-e2e:** fix setVisualization race with Grafana's viz picker ([#2860](https://github.com/grafana/plugin-tools/issues/2860)) ([b866625](https://github.com/grafana/plugin-tools/commit/b866625c12ff96dfaa4da7b2b767d189fa1e1a2a))

## [3.11.2](https://github.com/grafana/plugin-tools/compare/@grafana/plugin-e2e@3.11.1...@grafana/plugin-e2e@3.11.2) (2026-08-28)


### Bug Fixes

* wait for options pane before the viz picker check ([#2857](https://github.com/grafana/plugin-tools/issues/2857)) ([23dd63c](https://github.com/grafana/plugin-tools/commit/23dd63cdb8a73e02c5d5cb433867baa8ee694a46))

## [3.11.1](https://github.com/grafana/plugin-tools/compare/@grafana/plugin-e2e@3.11.0...@grafana/plugin-e2e@3.11.1) (2026-08-27)


### Bug Fixes

* **plugin-e2e:** correct dashboard toolbar version thresholds ([#2836](https://github.com/grafana/plugin-tools/issues/2836)) ([96b3ace](https://github.com/grafana/plugin-tools/commit/96b3ace0fac673361c2a9de309653e28e1eea1f6))
* **plugin-e2e:** don't assume panel options group is expanded by default ([#2855](https://github.com/grafana/plugin-tools/issues/2855)) ([490b663](https://github.com/grafana/plugin-tools/commit/490b663759226a1450adcccd38ab9e2f4cdcc2d8))
* **plugin-e2e:** support new root OFREP route ([#2848](https://github.com/grafana/plugin-tools/issues/2848)) ([f347e5d](https://github.com/grafana/plugin-tools/commit/f347e5db3a0445cfb47b318d841a11770552bc33))
* **plugin-e2e:** wait for feature toggles instead of reading them once ([#2832](https://github.com/grafana/plugin-tools/issues/2832)) ([7b1f4fd](https://github.com/grafana/plugin-tools/commit/7b1f4fddd3d4d8ac4719e13ee30394a4cff54e45))

## [3.11.0](https://github.com/grafana/plugin-tools/compare/@grafana/plugin-e2e@3.10.0...@grafana/plugin-e2e@3.11.0) (2026-08-05)


### Features

* **plugin-e2e:** add missing components to the components fixture ([#2621](https://github.com/grafana/plugin-tools/issues/2621)) ([3b64543](https://github.com/grafana/plugin-tools/commit/3b64543493936c24fa75ad7eb0ba89d5ac5647f4))


### Bug Fixes

* **deps:** bump e2e-selectors in plugin-e2e ([#2818](https://github.com/grafana/plugin-tools/issues/2818)) ([99635a7](https://github.com/grafana/plugin-tools/commit/99635a716363cd321010d440f74abbe8dcbbe1e5))

## [3.10.0](https://github.com/grafana/plugin-tools/compare/@grafana/plugin-e2e@3.9.2...@grafana/plugin-e2e@3.10.0) (2026-07-14)


### Features

* add userPreferences k8s overrides ([#2773](https://github.com/grafana/plugin-tools/issues/2773)) ([f3e82e4](https://github.com/grafana/plugin-tools/commit/f3e82e4e66603dd8ddff84cb2f17dcca0c4b7c85))

## [3.9.2](https://github.com/grafana/plugin-tools/compare/@grafana/plugin-e2e@3.9.1...@grafana/plugin-e2e@3.9.2) (2026-07-09)


### Bug Fixes

* **plugin-e2e:** adapt alert rule advanced mode detection to Grafana 13.2 ([#2762](https://github.com/grafana/plugin-tools/issues/2762)) ([8c7df9a](https://github.com/grafana/plugin-tools/commit/8c7df9af17ac3e9dfba8404226879b59259928c1))
* **plugin-e2e:** disable dashboardSettingsRedesign OpenFeature flag by default ([#2761](https://github.com/grafana/plugin-tools/issues/2761)) ([d4173f8](https://github.com/grafana/plugin-tools/commit/d4173f84e545cd6a378bfed7144135e97fed67f6))
* **plugin-e2e:** handle table-based preview of values in toDisplayPreviews ([#2760](https://github.com/grafana/plugin-tools/issues/2760)) ([47a8c34](https://github.com/grafana/plugin-tools/commit/47a8c34d00a0407132b7f750ab3015118d45db34))

## [3.9.1](https://github.com/grafana/plugin-tools/compare/@grafana/plugin-e2e@3.9.0...@grafana/plugin-e2e@3.9.1) (2026-06-11)


### Bug Fixes

* **plugin-e2e:** remove uuid and semver runtime dependencies ([#2650](https://github.com/grafana/plugin-tools/issues/2650)) ([d6987a4](https://github.com/grafana/plugin-tools/commit/d6987a48c10c9f1dc7c9bd86abecec70e48ff606))

## v3.9.0 (Fri May 29 2026)

#### 🐛 Bug Fix

- Plugin E2E: Fix flaky alerting, TLS, and permissions tests on slow CI [#2675](https://github.com/grafana/plugin-tools/pull/2675) ([@mckn](https://github.com/mckn))

#### Authors: 1

- Marcus Andersson ([@mckn](https://github.com/mckn))

---

## v3.7.2 (Tue May 12 2026)

#### 🐛 Bug Fix

- Plugin E2E: Select MultiSelect options sequentially [#2626](https://github.com/grafana/plugin-tools/pull/2626) (marcusandersson@Marcuss-MBP.lan)
- Update dependency @grafana/e2e-selectors to v13.1.0-25644485979 [#2623](https://github.com/grafana/plugin-tools/pull/2623) ([@renovate-sh-app[bot]](https://github.com/renovate-sh-app[bot]))

#### Authors: 2

- [@renovate-sh-app[bot]](https://github.com/renovate-sh-app[bot])
- Marcus Andersson ([@mckn](https://github.com/mckn))

---

## v3.7.1 (Wed May 06 2026)

#### 🐛 Bug Fix

- Chore: Update slider selector [#2604](https://github.com/grafana/plugin-tools/pull/2604) ([@ashharrison90](https://github.com/ashharrison90))
- Plugin E2E: Fix addPanel timeout when dashboardNewLayouts is disabled [#2612](https://github.com/grafana/plugin-tools/pull/2612) ([@sunker](https://github.com/sunker))

#### Authors: 2

- Ashley Harrison ([@ashharrison90](https://github.com/ashharrison90))
- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v3.7.0 (Thu Apr 30 2026)

#### 🐛 Bug Fix

- CI: bump plugin-actions/e2e-version to v2.0.0 [#2594](https://github.com/grafana/plugin-tools/pull/2594) ([@sunker](https://github.com/sunker))

#### Authors: 1

- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v3.6.0 (Fri Apr 24 2026)

#### 🚀 Enhancement

- Plugin E2E: Add dashboard smoke testing support [#2586](https://github.com/grafana/plugin-tools/pull/2586) ([@sunker](https://github.com/sunker))

#### Authors: 1

- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v3.5.1 (Thu Apr 16 2026)

#### 🐛 Bug Fix

- Plugin E2E: Fix Grafana 13 compatibility [#2579](https://github.com/grafana/plugin-tools/pull/2579) ([@sunker](https://github.com/sunker))

#### Authors: 1

- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v3.5.0 (Mon Apr 13 2026)

#### 🚀 Enhancement

- Plugin E2E: Add support for Grafana 13 new dashboard layout [#2572](https://github.com/grafana/plugin-tools/pull/2572) ([@sunker](https://github.com/sunker))

#### Authors: 1

- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v3.4.13 (Mon Apr 13 2026)

#### 🐛 Bug Fix

- Chore: Update to latest `e2e-selectors` [#2569](https://github.com/grafana/plugin-tools/pull/2569) ([@ashharrison90](https://github.com/ashharrison90))

#### Authors: 1

- Ashley Harrison ([@ashharrison90](https://github.com/ashharrison90))

---

## v3.4.12 (Tue Apr 07 2026)

:tada: This release contains work from a new contributor! :tada:

Thank you, null[@Sergej-Vlasov](https://github.com/Sergej-Vlasov), for all your work!

#### 🐛 Bug Fix

- AddPanel: Default dashboardScene feature toggle to true in tests [#2563](https://github.com/grafana/plugin-tools/pull/2563) ([@Sergej-Vlasov](https://github.com/Sergej-Vlasov))
- Chore: update PanelEditOptionsGroup selectors [#2564](https://github.com/grafana/plugin-tools/pull/2564) ([@ashharrison90](https://github.com/ashharrison90))

#### Authors: 2

- [@Sergej-Vlasov](https://github.com/Sergej-Vlasov)
- Ashley Harrison ([@ashharrison90](https://github.com/ashharrison90))

---

## v3.4.10 (Fri Mar 27 2026)

#### 🐛 Bug Fix

- Plugin E2E: Bump @grafana/e2e-selectors to 13.0.0-23624974663 [#2543](https://github.com/grafana/plugin-tools/pull/2543) ([@grafana-plugins-platform-bot[bot]](https://github.com/grafana-plugins-platform-bot[bot]) [@Ukochka](https://github.com/Ukochka))

#### Authors: 2

- [@grafana-plugins-platform-bot[bot]](https://github.com/grafana-plugins-platform-bot[bot])
- Yulia Shanyrova ([@Ukochka](https://github.com/Ukochka))

---

## v3.4.9 (Wed Mar 25 2026)

#### 🐛 Bug Fix

- Plugin E2E: Bump @grafana/e2e-selectors to 13.0.0-23499763764 [#2539](https://github.com/grafana/plugin-tools/pull/2539) ([@grafana-plugins-platform-bot[bot]](https://github.com/grafana-plugins-platform-bot[bot]))

#### Authors: 1

- [@grafana-plugins-platform-bot[bot]](https://github.com/grafana-plugins-platform-bot[bot])

---

## v3.4.8 (Wed Mar 18 2026)

#### 🐛 Bug Fix

- Plugin E2E: Bump @grafana/e2e-selectors to 13.0.0-23251034887 [#2533](https://github.com/grafana/plugin-tools/pull/2533) ([@grafana-plugins-platform-bot[bot]](https://github.com/grafana-plugins-platform-bot[bot]))

#### Authors: 1

- [@grafana-plugins-platform-bot[bot]](https://github.com/grafana-plugins-platform-bot[bot])

---

## v3.4.7 (Fri Mar 13 2026)

#### 🐛 Bug Fix

- Plugin E2E: Fix toHaveColor matcher for ColorValueEditor [#2527](https://github.com/grafana/plugin-tools/pull/2527) ([@sunker](https://github.com/sunker))

#### Authors: 1

- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v3.4.6 (Fri Mar 13 2026)

#### 🐛 Bug Fix

- Plugin E2E: Bump @grafana/e2e-selectors to 13.0.0-22967232448 [#2530](https://github.com/grafana/plugin-tools/pull/2530) ([@grafana-plugins-platform-bot[bot]](https://github.com/grafana-plugins-platform-bot[bot]))

#### Authors: 1

- [@grafana-plugins-platform-bot[bot]](https://github.com/grafana-plugins-platform-bot[bot])

---

## v3.4.5 (Wed Mar 11 2026)

#### 🐛 Bug Fix

- Plugin E2E: Bump @grafana/e2e-selectors to 13.0.0-22898798261 [#2523](https://github.com/grafana/plugin-tools/pull/2523) ([@grafana-plugins-platform-bot[bot]](https://github.com/grafana-plugins-platform-bot[bot]))

#### Authors: 1

- [@grafana-plugins-platform-bot[bot]](https://github.com/grafana-plugins-platform-bot[bot])

---

## v3.4.4 (Mon Mar 09 2026)

#### 🐛 Bug Fix

- A11y: make the axe peer deps optional [#2485](https://github.com/grafana/plugin-tools/pull/2485) ([@fastfrwrd](https://github.com/fastfrwrd))

#### Authors: 1

- Paul Marbach ([@fastfrwrd](https://github.com/fastfrwrd))

---

## v3.4.3 (Mon Mar 09 2026)

#### 🐛 Bug Fix

- Plugin E2E: Bump @grafana/e2e-selectors to 13.0.0-22732949497 [#2509](https://github.com/grafana/plugin-tools/pull/2509) ([@grafana-plugins-platform-bot[bot]](https://github.com/grafana-plugins-platform-bot[bot]))

#### Authors: 1

- [@grafana-plugins-platform-bot[bot]](https://github.com/grafana-plugins-platform-bot[bot])

---

## v3.4.2 (Fri Mar 06 2026)

#### 🐛 Bug Fix

- Plugin E2E: Expand provisioning file variables [#2512](https://github.com/grafana/plugin-tools/pull/2512) ([@sunker](https://github.com/sunker))

#### Authors: 1

- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v3.4.1 (Mon Mar 02 2026)

#### 🐛 Bug Fix

- Plugin E2E: Bump @grafana/e2e-selectors to 13.0.0-22358195095 [#2466](https://github.com/grafana/plugin-tools/pull/2466) ([@grafana-plugins-platform-bot[bot]](https://github.com/grafana-plugins-platform-bot[bot]))

#### Authors: 1

- [@grafana-plugins-platform-bot[bot]](https://github.com/grafana-plugins-platform-bot[bot])

---

## v3.4.0 (Wed Feb 25 2026)

#### 🚀 Enhancement

- A11y: add fixture and matcher for a11y tests with Axe [#2462](https://github.com/grafana/plugin-tools/pull/2462) ([@fastfrwrd](https://github.com/fastfrwrd))

#### Authors: 1

- Paul Marbach ([@fastfrwrd](https://github.com/fastfrwrd))

---

## v3.3.3 (Tue Feb 24 2026)

#### 🐛 Bug Fix

- Plugin E2E: Use right selector version for viz tab [#2479](https://github.com/grafana/plugin-tools/pull/2479) ([@sunker](https://github.com/sunker))

#### Authors: 1

- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v3.3.2 (Tue Feb 17 2026)

#### 🐛 Bug Fix

- Plugin E2E: Fix OFREP single flag evaluation [#2456](https://github.com/grafana/plugin-tools/pull/2456) ([@sunker](https://github.com/sunker))

#### Authors: 1

- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v3.3.1 (Tue Feb 17 2026)

#### 🐛 Bug Fix

- Plugin E2E: Bump @grafana/e2e-selectors to 12.4.0-21983999378 [#2450](https://github.com/grafana/plugin-tools/pull/2450) ([@grafana-plugins-platform-bot[bot]](https://github.com/grafana-plugins-platform-bot[bot]))

#### Authors: 1

- [@grafana-plugins-platform-bot[bot]](https://github.com/grafana-plugins-platform-bot[bot])

---

## v3.3.0 (Fri Feb 13 2026)

#### 🐛 Bug Fix

- Plugin E2E: Fix tab selector [#2451](https://github.com/grafana/plugin-tools/pull/2451) ([@sunker](https://github.com/sunker))

#### Authors: 1

- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v3.2.2 (Tue Feb 10 2026)

#### 🐛 Bug Fix

- Plugin E2E: Bump @grafana/e2e-selectors to 12.4.0-21636304584 [#2432](https://github.com/grafana/plugin-tools/pull/2432) ([@grafana-plugins-platform-bot[bot]](https://github.com/grafana-plugins-platform-bot[bot]))

#### Authors: 1

- [@grafana-plugins-platform-bot[bot]](https://github.com/grafana-plugins-platform-bot[bot])

---

## v3.2.1 (Fri Jan 30 2026)

#### 🐛 Bug Fix

- Plugin E2E: Bump @grafana/e2e-selectors to 12.4.0-21513454430 [#2423](https://github.com/grafana/plugin-tools/pull/2423) ([@grafana-plugins-platform-bot[bot]](https://github.com/grafana-plugins-platform-bot[bot]))

#### Authors: 1

- [@grafana-plugins-platform-bot[bot]](https://github.com/grafana-plugins-platform-bot[bot])

---

## v3.2.0 (Thu Jan 29 2026)

#### 🚀 Enhancement

- Plugin E2E: OpenFeature support [#2408](https://github.com/grafana/plugin-tools/pull/2408) ([@sunker](https://github.com/sunker))

#### Authors: 1

- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v3.1.4 (Wed Jan 21 2026)

#### 🐛 Bug Fix

- Plugin E2E: Bump @grafana/e2e-selectors to 12.4.0-21205677807 [#2410](https://github.com/grafana/plugin-tools/pull/2410) ([@grafana-plugins-platform-bot[bot]](https://github.com/grafana-plugins-platform-bot[bot]))

#### Authors: 1

- [@grafana-plugins-platform-bot[bot]](https://github.com/grafana-plugins-platform-bot[bot])

---

## v3.1.3 (Tue Jan 20 2026)

:tada: This release contains work from a new contributor! :tada:

Thank you, Paul Marbach ([@fastfrwrd](https://github.com/fastfrwrd)), for all your work!

#### 🐛 Bug Fix

- Suggestions: Add All Visualizations click for 12.4 and greater [#2399](https://github.com/grafana/plugin-tools/pull/2399) ([@fastfrwrd](https://github.com/fastfrwrd) [@hugohaggmark](https://github.com/hugohaggmark) [@sunker](https://github.com/sunker))

#### Authors: 3

- Erik Sundell ([@sunker](https://github.com/sunker))
- Hugo Häggmark ([@hugohaggmark](https://github.com/hugohaggmark))
- Paul Marbach ([@fastfrwrd](https://github.com/fastfrwrd))

---

## v3.1.1 (Wed Jan 07 2026)

#### 🐛 Bug Fix

- Plugin E2E: Bump @grafana/e2e-selectors to 12.4.0-20331417332 [#2354](https://github.com/grafana/plugin-tools/pull/2354) ([@grafana-plugins-platform-bot[bot]](https://github.com/grafana-plugins-platform-bot[bot]) [@sunker](https://github.com/sunker))

#### Authors: 2

- [@grafana-plugins-platform-bot[bot]](https://github.com/grafana-plugins-platform-bot[bot])
- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v3.1.0 (Wed Dec 17 2025)

#### 🐛 Bug Fix

- Plugin-e2e: Fix toggle viz selector for Grafana < 12.4.0 [#2350](https://github.com/grafana/plugin-tools/pull/2350) ([@hugohaggmark](https://github.com/hugohaggmark))

#### Authors: 1

- Hugo Häggmark ([@hugohaggmark](https://github.com/hugohaggmark))

---

## v3.0.4 (Fri Dec 12 2025)

#### 🐛 Bug Fix

- Plugin E2E: Bump e2e-selectors [#2341](https://github.com/grafana/plugin-tools/pull/2341) ([@sunker](https://github.com/sunker))

#### Authors: 1

- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v3.0.3 (Thu Dec 04 2025)

#### 🐛 Bug Fix

- plugins-e2e: fix visualization lookup flow [#2339](https://github.com/grafana/plugin-tools/pull/2339) ([@hugohaggmark](https://github.com/hugohaggmark))

#### Authors: 1

- Hugo Häggmark ([@hugohaggmark](https://github.com/hugohaggmark))

---

## v3.0.2 (Thu Nov 27 2025)

#### 🐛 Bug Fix

- Plugin E2E: Bump e2e selectors [#2329](https://github.com/grafana/plugin-tools/pull/2329) ([@sunker](https://github.com/sunker))

#### Authors: 1

- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v3.0.0 (Tue Oct 28 2025)

#### 💥 Breaking Change

- Plugin e2e: support node 24 and drop support for node 18 [#2242](https://github.com/grafana/plugin-tools/pull/2242) ([@jackw](https://github.com/jackw))

#### Authors: 1

- Jack Westbrook ([@jackw](https://github.com/jackw))

---

## v2.2.1 (Thu Oct 09 2025)

#### 🐛 Bug Fix

- E2E: fix for flakiness in PanelEditPage.refreshPanel [#2207](https://github.com/grafana/plugin-tools/pull/2207) ([@hugohaggmark](https://github.com/hugohaggmark))

#### Authors: 1

- Hugo Häggmark ([@hugohaggmark](https://github.com/hugohaggmark))

---

## v2.2.0 (Tue Oct 07 2025)

#### 🚀 Enhancement

- Plugin E2E: Add support for specifying user preferences [#2131](https://github.com/grafana/plugin-tools/pull/2131) ([@sunker](https://github.com/sunker))

#### Authors: 1

- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v2.1.14 (Mon Sep 29 2025)

#### 🐛 Bug Fix

- Update dependency uuid to v13 [#2139](https://github.com/grafana/plugin-tools/pull/2139) ([@renovate[bot]](https://github.com/renovate[bot]))

#### Authors: 1

- [@renovate[bot]](https://github.com/renovate[bot])

---

## v2.1.12 (Thu Sep 11 2025)

#### 🐛 Bug Fix

- Chore: enable grafana dev image in Playwright workflow [#2105](https://github.com/grafana/plugin-tools/pull/2105) ([@hugohaggmark](https://github.com/hugohaggmark))

#### Authors: 1

- Hugo Häggmark ([@hugohaggmark](https://github.com/hugohaggmark))

---

## v2.1.10 (Sun Aug 31 2025)

#### 🐛 Bug Fix

- Update dependency @grafana/e2e-selectors to ^12.2.0-255920 [#1987](https://github.com/grafana/plugin-tools/pull/1987) ([@renovate[bot]](https://github.com/renovate[bot]))

#### Authors: 1

- [@renovate[bot]](https://github.com/renovate[bot])

---

## v2.1.9 (Thu Aug 28 2025)

#### 🐛 Bug Fix

- Plugin e2e: Fix AlertRuleEditPage evaluate flakiness [#2053](https://github.com/grafana/plugin-tools/pull/2053) ([@jackw](https://github.com/jackw) [@hugohaggmark](https://github.com/hugohaggmark))

#### Authors: 2

- Hugo Häggmark ([@hugohaggmark](https://github.com/hugohaggmark))
- Jack Westbrook ([@jackw](https://github.com/jackw))

---

## v2.1.8 (Thu Aug 07 2025)

#### 🐛 Bug Fix

- Plugin e2e: fix color picker selector [#2017](https://github.com/grafana/plugin-tools/pull/2017) ([@jackw](https://github.com/jackw))

#### Authors: 1

- Jack Westbrook ([@jackw](https://github.com/jackw))

---

## v2.1.7 (Fri Jul 18 2025)

#### 🐛 Bug Fix

- fix(deps): update dependency @grafana/e2e-selectors to ^12.1.0-254610 [#1969](https://github.com/grafana/plugin-tools/pull/1969) ([@renovate[bot]](https://github.com/renovate[bot]))

#### Authors: 1

- [@renovate[bot]](https://github.com/renovate[bot])

---

## v2.1.6 (Wed Jul 16 2025)

#### 🐛 Bug Fix

- fix(deps): update dependency @grafana/e2e-selectors to ^12.1.0-253700 [#1962](https://github.com/grafana/plugin-tools/pull/1962) ([@renovate[bot]](https://github.com/renovate[bot]))

#### Authors: 1

- [@renovate[bot]](https://github.com/renovate[bot])

---

## v2.1.5 (Tue Jul 15 2025)

#### 🐛 Bug Fix

- fix(deps): update dependency @grafana/e2e-selectors to ^12.1.0-253305 [#1956](https://github.com/grafana/plugin-tools/pull/1956) ([@renovate[bot]](https://github.com/renovate[bot]))

#### Authors: 1

- [@renovate[bot]](https://github.com/renovate[bot])

---

## v2.1.4 (Mon Jul 14 2025)

#### 🐛 Bug Fix

- fix(deps): update dependency @grafana/e2e-selectors to ^12.1.0-252415 [#1947](https://github.com/grafana/plugin-tools/pull/1947) ([@renovate[bot]](https://github.com/renovate[bot]))

#### Authors: 1

- [@renovate[bot]](https://github.com/renovate[bot])

---

## v2.1.3 (Sat Jul 05 2025)

#### 🐛 Bug Fix

- fix(deps): update dependency @grafana/e2e-selectors to ^12.1.0-251764 [#1945](https://github.com/grafana/plugin-tools/pull/1945) ([@renovate[bot]](https://github.com/renovate[bot]))

#### Authors: 1

- [@renovate[bot]](https://github.com/renovate[bot])

---

## v2.1.1 (Sat Jun 21 2025)

#### 🐛 Bug Fix

- Update dependency @grafana/e2e-selectors to ^12.1.0-249587 [#1916](https://github.com/grafana/plugin-tools/pull/1916) ([@renovate[bot]](https://github.com/renovate[bot]))

#### Authors: 1

- [@renovate[bot]](https://github.com/renovate[bot])

---

## v2.0.6 (Wed Jun 18 2025)

#### 🐛 Bug Fix

- Update dependency @grafana/e2e-selectors to ^12.1.0-248760 [#1904](https://github.com/grafana/plugin-tools/pull/1904) ([@renovate[bot]](https://github.com/renovate[bot]))

#### Authors: 1

- [@renovate[bot]](https://github.com/renovate[bot])

---

## v2.0.5 (Wed Jun 11 2025)

#### 🐛 Bug Fix

- Update dependency @grafana/e2e-selectors to ^12.1.0-247577 [#1877](https://github.com/grafana/plugin-tools/pull/1877) ([@renovate[bot]](https://github.com/renovate[bot]))

#### Authors: 1

- [@renovate[bot]](https://github.com/renovate[bot])

---

## v2.0.3 (Tue Jun 10 2025)

#### 🐛 Bug Fix

- Update dependency @grafana/e2e-selectors to ^12.1.0-246483 [#1789](https://github.com/grafana/plugin-tools/pull/1789) ([@renovate[bot]](https://github.com/renovate[bot]))

#### Authors: 1

- [@renovate[bot]](https://github.com/renovate[bot])

---

## v2.0.2 (Wed May 07 2025)

#### 🐛 Bug Fix

- fix(deps): update dependency @grafana/e2e-selectors to ^12.1.0-242212 [#1775](https://github.com/grafana/plugin-tools/pull/1775) ([@renovate[bot]](https://github.com/renovate[bot]))

#### Authors: 1

- [@renovate[bot]](https://github.com/renovate[bot])

---

## v2.0.1 (Tue May 06 2025)

#### 🐛 Bug Fix

- fix(deps): update dependency @grafana/e2e-selectors to ^12.1.0-241536 [#1759](https://github.com/grafana/plugin-tools/pull/1759) ([@renovate[bot]](https://github.com/renovate[bot]))

#### Authors: 1

- [@renovate[bot]](https://github.com/renovate[bot])

---

## v2.0.0 (Mon May 05 2025)

#### 💥 Breaking Change

- PluginE2E: Move away from networkIdle [#1746](https://github.com/grafana/plugin-tools/pull/1746) ([@jackw](https://github.com/jackw) [@hugohaggmark](https://github.com/hugohaggmark))

#### Authors: 2

- Hugo Häggmark ([@hugohaggmark](https://github.com/hugohaggmark))
- Jack Westbrook ([@jackw](https://github.com/jackw))

---

## v1.19.9 (Thu Apr 24 2025)

#### 🐛 Bug Fix

- fix(deps): update dependency @grafana/e2e-selectors to ^12.1.0-240060 [#1750](https://github.com/grafana/plugin-tools/pull/1750) ([@renovate[bot]](https://github.com/renovate[bot]))

#### Authors: 1

- [@renovate[bot]](https://github.com/renovate[bot])

---

## v1.19.8 (Tue Apr 22 2025)

#### 🐛 Bug Fix

- fix: fixes playwright upgrade [#1741](https://github.com/grafana/plugin-tools/pull/1741) ([@hugohaggmark](https://github.com/hugohaggmark))

#### Authors: 1

- Hugo Häggmark ([@hugohaggmark](https://github.com/hugohaggmark))

---

## v1.19.7 (Tue Apr 22 2025)

#### 🐛 Bug Fix

- e2e: fixes TimeRange set function [#1735](https://github.com/grafana/plugin-tools/pull/1735) ([@hugohaggmark](https://github.com/hugohaggmark))

#### Authors: 1

- Hugo Häggmark ([@hugohaggmark](https://github.com/hugohaggmark))

---

## v1.19.6 (Wed Apr 16 2025)

#### 🐛 Bug Fix

- Chore: fixes e2e tests waiting until "networkidle" [#1728](https://github.com/grafana/plugin-tools/pull/1728) ([@hugohaggmark](https://github.com/hugohaggmark) [@jackw](https://github.com/jackw))

#### Authors: 2

- Hugo Häggmark ([@hugohaggmark](https://github.com/hugohaggmark))
- Jack Westbrook ([@jackw](https://github.com/jackw))

---

## v1.19.4 (Thu Apr 10 2025)

#### 🐛 Bug Fix

- Build: Migrate to rollup and private workspaces [#1688](https://github.com/grafana/plugin-tools/pull/1688) ([@jackw](https://github.com/jackw))

#### Authors: 1

- Jack Westbrook ([@jackw](https://github.com/jackw))

---

## v1.19.3 (Thu Apr 03 2025)

#### 🐛 Bug Fix

- Update dependency @grafana/e2e-selectors to ^12.0.0-235294 [#1675](https://github.com/grafana/plugin-tools/pull/1675) ([@renovate[bot]](https://github.com/renovate[bot]))

#### Authors: 1

- [@renovate[bot]](https://github.com/renovate[bot])

---

## v1.19.2 (Thu Mar 27 2025)

#### 🐛 Bug Fix

- Update dependency @grafana/e2e-selectors to ^12.0.0-234029 [#1659](https://github.com/grafana/plugin-tools/pull/1659) ([@renovate[bot]](https://github.com/renovate[bot]))
- Update dependency @grafana/e2e-selectors to v12 [#1645](https://github.com/grafana/plugin-tools/pull/1645) ([@renovate[bot]](https://github.com/renovate[bot]))

#### Authors: 1

- [@renovate[bot]](https://github.com/renovate[bot])

---

## v1.19.1 (Mon Mar 17 2025)

#### 🐛 Bug Fix

- Update dependency @grafana/e2e-selectors to ^11.6.0-229231 [#1594](https://github.com/grafana/plugin-tools/pull/1594) ([@renovate[bot]](https://github.com/renovate[bot]))

#### Authors: 1

- [@renovate[bot]](https://github.com/renovate[bot])

---

## v1.19.0 (Thu Mar 13 2025)

#### 🚀 Enhancement

- Feature: Consistent CLI output [#1597](https://github.com/grafana/plugin-tools/pull/1597) ([@jackw](https://github.com/jackw))

#### Authors: 1

- Jack Westbrook ([@jackw](https://github.com/jackw))

---

## v1.18.3 (Tue Feb 25 2025)

#### 🐛 Bug Fix

- fix(deps): update dependency @grafana/e2e-selectors to ^11.6.0-226761 [#1573](https://github.com/grafana/plugin-tools/pull/1573) ([@renovate[bot]](https://github.com/renovate[bot]))

#### Authors: 1

- [@renovate[bot]](https://github.com/renovate[bot])

---

## v1.18.2 (Thu Feb 13 2025)

#### 🐛 Bug Fix

- fix(deps): update dependency @grafana/e2e-selectors to ^11.6.0-223459 [#1536](https://github.com/grafana/plugin-tools/pull/1536) ([@renovate[bot]](https://github.com/renovate[bot]) [@mckn](https://github.com/mckn))

#### Authors: 2

- [@renovate[bot]](https://github.com/renovate[bot])
- Marcus Andersson ([@mckn](https://github.com/mckn))

---

## v1.18.1 (Wed Feb 12 2025)

#### 🐛 Bug Fix

- E2E: Fix so color picker works properly in 11.6.0 [#1540](https://github.com/grafana/plugin-tools/pull/1540) ([@mckn](https://github.com/mckn))

#### Authors: 1

- Marcus Andersson ([@mckn](https://github.com/mckn))

---

## v1.18.0 (Tue Feb 04 2025)

#### 🚀 Enhancement

- Plugin E2E: Support advanced query mode in alert rules [#1490](https://github.com/grafana/plugin-tools/pull/1490) ([@sunker](https://github.com/sunker))

#### 🐛 Bug Fix

- fix(deps): update dependency @grafana/e2e-selectors to ^11.6.0-221763 [#1513](https://github.com/grafana/plugin-tools/pull/1513) ([@renovate[bot]](https://github.com/renovate[bot]))

#### Authors: 2

- [@renovate[bot]](https://github.com/renovate[bot])
- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v1.17.1 (Fri Jan 31 2025)

#### 🐛 Bug Fix

- fix(deps): update dependency @grafana/e2e-selectors to ^11.5.0-221187 [#1505](https://github.com/grafana/plugin-tools/pull/1505) ([@renovate[bot]](https://github.com/renovate[bot]))

#### Authors: 1

- [@renovate[bot]](https://github.com/renovate[bot])

---

## v1.17.0 (Tue Jan 28 2025)

#### 🐛 Bug Fix

- fix(deps): update dependency @grafana/e2e-selectors to ^11.5.0-220285 [#1486](https://github.com/grafana/plugin-tools/pull/1486) ([@renovate[bot]](https://github.com/renovate[bot]))

#### Authors: 1

- [@renovate[bot]](https://github.com/renovate[bot])

---

## v1.16.3 (Mon Jan 27 2025)

#### 🐛 Bug Fix

- Plugin E2E: Fix datasource picker root locator [#1483](https://github.com/grafana/plugin-tools/pull/1483) ([@sunker](https://github.com/sunker))

#### Authors: 1

- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v1.16.2 (Fri Jan 24 2025)

#### 🐛 Bug Fix

- fix(deps): update dependency @grafana/e2e-selectors to ^11.5.0-219238 [#1477](https://github.com/grafana/plugin-tools/pull/1477) ([@renovate[bot]](https://github.com/renovate[bot]))

#### Authors: 1

- [@renovate[bot]](https://github.com/renovate[bot])

---

## v1.16.1 (Fri Jan 24 2025)

#### 🐛 Bug Fix

- fix(deps): update dependency @grafana/e2e-selectors to ^11.5.0-218582 [#1469](https://github.com/grafana/plugin-tools/pull/1469) ([@renovate[bot]](https://github.com/renovate[bot]) [@sunker](https://github.com/sunker))

#### Authors: 2

- [@renovate[bot]](https://github.com/renovate[bot])
- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v1.16.0 (Wed Jan 22 2025)

#### 🚀 Enhancement

- E2E: Added missing APIs while writing tests for panel editor [#1462](https://github.com/grafana/plugin-tools/pull/1462) ([@mckn](https://github.com/mckn))

#### Authors: 1

- Marcus Andersson ([@mckn](https://github.com/mckn))

---

## v1.15.0 (Wed Jan 15 2025)

#### 🚀 Enhancement

- E2E: Improve support to interact with panel edit options [#1272](https://github.com/grafana/plugin-tools/pull/1272) ([@mckn](https://github.com/mckn) [@sunker](https://github.com/sunker))

#### Authors: 2

- Erik Sundell ([@sunker](https://github.com/sunker))
- Marcus Andersson ([@mckn](https://github.com/mckn))

---

## v1.14.7 (Tue Jan 14 2025)

#### 🐛 Bug Fix

- fix(deps): update dependency @grafana/e2e-selectors to ^11.5.0-216908 [#1455](https://github.com/grafana/plugin-tools/pull/1455) ([@renovate[bot]](https://github.com/renovate[bot]))

#### Authors: 1

- [@renovate[bot]](https://github.com/renovate[bot])

---

## v1.14.6 (Fri Jan 10 2025)

#### 🐛 Bug Fix

- fix(deps): update dependency @grafana/e2e-selectors to ^11.5.0-216287 [#1448](https://github.com/grafana/plugin-tools/pull/1448) ([@renovate[bot]](https://github.com/renovate[bot]) [@mckn](https://github.com/mckn))

#### Authors: 2

- [@renovate[bot]](https://github.com/renovate[bot])
- Marcus Andersson ([@mckn](https://github.com/mckn))

---

## v1.14.5 (Fri Jan 10 2025)

#### 🐛 Bug Fix

- fix(deps): update dependency @grafana/e2e-selectors to ^11.5.0-216167 [#1446](https://github.com/grafana/plugin-tools/pull/1446) ([@renovate[bot]](https://github.com/renovate[bot]))

#### Authors: 1

- [@renovate[bot]](https://github.com/renovate[bot])

---

## v1.14.4 (Thu Jan 09 2025)

#### 🐛 Bug Fix

- fix(deps): update dependency @grafana/e2e-selectors to ^11.5.0-215942 [#1443](https://github.com/grafana/plugin-tools/pull/1443) ([@renovate[bot]](https://github.com/renovate[bot]))

#### Authors: 1

- [@renovate[bot]](https://github.com/renovate[bot])

---

## v1.14.3 (Mon Jan 06 2025)

#### 🐛 Bug Fix

- fix(deps): update dependency @grafana/e2e-selectors to ^11.5.0-215208 [#1433](https://github.com/grafana/plugin-tools/pull/1433) ([@renovate[bot]](https://github.com/renovate[bot]))

#### Authors: 1

- [@renovate[bot]](https://github.com/renovate[bot])

---

## v1.14.1 (Thu Dec 19 2024)

#### 🐛 Bug Fix

- Update dependency @grafana/e2e-selectors to ^11.5.0-214310 [#1415](https://github.com/grafana/plugin-tools/pull/1415) ([@renovate[bot]](https://github.com/renovate[bot]))

#### Authors: 1

- [@renovate[bot]](https://github.com/renovate[bot])

---

## v1.14.0 (Wed Dec 18 2024)

#### 🐛 Bug Fix

- fix(deps): update dependency @grafana/e2e-selectors to ^11.5.0-213998 [#1396](https://github.com/grafana/plugin-tools/pull/1396) ([@renovate[bot]](https://github.com/renovate[bot]) [@sunker](https://github.com/sunker))

#### Authors: 2

- [@renovate[bot]](https://github.com/renovate[bot])
- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v1.13.1 (Wed Dec 11 2024)

#### 🐛 Bug Fix

- Plugin E2E: Fix some APIs that were broken in older versions of Grafana [#1391](https://github.com/grafana/plugin-tools/pull/1391) ([@sunker](https://github.com/sunker))

#### Authors: 1

- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v1.13.0 (Mon Dec 09 2024)

#### 🐛 Bug Fix

- fix(deps): update dependency @grafana/e2e-selectors to ^11.5.0-211617 [#1385](https://github.com/grafana/plugin-tools/pull/1385) ([@renovate[bot]](https://github.com/renovate[bot]) [@sunker](https://github.com/sunker))

#### Authors: 2

- [@renovate[bot]](https://github.com/renovate[bot])
- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v1.12.4 (Tue Dec 03 2024)

#### 🐛 Bug Fix

- fix(deps): update dependency @grafana/e2e-selectors to ^11.4.0-210985 [#1372](https://github.com/grafana/plugin-tools/pull/1372) ([@renovate[bot]](https://github.com/renovate[bot]))

#### Authors: 1

- [@renovate[bot]](https://github.com/renovate[bot])

---

## v1.12.3 (Mon Nov 25 2024)

#### 🐛 Bug Fix

- fix(deps): update dependency @grafana/e2e-selectors to ^11.4.0-209710 [#1348](https://github.com/grafana/plugin-tools/pull/1348) ([@renovate[bot]](https://github.com/renovate[bot]))

#### Authors: 1

- [@renovate[bot]](https://github.com/renovate[bot])

---

## v1.12.2 (Thu Nov 21 2024)

#### 🐛 Bug Fix

- fix(deps): update dependency @grafana/e2e-selectors to ^11.4.0-209206 [#1324](https://github.com/grafana/plugin-tools/pull/1324) ([@renovate[bot]](https://github.com/renovate[bot]))

#### Authors: 1

- [@renovate[bot]](https://github.com/renovate[bot])

---

## v1.12.1 (Thu Nov 14 2024)

#### 🐛 Bug Fix

- fix(deps): update dependency @grafana/e2e-selectors to ^11.4.0-207766 - autoclosed [#1324](https://github.com/grafana/plugin-tools/pull/1324) ([@renovate[bot]](https://github.com/renovate[bot]))

#### Authors: 1

- [@renovate[bot]](https://github.com/renovate[bot])

---

## v1.12.0 (Mon Nov 11 2024)

#### 🚀 Enhancement

- Support node 22 [#1298](https://github.com/grafana/plugin-tools/pull/1298) ([@sunker](https://github.com/sunker))

#### Authors: 1

- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v1.11.3 (Mon Nov 04 2024)

#### 🐛 Bug Fix

- Update dependency @grafana/e2e-selectors to ^11.4.0-205692 [#1301](https://github.com/grafana/plugin-tools/pull/1301) ([@renovate[bot]](https://github.com/renovate[bot]))

#### Authors: 1

- [@renovate[bot]](https://github.com/renovate[bot])

---

## v1.11.2 (Fri Nov 01 2024)

#### 🐛 Bug Fix

- Update dependency @grafana/e2e-selectors to ^11.4.0-205558 [#1294](https://github.com/grafana/plugin-tools/pull/1294) ([@renovate[bot]](https://github.com/renovate[bot]))
- Update dependency @grafana/e2e-selectors to ^11.4.0-205544 [#1292](https://github.com/grafana/plugin-tools/pull/1292) ([@renovate[bot]](https://github.com/renovate[bot]))
- Update dependency uuid to v11 [#1263](https://github.com/grafana/plugin-tools/pull/1263) ([@renovate[bot]](https://github.com/renovate[bot]))

#### Authors: 1

- [@renovate[bot]](https://github.com/renovate[bot])

---

## v1.11.1 (Fri Nov 01 2024)

#### 🐛 Bug Fix

- Plugin E2E: Use api client when creating new datasources [#1201](https://github.com/grafana/plugin-tools/pull/1201) ([@sunker](https://github.com/sunker))
- Update dependency @grafana/e2e-selectors to v11.4.0-205417 [#1270](https://github.com/grafana/plugin-tools/pull/1270) ([@renovate[bot]](https://github.com/renovate[bot]))

#### Authors: 2

- [@renovate[bot]](https://github.com/renovate[bot])
- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v1.11.0 (Mon Oct 28 2024)

#### 🚀 Enhancement

- Plugin E2E: Use selectors from grafana/e2e-selectors package [#1123](https://github.com/grafana/plugin-tools/pull/1123) ([@sunker](https://github.com/sunker))

#### Authors: 1

- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v1.10.0 (Thu Oct 24 2024)

:tada: This release contains work from a new contributor! :tada:

Thank you, Jeff Levin ([@jalevin](https://github.com/jalevin)), for all your work!

#### 🚀 Enhancement

- Config: check environment for Grafana admin URL, username, and password [#1244](https://github.com/grafana/plugin-tools/pull/1244) ([@jalevin](https://github.com/jalevin))

#### Authors: 1

- Jeff Levin ([@jalevin](https://github.com/jalevin))

---

## v1.8.3 (Wed Oct 02 2024)

#### 🐛 Bug Fix

- Plugin E2e: Support scenes powered dashboard UI [#1155](https://github.com/grafana/plugin-tools/pull/1155) ([@sunker](https://github.com/sunker))

#### Authors: 1

- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v1.8.2 (Mon Sep 30 2024)

:tada: This release contains work from a new contributor! :tada:

Thank you, Ivan Ortega Alba ([@ivanortegaalba](https://github.com/ivanortegaalba)), for all your work!

#### 🐛 Bug Fix

- Update dashboard variables settings URL [#1144](https://github.com/grafana/plugin-tools/pull/1144) ([@ivanortegaalba](https://github.com/ivanortegaalba))

#### Authors: 1

- Ivan Ortega Alba ([@ivanortegaalba](https://github.com/ivanortegaalba))

---

## v1.8.1 (Wed Sep 25 2024)

#### 🐛 Bug Fix

- Feat: Adding provenance publish config [#1127](https://github.com/grafana/plugin-tools/pull/1127) ([@tolzhabayev](https://github.com/tolzhabayev))

#### Authors: 1

- Timur Olzhabayev ([@tolzhabayev](https://github.com/tolzhabayev))

---

## v1.8.0 (Wed Sep 11 2024)

#### 🚀 Enhancement

- Plugin E2E: Allow overriding `waitUntil` in goto page fixtures [#1111](https://github.com/grafana/plugin-tools/pull/1111) ([@sunker](https://github.com/sunker))

#### Authors: 1

- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v1.7.2 (Fri Sep 06 2024)

#### 🐛 Bug Fix

- Chore: Bump uuid [#1098](https://github.com/grafana/plugin-tools/pull/1098) ([@sunker](https://github.com/sunker))

#### Authors: 1

- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v1.7.1 (Wed Aug 21 2024)

#### 🐛 Bug Fix

- Plugin E2E: Fix typings for the toHaveAlert matcher [#1070](https://github.com/grafana/plugin-tools/pull/1070) ([@sunker](https://github.com/sunker))

#### Authors: 1

- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v1.7.0 (Wed Aug 21 2024)

#### 🚀 Enhancement

- Chore: replace docker-compose with docker compose commands [#1064](https://github.com/grafana/plugin-tools/pull/1064) ([@tolzhabayev](https://github.com/tolzhabayev))

#### Authors: 1

- Timur Olzhabayev ([@tolzhabayev](https://github.com/tolzhabayev))

---

## v1.6.1 (Tue Jul 09 2024)

#### 🐛 Bug Fix

- Adjust license text [#994](https://github.com/grafana/plugin-tools/pull/994) ([@academo](https://github.com/academo))

#### Authors: 1

- Esteban Beltran ([@academo](https://github.com/academo))

---

## v1.6.0 (Mon Jun 24 2024)

#### 🚀 Enhancement

- Plugin E2E: Interact with Grafana http api on behalf of logged in user [#965](https://github.com/grafana/plugin-tools/pull/965) ([@sunker](https://github.com/sunker))

#### Authors: 1

- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v1.5.0 (Tue Jun 11 2024)

#### 🚀 Enhancement

- Plugin E2E: Expose variable list page as fixture [#942](https://github.com/grafana/plugin-tools/pull/942) ([@aangelisc](https://github.com/aangelisc) [@sunker](https://github.com/sunker))

#### Authors: 2

- Andreas Christou ([@aangelisc](https://github.com/aangelisc))
- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v1.4.0 (Fri Jun 07 2024)

#### 🚀 Enhancement

- Plugin E2E: Add support for testing alert query [#779](https://github.com/grafana/plugin-tools/pull/779) ([@sunker](https://github.com/sunker))

#### Authors: 1

- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v1.3.2 (Wed Jun 05 2024)

#### 🐛 Bug Fix

- Plugin E2E: Fix menuitemclick in Grafana <=9.1.0 [#944](https://github.com/grafana/plugin-tools/pull/944) ([@sunker](https://github.com/sunker))

#### Authors: 1

- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v1.3.1 (Tue Jun 04 2024)

#### 🐛 Bug Fix

- Plugin E2E: Fix - skip creating user if it's the default server admin [#941](https://github.com/grafana/plugin-tools/pull/941) ([@sunker](https://github.com/sunker))

#### Authors: 1

- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v1.3.0 (Thu May 30 2024)

#### 🚀 Enhancement

- Plugin E2E: Allow overriding grafanaAPICredentials [#930](https://github.com/grafana/plugin-tools/pull/930) ([@sunker](https://github.com/sunker))

#### Authors: 1

- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v1.2.2 (Tue May 28 2024)

:tada: This release contains work from a new contributor! :tada:

Thank you, Ashley Harrison ([@ashharrison90](https://github.com/ashharrison90)), for all your work!

#### 🐛 Bug Fix

- Update select option selector to use `data-testid` [#912](https://github.com/grafana/plugin-tools/pull/912) ([@ashharrison90](https://github.com/ashharrison90))

#### Authors: 1

- Ashley Harrison ([@ashharrison90](https://github.com/ashharrison90))

---

## v1.2.0 (Wed Apr 24 2024)

:tada: This release contains work from a new contributor! :tada:

Thank you, Laura Benz ([@L-M-K-B](https://github.com/L-M-K-B)), for all your work!

#### 🐛 Bug Fix

- e2eTesting: update selectors [#874](https://github.com/grafana/plugin-tools/pull/874) ([@L-M-K-B](https://github.com/L-M-K-B))

#### Authors: 1

- Laura Benz ([@L-M-K-B](https://github.com/L-M-K-B))

---

## v1.1.1 (Wed Apr 17 2024)

#### 🐛 Bug Fix

- Build: Introduce stricter typechecking [#868](https://github.com/grafana/plugin-tools/pull/868) ([@jackw](https://github.com/jackw))

#### Authors: 1

- Jack Westbrook ([@jackw](https://github.com/jackw))

---

## v1.1.0 (Tue Apr 09 2024)

#### 🚀 Enhancement

- Plugin E2E: Click on panel menu items [#865](https://github.com/grafana/plugin-tools/pull/865) ([@sunker](https://github.com/sunker))

#### Authors: 1

- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v1.0.1 (Fri Apr 05 2024)

#### 🐛 Bug Fix

- Plugin E2E: Add plugin options in readme snippet [#860](https://github.com/grafana/plugin-tools/pull/860) ([@sunker](https://github.com/sunker))
- Bump independent versions \[skip ci\] ([@jackw](https://github.com/jackw))

#### Authors: 2

- Erik Sundell ([@sunker](https://github.com/sunker))
- Jack Westbrook ([@jackw](https://github.com/jackw))

---

## v1.0.0 (Fri Apr 05 2024)

#### 💥 Breaking Change

- Plugin E2E: Remove custom selector engine [#859](https://github.com/grafana/plugin-tools/pull/859) ([@sunker](https://github.com/sunker))

#### Authors: 1

- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v0.27.0 (Wed Apr 03 2024)

#### 🚀 Enhancement

- Plugin-E2E: Allow setting custom visualization [#853](https://github.com/grafana/plugin-tools/pull/853) ([@sunker](https://github.com/sunker))

#### Authors: 1

- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v0.26.1 (Wed Apr 03 2024)

#### 🐛 Bug Fix

- Plugin E2E: Fix APIs that are broken in older versions of Grafana [#739](https://github.com/grafana/plugin-tools/pull/739) ([@sunker](https://github.com/sunker))

#### Authors: 1

- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v0.26.0 (Wed Apr 03 2024)

#### 🚀 Enhancement

- Plugin E2E: Rename getByTestIdOrAriaLabel to getByGrafanaSelector [#832](https://github.com/grafana/plugin-tools/pull/832) ([@sunker](https://github.com/sunker))

#### Authors: 1

- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v0.25.1 (Thu Mar 28 2024)

#### 🐛 Bug Fix

- Plugin E2E: Add more selectors [#845](https://github.com/grafana/plugin-tools/pull/845) ([@sunker](https://github.com/sunker))

#### Authors: 1

- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v0.25.0 (Tue Mar 26 2024)

#### 🚀 Enhancement

- Plugin E2E: Change package imports and exports [#838](https://github.com/grafana/plugin-tools/pull/838) ([@sunker](https://github.com/sunker))

#### Authors: 1

- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v0.24.0 (Tue Mar 26 2024)

#### 🚀 Enhancement

- Plugin E2E: Use new e2e selectors [#833](https://github.com/grafana/plugin-tools/pull/833) ([@sunker](https://github.com/sunker))

#### Authors: 1

- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v0.22.0 (Mon Mar 18 2024)

#### 🚀 Enhancement

- E2E: Added command and page to interact with app pages [#821](https://github.com/grafana/plugin-tools/pull/821) ([@mckn](https://github.com/mckn))

#### Authors: 1

- Marcus Andersson ([@mckn](https://github.com/mckn))

---

## v0.21.0 (Wed Mar 13 2024)

#### 🚀 Enhancement

- Plugin E2E: Make it easier to navigate to existing resources [#812](https://github.com/grafana/plugin-tools/pull/812) ([@sunker](https://github.com/sunker))
- PluginE2E: Added (app) plugin config fixture [#795](https://github.com/grafana/plugin-tools/pull/795) ([@mckn](https://github.com/mckn))

#### Authors: 2

- Erik Sundell ([@sunker](https://github.com/sunker))
- Marcus Andersson ([@mckn](https://github.com/mckn))

---

## v0.20.0 (Wed Mar 13 2024)

#### 🚀 Enhancement

- Plugin E2E: Pass testinfo to models [#769](https://github.com/grafana/plugin-tools/pull/769) ([@sunker](https://github.com/sunker))

#### Authors: 1

- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v0.19.1 (Wed Mar 13 2024)

:tada: This release contains work from a new contributor! :tada:

Thank you, Kevin Yu ([@kevinwcyu](https://github.com/kevinwcyu)), for all your work!

#### 🐛 Bug Fix

- Plugin E2E: Add QueryField container selector [#810](https://github.com/grafana/plugin-tools/pull/810) ([@kevinwcyu](https://github.com/kevinwcyu))

#### ⚠️ Pushed to `main`

- Revert "add annotations article" ([@sunker](https://github.com/sunker))
- add annotations article ([@sunker](https://github.com/sunker))

#### Authors: 2

- Erik Sundell ([@sunker](https://github.com/sunker))
- Kevin Yu ([@kevinwcyu](https://github.com/kevinwcyu))

---

## v0.19.0 (Thu Feb 29 2024)

#### 🚀 Enhancement

- Plugin E2E: Improve ds config Save & test for FE plugins [#785](https://github.com/grafana/plugin-tools/pull/785) ([@sunker](https://github.com/sunker))

#### Authors: 1

- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v0.18.0 (Wed Feb 21 2024)

#### 🚀 Enhancement

- Plugin E2E: Bump Playwright version [#757](https://github.com/grafana/plugin-tools/pull/757) ([@sunker](https://github.com/sunker))

#### Authors: 1

- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v0.17.1 (Mon Feb 19 2024)

#### 🐛 Bug Fix

- Plugin-e2e: Add yaml as a dependency [#755](https://github.com/grafana/plugin-tools/pull/755) ([@jackw](https://github.com/jackw))

#### Authors: 1

- Jack Westbrook ([@jackw](https://github.com/jackw))

---

## v0.17.0 (Mon Feb 19 2024)

#### 🚀 Enhancement

- Plugin E2E: Add fixture that reads provisioned dashboard files [#749](https://github.com/grafana/plugin-tools/pull/749) ([@sunker](https://github.com/sunker))

#### Authors: 1

- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v0.16.0 (Mon Feb 19 2024)

#### 🚀 Enhancement

- Plugin-E2E: Split models into pages and components [#752](https://github.com/grafana/plugin-tools/pull/752) ([@sunker](https://github.com/sunker))

#### Authors: 1

- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v0.15.0 (Fri Feb 16 2024)

#### 🚀 Enhancement

- Plugin E2E: Improved support for multiple users and roles [#726](https://github.com/grafana/plugin-tools/pull/726) ([@sunker](https://github.com/sunker))

#### Authors: 1

- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v0.14.0 (Fri Feb 16 2024)

#### 🚀 Enhancement

- Plugin E2E: Add fixture that reads provisioned data source files [#740](https://github.com/grafana/plugin-tools/pull/740) ([@sunker](https://github.com/sunker))

#### Authors: 1

- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v0.13.2 (Mon Feb 12 2024)

#### 🐛 Bug Fix

- Plugin E2E: Fix typing in config page [#741](https://github.com/grafana/plugin-tools/pull/741) ([@sunker](https://github.com/sunker))

#### Authors: 1

- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v0.13.1 (Mon Feb 12 2024)

#### 🐛 Bug Fix

- Plugin E2E:: Add back health check mock [#732](https://github.com/grafana/plugin-tools/pull/732) ([@sunker](https://github.com/sunker))

#### Authors: 1

- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v0.13.0 (Sat Feb 10 2024)

#### 🚀 Enhancement

- Plugin E2E: Enable assertion on panel data [#688](https://github.com/grafana/plugin-tools/pull/688) ([@sunker](https://github.com/sunker))

#### Authors: 1

- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v0.12.2 (Fri Feb 09 2024)

#### 🐛 Bug Fix

- Plugin E2E: Generate dts files [#733](https://github.com/grafana/plugin-tools/pull/733) ([@sunker](https://github.com/sunker))

#### Authors: 1

- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v0.12.1 (Fri Feb 09 2024)

#### 🐛 Bug Fix

- Plugin E2E: Fix feature toggles race condition [#730](https://github.com/grafana/plugin-tools/pull/730) ([@sunker](https://github.com/sunker))

#### Authors: 1

- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v0.11.1 (Mon Jan 29 2024)

#### 🐛 Bug Fix

- Plugin E2E: Make getQueryEditorRow method sync [#699](https://github.com/grafana/plugin-tools/pull/699) ([@sunker](https://github.com/sunker))

#### Authors: 1

- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v0.11.0 (Mon Jan 29 2024)

#### 🚀 Enhancement

- Plugin E2E: Decouple panel from pages [#698](https://github.com/grafana/plugin-tools/pull/698) ([@sunker](https://github.com/sunker))

#### Authors: 1

- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v0.10.4 (Mon Jan 29 2024)

#### 🐛 Bug Fix

- Plugin E2E: Add auth test file [#700](https://github.com/grafana/plugin-tools/pull/700) ([@sunker](https://github.com/sunker))

#### Authors: 1

- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v0.10.3 (Thu Jan 25 2024)

#### 🐛 Bug Fix

- Build: Migrate plugin-e2e to Vitest and use tsconfigs/base configs [#694](https://github.com/grafana/plugin-tools/pull/694) ([@jackw](https://github.com/jackw) [@sunker](https://github.com/sunker))

#### Authors: 2

- Erik Sundell ([@sunker](https://github.com/sunker))
- Jack Westbrook ([@jackw](https://github.com/jackw))

---

## v0.10.2 (Wed Jan 24 2024)

#### 🐛 Bug Fix

- Plugin E2E: Add new version for selector [#692](https://github.com/grafana/plugin-tools/pull/692) ([@sunker](https://github.com/sunker))

#### Authors: 1

- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v0.10.1 (Tue Jan 23 2024)

#### 🐛 Bug Fix

- Plugin E2E: Fix isFeatureEnabled fixture [#691](https://github.com/grafana/plugin-tools/pull/691) ([@sunker](https://github.com/sunker))

#### Authors: 1

- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v0.10.0 (Tue Jan 23 2024)

#### 🚀 Enhancement

- Plugin E2E: Change FE feature toggles during test session [#651](https://github.com/grafana/plugin-tools/pull/651) ([@sunker](https://github.com/sunker))

#### Authors: 1

- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v0.9.1 (Fri Jan 19 2024)

#### 🐛 Bug Fix

- "Bump independent versions \[skip ci\]" ([@grafanabot](https://github.com/grafanabot))
- Update CHANGELOG.md \[skip ci\] ([@grafanabot](https://github.com/grafanabot))
- Plugin E2E: Update changed selector [#672](https://github.com/grafana/plugin-tools/pull/672) ([@sunker](https://github.com/sunker))

#### Authors: 2

- Erik Sundell ([@sunker](https://github.com/sunker))
- Grot (@grafanabot) ([@grafanabot](https://github.com/grafanabot))

---

## v0.9.0 (Tue Jan 16 2024)

#### 🚀 Enhancement

- Plugin E2E: Use node16 [#670](https://github.com/grafana/plugin-tools/pull/670) ([@sunker](https://github.com/sunker))

#### Authors: 1

- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v0.8.0 (Wed Jan 10 2024)

#### 🚀 Enhancement

- Plugin E2E: Add contributing guidelines [#634](https://github.com/grafana/plugin-tools/pull/634) ([@sunker](https://github.com/sunker))

#### Authors: 1

- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v0.7.0 (Tue Jan 09 2024)

#### 🚀 Enhancement

- Plugin E2E: Bump playwright to latest version [#649](https://github.com/grafana/plugin-tools/pull/649) ([@sunker](https://github.com/sunker))

#### Authors: 1

- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v0.6.1 (Fri Jan 05 2024)

#### 🐛 Bug Fix

- Plugin E2E: Re-adding a few selectors [#644](https://github.com/grafana/plugin-tools/pull/644) ([@sunker](https://github.com/sunker))

#### Authors: 1

- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v0.6.0 (Fri Jan 05 2024)

#### 🚀 Enhancement

- Plugin E2E: Tidy up selectors [#641](https://github.com/grafana/plugin-tools/pull/641) ([@sunker](https://github.com/sunker))

#### Authors: 1

- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v0.5.0 (Thu Jan 04 2024)

#### 🚀 Enhancement

- Plugin E2E: Comment public apis [#640](https://github.com/grafana/plugin-tools/pull/640) ([@sunker](https://github.com/sunker))

#### Authors: 1

- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v0.4.0 (Tue Jan 02 2024)

#### 🚀 Enhancement

- Plugin-E2E: Allow provisioningRootDir to be overridden [#623](https://github.com/grafana/plugin-tools/pull/623) ([@sunker](https://github.com/sunker))

#### Authors: 1

- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v0.3.0 (Tue Jan 02 2024)

#### 🚀 Enhancement

- Plugin E2E: Enable testing panel plugins [#616](https://github.com/grafana/plugin-tools/pull/616) ([@sunker](https://github.com/sunker))

#### Authors: 1

- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v0.2.0 (Tue Dec 19 2023)

#### 🚀 Enhancement

- Plugin-E2E: Keep comments in tsd files [#614](https://github.com/grafana/plugin-tools/pull/614) ([@sunker](https://github.com/sunker))

#### Authors: 2

- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v0.1.0 (Tue Dec 19 2023)

#### 🚀 Enhancement

- Plugin E2E: Harmonise model instantiation and navigation [#603](https://github.com/grafana/plugin-tools/pull/603) ([@sunker](https://github.com/sunker))

#### Authors: 2

- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v0.0.3 (Tue Dec 19 2023)

#### 🐛 Bug Fix

- Plugin E2E: Add isFeatureToggleEnabled fixture [#612](https://github.com/grafana/plugin-tools/pull/612) ([@sunker](https://github.com/sunker))
- Plugin E2E: Add expect matcher for alert box [#610](https://github.com/grafana/plugin-tools/pull/610) ([@sunker](https://github.com/sunker))

#### Authors: 2

- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v0.0.2 (Mon Dec 18 2023)

#### 🐛 Bug Fix

- Plugin E2E: Use module nodenext [#608](https://github.com/grafana/plugin-tools/pull/608) ([@sunker](https://github.com/sunker))

#### Authors: 2

- Erik Sundell ([@sunker](https://github.com/sunker))

---

## v0.0.1 (Fri Dec 15 2023)

#### 🐛 Bug Fix

- Plugin E2E: Publish to NPM [#605](https://github.com/grafana/plugin-tools/pull/605) ([@sunker](https://github.com/sunker))

#### Authors: 1

- Erik Sundell ([@sunker](https://github.com/sunker))

---
