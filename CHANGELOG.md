# Changelog

## [2.3.3](https://github.com/Material-MADS/mads-app/compare/v2.3.2...v2.3.3) (2027-01-02)


### Bug fixes

* give the signs with an explanation one size ([#289](https://github.com/Material-MADS/mads-app/issues/289)) ([1b948d5](https://github.com/Material-MADS/mads-app/commit/1b948d5bc07621ec5069b9b1dda33872eb58c820))

## [2.3.2](https://github.com/Material-MADS/mads-app/compare/v2.3.1...v2.3.2) (2027-01-02)


### Bug fixes

* keep a row for each line in the CSV file of a prediction ([#282](https://github.com/Material-MADS/mads-app/issues/282)) ([4f89f4c](https://github.com/Material-MADS/mads-app/commit/4f89f4c1104c3158fae9f6c66d1d84e5a3b89397))
* show a chart empty while any of its columns is missing ([#285](https://github.com/Material-MADS/mads-app/issues/285)) ([6bd54e8](https://github.com/Material-MADS/mads-app/commit/6bd54e88527ec85016a4c1ca1a2395de9e4b3578))
* tell in the settings which columns the data source lacks ([#284](https://github.com/Material-MADS/mads-app/issues/284)) ([a4f2e2e](https://github.com/Material-MADS/mads-app/commit/a4f2e2e7ab15479267162856ca6c11d45a3fe08f))

## [2.3.1](https://github.com/Material-MADS/mads-app/compare/v2.3.0...v2.3.1) (2027-01-01)


### Bug fixes

* give each request an ID in the production log ([#271](https://github.com/Material-MADS/mads-app/issues/271)) ([c7458fb](https://github.com/Material-MADS/mads-app/commit/c7458fb25f4711d8aad60f08e649817f0fe95d7e))
* keep the settings of more views when columns are missing ([#275](https://github.com/Material-MADS/mads-app/issues/275)) ([fbbe426](https://github.com/Material-MADS/mads-app/commit/fbbe426c867e2d315b71ef7980f5fb74a143d2a1))
* report an edited image that cannot be written ([#274](https://github.com/Material-MADS/mads-app/issues/274)) ([d2b16e6](https://github.com/Material-MADS/mads-app/commit/d2b16e66223615bdbaa2d420f089dd6331aed2ee))
* save a model with the settings in the form ([#277](https://github.com/Material-MADS/mads-app/issues/277)) ([d59da6c](https://github.com/Material-MADS/mads-app/commit/d59da6c2c4a28c81747243827874b1789c52a704))
* tell which columns to select when the settings lack them ([#280](https://github.com/Material-MADS/mads-app/issues/280)) ([1ea1962](https://github.com/Material-MADS/mads-app/commit/1ea1962726d54ba4272e029c9f91e2af51d7fe8b))
* tell which features a data source lacks ([#278](https://github.com/Material-MADS/mads-app/issues/278)) ([813a34d](https://github.com/Material-MADS/mads-app/commit/813a34d3d9ece8172f36ae2b7d001c650bb6a9fe))
* tell which lines of molecules could not be read ([#279](https://github.com/Material-MADS/mads-app/issues/279)) ([03842dd](https://github.com/Material-MADS/mads-app/commit/03842dde3fdb4f9d02f718b0d554e32cf6bb1977))
* tell why the settings of a view cannot be used ([#273](https://github.com/Material-MADS/mads-app/issues/273)) ([097cd3e](https://github.com/Material-MADS/mads-app/commit/097cd3ef8f13a78fe9a6f3243c20291c3bec951c))

## [2.3.0](https://github.com/Material-MADS/mads-app/compare/v2.2.1...v2.3.0) (2026-12-31)


### Features

* log the type, rows and time of each calculation ([#270](https://github.com/Material-MADS/mads-app/issues/270)) ([754af09](https://github.com/Material-MADS/mads-app/commit/754af090426b0a048c80e337d8f08b55d5485ecb))


### Bug fixes

* keep the settings of four views when the data source lacks their columns ([#265](https://github.com/Material-MADS/mads-app/issues/265)) ([7ae418e](https://github.com/Material-MADS/mads-app/commit/7ae418ec42a006e0fcade62c9ad757db6e11ac2b))
* keep the settings of the other views when the data source lacks their columns ([#267](https://github.com/Material-MADS/mads-app/issues/267)) ([c9981ea](https://github.com/Material-MADS/mads-app/commit/c9981eac75a1b61bcbde723c6a15ea8d587a274c))

## [2.2.1](https://github.com/Material-MADS/mads-app/compare/v2.2.0...v2.2.1) (2026-12-30)


### Bug fixes

* add Cancel to the settings of data sources and prediction models ([#264](https://github.com/Material-MADS/mads-app/issues/264)) ([ec4398a](https://github.com/Material-MADS/mads-app/commit/ec4398a37c9be88678e1e3ea1a493d74a63db3f8))
* answer 404 for missing prediction models and lint Python with ruff ([#246](https://github.com/Material-MADS/mads-app/issues/246)) ([29ef8aa](https://github.com/Material-MADS/mads-app/commit/29ef8aab5d72ff0e2a6a8c54d77caf1002e36417))
* ask before leaving a workspace with unsaved changes, and add Cancel to its settings ([#262](https://github.com/Material-MADS/mads-app/issues/262)) ([ee9ed87](https://github.com/Material-MADS/mads-app/commit/ee9ed872155798bd388e52cd6917f887effcfcfa))
* download the file of an ASE view without changing the workspace ([#263](https://github.com/Material-MADS/mads-app/issues/263)) ([1d07d3e](https://github.com/Material-MADS/mads-app/commit/1d07d3ec8c0cdfdc8fa9802afd8daa551acdc6d0))
* keep the HTML in template strings as written ([#250](https://github.com/Material-MADS/mads-app/issues/250)) ([290314e](https://github.com/Material-MADS/mads-app/commit/290314e9aeeee30f036e1f311687e9d8c4748121))
* keep the views in place when they become movable, and show where they are dropped ([#261](https://github.com/Material-MADS/mads-app/issues/261)) ([668da3f](https://github.com/Material-MADS/mads-app/commit/668da3f534df858c576fc0664731e9af67c5e5b3))
* name the data source in network charts and call hooks outside of try ([#245](https://github.com/Material-MADS/mads-app/issues/245)) ([d5a9124](https://github.com/Material-MADS/mads-app/commit/d5a91242861828fdec21d1d4381cf712aac0229d))
* remember the data source of a node graph ([#252](https://github.com/Material-MADS/mads-app/issues/252)) ([1dc42be](https://github.com/Material-MADS/mads-app/commit/1dc42be4fdb01efab774e078bf70c707bc28c255))
* show images in the custom view and set valid node sizes in the network view ([#255](https://github.com/Material-MADS/mads-app/issues/255)) ([dd0e914](https://github.com/Material-MADS/mads-app/commit/dd0e914772fde4d2e4fcc97aba5f3663fc3bf229))


### Performance

* show large data sources faster ([#260](https://github.com/Material-MADS/mads-app/issues/260)) ([6d4000f](https://github.com/Material-MADS/mads-app/commit/6d4000f988593d4ae6b6c75b923bab10c447ae66))


### Build and dependencies

* add make check and make fix, sort the Python imports with ruff ([#249](https://github.com/Material-MADS/mads-app/issues/249)) ([4c6db00](https://github.com/Material-MADS/mads-app/commit/4c6db0092ca4f1483b0972c89bc4f3ad7eba1a2f))
* check the JavaScript with oxlint instead of ESLint 7 ([#243](https://github.com/Material-MADS/mads-app/issues/243)) ([d2228b7](https://github.com/Material-MADS/mads-app/commit/d2228b77528f267786ab5de8832e0921d22b9af2))
* format the JavaScript with oxfmt instead of Prettier 2 ([#247](https://github.com/Material-MADS/mads-app/issues/247)) ([bff3654](https://github.com/Material-MADS/mads-app/commit/bff36548441fae31535c04f8f3b23ca9ec5e4527))
* format the Python code with ruff ([#248](https://github.com/Material-MADS/mads-app/issues/248)) ([d043f63](https://github.com/Material-MADS/mads-app/commit/d043f634345fb79c3ab37aa5d018d133e2477815))
* update React to version 18 ([#257](https://github.com/Material-MADS/mads-app/issues/257)) ([b80a951](https://github.com/Material-MADS/mads-app/commit/b80a95151cd62cf33be3665529ee8d732080b65d))
* update semantic-ui-react, redux-form and react-redux to versions that support React 18 ([#256](https://github.com/Material-MADS/mads-app/issues/256)) ([b7408c7](https://github.com/Material-MADS/mads-app/commit/b7408c701a60e5480f15400b2cba48da2b62161d))
* upgrade Storybook to version 10 and test every story ([#253](https://github.com/Material-MADS/mads-app/issues/253)) ([0f63c0b](https://github.com/Material-MADS/mads-app/commit/0f63c0b1fb29cd4d59780ce1d4d28d9079db9932))
* upgrade Storybook to version 11 ([#258](https://github.com/Material-MADS/mads-app/issues/258)) ([fbd2256](https://github.com/Material-MADS/mads-app/commit/fbd2256a6e2dc4a53e982fdd2000cb528224a3af))

## [2.2.0](https://github.com/Material-MADS/mads-app/compare/v2.1.2...v2.2.0) (2026-12-29)


### Features

* draw molecules with 3Dmol.js instead of ChemDoodle ([#234](https://github.com/Material-MADS/mads-app/issues/234)) ([89e5c4b](https://github.com/Material-MADS/mads-app/commit/89e5c4b86e6fff126955cebd41790ac23e326afa))
* look up the names of molecules on PubChem ([#236](https://github.com/Material-MADS/mads-app/issues/236)) ([c1b5da2](https://github.com/Material-MADS/mads-app/commit/c1b5da24668cb0f7fe6e3f41c1fc5e9a86e794fe))


### Bug fixes

* check saved colors, atom symbols and prediction inputs ([#241](https://github.com/Material-MADS/mads-app/issues/241)) ([06fc51b](https://github.com/Material-MADS/mads-app/commit/06fc51bcebfe753acee9e868f5ef616ce0a23996))
* record the scikit-learn version of saved models and keep data out of the log ([#238](https://github.com/Material-MADS/mads-app/issues/238)) ([597ece6](https://github.com/Material-MADS/mads-app/commit/597ece6d45ed09ab3190be425f2269834f18e31d))
* scale the inputs of saved MLP models like in training ([#240](https://github.com/Material-MADS/mads-app/issues/240)) ([fc1a361](https://github.com/Material-MADS/mads-app/commit/fc1a3616329e14f777605502b9da6d6d6e8cf39f))

## [2.1.2](https://github.com/Material-MADS/mads-app/compare/v2.1.1...v2.1.2) (2026-12-28)


### Bug fixes

* refuse calculation requests that are too large ([#232](https://github.com/Material-MADS/mads-app/issues/232)) ([5d6dec8](https://github.com/Material-MADS/mads-app/commit/5d6dec8f23aec32cdca78fa71622c7595a74eeab))

## [2.1.1](https://github.com/Material-MADS/mads-app/compare/v2.1.0...v2.1.1) (2026-12-26)


### Bug fixes

* draw bar and MLP charts with color tags, and overwrite classification models ([#231](https://github.com/Material-MADS/mads-app/issues/231)) ([f3417b4](https://github.com/Material-MADS/mads-app/commit/f3417b4fa0759832dccaacbe68eade36161a4d48))
* draw pie charts with one or two categories, and the gene view before the data source list ([#230](https://github.com/Material-MADS/mads-app/issues/230)) ([5cee530](https://github.com/Material-MADS/mads-app/commit/5cee5304e881db9fc5db2415b250a0c66ef1b3bf))
* refuse unknown view requests with 400, and answer only JSON ([#229](https://github.com/Material-MADS/mads-app/issues/229)) ([8b5ef3b](https://github.com/Material-MADS/mads-app/commit/8b5ef3bffe92e64c675734c5cb787dfa24eeee9e))
* show pictures from the app instead of other sites ([#228](https://github.com/Material-MADS/mads-app/issues/228)) ([5d89fe8](https://github.com/Material-MADS/mads-app/commit/5d89fe864f37bd71a9b556409cf889557d0c3aae))


### Build and dependencies

* update lxml and the frontend packages, remove unused ones ([#226](https://github.com/Material-MADS/mads-app/issues/226)) ([7443117](https://github.com/Material-MADS/mads-app/commit/7443117cc4f07e3bb6d0906c3796ce4c878baadf))

## [2.1.0](https://github.com/Material-MADS/mads-app/compare/v2.0.1...v2.1.0) (2026-12-25)


### Features

* list the licenses of the third-party software in the pages ([#220](https://github.com/Material-MADS/mads-app/issues/220)) ([9b5ec94](https://github.com/Material-MADS/mads-app/commit/9b5ec940ea558cc0d6dc2498d842efd60921f30b))


### Bug fixes

* list the resources that were changed last first ([#222](https://github.com/Material-MADS/mads-app/issues/222)) ([7705fa0](https://github.com/Material-MADS/mads-app/commit/7705fa0f1063e908610a37a7a467b0625112410a))
* send the session and CSRF cookies over HTTPS only ([#223](https://github.com/Material-MADS/mads-app/issues/223)) ([94c80d2](https://github.com/Material-MADS/mads-app/commit/94c80d2a1e4c63ba7d89dfa0e78f38c300a56e2d))
* show the content of workspaces and data sources as text ([#225](https://github.com/Material-MADS/mads-app/issues/225)) ([8101159](https://github.com/Material-MADS/mads-app/commit/81011590a39e2910766c7a0e8da23b3b725d7ecc))


### Build and dependencies

* remove django-import-export, which nothing uses ([#224](https://github.com/Material-MADS/mads-app/issues/224)) ([56e6502](https://github.com/Material-MADS/mads-app/commit/56e65029c5edd546e78b508d0b640e739585a1a8))

## [2.0.1](https://github.com/Material-MADS/mads-app/compare/v2.0.0...v2.0.1) (2026-12-24)


### Bug fixes

* stop ChemDoodle from sending page addresses to its maker ([#217](https://github.com/Material-MADS/mads-app/issues/217)) ([c137813](https://github.com/Material-MADS/mads-app/commit/c137813b69f9490f3886a50d0219daa6866965a1))
* upgrade Django REST framework to 3.18 and remove /docs/ ([#215](https://github.com/Material-MADS/mads-app/issues/215)) ([890e33b](https://github.com/Material-MADS/mads-app/commit/890e33b50031cbeede3efe7d478f6b06b8629564))

## [2.0.0](https://github.com/Material-MADS/mads-app/compare/v1.1.3...v2.0.0) (2026-12-22)


### ⚠ BREAKING CHANGES

* require PostgreSQL 14 and move to Django 5.2 ([#200](https://github.com/Material-MADS/mads-app/issues/200))

### Build and dependencies

* require PostgreSQL 14 and move to Django 5.2 ([#200](https://github.com/Material-MADS/mads-app/issues/200)) ([3ef83a8](https://github.com/Material-MADS/mads-app/commit/3ef83a8842ced9eb5119acb2d58b337305002681))

## [1.1.3](https://github.com/Material-MADS/mads-app/compare/v1.1.2...v1.1.3) (2026-12-22)


### Bug fixes

* explain instead of failing when a saved model cannot be loaded ([#209](https://github.com/Material-MADS/mads-app/issues/209)) ([91facc8](https://github.com/Material-MADS/mads-app/commit/91facc8a857e52259f35fcdc2b5cbfdda9089e14))
* open workspaces whose views have no saved position ([#208](https://github.com/Material-MADS/mads-app/issues/208)) ([a9d858d](https://github.com/Material-MADS/mads-app/commit/a9d858d7b0203d6da7ee482398a64abf865b48ae))

## [1.1.2](https://github.com/Material-MADS/mads-app/compare/v1.1.1...v1.1.2) (2026-12-21)


### Bug fixes

* run the app as a user that is not root ([#206](https://github.com/Material-MADS/mads-app/issues/206)) ([64de586](https://github.com/Material-MADS/mads-app/commit/64de586cebd44ac497d44204af2a2283d7058365))


### Build and dependencies

* **deps-dev:** bump pylint from 3.3.9 to 4.0.9 ([#189](https://github.com/Material-MADS/mads-app/issues/189)) ([6d5a8ff](https://github.com/Material-MADS/mads-app/commit/6d5a8ffaf5c4e2015710ab765651c76243d7c381))
* remove the unused marked package ([#205](https://github.com/Material-MADS/mads-app/issues/205)) ([fe48c4f](https://github.com/Material-MADS/mads-app/commit/fe48c4fb856fe0d08f4e0aac4e26f29e2e6fe2c1))

## [1.1.1](https://github.com/Material-MADS/mads-app/compare/v1.1.0...v1.1.1) (2026-12-21)


### Bug fixes

* log out with a POST form instead of a GET link ([#196](https://github.com/Material-MADS/mads-app/issues/196)) ([4c040d5](https://github.com/Material-MADS/mads-app/commit/4c040d536dde1d0ce4229afe14283b8e4e73dd42))
* refuse API writes and owned lists to visitors with 403 ([#203](https://github.com/Material-MADS/mads-app/issues/203)) ([ed8af3a](https://github.com/Material-MADS/mads-app/commit/ed8af3a0cbba32d5b3c4bbfffe230c8f1a40ad54))
* send X-Forwarded-Proto from the nginx example ([#197](https://github.com/Material-MADS/mads-app/issues/197)) ([d3f0d8b](https://github.com/Material-MADS/mads-app/commit/d3f0d8b09146e987237d4745e1bf415c102ae7df))


### Build and dependencies

* move the compose files to PostgreSQL 18 ([#199](https://github.com/Material-MADS/mads-app/issues/199)) ([c4cb559](https://github.com/Material-MADS/mads-app/commit/c4cb559a802d36d8ed4af7e8247b2f1fb4153e49))
* remove webpack ([#184](https://github.com/Material-MADS/mads-app/issues/184)) ([358dd7a](https://github.com/Material-MADS/mads-app/commit/358dd7a5bc00c340c9cbcbd2d2294833b6cd0a16))
* update five packages from Dependabot ([#191](https://github.com/Material-MADS/mads-app/issues/191)) ([9551a9e](https://github.com/Material-MADS/mads-app/commit/9551a9e7681004cf0132616ecd58d1baac360f01))
* update jquery-ui to 1.14.2 ([#192](https://github.com/Material-MADS/mads-app/issues/192)) ([fae1d8c](https://github.com/Material-MADS/mads-app/commit/fae1d8c27eace1ea94fc7f1aeffef35efc59d517))

## [1.1.0](https://github.com/Material-MADS/mads-app/compare/v1.0.3...v1.1.0) (2026-12-20)


### Build and dependencies

* build the frontend with Vite ([#179](https://github.com/Material-MADS/mads-app/issues/179)) ([a44d01f](https://github.com/Material-MADS/mads-app/commit/a44d01f7d40d061137783dd49c99f325e79d7851))

## [1.0.3](https://github.com/Material-MADS/mads-app/compare/v1.0.2...v1.0.3) (2026-12-20)


### Bug fixes

* pass the selection on from the MLP chart ([#171](https://github.com/Material-MADS/mads-app/issues/171)) ([c10b76d](https://github.com/Material-MADS/mads-app/commit/c10b76db628c60d58cfcec112091e0cc04ee767e))


### Build and dependencies

* update five build-time packages from Dependabot ([#163](https://github.com/Material-MADS/mads-app/issues/163)) ([07e5dac](https://github.com/Material-MADS/mads-app/commit/07e5dac095a22bbc5ff01b2258e6a113d64a2816))
* update three build-time packages from Dependabot ([#172](https://github.com/Material-MADS/mads-app/issues/172)) ([d31dd00](https://github.com/Material-MADS/mads-app/commit/d31dd00bce5f98c6389a204bcde1f8acaa903250))

## [1.0.2](https://github.com/Material-MADS/mads-app/compare/v1.0.1...v1.0.2) (2026-12-20)


### Bug fixes

* add rel="noopener noreferrer" to links that open a new tab ([#151](https://github.com/Material-MADS/mads-app/issues/151)) ([c259874](https://github.com/Material-MADS/mads-app/commit/c259874e53bb3fe512b337cce483aacd08932cc5))


### Build and dependencies

* update Babel and form-data, and drop the unused uuid package ([#149](https://github.com/Material-MADS/mads-app/issues/149)) ([b2b5c39](https://github.com/Material-MADS/mads-app/commit/b2b5c39783b71df20dd2e9bd21e625e242e6c870))
* update six build-time packages from Dependabot ([#143](https://github.com/Material-MADS/mads-app/issues/143)) ([0e4e374](https://github.com/Material-MADS/mads-app/commit/0e4e3741ead215f4de0ba62cbb0080789a70b5f5))
* update three build-time packages from Dependabot ([#155](https://github.com/Material-MADS/mads-app/issues/155)) ([994c5e8](https://github.com/Material-MADS/mads-app/commit/994c5e857f4204397ea8d5317904f73d779a8264))

## [1.0.1](https://github.com/Material-MADS/mads-app/compare/v1.0.0...v1.0.1) (2026-12-19)


### Bug fixes

* bound the sizes a calculation request may ask for ([#127](https://github.com/Material-MADS/mads-app/issues/127)) ([66a9195](https://github.com/Material-MADS/mads-app/commit/66a9195aebf0ee63bded267e0b6ce4a74e9d0121))

## [1.0.0](https://github.com/Material-MADS/mads-app/compare/v0.0.1...v1.0.0) (2026-12-19)


### Bug fixes

* keep Storybook out of the app bundle ([#113](https://github.com/Material-MADS/mads-app/issues/113)) ([7f946f8](https://github.com/Material-MADS/mads-app/commit/7f946f82cfa597c88afe68d69d0506e74d742449))
* require a login for calculations ([#124](https://github.com/Material-MADS/mads-app/issues/124)) ([ae58b8c](https://github.com/Material-MADS/mads-app/commit/ae58b8cbd1ea4ab246160ccdbbbab01670d1a399))
* update the JavaScript packages with known vulnerabilities ([#119](https://github.com/Material-MADS/mads-app/issues/119)) ([190dd5e](https://github.com/Material-MADS/mads-app/commit/190dd5eb72aa1da8d7f5306c10f921c38a35e34d))
* update the Python packages with known vulnerabilities ([#115](https://github.com/Material-MADS/mads-app/issues/115)) ([a1c8c67](https://github.com/Material-MADS/mads-app/commit/a1c8c670ef930bd15f56a293089fff7026de4485))


### Build and dependencies

* move the frontend from yarn 1 to pnpm ([#114](https://github.com/Material-MADS/mads-app/issues/114)) ([1c53800](https://github.com/Material-MADS/mads-app/commit/1c53800447e2fbd89e782c0d63efe5e905a122af))


### CI

* set up release-please ([#121](https://github.com/Material-MADS/mads-app/issues/121)) ([9d313fd](https://github.com/Material-MADS/mads-app/commit/9d313fde6a951f10e46089c03c8cf08bbe43b77b))
