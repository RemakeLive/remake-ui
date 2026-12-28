# @remakelive/devtools

Vue 3 design inspector adapted from RemakeLive Studio (MIT; see LICENSE). Provide `designAdapterKey` with UI components, a translation function, a reactive route object and a component-field lookup. The host must also load compatible design utility styles. The package does not depend on RemakeLive Studio, Vue Router or an i18n implementation.

Library consumers can register `useDesignProps` through their presentation adapter. This inspector relies on Vue development component metadata and is intended for development only; the host controls when it loads.
