import { defineAsyncComponent, type Component } from 'vue';
import { Alert, Button, Card, Checkbox, ComboBox, EmptyState, JsonEditor, NavigationList, Notification, Radio, SearchInput, Slider, Switch, TextArea, TextField } from '../src';
import * as library from '../src';
import * as advanced from '../src/advanced';
import { libraryExamples } from './libraryExamples';

const modules = import.meta.glob(['@catalog-ui/**/*.vue', '!@catalog-ui/combo-box/BaseCompactSelect.vue', '!@catalog-ui/disclosure/BaseDisclosure.vue', '../packages/icons/**/*.vue']);
const portable = import.meta.glob<{ default: Component }>('./portable/*.vue');
const sources = import.meta.glob<string>('./portable/*.vue', { query: '?raw', import: 'default', eager: true });
const migrated: Record<string, Component> = {
  BaseButton: Button,
  BaseAlert: Alert,
  BaseEmptyState: EmptyState,
  BaseNotification: Notification,
  BaseJsonEditor: JsonEditor,
  BaseTextField: TextField,
  BaseTextArea: TextArea,
  BaseCheckbox: Checkbox,
  BaseSwitch: Switch,
  BaseRadio: Radio,
  BaseSlider: Slider,
  BaseComboBox: ComboBox,
  CollectionToolbar: library.CollectionToolbar,
  BaseColorField: library.ColorField,
  BaseCompactSelect: library.CompactSelect,
  BaseDateField: library.DateField,
  BaseDateRange: library.DateRange,
  EditorWorkspace: library.EditorWorkspace,
  BaseFormGrid: library.FormGrid,
  BaseFormRow: library.FormRow,
  BaseGroupBox: library.GroupBox,
  BaseList: library.List,
  SettingsRow: library.SettingsRow,
  BaseSplitter: library.Splitter,
  BaseToolbar: library.Toolbar,
  BaseSection: library.Section,
  BaseBackButton: advanced.BackButton,
  BaseIconButton: advanced.IconButton,
  BaseDateText: advanced.DateText,
  BaseConfirmDialog: advanced.ConfirmDialog,
  BaseDialog: advanced.Dialog,
  DialogRefreshBar: advanced.DialogRefreshBar,
  EditorDocumentBar: advanced.EditorDocumentBar,
  EditorHistoryControls: advanced.EditorHistoryControls,
  BaseFileDrop: advanced.FileDrop,
  BaseFileUpload: advanced.FileUpload,
  BaseFloatingPanel: advanced.FloatingPanel,
  BaseImportDialog: advanced.ImportDialog,
  BaseJsonDiff: advanced.JsonDiff,
  BaseJsonView: advanced.JsonView,
  JsonDiffRows: advanced.JsonDiffRows,
  JsonTreeView: advanced.JsonTreeView,
  BaseKeyValueEditor: advanced.KeyValueEditor,
  MasterDetailLayout: advanced.MasterDetailLayout,
  BaseMarkdown: advanced.Markdown,
  MarkdownSpan: advanced.MarkdownSpan,
  BaseContextMenu: advanced.ContextMenu,
  BaseIconSelect: advanced.IconSelect,
  BaseMenu: advanced.Menu,
  BaseMenuBar: advanced.MenuBar,
  MenuList: advanced.MenuList,
  BasePanel: advanced.Panel,
  BaseSchemaForm: advanced.SchemaForm,
  SchemaFieldControl: advanced.SchemaFieldControl,
  SchemaFieldRows: advanced.SchemaFieldRows,
  SchemaMediaControl: advanced.SchemaMediaControl,
  SchemaOptionControl: advanced.SchemaOptionControl,
  SchemaTextControl: advanced.SchemaTextControl,
  BaseSearchSelect: advanced.SearchSelect,
  BaseSegmented: advanced.Segmented,
  SettingsDisclosure: advanced.SettingsDisclosure,
  BaseSpinBox: advanced.SpinBox,
  BaseStatus: advanced.Status,
  BaseStatusAction: advanced.StatusAction,
  BaseTable: advanced.Table,
  BaseTabs: advanced.Tabs,
  BaseTagsInput: advanced.TagsInput,
  BasePasswordField: advanced.PasswordField,
};

export const categories = [
  { id: 'actions', label: 'Acciones' },
  { id: 'inputs', label: 'Controles' },
  { id: 'feedback', label: 'Notificaciones' },
  { id: 'layout', label: 'Estructura' },
  { id: 'navigation', label: 'Navegación' },
  { id: 'data', label: 'Datos' },
  { id: 'overlays', label: 'Superposiciones' },
  { id: 'icons', label: 'Iconos' },
] as const;

const categoryForDirectory: Record<string, string> = {
  alert: 'feedback', button: 'actions', checkbox: 'inputs', 'collection-toolbar': 'actions',
  'color-field': 'inputs', 'combo-box': 'inputs', 'date-field': 'inputs', 'date-range': 'inputs',
  'date-text': 'data', dialog: 'overlays', disclosure: 'layout', editor: 'layout',
  'empty-state': 'feedback', 'file-drop': 'inputs', 'file-upload': 'inputs',
  'floating-panel': 'overlays', form: 'inputs', 'group-box': 'layout', icon: 'icons',
  'import-dialog': 'overlays', json: 'data', 'key-value': 'data',
  layout: 'layout', list: 'data', markdown: 'data', menu: 'navigation', notification: 'feedback',
  panel: 'layout', radio: 'inputs', 'schema-form': 'inputs', 'search-select': 'inputs',
  section: 'layout', segmented: 'inputs', 'settings-disclosure': 'layout', 'settings-row': 'layout',
  slider: 'inputs', 'spin-box': 'inputs', splitter: 'layout', status: 'feedback', switch: 'inputs',
  table: 'data', tabs: 'navigation', 'tags-input': 'inputs', 'text-area': 'inputs',
  'text-field': 'inputs', toolbar: 'actions', tooltip: 'overlays',
};

const labels: Record<string, string> = {
  BaseButton: 'Botón', BaseSwitch: 'Interruptor', BaseAlert: 'Alerta', BaseSlider: 'Deslizador',
  BaseStatus: 'Estado', BaseCheckbox: 'Casilla', BaseEmptyState: 'Estado vacío',
  BaseIconButton: 'Botón de icono', BaseBackButton: 'Volver', BaseTextField: 'Campo de texto',
  BaseTextArea: 'Área de texto', BasePasswordField: 'Contraseña', BaseRadio: 'Opción',
  BaseComboBox: 'Lista desplegable',
  BaseDateField: 'Fecha', BaseDateRange: 'Intervalo de fechas', BaseDateText: 'Fecha legible',
  BaseColorField: 'Color', BaseSpinBox: 'Campo numérico', BaseSegmented: 'Control segmentado',
  BaseTagsInput: 'Etiquetas', BaseDialog: 'Diálogo', BaseConfirmDialog: 'Confirmación',
  BaseImportDialog: 'Importación', BaseFloatingPanel: 'Panel flotante',
  SessionRecoveryDialog: 'Recuperar sesión', DialogRefreshBar: 'Barra de actualización',
  BasePanel: 'Panel', BaseSection: 'Sección', BaseGroupBox: 'Grupo',
  BaseFormGrid: 'Cuadrícula de formulario', BaseFormRow: 'Fila de formulario',
  EditorDocumentBar: 'Barra de documento', EditorHistoryControls: 'Historial de edición',
  EditorWorkspace: 'Espacio de edición', MasterDetailLayout: 'Lista y detalle',
  BaseSplitter: 'Paneles divisibles', SettingsRow: 'Fila de ajustes', SettingsDisclosure: 'Ajustes desplegables',
  BaseTable: 'Tabla', BaseList: 'Lista', BaseJsonView: 'Visor JSON', BaseJsonDiff: 'Diferencias JSON',
  BaseJsonEditor: 'Editor JSON', JsonDiffRows: 'Filas de diferencias', JsonTreeView: 'Árbol JSON',
  BaseMarkdown: 'Markdown', MarkdownSpan: 'Fragmento Markdown', BaseKeyValueEditor: 'Clave y valor',
  BaseNotification: 'Notificación', BaseStatusAction: 'Estado con acción', BaseMenu: 'Menú',
  BaseMenuBar: 'Barra de menú', BaseContextMenu: 'Menú contextual', MenuList: 'Lista de menú',
  BaseIconSelect: 'Selector con iconos', BaseTabs: 'Pestañas', BaseSearchSelect: 'Búsqueda',
  LanguageSwitcher: 'Idioma', BaseToolbar: 'Barra de herramientas', BaseFileDrop: 'Área de archivo',
  BaseFileUpload: 'Carga de archivo', BaseSchemaForm: 'Formulario de esquema', BaseIcon: 'Icono',
  SchemaFieldRows: 'Filas de formulario', SchemaFieldControl: 'Control de formulario', SchemaOptionControl: 'Opciones de formulario',
  SchemaMediaControl: 'Ruta de archivo', SchemaTextControl: 'Texto con variables',
  'v-tooltip': 'Información emergente',
};

const featured = ['AdaptiveHeader', 'TutorialGallery', 'BaseButton', 'Card', 'SearchInput', 'NavigationList', 'BaseSwitch', 'BaseAlert', 'BaseSlider', 'BaseStatus', 'BaseCheckbox', 'BaseEmptyState', 'BaseTextField', 'BaseComboBox', 'BaseDialog', 'BaseTabs', 'BasePanel'];

export type PreviewSize = 'normal' | 'wide' | 'full';
const previewSizes: Partial<Record<string, PreviewSize>> = {
  BaseSplitter: 'wide', EditorDocumentBar: 'wide', MasterDetailLayout: 'full', EditorWorkspace: 'full',
  BaseTable: 'wide', BaseSchemaForm: 'wide', BaseJsonDiff: 'wide', BaseJsonEditor: 'wide', JsonDiffRows: 'wide',
  BaseKeyValueEditor: 'wide', CollectionToolbar: 'wide', BaseFormGrid: 'wide',
};

export interface CatalogEntry {
  id: string;
  label: string;
  labelKey?: string;
  category: string;
  source: 'Remake UI' | 'RemakeLive Studio' | 'Propuesta';
  size: PreviewSize;
  component?: Component;
  exampleSource?: string;
}

export const entries: CatalogEntry[] = Object.entries(modules).map(([path, loader]) => {
  const parts = path.split('/');
  const id = parts.at(-1)!.replace(/\.vue$/, '');
  const icon = path.includes('/packages/icons/');
  const directory = icon ? 'icon' : parts.at(-2)!;
  return {
    id,
    label: labels[id] ?? id.replace(/^(Base|Icon)/, '').replace(/([a-z])([A-Z])/g, '$1 $2'),
    labelKey: 'catalog.components.' + id,
    category: icon ? 'icons' : categoryForDirectory[directory] ?? 'layout',
    source: icon || migrated[id] ? 'Remake UI' : 'RemakeLive Studio',
    size: previewSizes[id] ?? 'normal',
    component: migrated[id] ?? defineAsyncComponent(loader as () => Promise<{ default: Component }>),
  };
});
entries.push({ id: 'v-tooltip', label: labels['v-tooltip'], labelKey: 'catalog.components.v-tooltip', category: 'overlays', source: 'Remake UI', size: 'normal' });
entries.push(
  { id: 'Card', label: 'Tarjeta', labelKey: 'catalog.components.Card', category: 'layout', source: 'Remake UI', size: 'normal', component: Card },
  { id: 'SearchInput', label: 'Búsqueda', labelKey: 'catalog.components.SearchInput', category: 'inputs', source: 'Remake UI', size: 'normal', component: SearchInput },
  { id: 'NavigationList', label: 'Lista de navegación', labelKey: 'catalog.components.NavigationList', category: 'navigation', source: 'Remake UI', size: 'normal', component: NavigationList },
);
for (const [id, example] of Object.entries(libraryExamples)) {
  entries.push({ id, label: example.label, labelKey: 'catalog.components.' + id, category: example.category, source: 'Remake UI', size: example.wide ? 'wide' : 'normal', component: library[id as keyof typeof library] as Component });
}
// Run the same self-contained Vue examples that the playground offers for copying.
const portableEntries: Record<string, [string, string, PreviewSize?]> = {
  EntityList: ['Lista de registros', 'data', 'wide'],
  EditorActions: ['Acciones del editor', 'inputs', 'wide'],
  RankList: ['Clasificación', 'data', 'wide'],
  MetricGroup: ['Contadores con iconos', 'data', 'wide'],
  AdaptiveDataTable: ['Tabla adaptable', 'data', 'wide'],
  DataFilterBar: ['Barra de filtros', 'inputs', 'wide'],
  DateRangePresets: ['Períodos y fechas', 'inputs', 'wide'],
  ActivityFeed: ['Actividad en vivo', 'data', 'wide'],
  EventCard: ['Tarjeta de evento', 'data', 'wide'],
  InspectorPanel: ['Panel de inspección', 'layout', 'wide'],
  ProfileHeader: ['Cabecera de perfil', 'data', 'wide'],
  WorkspaceLayout: ['Espacio de trabajo', 'layout', 'wide'],
  WorkspaceNavigation: ['Navegación del espacio', 'navigation', 'wide'],
  StatusBar: ['Barra de estado', 'layout', 'wide'],
  ConnectionStatus: ['Estado de conexión', 'feedback', 'wide'],
  AdaptiveSegmented: ['Selector adaptable', 'inputs', 'wide'],
  CatalogRow: ['Fila de catálogo', 'data', 'wide'],
  TaskProgress: ['Progreso de tarea', 'feedback', 'wide'],
  TutorialGallery: ['Guías y tutoriales', 'navigation', 'full'],
  TutorialCard: ['Tarjeta de guía', 'navigation'],
  TutorialSteps: ['Pasos de guía', 'navigation', 'wide'],
  TutorialFrame: ['Pantalla de guía', 'navigation', 'full'],
  TutorialPreview: ['Vista previa de guía', 'navigation', 'wide'],
  TutorialDetail: ['Detalle de guía', 'navigation', 'wide'],
  AdaptiveHeader: ['Cabecera adaptable', 'layout', 'wide'],
  SchemaRenderer: ['Interfaz por esquema', 'layout', 'wide'],
  SchemaSettingsEditor: ['Editor de ajustes', 'inputs', 'wide'],
  ConditionBuilder: ['Editor de condiciones', 'inputs', 'wide'],
  ChangeReview: ['Revisión de cambios', 'data', 'wide'],
  CodeEditor: ['Editor de código', 'inputs', 'wide'],
  JsonRecordInspector: ['Inspector de registros JSON', 'data', 'wide'],
  LogViewer: ['Visor de registros', 'data', 'wide'],
  LanguageSwitcher: [labels.LanguageSwitcher, 'navigation'],
  SessionRecoveryDialog: [labels.SessionRecoveryDialog, 'overlays'],
  ProgressToast: ['Aviso de progreso', 'feedback'],
  Spotlight: ['Elemento destacado', 'overlays'],
  DailyChart: ['Gráfico diario', 'data', 'wide'],
  SlotChart: ['Gráfico por intervalos', 'data', 'wide'],
  MetricStrip: ['Indicadores', 'data', 'wide'],
  ChartHoverTooltip: ['Detalles del gráfico', 'data'],
  ThemeCustomization: ['Personalización de componentes', 'layout', 'full'],
};
for (const [id, [label, category, size = 'normal']] of Object.entries(portableEntries)) {
  const path = `./portable/${id}.vue`;
  entries.push({
    id, label, labelKey: 'catalog.components.' + id, category, size, source: 'Remake UI',
    component: defineAsyncComponent(portable[path]), exampleSource: sources[path],
  });
}
entries.sort((a, b) => {
  const aIndex = featured.indexOf(a.id);
  const bIndex = featured.indexOf(b.id);
  if (aIndex !== -1 || bIndex !== -1) return (aIndex === -1 ? Infinity : aIndex) - (bIndex === -1 ? Infinity : bIndex);
  return a.id.localeCompare(b.id);
});
